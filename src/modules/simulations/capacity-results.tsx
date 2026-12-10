import type { Json } from "@/integrations/supabase/types";

export function record(value: Json | undefined): Record<string, Json | undefined> {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
export function list(value: Json | undefined): Json[] {
  return Array.isArray(value) ? value : [];
}
export function field(value: Json | undefined, key: string): string {
  const v = record(value)[key];
  return typeof v === "number"
    ? v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })
    : typeof v === "string"
      ? v
      : "—";
}
const diagnoses: Record<string, string> = {
  suficiente: "Capacidade suficiente no modelo",
  proxima_do_limite: "Capacidade próxima do limite",
  demanda_superior: "Demanda superior à capacidade",
};
export function CapacityResults({ value, modelVersion }: { value: Json; modelVersion?: string }) {
  const report = record(value);
  const observed = record(report["observed"]);
  const availability = record(report["availability"]);
  return (
    <div className="mt-5 grid gap-5">
      <p className="text-sm text-muted-foreground">
        Dados observados: {field(report["observed"], "occupancy_rate")}% de ocupação ·{" "}
        {String(observed["tables"] ?? "—")} mesas · {String(observed["groups_waiting"] ?? "—")}{" "}
        grupos na fila.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">Comparação de cenários estimados</caption>
          <thead>
            <tr className="border-b">
              <th className="py-3 pr-4">Estimativas</th>
              {list(report["scenarios"]).map((s, i) => (
                <th key={i} className="px-3 py-3 align-top">
                  {field(s, "label")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ["Demanda (grupos/h)", "demandPerHour"],
              ["Capacidade teórica (grupos/h)", "theoreticalCapacity"],
              ["Capacidade operacional estimada (grupos/h)", "operationalCapacity"],
              ["Utilização projetada da capacidade (%)", "utilizationPercent"],
              ["Ocupação física projetada (%)", "projectedOccupancyPercent"],
              ["Folga (grupos/h)", "slackPerHour"],
              ["Excesso de demanda (grupos/h)", "excessPerHour"],
              ["Grupos potencialmente atendidos/h", "groupsServedPerHour"],
              ["Mesas projetadas", "projectedTables"],
              ["Mesas utilizáveis", "usableTables"],
            ].map(([label, key]) => (
              <tr key={key} className="border-b">
                <th className="py-2.5 pr-4 font-normal">{label}</th>
                {list(report["scenarios"]).map((s, i) => (
                  <td key={i} className="px-3 py-2.5 tabular-nums">
                    {field(s, key ?? "")}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-b">
              <th className="py-3 pr-4 font-normal">Espera para novo grupo</th>
              {list(report["scenarios"]).map((s, i) => {
                const wait = record(record(s)["wait"]);
                return (
                  <td key={i} className="px-3 py-3">
                    {typeof wait["minutes"] === "number"
                      ? `${Math.ceil(wait["minutes"])} min (estimativa)`
                      : "Sem estimativa confiável"}
                  </td>
                );
              })}
            </tr>
            <tr>
              <th className="py-3 pr-4 font-normal">Interpretação por regras</th>
              {list(report["scenarios"]).map((s, i) => (
                <td key={i} className="px-3 py-3 font-medium">
                  {diagnoses[field(s, "status")] ?? "Sem estimativa confiável"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Espera considera apenas a fila observada e as liberações previstas, não o excesso de
        demanda. A maior demanda não altera essa fila instantânea. Mesas adicionais sem tamanho e
        horário definidos não têm espera estimada. Utilização pode superar 100%;{" "}
        {modelVersion === "capacity-v3"
          ? "ocupação física projetada usa os grupos atendidos × permanência ÷ (mesas × 60)"
          : "ocupação física projetada usa demanda × permanência ÷ (mesas × 60)"}
        , limitada explicitamente a 100%. O excedente aparece em grupos/h.
      </p>
      <div>
        <h3 className="font-medium">Liberações previstas · cenário atual</h3>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {list(availability["horizons"]).map((h, i) => (
            <div key={i} className="border-l-2 pl-3">
              <p className="text-sm text-muted-foreground">Em {field(h, "minutes")} min</p>
              <p className="font-display text-xl font-semibold">{field(h, "tables")} mesas</p>
              <p className="text-xs text-muted-foreground">{field(h, "seats")} lugares</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Sem descontar novas chegadas ou reocupação pela fila.{" "}
          {String(availability["tablesWithoutEstimate"] ?? 0)} mesas bloqueadas ou sem liberação
          estimável.
        </p>
      </div>
      <details className="border-t pt-3">
        <summary className="cursor-pointer text-sm font-medium">
          Premissas e limitações do resultado
        </summary>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          {[
            ...list(report["assumptions"]),
            ...list(availability["assumptions"]),
            ...list(report["limitations"]),
          ].map((text, i) => (
            <li key={i}>{typeof text === "string" ? text : ""}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
