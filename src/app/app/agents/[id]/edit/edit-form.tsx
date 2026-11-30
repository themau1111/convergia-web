"use client";

import { AgentConfigurationNotices } from "@/components/agent-configuration-notices";
import { VariablesEditor } from "../../variables-editor";
import { detectedVariables } from "@/lib/agent-variables";
import type { AgentVariable } from "@/lib/control-api";

import styles from "../../agent-forms.module.css";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { saveAgentEdit, type AgentEditState } from "./actions";
import { mergeImportedLabels, type PendingLabel } from "@/lib/agent-prompt-import";
import { LabelsPicker } from "../../new/labels-picker";
import type { AgentLabelRecord, AgentProfileRecord } from "@/lib/control-api";
import { PaymentOptionsForm } from "../../payment-options-form";
import { PromptImportDialog, type ImportedAgentFields } from "../../prompt-import-dialog";

const SCRIPT_VARS = "{{nombre_cliente}}, {{saldo_pendiente}}, {{dia_pago}}, {{articulo}}, {{pagos_atrasados}}, {{modalidad}}, {{cuota_semanal}}, {{campaign_name}}, {{company_name}}, {{agent_name}}";

const EMPTY_LABELS: AgentLabelRecord[] = [];

export function EditAgentForm({ agent, existingLabels = EMPTY_LABELS, library = EMPTY_LABELS }: {
  agent: AgentProfileRecord; existingLabels?: AgentLabelRecord[]; library?: AgentLabelRecord[];
}) {
  const boundAction = saveAgentEdit.bind(null, agent.id);
  const [state, formAction, pending] = useActionState<AgentEditState, FormData>(boundAction, {});
  const router = useRouter();
  const [pendingLabels, setPendingLabels] = useState<PendingLabel[]>([]);

  const [agentName, setAgentName] = useState(agent.agent_name);
  const [companyName, setCompanyName] = useState(agent.company_name);
  const [variables, setVariables] = useState<AgentVariable[]>(agent.agent_variables ?? []);
  const [objective, setObjective] = useState(agent.objective ?? "");
  const [personality, setPersonality] = useState(agent.personality);
  const [script, setScript] = useState(agent.script ?? "");
  const [flowScenarios, setFlowScenarios] = useState(agent.flow_scenarios ?? "");
  const [additionalInstructions, setAdditionalInstructions] = useState(agent.additional_instructions ?? "");
  const [sourcePrompt, setSourcePrompt] = useState(agent.source_prompt ?? "");

  useEffect(() => {
    if (state.ok) {
      toast.success("Cambios guardados", { description: state.ok });
      router.push(`/app/agents/${state.savedId ?? agent.id}`);
    } else if (state.error) {
      toast.error("Error al guardar", { description: state.error });
    }
  }, [state, agent.id, router]);

  function handleImport(fields: ImportedAgentFields) {
    setVariables(prev => detectedVariables([fields.script, fields.flow_scenarios, fields.additional_instructions, fields.objective, fields.personality].join("\n"), prev));
    setPendingLabels((prev) => {
      const names = new Set(existingLabels.map((label) => label.name.trim().toLocaleLowerCase("es")));
      return mergeImportedLabels(prev, fields.suggested_labels.filter((label) => !names.has(label.name.trim().toLocaleLowerCase("es"))));
    });
    if (fields.agent_name) setAgentName(fields.agent_name);
    if (fields.company_name) setCompanyName(fields.company_name);
    if (fields.objective) setObjective(fields.objective);
    if (fields.personality) setPersonality(fields.personality);
    if (fields.script) setScript(fields.script);
    if (fields.flow_scenarios) setFlowScenarios(fields.flow_scenarios);
    if (fields.additional_instructions) setAdditionalInstructions(fields.additional_instructions);
  }

  return (
    <form action={formAction} className={`campaign-edit-form ${styles.form}`}>
      <AgentConfigurationNotices issues={agent.configuration_issues} instructionSource={agent.instruction_source} />
      {sourcePrompt && <p className="muted">Para cambiar las reglas de las llamadas, edita y vuelve a importar el prompt original. Los campos extraídos se conservan como resumen.</p>}

      <section className="edit-section">
        <div className={styles.sectionHeading}>
          <p className="eyebrow">Identidad del agente</p>
          <PromptImportDialog onImport={handleImport} initialPrompt={sourcePrompt} onPromptUsed={setSourcePrompt} />
        </div>
        <div className="form-grid">
          <label>
            Nombre del agente
            <input name="agent_name" required value={agentName} onChange={(e) => setAgentName(e.target.value)} maxLength={120} />
          </label>
          <label>
            Empresa presentada
            <input name="company_name" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} maxLength={120} />
          </label>
          <label>
            Objetivo
            <input name="objective" maxLength={500} value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Gestión de cobranza y acuerdos de pago" />
          </label>
          <label>
            Definición del agente
            <select name="agent_definition_key" defaultValue={agent.agent_definition_key ?? "generativo"}>
              <option value="generativo">Agente personalizado — tu prompt manda</option>
              <option value="rac">RAC — Mueblería RAC (cobranza arrendamiento)</option>
              <option value="collections">Cobranza estándar (legado)</option>
              <option value="survey">Encuestas</option>
            </select>
          </label>
          <label className="wide-field">
            Personalidad y estilo
            <textarea name="personality" required value={personality} onChange={(e) => setPersonality(e.target.value)} maxLength={1000} rows={3} />
          </label>
        </div>
      </section>

      <section className="edit-section">
        <p className="eyebrow">Script de conversación</p>
        <p className="muted" style={{ marginBottom: 12, fontSize: 12 }}>
          Variables disponibles: <code className={styles.variables}>{SCRIPT_VARS}</code>
        </p>
        <div className="form-grid">
          <label className="wide-field">
            Script principal
            <textarea name="script" maxLength={4000} value={script} onChange={(e) => setScript(e.target.value)} rows={8} style={{ minHeight: 180 }} />
          </label>
          <label className="wide-field">
            Escenarios de flujo
            <textarea name="flow_scenarios" maxLength={4000} value={flowScenarios} onChange={(e) => setFlowScenarios(e.target.value)} rows={6} style={{ minHeight: 140 }} />
          </label>
          <label className="wide-field">
            Instrucciones adicionales <span style={{ fontWeight: 400, color: "var(--muted)", fontSize: 11 }}>(opcional)</span>
            <textarea
              name="additional_instructions" maxLength={8000}
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              rows={4}
              placeholder="Contexto de negocio, variables, límites, reglas de pago u otras instrucciones complementarias…"
              style={{ minHeight: 100 }}
            />
          </label>
        </div>
      </section>

      <section className="edit-section">
        <p className="eyebrow">Etiquetas propuestas para agregar</p>
        <p className="muted">Revisa las sugerencias importadas. Se guardan junto con esta versión; las etiquetas existentes se conservan.</p>
        <LabelsPicker library={library} pending={pendingLabels} onChange={setPendingLabels} />
      </section>
      <PaymentOptionsForm paymentOptions={agent.payment_options} />

      <VariablesEditor variables={variables} onChange={setVariables} prompt={[script, flowScenarios, additionalInstructions, objective, personality].join("\n")} />

      <input type="hidden" name="source_prompt" value={sourcePrompt} />
      {state.error && <p className="form-error" role="alert">{state.error}</p>}

      <div className="edit-actions">
        <button
          type="button"
          className="secondary-action"
          onClick={() => router.push(`/app/agents/${agent.id}`)}
        >
          Cancelar
        </button>
        <button type="submit" className="primary-action" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
