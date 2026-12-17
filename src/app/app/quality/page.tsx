import { TelephonyResult } from "@/components/telephony-result";
import Link from "next/link";

import { getMonitoringCalls, getQualityCalls, getQualityConversation, getSelectedWorkspace } from "@/lib/control-api";
import { redirect } from "next/navigation";
import type { MonitoringCallRecord, QualityCallRecord } from "@/lib/control-api";
import { QualityPoller } from "./quality-poller";
import { RecordingPlayer } from "./recording-player";

const kindLabel = { client: "Cliente", agent: "Agente", system: "Sistema", voicemail: "Buzón" } as const;
const MX_TZ = "America/Mexico_City";
function fmtEventTime(raw: string): string {
  // event.time viene del backend como "YYYY-MM-DD HH:MM:SS" en UTC.
  // Interpretamos el string como UTC y mostramos en hora México.
  const d = new Date(raw.includes("T") ? raw : raw.replace(" ", "T") + "Z");
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: MX_TZ });
}

type MonitoringFilters = {
  call?: string;
  search?: string;
  campaign?: string;
  campaign_id?: string;
  agent?: string;
  date_from?: string;
  date_to?: string;
  telephony_result?: string;
};

/** Entrada unificada para la lista de calidad. */
type QualityListItem = {
  id: string;
  call_uuid: string;
  contact_name: string | null;
  campaign_name: string | null;
  agent_name: string | null;
  round_number: number;
  telephony_result: string | null;
  labels: { id: string; name: string }[];
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  /** true cuando la entrada viene sólo de logs (llamada manual sin registro en BD) */
  is_manual: boolean;
  recording_available: boolean;
};

function fromMonitoring(r: MonitoringCallRecord): QualityListItem {
  return {
    id: r.id,
    call_uuid: r.call_uuid,
    contact_name: r.contact_name,
    campaign_name: r.campaign_name,
    agent_name: r.agent_name,
    round_number: r.round_number,
    telephony_result: r.telephony_result,
    labels: r.labels,
    created_at: r.created_at,
    started_at: r.started_at,
    completed_at: r.completed_at,
    is_manual: false,
    recording_available: r.recording_available ?? false,
  };
}

function fromQualityLog(r: QualityCallRecord): QualityListItem {
  return {
    id: r.uuid,
    call_uuid: r.uuid,
    contact_name: null,
    campaign_name: r.campaign_name ?? null,
    agent_name: r.agent_name ?? null,
    round_number: 1,
    telephony_result: null,
    labels: [],
    created_at: r.updated_at,
    started_at: null,
    completed_at: r.completed_at ?? null,
    is_manual: true,
    recording_available: r.recording_available ?? false,
  };
}

function matchesFilters(
  item: { created_at: string; campaign_name?: string | null; agent_name?: string | null; telephony_result?: string | null },
  filters: MonitoringFilters,
) {
  const date = item.created_at.slice(0, 10);
  const campaign = filters.campaign?.trim().toLowerCase();
  const agent = filters.agent?.trim().toLowerCase();
  const telephonyResult = filters.telephony_result?.trim().toLowerCase();
  return (
    (!campaign || (item.campaign_name ?? "").toLowerCase().includes(campaign)) &&
    (!agent || (item.agent_name ?? "").toLowerCase().includes(agent)) &&
    (!filters.date_from || date >= filters.date_from) &&
    (!filters.date_to || date <= filters.date_to) &&
    (!telephonyResult || (item.telephony_result ?? "").toLowerCase() === telephonyResult)
  );
}

