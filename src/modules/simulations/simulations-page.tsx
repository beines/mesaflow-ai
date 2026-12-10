import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Calculator, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/page-header';
import { useRestaurant } from '@/modules/shared/restaurant-provider';
import { runCapacitySimulation } from '@/lib/cloud/capacity.functions';
import { CapacityResults, field, record } from './capacity-results';

const initial = { demandPerHour: '15', stayMinutes: '75', cleaningMinutes: '10', partySize: '2', demandIncreasePercent: '20', addedTables: '2', stayReductionMinutes: '15' };
const fields = [
  { key: 'demandPerHour', label: 'Demanda de grupos por hora', min: 0, max: 500 },
  { key: 'stayMinutes', label: 'Tempo médio de permanência por grupo (min)', min: 15, max: 480 },
  { key: 'cleaningMinutes', label: 'Tempo de limpeza por giro (min)', min: 0, max: 120 },
  { key: 'partySize', label: 'Pessoas no novo grupo', min: 1, max: 20 },
  { key: 'demandIncreasePercent', label: 'Aumento de demanda (%)', min: 0, max: 300 },
  { key: 'addedTables', label: 'Mesas adicionais', min: 0, max: 100 },
  { key: 'stayReductionMinutes', label: 'Redução da permanência (min)', min: 0, max: 465 },
] as const;
export function SimulationsPage() {
  const { snapshot, restaurantId, run, canWrite } = useRestaurant();
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [latest, setLatest] = useState<string | null>(null);
  const simulate = useServerFn(runCapacitySimulation);
  const client = useQueryClient();
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const saved = await simulate({ data: { restaurantId, demandPerHour: Number(values.demandPerHour), stayMinutes: Number(values.stayMinutes), cleaningMinutes: Number(values.cleaningMinutes), partySize: Number(values.partySize), demandIncreasePercent: Number(values.demandIncreasePercent), addedTables: Number(values.addedTables), stayReductionMinutes: Number(values.stayReductionMinutes) } });
      await client.invalidateQueries({ queryKey: ['operations'] });
      setLatest(saved.id); toast.success('Comparação calculada e salva');
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível calcular e salvar.'); }
    finally { setBusy(false); }
  }
  return <div className="grid gap-8">
    <PageHeader eyebrow="Planejamento" title="Simulações de capacidade" description="Projeções de atendimento do restaurante" />
    <form onSubmit={submit} className="grid max-w-3xl gap-4 sm:grid-cols-3">
      {fields.map(f => <div key={f.key} className="grid content-start gap-2"><Label htmlFor={`sim-${f.key}`}>{f.label}</Label><Input id={`sim-${f.key}`} type="number" min={f.min} max={f.max} step={f.key === 'partySize' || f.key === 'addedTables' ? 1 : 'any'} required value={values[f.key]} onChange={e => setValues(prev => ({ ...prev, [f.key]: e.target.value }))} />{f.key === 'stayMinutes' && <p className="text-xs text-muted-foreground">Tempo em que a mesa fica ocupada. 75 min é uma premissa de demonstração configurável, não um dado observado.</p>}</div>)}
      <Button type="submit" disabled={busy || !canWrite} className="sm:col-span-3 sm:justify-self-start"><Calculator aria-hidden="true" />{busy ? 'Calculando…' : 'Comparar e salvar'}</Button>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-3">{error}</p>}
    </form>
    <section className="border-y py-5 text-sm text-muted-foreground">
      <h2 className="font-medium text-foreground">Modelo de capacidade · v3 · Estimativas</h2>
      <p className="mt-2">Capacidade teórica = mesas × 60 ÷ permanência. Capacidade operacional estimada = mesas utilizáveis × 60 ÷ (permanência + limpeza). Mesas reservadas ficam bloqueadas; as em limpeza voltam após o tempo informado.</p>
      <p className="mt-2">Utilização = demanda ÷ capacidade operacional, sem limite de 100%. Folga e excesso são expressos em grupos/hora. A espera usa liberação de mesas e tamanho dos grupos na fila observada, com horizonte de 120 min.</p>
      <p className="mt-2">Um grupo por mesa, sem juntar mesas. Chegadas concentradas, incompatibilidade de tamanhos, indisponibilidade e limpeza podem gerar filas mesmo com capacidade suficiente. A partir de 80% o modelo indica proximidade do limite; essa faixa é uma premissa de planejamento, não garantia.</p>
    </section>
    <section><h2 className="font-display text-xl font-semibold">Histórico salvo</h2>
      {snapshot.simulations.length === 0 ? <p className="mt-4 text-muted-foreground">Nenhuma simulação registrada.</p> : <div className="mt-4 grid gap-4 md:grid-cols-2">
        {snapshot.simulations.map(sim => {
          const version = record(sim.calculated_results)['model_version'];
          const estimateModel = version === 'capacity-v2' || version === 'capacity-v3';
          const modelLabel = version === 'capacity-v3' ? 'Modelo v3 · Estimativas' : version === 'capacity-v2' ? 'Modelo v2 · Estimativas' : 'Modelo v1 · Ocupação limitada a 100%';
          return <article key={sim.id} data-testid={`simulation-${sim.id}`} className={`min-w-0 rounded-lg border bg-card p-5 ${estimateModel ? 'md:col-span-2' : ''}`}>
            <div className="flex items-center justify-between gap-3"><div className="min-w-0"><time className="text-sm text-muted-foreground">{new Date(sim.created_at).toLocaleString('pt-BR', { timeZone: snapshot.restaurant?.timezone })}</time><p className="mt-1 text-xs font-medium">{modelLabel}{sim.id === latest ? ' · Recém-salva' : ''}</p></div><Button variant="ghost" size="icon" disabled={!canWrite || busy} title="Excluir simulação" aria-label="Excluir simulação" onClick={() => setConfirm(sim.id)}><Trash2 /></Button></div>
            {estimateModel ? <><p className="mt-3 text-xs text-muted-foreground">Parâmetros salvos: {field(sim.input_parameters, 'demandPerHour')} grupos/h · permanência {field(sim.input_parameters, 'stayMinutes')} min · limpeza {field(sim.input_parameters, 'cleaningMinutes')} min · novo grupo de {field(sim.input_parameters, 'partySize')} pessoas · demanda +{field(sim.input_parameters, 'demandIncreasePercent')}% · +{field(sim.input_parameters, 'addedTables')} mesas · redução de {field(sim.input_parameters, 'stayReductionMinutes')} min.</p><CapacityResults value={sim.calculated_results} {...(typeof version === 'string' ? { modelVersion: version } : {})} /></> : <><dl className="mt-4 grid grid-cols-2 gap-4"><div><dt className="text-sm text-muted-foreground">Ocupação estimada</dt><dd className="font-display text-2xl font-semibold">{field(sim.calculated_results, 'occupancy_percent')}%</dd></div><div><dt className="text-sm text-muted-foreground">Capacidade / hora</dt><dd className="font-display text-2xl font-semibold">{field(sim.calculated_results, 'groups_per_hour')} grupos</dd></div><div><dt className="text-sm text-muted-foreground">Mesas projetadas</dt><dd>{field(sim.calculated_results, 'projected_tables')}</dd></div><div><dt className="text-sm text-muted-foreground">Excesso / hora</dt><dd>{field(sim.calculated_results, 'excess_groups_per_hour')} grupos</dd></div></dl><p className="mt-4 text-xs text-muted-foreground">{field(sim.input_parameters, 'arrivals_per_hour')} grupos/h · {field(sim.input_parameters, 'service_minutes')} min · +{field(sim.input_parameters, 'added_tables')} mesas</p></>}
            {confirm === sim.id && <div className="mt-4 border-t pt-4"><p className="text-sm">Excluir esta simulação?</p><div className="mt-2 flex flex-wrap gap-2"><Button variant="destructive" disabled={busy} onClick={async () => { setBusy(true); try { if (await run({ kind: 'delete', entity: 'simulations', restaurantId, id: sim.id })) { setConfirm(null); toast.success('Simulação excluída'); } } finally { setBusy(false); } }}>Confirmar exclusão</Button><Button variant="outline" onClick={() => setConfirm(null)}>Cancelar</Button></div></div>}
          </article>;
        })}
      </div>}
    </section>
  </div>;
}
