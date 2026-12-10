import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Json } from '@/integrations/supabase/types';
import { isTableStatus, isReservationStatus, isQueueStatus, type RestaurantState } from '@/modules/shared/types';
import { createDemoScenario, DEMO_RESTAURANT_ID, DEMO_RESTAURANT_NAME, DEMO_QUEUE_IDS, DEMO_RESERVATION_IDS } from '@/modules/shared/demo-scenario';
import { partitionQueueByServiceDay, queueWaitMinutes } from '@/lib/operations/queue';
import { selectionSchema, mutationSchema, clock, serviceDate, reservationInstant } from './contracts';
const emptyInput=z.object({});
const demoReservationIdSet:ReadonlySet<string>=new Set(DEMO_RESERVATION_IDS);

function object(value:Json|undefined):Record<string,Json|undefined> {
 return value && typeof value==='object' && !Array.isArray(value) ? value : {};
}
async function allRows<T>(request:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:unknown}>):Promise<T[]> {
 const rows:T[]=[];
 for(let from=0;;from+=500){
  const page=await request(from,from+499);
  if(page.error)throw new Error('Não foi possível consultar todos os registros do restaurante.');
  const batch=page.data ?? [];rows.push(...batch);
  if(batch.length<500)return rows;
 }
}
export const getOperations = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(selectionSchema).handler(async({data,context})=>{
 const client=context.supabase;
 const {data:memberships,error:membershipError}=await client.from('restaurant_memberships').select('restaurant_id,role').eq('user_id',context.userId);
 if(membershipError) throw new Error('Não foi possível consultar seus vínculos.');
 const {data:restaurants,error:restaurantsError}=await client.from('restaurants').select('*').order('name');
 if(restaurantsError) throw new Error('Não foi possível consultar os restaurantes.');
 const restaurant=data.restaurantId ? restaurants?.find(r=>r.id===data.restaurantId) : restaurants?.[0];
 if(data.restaurantId && !restaurant) throw new Error('Você não tem acesso a este restaurante.');
 if(!restaurant) return {restaurants:restaurants ?? [],restaurant:null,role:null,state:null,simulations:[],demoRestoredAt:null,queueHistory:[],records:{tables:[],reservations:[],queue:[]}};
 const rid=restaurant.id;
 const [tableRows,reservationRows,queueRows,eventRows,simulationRows]=await Promise.all([
  allRows((from,to)=>client.from('tables').select('*').eq('restaurant_id',rid).order('table_number').range(from,to)),
  allRows((from,to)=>client.from('reservations').select('*').eq('restaurant_id',rid).order('reservation_time').order('id').range(from,to)),
  allRows((from,to)=>client.from('queue').select('*').eq('restaurant_id',rid).order('arrival_time').order('id').range(from,to)),
  allRows((from,to)=>client.from('operational_events').select('*').eq('restaurant_id',rid).order('event_timestamp',{ascending:false}).order('id').range(from,to)),
  allRows((from,to)=>client.from('simulations').select('*').eq('restaurant_id',rid).order('created_at',{ascending:false}).order('id').range(from,to)),
 ]);
 const t={data:tableRows},r={data:reservationRows},q={data:queueRows},e={data:eventRows},s={data:simulationRows};
 const now=new Date(); const zone=restaurant.timezone; const today=serviceDate(now.toISOString(),zone);
 const time=(iso:string|null)=>clock(iso,zone);
 const tables=(t.data ?? []).map(row=>{if(!isTableStatus(row.status)) throw new Error('Status de mesa inválido');return {id:row.id,number:row.table_number,capacity:row.capacity,area:row.area,status:row.status,partySize:row.party_size,occupiedAt:time(row.occupied_at),releasedAt:time(row.released_at)};});
 const reservations=(r.data ?? []).filter(row=>serviceDate(row.reservation_time,zone)===today||(rid===DEMO_RESTAURANT_ID&&demoReservationIdSet.has(row.id))).map(row=>{if(!isReservationStatus(row.status)) throw new Error('Status de reserva inválido'); return {id:row.id,guestName:row.customer_name,time:time(row.reservation_time) ?? '',partySize:row.party_size,status:row.status,tableNumber:tables.find(t=>t.id===row.table_id)?.number ?? null};});
 const demoRestoredAt=reservationRows.find(row=>demoReservationIdSet.has(row.id))?.created_at ?? null;
 const {currentDay:todayQueue,history:historicalQueue}=partitionQueueByServiceDay(q.data ?? [],zone,now);
 const toQueueEntry=(row:typeof queueRows[number],historical=false)=>{
  if(!isQueueStatus(row.status)) throw new Error('Status de fila inválido');
  const waiting=row.status==='aguardando'||row.status==='chamado';
  return {
   id:row.id,guestName:row.customer_name,partySize:row.party_size,joinedAt:time(row.arrival_time) ?? '',
   closedAt:time(row.closed_at),status:row.status,
   waitMinutes:queueWaitMinutes(row,now,historical),
   ...(historical?{historicalDate:new Intl.DateTimeFormat('pt-BR',{timeZone:zone,day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(row.arrival_time))}:{}),
   ...(historical&&waiting?{previousDayOpen:true}:{}),
  };
 };
 const queue=todayQueue.map(row=>toQueueEntry(row));
 const queueHistory=historicalQueue.map(row=>toQueueEntry(row,true));
 const events=(e.data ?? []).filter(row=>row.event_type.startsWith('tables_')).flatMap(row=>{const m=object(row.metadata);const before=object(m['before']);const after=object(m['after']);const to=after['status']; const from=before['status']; const number=after['table_number'] ?? before['table_number']; if(!isTableStatus(to)||typeof number!=='number') return []; return [{id:row.id,time:time(row.event_timestamp) ?? '',tableNumber:number,from:isTableStatus(from)?from:null,to}];});
 const occupancyHistory=(e.data ?? []).filter(row=>row.event_type==='occupancy_snapshot'&&serviceDate(row.event_timestamp,zone)===today&&Date.parse(row.event_timestamp)<=now.getTime()).reverse().flatMap(row=>{const rate=object(row.metadata)['rate'];return typeof rate==='number'?[{time:time(row.event_timestamp) ?? '',rate}]:[];});
 const state:RestaurantState={restaurantName:restaurant.name,now:time(now.toISOString()) ?? '',areas:Array.from(new Set(['Salão','Varanda','Mezanino',...tables.map(t=>t.area)])),tables,reservations,queue,events,occupancyHistory};
 return {restaurants:restaurants ?? [],restaurant,role:memberships?.find(m=>m.restaurant_id===rid)?.role ?? null,state,simulations:s.data ?? [],demoRestoredAt,queueHistory,records:{tables:t.data ?? [],reservations:r.data ?? [],queue:q.data ?? []}};
});

export const restoreDemoScenario=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(emptyInput).handler(async({context})=>{
 const client=context.supabase;
 const rid=DEMO_RESTAURANT_ID;
 const {data:allowed,error:accessError}=await client.rpc('restaurant_access',{rid,writing:true});
 if(accessError||!allowed) throw new Error('A restauração exige permissão de administrador ou operador no Restaurante Modelo.');
 const {data:restaurant,error:restaurantError}=await client.from('restaurants').select('id,name,timezone').eq('id',rid).maybeSingle();
 if(restaurantError) throw new Error('Não foi possível verificar o Restaurante Modelo.');
 if(!restaurant||restaurant.id!==DEMO_RESTAURANT_ID||restaurant.name!==DEMO_RESTAURANT_NAME) throw new Error('O Restaurante Modelo não pôde ser identificado com segurança; nenhum dado foi alterado.');
 try { new Intl.DateTimeFormat('pt-BR',{timeZone:restaurant.timezone}); }
 catch { throw new Error('O fuso horário do Restaurante Modelo é inválido; nenhum dado foi alterado.'); }

 const [tableSnapshot,reservationSnapshot,queueSnapshot]=await Promise.all([
  allRows((from,to)=>client.from('tables').select('*').eq('restaurant_id',rid).order('table_number').range(from,to)),
  allRows((from,to)=>client.from('reservations').select('*').eq('restaurant_id',rid).order('created_at').range(from,to)),
  allRows((from,to)=>client.from('queue').select('*').eq('restaurant_id',rid).order('arrival_time').range(from,to)),
 ]);
 if(tableSnapshot.some(row=>row.table_number>21)) throw new Error('O Restaurante Modelo contém mesas adicionais com histórico imutável. Nenhum dado foi alterado; remova essas mesas pelo fluxo administrativo antes de restaurar.');

 const scenario=createDemoScenario(new Date(),restaurant.timezone);
 const existingNumbers=new Set(tableSnapshot.map(row=>row.table_number));
 const tableIdByNumber=new Map(tableSnapshot.map(row=>[row.table_number,row.id]));
 const tableRows=scenario.tables.map(table=>{
  const id=tableIdByNumber.get(table.number) ?? `22222222-2222-4222-8222-${String(table.number).padStart(12,'0')}`;
  tableIdByNumber.set(table.number,id);
  return {id,restaurant_id:rid,table_number:table.number,capacity:table.capacity,area:table.area,status:table.status,party_size:table.partySize,occupied_at:table.occupiedAt,released_at:table.releasedAt};
 });
 const reservationIds=[...DEMO_RESERVATION_IDS];
 const queueIds=[...DEMO_QUEUE_IDS];
 const oldReservations=reservationSnapshot.filter(row=>reservationIds.includes(row.id as typeof reservationIds[number]));
 const oldQueue=queueSnapshot.filter(row=>queueIds.includes(row.id as typeof queueIds[number]));
 async function rollback(){
  const failures:string[]=[];
  const currentReservations=await client.from('reservations').delete().eq('restaurant_id',rid).in('id',reservationIds);
  if(currentReservations.error) failures.push('limpeza das reservas sintéticas');
  else if(oldReservations.length){const restored=await client.from('reservations').insert(oldReservations);if(restored.error)failures.push('recuperação das reservas sintéticas');}
  const currentQueue=await client.from('queue').delete().eq('restaurant_id',rid).in('id',queueIds);
  if(currentQueue.error) failures.push('limpeza dos grupos sintéticos');
  else if(oldQueue.length){const restored=await client.from('queue').insert(oldQueue);if(restored.error)failures.push('recuperação dos grupos sintéticos');}
  if(tableSnapshot.length){
   const restoredTables=await client.from('tables').upsert(tableSnapshot,{onConflict:'restaurant_id,table_number'});
   if(restoredTables.error) failures.push('recuperação das mesas anteriores');
   else {
    for(const table of tableSnapshot){
     const restored=await client.from('tables').update({occupied_at:table.occupied_at,released_at:table.released_at,party_size:table.party_size}).eq('restaurant_id',rid).eq('id',table.id);
     if(restored.error){failures.push('recuperação dos horários das mesas');break;}
    }
   }
  }
  if(tableRows.some(row=>!existingNumbers.has(row.table_number))) failures.push('mesas de demonstração recém-criadas permanecem; confira antes de repetir');
  return failures;
 }
 try {
  const updated=await client.from('tables').upsert(tableRows,{onConflict:'restaurant_id,table_number'});
  if(updated.error)throw new Error('Não foi possível preparar as mesas.');
  const timestamps=await client.from('tables').upsert(tableRows,{onConflict:'restaurant_id,table_number'});
  if(timestamps.error)throw new Error('Não foi possível definir os horários de ocupação e limpeza.');
  const reservationRows=scenario.reservations.map(reservation=>({
   id:reservation.id,restaurant_id:rid,customer_name:reservation.guestName,party_size:reservation.partySize,
   reservation_time:reservation.reservationTime,status:'confirmada',
   table_id:reservation.tableNumber===null?null:tableIdByNumber.get(reservation.tableNumber) ?? null,
   created_at:scenario.restoredAt,
  }));
  const saveReservations=await client.from('reservations').upsert(reservationRows,{onConflict:'id'});
  if(saveReservations.error)throw new Error('Não foi possível criar as reservas de demonstração.');
  const queueRows=scenario.queue.map(entry=>({id:entry.id,restaurant_id:rid,customer_name:entry.guestName,party_size:entry.partySize,arrival_time:entry.arrivalTime,status:'aguardando'}));
  const saveQueue=await client.from('queue').upsert(queueRows,{onConflict:'id'});
  if(saveQueue.error)throw new Error('Não foi possível criar a fila de demonstração.');
 } catch(error) {
  let failures:string[];
  try { failures=await rollback(); }
  catch { throw new Error('A restauração falhou e não foi possível confirmar a recuperação automática; confira o Restaurante Modelo antes de repetir.'); }
  const message=error instanceof Error?error.message:'Não foi possível restaurar a demonstração.';
  if(failures.length)throw new Error(`${message} A recuperação automática também falhou (${failures.join(', ')}); confira o Restaurante Modelo antes de repetir.`);
  throw new Error(`${message} Os dados anteriores do Restaurante Modelo foram recuperados.`);
 }
 return {restoredAt:scenario.restoredAt,cleaningMinutes:scenario.cleaningMinutes};
});

export const mutateOperation=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(mutationSchema).handler(async({data,context})=>{
 const client=context.supabase; const rid=data.restaurantId;
 const {data:allowed,error:accessError}=await client.rpc('restaurant_access',{rid,writing:true});
 if(accessError||!allowed) throw new Error('Você não tem permissão para alterar este restaurante.');
 const {data:restaurant,error:restaurantError}=await client.from('restaurants').select('timezone').eq('id',rid).single();
 if(restaurantError||!restaurant) throw new Error('Restaurante indisponível.');
 let result;
 switch(data.kind){
 case 'addTable':result=await client.from('tables').insert({restaurant_id:rid,table_number:data.number,capacity:data.capacity,area:data.area}).select('id').single();break;
 case 'editTable':result=await client.from('tables').update({table_number:data.number,capacity:data.capacity,area:data.area}).eq('restaurant_id',rid).eq('id',data.id).select('id').single();break;
 case 'tableStatus':result=await client.from('tables').update({status:data.status}).eq('restaurant_id',rid).eq('id',data.id).select('id').single();break;
 case 'addReservation':result=await client.from('reservations').insert({restaurant_id:rid,customer_name:data.customer_name,party_size:data.party_size,reservation_time:reservationInstant(data.time,restaurant.timezone),status:data.status}).select('id').single();break;
 case 'editReservation':result=await client.from('reservations').update({customer_name:data.customer_name,party_size:data.party_size,reservation_time:reservationInstant(data.time,restaurant.timezone),table_id:data.tableId}).eq('restaurant_id',rid).eq('id',data.id).select('id').single();break;
 case 'reservationStatus':result=await client.from('reservations').update({status:data.status}).eq('restaurant_id',rid).eq('id',data.id).select('id').single();break;
 case 'addQueue':result=await client.from('queue').insert({restaurant_id:rid,customer_name:data.customer_name,party_size:data.party_size}).select('id').single();break;
 case 'editQueue':result=await client.from('queue').update({customer_name:data.customer_name,party_size:data.party_size,estimated_wait_minutes:data.estimatedWait}).eq('restaurant_id',rid).eq('id',data.id).select('id').single();break;
 case 'queueStatus':result=await client.from('queue').update({status:data.status}).eq('restaurant_id',rid).eq('id',data.id).select('id').single();break;
 case 'delete':result=await client.from(data.entity).delete().eq('restaurant_id',rid).eq('id',data.id).select('id').single();break;
 case 'restaurantName':result=await client.from('restaurants').update({name:data.name}).eq('id',rid).select('id').single();break;
 case 'simulate':result=await client.rpc('run_capacity_simulation',{rid,arrivals_per_hour:data.arrivals,service_minutes:data.service,added_tables:data.added});break;
 }
 if(result.error){const code=result.error.code;if(code==='23503')throw new Error('Este registro tem reservas ou histórico vinculado e não pode ser excluído.');if(code==='23505')throw new Error('Já existe uma mesa com este número no restaurante.');throw new Error('Não foi possível salvar. Confira os campos e sua permissão.');}
 return result.data;
});
