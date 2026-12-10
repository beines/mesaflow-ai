import { describe,expect,it } from 'vitest';
import { mutationSchema,reservationInstant,restaurantCreationSchema } from '@/lib/cloud/contracts';
import { demoState } from '@/modules/shared/demo-data';
import { computeDashboardMetrics } from '@/lib/operations/metrics';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { partitionQueueByServiceDay, queueWaitMinutes } from '@/lib/operations/queue';
const restaurantId='11111111-1111-4111-8111-111111111111';
describe('persistent operation constraints',()=>{
 it('keeps all 20 table numbers',()=>expect(demoState.tables.map(t=>t.number)).toEqual(Array.from({length:20},(_,i)=>i+1)));
 it('keeps all 8 reservations',()=>expect(demoState.reservations).toHaveLength(8));
 it('keeps all 4 queue groups',()=>expect(demoState.queue).toHaveLength(4));
 it('keeps 3 movement events',()=>expect(demoState.events).toHaveLength(3));
 it('keeps 10 occupancy points',()=>expect(demoState.occupancyHistory).toHaveLength(10));
 it('preserves the initial status distribution',()=>{const m=computeDashboardMetrics(demoState);expect([m.occupiedTables,m.availableTables,m.reservedTables,m.cleaningTables]).toEqual([13,3,2,2]);});
 it('rejects invalid table status',()=>expect(mutationSchema.safeParse({kind:'tableStatus',restaurantId,id:restaurantId,status:'closed'}).success).toBe(false));
 it('rejects invalid reservation status',()=>expect(mutationSchema.safeParse({kind:'reservationStatus',restaurantId,id:restaurantId,status:'closed'}).success).toBe(false));
 it('rejects invalid queue status',()=>expect(mutationSchema.safeParse({kind:'queueStatus',restaurantId,id:restaurantId,status:'closed'}).success).toBe(false));
 it('limits capacity to 20',()=>expect(mutationSchema.safeParse({kind:'addTable',restaurantId,number:1,capacity:21,area:'Salão'}).success).toBe(false));
 it('uses restaurant timezone for reservation dates',()=>expect(reservationInstant('21:30','America/Sao_Paulo',new Date('2026-12-09T12:00:00Z'))).toBe('2026-12-10T00:30:00.000Z'));
 it('uses persisted elapsed time across midnight',()=>expect(computeDashboardMetrics({...demoState,queue:[{id:'q',guestName:'Teste',partySize:2,status:'aguardando',joinedAt:'23:50',closedAt:null,waitMinutes:25}],now:'00:15'}).averageWaitMinutes).toBe(25));
 it('keeps only local service-day queue entries active and leaves previous-day pending entries in history',()=>{
  const now=new Date('2026-12-10T02:00:00.000Z');
  const result=partitionQueueByServiceDay([
   {id:'today',arrival_time:'2026-12-10T01:00:00.000Z',status:'aguardando',closed_at:null},
   {id:'previous',arrival_time:'2026-12-09T01:00:00.000Z',status:'aguardando',closed_at:null},
  ],'America/Sao_Paulo',now);
  expect(result.currentDay.map(row=>row.id)).toEqual(['today']);
  expect(result.history.map(row=>row.id)).toEqual(['previous']);
  expect(queueWaitMinutes(result.history[0]!,now,true)).toBeNull();
  expect(queueWaitMinutes(result.currentDay[0]!,now,false)).toBe(60);
 });
 it('allows only the configured platform administrator email',()=>{
  expect(isPlatformAdminEmail('avelinocostabreno@gmail.com')).toBe(true);
  expect(isPlatformAdminEmail('AVELINOCOSTABRENO@GMAIL.COM')).toBe(true);
  expect(isPlatformAdminEmail('other@example.com')).toBe(false);
  expect(isPlatformAdminEmail(undefined)).toBe(false);
 });
 it('requires a valid name, account, and role to create a restaurant',()=>{
  const userId='22222222-2222-4222-8222-222222222222';
  expect(restaurantCreationSchema.safeParse({name:'Restaurante Centro',userId,role:'admin'}).success).toBe(true);
  expect(restaurantCreationSchema.safeParse({name:'  ',userId,role:'admin'}).success).toBe(false);
  expect(restaurantCreationSchema.safeParse({name:'Restaurante Centro',userId,role:'owner'}).success).toBe(false);
 });
});
