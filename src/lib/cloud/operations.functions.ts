import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Json } from '@/integrations/supabase/types';
import { selectionSchema, mutationSchema, clock, serviceDate, reservationInstant } from './contracts';
import { isTableStatus, isReservationStatus, isQueueStatus, type RestaurantState } from '@/modules/shared/types';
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
 if(!restaurant) return {restaurants:restaurants ?? [],restaurant:null,role:null,state:null,simulations:[],records:{tables:[],reservations:[],queue:[]}};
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
 const reservations=(r.data ?? []).filter(row=>serviceDate(row.reservation_time,zone)===today).map(row=>{if(!isReservationStatus(row.status)) throw new Error('Status de reserva inválido'); return {id:row.id,guestName:row.customer_name,time:time(row.reservation_time) ?? '',partySize:row.party_size,status:row.status,tableNumber:tables.find(t=>t.id===row.table_id)?.number ?? null};});
 const queue=(q.data ?? []).filter(row=>serviceDate(row.arrival_time,zone)===today||['aguardando','chamado'].includes(row.status)).map(row=>{if(!isQueueStatus(row.status)) throw new Error('Status de fila inválido');return {id:row.id,guestName:row.customer_name,partySize:row.party_size,joinedAt:time(row.arrival_time) ?? '',closedAt:time(row.closed_at),status:row.status,waitMinutes:Math.max(0,(Date.parse(row.closed_at ?? now.toISOString())-Date.parse(row.arrival_time))/60000)};});
 const events=(e.data ?? []).filter(row=>row.event_type.startsWith('tables_')).flatMap(row=>{const m=object(row.metadata);const before=object(m['before']);const after=object(m['after']);const to=after['status']; const from=before['status']; const number=after['table_number'] ?? before['table_number']; if(!isTableStatus(to)||typeof number!=='number') return []; return [{id:row.id,time:time(row.event_timestamp) ?? '',tableNumber:number,from:isTableStatus(from)?from:null,to}];});
 const occupancyHistory=(e.data ?? []).filter(row=>row.event_type==='occupancy_snapshot'&&serviceDate(row.event_timestamp,zone)===today&&Date.parse(row.event_timestamp)<=now.getTime()).reverse().flatMap(row=>{const rate=object(row.metadata)['rate'];return typeof rate==='number'?[{time:time(row.event_timestamp) ?? '',rate}]:[];});
 const state:RestaurantState={restaurantName:restaurant.name,now:time(now.toISOString()) ?? '',areas:Array.from(new Set(['Salão','Varanda','Mezanino',...tables.map(t=>t.area)])),tables,reservations,queue,events,occupancyHistory};
 return {restaurants:restaurants ?? [],restaurant,role:memberships?.find(m=>m.restaurant_id===rid)?.role ?? null,state,simulations:s.data ?? [],records:{tables:t.data ?? [],reservations:r.data ?? [],queue:q.data ?? []}};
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
