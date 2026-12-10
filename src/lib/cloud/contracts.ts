import { z } from 'zod';
import { TABLE_STATUSES, RESERVATION_STATUSES, QUEUE_STATUSES } from '@/modules/shared/types';
export const selectionSchema = z.object({ restaurantId: z.uuid().optional() });
const base = { restaurantId: z.uuid() };
const id = { ...base, id: z.uuid() };
const guest = { customer_name: z.string().trim().min(1).max(60), party_size: z.number().int().min(1).max(20) };
export const mutationSchema = z.discriminatedUnion('kind', [
 z.object({ kind: z.literal('addTable'), ...base, number: z.number().int().positive(), capacity: z.number().int().min(1).max(20), area: z.string().trim().min(1).max(60) }),
 z.object({ kind: z.literal('tableStatus'), ...id, status: z.enum(TABLE_STATUSES) }),
 z.object({ kind: z.literal('editTable'), ...id, number: z.number().int().positive(), capacity: z.number().int().min(1).max(20), area: z.string().trim().min(1).max(60) }),
 z.object({ kind: z.literal('addReservation'), ...base, ...guest, time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), status: z.enum(RESERVATION_STATUSES) }),
 z.object({ kind: z.literal('reservationStatus'), ...id, status: z.enum(RESERVATION_STATUSES) }),
 z.object({ kind: z.literal('editReservation'), ...id, ...guest, time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), tableId: z.uuid().nullable() }),
 z.object({ kind: z.literal('addQueue'), ...base, ...guest }),
 z.object({ kind: z.literal('queueStatus'), ...id, status: z.enum(QUEUE_STATUSES) }),
 z.object({ kind: z.literal('editQueue'), ...id, ...guest, estimatedWait: z.number().min(0).max(1440) }),
 z.object({ kind: z.literal('delete'), ...id, entity: z.enum(['tables','reservations','queue','simulations']) }),
 z.object({ kind: z.literal('restaurantName'), ...base, name: z.string().trim().min(1).max(120) }),
 z.object({ kind: z.literal('simulate'), ...base, arrivals: z.number().min(0).max(500), service: z.number().min(1).max(480), added: z.number().int().min(0).max(100) }),
]);
export const restaurantCreationSchema = z.object({
 name: z.string().trim().min(1).max(120),
 userId: z.uuid(),
 role: z.enum(['admin','operator','viewer']),
});
export type CloudMutation = z.infer<typeof mutationSchema>;
export function clock(iso: string | null, zone: string): string | null {
 return iso ? new Intl.DateTimeFormat('pt-BR',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(iso)) : null;
}
export function serviceDate(iso: string, zone: string): string {
 return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));
}
export function reservationInstant(time: string, zone: string, now = new Date()): string {
 const day=serviceDate(now.toISOString(),zone);
 const guess=new Date(`${day}T${time}:00Z`);
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(guess);
 const get=(type:string)=>parts.find(p=>p.type===type)?.value ?? '00';
 const localAsUTC=Date.parse(`${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}Z`);
 return new Date(guess.getTime()-(localAsUTC-guess.getTime())).toISOString();
}
export const capacitySimulationSchema = z.object({
 restaurantId: z.uuid(),
 demandPerHour: z.number().min(0).max(500),
 stayMinutes: z.number().min(15).max(480),
 cleaningMinutes: z.number().min(0).max(120),
 partySize: z.number().int().min(1).max(20),
 demandIncreasePercent: z.number().min(0).max(300),
 addedTables: z.number().int().min(0).max(100),
 stayReductionMinutes: z.number().min(0).max(465),
});