export default async function QualityPage({ searchParams }: { searchParams: Promise<MonitoringFilters> }) {
  if ((await getSelectedWorkspace())?.key === "survey") redirect("/app/surveys");
  const filters = await searchParams;

  const [monitoringCalls, qualitySummaries] = await Promise.all([
    getMonitoringCalls({
      search: filters.search || undefined,
      campaign_id: filters.campaign_id || undefined,
      limit: filters.campaign_id ? 500 : 200,
    }),
    getQualityCalls(200).catch(() => [] as import("@/lib/control-api").QualityCallRecord[]),
  ]);

  // UUIDs ya presentes en monitoring (llamadas de campaña)
  const monitoringUuids = new Set(monitoringCalls.map((r) => r.call_uuid));

  // Llamadas manuales: presentes en quality/calls pero no en monitoring
  const manualCalls = qualitySummaries
    .filter((r) => !monitoringUuids.has(r.uuid))
    .map(fromQualityLog);

  // Fusión ordenada por created_at DESC
  const allCalls: QualityListItem[] = [
    ...monitoringCalls.map(fromMonitoring),
    ...manualCalls,
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const calls = allCalls.filter((item) => matchesFilters(item, filters));

  const callId = filters.call;
  const selected =
    callId && calls.some((item) => item.call_uuid === callId)
      ? await getQualityConversation(callId).catch(() => null)
      : null;

  const selectedMeta = calls.find((item) => item.call_uuid === filters.call);

  const filterQuery = new URLSearchParams();
  for (const key of ["search", "date_from", "date_to", "campaign", "campaign_id", "agent", "telephony_result"] as const) {
    if (filters[key]) filterQuery.set(key, filters[key]!);
  }

  return (
    <main className="members-shell quality-page">
      <QualityPoller />
      <header className="members-header">
        <div>
          <p className="eyebrow">Supervisión</p>
          <h1>Calidad</h1>
          <Link href="/app/quality/improvements">Propuestas de mejora semanales</Link>
          <p className="muted">Monitorea llamadas en tiempo real, revisa etiquetas y conversaciones.</p>
        </div>
        <Link href="/">← Volver al pulso</Link>
      </header>

      <form className="quality-filters">
        <label>
          Buscar contacto
          <input name="search" defaultValue={filters.search} placeholder="Nombre del contacto" />
        </label>
        <label>
          Campaña
          <input name="campaign" defaultValue={filters.campaign} placeholder="Nombre de campaña" />
        </label>
        <label>
          Agente
          <input name="agent" defaultValue={filters.agent} placeholder="Nombre del agente" />
        </label>
        <label>
          Desde
          <input name="date_from" type="date" defaultValue={filters.date_from} />
        </label>
        <label>
          Hasta
          <input name="date_to" type="date" defaultValue={filters.date_to} />
        </label>
        <div className="quality-filter-actions">
          <button className="secondary-action">Aplicar filtros</button>
          <Link href="/app/quality">Limpiar</Link>
        </div>
      </form>

      <section className="quality-layout">
        <aside className="quality-list">
          <div className="quality-list-heading">
            <strong>{calls.length} conversaciones</strong>
            <small>Actualiza cada 15 s</small>
          </div>
          <div className="quality-call-scroll">
            {calls.map((item) => {
              const params = new URLSearchParams(filterQuery);
              params.set("call", item.call_uuid);
              const tz = "America/Mexico_City";
              const dateLabel = item.created_at
                ? new Date(item.created_at).toLocaleDateString("es-MX", { timeZone: tz })
                : "—";
              const timeLabel = item.started_at
                ? new Date(item.started_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", timeZone: tz })
                : new Date(item.created_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", timeZone: tz });
              return (
                <Link
                  className={item.call_uuid === filters.call ? "active" : ""}
                  href={`/app/quality?${params}`}
                  key={item.id}
                >
                  <div className="qcall-top">
                    <strong>{item.contact_name ?? (item.is_manual ? "Sin registro" : "Contacto desconocido")}</strong>
                    <small>{dateLabel} · {timeLabel}</small>
                  </div>
                  <div className="qcall-bottom">
                    <span className="quality-call-meta">
                      {item.is_manual
                        ? <em style={{ fontStyle: "normal", color: "var(--muted)" }}>Llamada manual</em>
                        : [item.campaign_name, item.agent_name].filter(Boolean).join(" · ") || <>&nbsp;</>
                      }
                    </span>
                    {!item.is_manual && (
                      <span style={{ fontSize: 11, color: "var(--muted)", whiteSpace: "nowrap" }}>Ronda {item.round_number}</span>
                    )}
                  </div>
                  {!item.is_manual && <div className="quality-outcome"><small>Resultado telefónico</small><TelephonyResult value={item.telephony_result} /></div>}
                  {item.labels.length > 0 && <div className="quality-label-group"><small>Etiquetas</small><div className="monitoring-labels">{item.labels.map(label => <span className="label-chip" key={label.id}>{label.name}</span>)}</div></div>}
                </Link>
              );
            })}
            {!calls.length && (
              <p className="muted">No encontramos conversaciones con estos filtros.</p>
            )}
          </div>
        </aside>

        <article className="conversation-viewer">
          {selectedMeta ? (
            <>
              <div className="conversation-heading">
                <div>
                  <p className="eyebrow">Conversación</p>
                  <h2>{selectedMeta?.contact_name ?? "Revisión de llamada"}</h2>
                  {selectedMeta?.campaign_name && (
                    <small className="quality-conv-meta">
                      {selectedMeta.campaign_name}
                      {selectedMeta.agent_name ? ` · ${selectedMeta.agent_name}` : ""}
                    </small>
                  )}
                  {!selectedMeta.is_manual && <div className="quality-outcome"><small>Resultado telefónico</small><TelephonyResult value={selectedMeta.telephony_result} /></div>}
                  {selectedMeta.labels.length > 0 && (
                    <div className="quality-label-group"><small>Etiquetas</small><div className="monitoring-labels">
                      {selectedMeta.labels.map((label) => (
                        <span className="label-chip" key={label.id}>{label.name}</span>
                      ))}
                    </div></div>
                  )}
                </div>
                <code title={selectedMeta.call_uuid}>{selectedMeta.call_uuid.slice(0, 8)}</code>
              </div>
              <div className="conversation-events">
                {selected?.events.map((event, index) => (
                  <div className={`conversation-event ${event.kind}`} key={`${event.time}-${index}`}>
                    <small>{kindLabel[event.kind]} · {event.time ? fmtEventTime(event.time) : "sin marca"}</small>
                    <p>{event.text}</p>
                  </div>
                ))}
                {selectedMeta.recording_available ? (
                  <RecordingPlayer key={selectedMeta.call_uuid} callUuid={selectedMeta.call_uuid} finishedAt={selectedMeta.completed_at ?? selected?.completed_at ?? null} />
                ) : (
                  <p className="muted">La grabación aún no está disponible para reproducir o descargar.</p>
                )}
                {!selected?.events.length && (
                  <p className="muted">No hay conversación disponible para esta llamada. Puedes consultar su resultado telefónico y las etiquetas registradas.</p>
                )}
              </div>
              {selected?.truncated && (
                <p className="security-note">La conversación fue recortada para mantener una lectura segura.</p>
              )}
            </>
          ) : (
            <div className="conversation-placeholder">
              <p className="eyebrow">Lectura bajo demanda</p>
              <h2>Selecciona una conversación</h2>
              <p className="muted">El listado y esta conversación tienen scroll independiente para conservar el contexto.</p>
            </div>
          )}
        </article>
      </section>
    </main>
  );
}
