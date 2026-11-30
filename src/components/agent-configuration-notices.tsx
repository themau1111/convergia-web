import type { AgentConfigurationIssue } from "@/lib/control-api";

export function AgentConfigurationNotices({ issues = [], instructionSource }: {
  issues?: AgentConfigurationIssue[];
  instructionSource?: "source_prompt" | "profile_fields";
}) {
  if (!issues.length && !instructionSource) return null;
  const blocked = issues.some((issue) => issue.severity === "error");
  return (
    <section className={`preflight-card ${blocked ? "blocked" : "ready"}`} aria-label="Revisión de instrucciones del agente">
      <div>
        <p className="eyebrow">Antes de iniciar llamadas</p>
        <h2>{blocked ? "Corrige las instrucciones del agente" : "Instrucciones que se usarán"}</h2>
        {instructionSource && <p>{instructionSource === "source_prompt"
          ? "Las llamadas usarán el prompt original completo. Los campos extraídos son un resumen."
          : "Las llamadas usarán los campos configurados en este perfil."}</p>}
      </div>
      {issues.length > 0 && <ul>{issues.map((issue) => <li key={issue.code}>{issue.message}</li>)}</ul>}
    </section>
  );
}
