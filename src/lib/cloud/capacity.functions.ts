import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Json } from '@/integrations/supabase/types';
import { capacitySimulationSchema, serviceDate } from './contracts';
import { buildCapacityReport, CapacityInputError, type EngineTable } from '@/lib/operations/capacity';
import { isTableStatus } from '@/modules/shared/types';

async function readPages<T>(request: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
 const rows: T[] = [];
 for (let from = 0; ; from += 500) {
  const page = await request(from, from + 499);
  if (page.error) throw new Error('Não foi possível consultar mesas e fila.');
  const batch = page.data ?? []; rows.push(...batch);
  if (batch.length < 500) return rows;
 }
}

// Runs the capacity engine on the server with the restaurant's live tables and queue,
// then stores the result. The user's own client checks access (RLS); only the insert uses
// the service role, so stored results always come from this server code.
export const runCapacitySimulation = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(capacitySimulationSchema).handler(async ({ data, context }) => {
 const client = context.supabase; const rid = data.restaurantId;
 const { data: allowed, error: accessError } = await client.rpc('restaurant_access', { rid, writing: true });
 if (accessError || !allowed) throw new Error('Você não tem permissão para simular neste restaurante.');
 const { data: restaurant, error: restaurantError } = await client.from('restaurants').select('timezone').eq('id', rid).single();
 if (restaurantError || !restaurant) throw new Error('Restaurante indisponível.');
 const observedAt = new Date();
 const today = serviceDate(observedAt.toISOString(), restaurant.timezone);
 const [tables, queue] = await Promise.all([
  readPages((from, to) => client.from('tables').select('capacity,status,occupied_at').eq('restaurant_id', rid).order('id').range(from, to)),
  readPages((from, to) => client.from('queue').select('party_size,arrival_time').eq('restaurant_id', rid).in('status', ['aguardando', 'chamado']).order('arrival_time').order('id').range(from, to)),
 ]);
 const now = observedAt.getTime();
 const engineTables: EngineTable[] = tables.map(t => {
  if (!isTableStatus(t.status)) throw new Error('Status de mesa inválido');
  const minutes = t.status === 'ocupada' && t.occupied_at ? (now - Date.parse(t.occupied_at)) / 60000 : null;
  return { capacity: t.capacity, status: t.status, occupiedMinutes: minutes === null || minutes < 0 || minutes > 1440 ? null : minutes };
 });
 let report;
 const currentQueue = queue.filter(q => serviceDate(q.arrival_time, restaurant.timezone) === today);
 try { report = buildCapacityReport(data, engineTables, currentQueue.map(q => q.party_size)); }
 catch (error) { if (error instanceof CapacityInputError) throw new Error(error.message); throw error; }
 const { restaurantId: _ignored, ...parameters } = data;
 const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
 const { data: row, error } = await supabaseAdmin.from('simulations').insert({
  restaurant_id: rid, created_by: context.userId,
  input_parameters: { model_version: report.model_version, ...parameters, stay_minutes_source: 'premissa_de_demonstracao', observed_at: observedAt.toISOString(), tables: engineTables, groups_ahead: currentQueue.map(q => q.party_size) } as unknown as NonNullable<Json>,
  calculated_results: JSON.parse(JSON.stringify(report)) as NonNullable<Json>,
 }).select('id').single();
 if (error) throw new Error('Não foi possível salvar a simulação.');
 return row;
});
