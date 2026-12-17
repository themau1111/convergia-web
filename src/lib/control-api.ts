import "server-only";

import { cookies } from "next/headers";
import { auth } from "@/auth";

export class ControlApiError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = "ControlApiError";
  }
}

export type CampaignRecord = {
  created_at: string;
  id: string;
  name: string;
  objective: string | null;
  campaign_type: "collections" | "survey";
  status: "draft" | "scheduled" | "running" | "paused" | "completed" | "cancelled" | "failed";
};
export type SurveyAggregateRecord = {
  question_key: string;
  total: number;
  buckets: { answer: Record<string, unknown>; count: number }[];
};
export type SurveyQuestion = {
  id?: string; questionnaire_version_id?: string; question_key: string; position: number;
  prompt: string; response_kind: "yes_no" | "single_choice" | "multi_text" | "free_text" | "age_or_range";
  options: string[]; rotate_options: boolean; required: boolean;
};
export type SurveyQuestionnaireRecord = {
  id: string; organization_id: string; questionnaire_key: string; version: number; name: string;
  introduction_text: string; closing_text: string; status: "draft" | "published" | "retired";
  questions: SurveyQuestion[]; created_at: string;
};
export type CampaignDetail = CampaignRecord & {
  organization_id: string;
  portfolio: (PortfolioRecord & { organization_id: string; last_validated_at?: string | null }) | null;
  agent_profile: AgentProfileRecord & { organization_id: string };
  schedule: {
    timezone: string; start_at: string; end_at: string;
    retry_minutes: number; max_attempts_per_recipient: number;
  };
  dialer: DialerConfig;
  notes?: string | null;
  created_at: string;
  completed_at?: string | null;
  completion_reason?: string | null;
};
export type CampaignPreflight = {
  ready: boolean; data_source_ready: boolean; adapter_available: boolean;
  healthcheck_ok: boolean; eligible_recipients: number; count_truncated: boolean;
  invalid_recipients: number;
  issues: string[];
  adapter_type?: string | null;
  debug_error?: string | null;
};
export type CampaignExecutionRecord = {
  id: string; campaign_id: string; status: "pending" | "running" | "completed" | "cancelled" | "failed";
  created_at: string; started_at?: string | null; completed_at?: string | null;
  completion_reason?: string | null;
};
export type CampaignCallAttemptRecord = {
  id: string; execution_id: string; campaign_id: string; call_uuid: string;
  attempt_number: number; round_number?: number | null;
  telephony_result: string | null;
  technical_status: "prepared" | "originating" | "connected" | "completed" | "no_answer" | "failed" | "cancelled";
  error_code?: string | null; created_at: string; started_at?: string | null; completed_at?: string | null;
};
export type AuditEventRecord = {
  id: string; actor_subject: string; actor_display_name?: string | null; action: string; entity_type: string;
  entity_id: string; metadata: Record<string, unknown>; created_at: string;
};
export type QualityCallRecord = {
  uuid: string; updated_at: string; updated_local: string; size_bytes: number; completed_at?: string | null;
  campaign_name?: string | null; agent_name?: string | null;
  recording_available?: boolean;
};
export type QualityRecording = { url: string; expires_in: number };
export type ConversationEvent = {
  time: string; kind: "client" | "agent" | "system" | "voicemail"; text: string;
};
export type QualityConversation = {
  uuid: string; truncated: boolean; events: ConversationEvent[]; completed_at?: string | null;
};

export type MemberRole = "owner" | "admin" | "operator" | "analyst" | "viewer";
export type CurrentMembership = { subject: string; organization_id: string; organization_name: string; role: MemberRole };
export type Workspace = CurrentMembership & { key: "collections" | "survey"; label: string };
export type MemberRecord = {
  id: string;
  email?: string | null;
  display_name?: string | null;
  role: MemberRole;
  status: "active" | "pending";
  created_at: string;
};
export type MemberInvitationRecord = MemberRecord & {
  delivery_status: "sent" | "not_configured" | "failed";
};
export type DataSourceRecord = {
  id: string; name: string; adapter_type: "local_poc" | "mysql" | "postgresql" | "http_api";
  status: "unverified" | "ready" | "error" | "disabled";
};
export type DataSourceVerification = {
  data_source_id: string;
  adapter_type: DataSourceRecord["adapter_type"];
  status: "ready" | "requires_connection" | "error";
  adapter_available: boolean;
  healthcheck_ok: boolean;
  mapping_configured: boolean;
  portfolios_found: number;
  eligible_recipients?: number | null;
  checked_at: string;
  message: string;
};
export type SqlDataSourceMapping = {
  schema_name?: string | null; table_name: string;
  portfolio_column?: string | null; default_portfolio_key?: string | null;
  active_column?: string | null; active_value?: string | number | boolean | null;
  columns: {
    external_client_id: string; phone: string; external_account_id?: string | null;
    customer_name?: string | null; address?: string | null; balance_due?: string | null;
    reference_date?: string | null; payment_day?: string | null; product?: string | null;
    overdue_payments?: string | null; payment_frequency?: string | null;
    installment_amount?: string | null;
  };
};
export type SqlDataSourcePlan = {
  statement_type: "SELECT";
  values_bound: true;
  qualified_table: string;
  projected_fields: string[];
  portfolio_mode: "column" | "fixed";
  active_filter: boolean;
};
export type PortfolioRecord = {
  id: string; data_source_id: string; external_key: string; name: string;
  adapter_type?: string;
  estimated_recipients?: number | null;
};
export type LocalClientRecord = {
  id: number; position: number; activo: 1;
  nombre_cliente: string; telefono: string;
  dia_pago?: string | null; saldo_pendiente: number;
  articulo?: string | null; pagos_atrasados: number;
  modalidad?: string | null; cuota_semanal: number;
};
export type TestAgentOptions = {
  agent_name: string; company_name: string; personality: string; voice_id?: string | null;
};
export type LocalPortfolioAgentConfig = TestAgentOptions & { updated_at?: string | null };
export type PaymentOptions = {
  payment_methods: string[];
  partial_payment: { enabled: boolean; minimum_amount?: number };
  deferral: { enabled: boolean; max_days?: number };
  installments: {
    enabled: boolean;
    max_installments?: number;
    frequency?: "weekly" | "biweekly" | "monthly";
  };
  max_negotiation_attempts: number;
};
export type AgentVariable = {
  name: string;
  type: "text" | "number" | "currency" | "date";
  required: boolean;
  description: string;
};
export type AgentConfigurationIssue = {
  code: string; severity: "error" | "warning" | "info"; message: string; field: string;
};
export type AgentProfileRecord = {
  id: string; organization_id: string; profile_key: string; agent_definition_key: "generativo" | "collections" | "rac" | "survey"; version: number;
  agent_name: string; company_name: string; personality: string;
  script: string; flow_scenarios: string; objective: string; additional_instructions: string;
  source_prompt?: string;
  configuration_issues?: AgentConfigurationIssue[];
  instruction_source?: "source_prompt" | "profile_fields";
  payment_options: PaymentOptions;
  voice_id: string | null; created_at: string;
  agent_variables?: AgentVariable[];
};
export type AgentLabelRecord = {
  id: string; organization_id: string; profile_key: string;
  name: string; criteria: string; position: number; created_at: string;
};
export type ContactUploadResult = {
  inserted: number; updated?: number; unchanged?: number; skipped: number; errors: { row: number; reason: string }[];
};
export type TelephonyResultOption = { value: string; label: string };
export type MonitoringCallRecord = {
  id: string; call_uuid: string; campaign_id: string;
  campaign_name: string | null; agent_name: string | null;
  contact_name: string | null; attempt_number: number; round_number: number;
  technical_status: string; telephony_result: string | null;
  labels: { id: string; name: string }[];
  created_at: string; started_at: string | null; completed_at: string | null;
  recording_available?: boolean;
};
export type DialerConfig = {
  rounds: number; cooldown_minutes: number;
  telephony_filter: string[]; label_filter: string[];
};
export type CampaignCreatePayload = {
  name: string;
  objective?: "payment_reminder" | "agreement_follow_up";
  campaign_type?: "collections" | "survey";
  portfolio_id?: string;
  column_mapping?: Record<string, string>;
  agent_profile_version_id: string;
  schedule: {
    timezone: string; start_at: string; end_at: string;
    retry_minutes?: number; max_attempts_per_recipient?: number;
  };
  notes: string;
  dialer?: DialerConfig;
  draft?: boolean;
};

const WORKSPACE_COOKIE = "convergia_workspace";

function workspaceUrl(key: "collections" | "survey") {
  const value = key === "survey" ? process.env.SURVEY_CONTROL_API_URL : process.env.CONTROL_API_URL;
  return value?.replace(/\/$/, "") || null;
}

async function selectedWorkspace(): Promise<"collections" | "survey"> {
  const selected = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  return selected === "survey" && workspaceUrl("survey") ? "survey" : "collections";
}

async function controlApi<T>(path: string, init?: RequestInit, workspace?: "collections" | "survey"): Promise<T> {
  const targetWorkspace = workspace ?? await selectedWorkspace();
  const session = await auth();
  if (!session?.accessToken) throw new ControlApiError("missing_session");
  if (session.accessTokenExpiresAt && session.accessTokenExpiresAt * 1000 <= Date.now()) {
    throw new ControlApiError("expired_session");
  }
  const baseUrl = workspaceUrl(targetWorkspace);
  if (!baseUrl) throw new ControlApiError("missing_control_api_url");
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${session.accessToken}`,
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    // Do not log the request, token or raw transport error. Never retry writes.
    console.warn(JSON.stringify({ event: "control_api_failure", code: "unavailable" }));
    throw new ControlApiError("control_api_unavailable");
  }
  if (!response.ok) {
    console.warn(JSON.stringify({ event: "control_api_failure", status: response.status }));
    throw new ControlApiError(`control_api_${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function getAvailableWorkspaces(): Promise<Workspace[]> {
  const candidates: Array<["collections" | "survey", string]> = [["collections", "Cobranza"], ["survey", "Encuesta Nuevo León 2027"]];
  const results = await Promise.all(candidates.map(async ([key, label]) => {
    if (!workspaceUrl(key)) return null;
    try { return { ...(await controlApi<CurrentMembership>("/v1/me", undefined, key)), key, label }; }
    catch { return null; }
  }));
  return results.filter((workspace): workspace is Workspace => workspace !== null);
}

export async function getSelectedWorkspace(): Promise<Workspace | null> {
  const selected = await selectedWorkspace();
  const workspaces = await getAvailableWorkspaces();
  return workspaces.find((workspace) => workspace.key === selected) ?? workspaces[0] ?? null;
}

export { WORKSPACE_COOKIE };

export function controlApiFailureCode(error: unknown): string | null {
  return error instanceof ControlApiError ? error.code : null;
}

export async function getCampaigns(): Promise<CampaignRecord[]> {
  return controlApi<CampaignRecord[]>("/v1/campaigns");
}

export async function getSurveyQuestionnaires(): Promise<SurveyQuestionnaireRecord[]> {
  return controlApi<SurveyQuestionnaireRecord[]>("/v1/survey-questionnaires");
}

export async function createSurveyQuestionnaire(payload: {
  questionnaire_key: string; name: string; introduction_text: string; closing_text: string;
  questions: Omit<SurveyQuestion, "id" | "questionnaire_version_id">[];
}): Promise<SurveyQuestionnaireRecord> {
  return controlApi<SurveyQuestionnaireRecord>("/v1/survey-questionnaires", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
}

export async function setSurveyQuestionnaireStatus(
  id: string, status: "published" | "retired",
): Promise<SurveyQuestionnaireRecord> {
  return controlApi<SurveyQuestionnaireRecord>(`/v1/survey-questionnaires/${encodeURIComponent(id)}/status`, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
  });
}

export async function configureSurveyCampaign(id: string, payload: {
  questionnaire_version_id: string; rotation_seed: string; methodology?: Record<string, unknown>;
}): Promise<void> {
  return controlApi<void>(`/v1/campaigns/${encodeURIComponent(id)}/survey`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, methodology: payload.methodology ?? {} }),
  });
}

export async function startSurveyManualTestCall(payload: { campaign_id: string; telefono: string }): Promise<{ call_uuid: string; status: "originating"; campaign_id: string }> {
  return controlApi("/v1/survey/test-calls/manual", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, confirmed: true }),
  });
}

export async function startSurveyRegisteredTestCall(payload: { campaign_id: string; external_client_id: string }): Promise<{ call_uuid: string; status: "originating"; campaign_id: string }> {
  return controlApi(`/v1/survey/campaigns/${encodeURIComponent(payload.campaign_id)}/test-calls/registered`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ external_client_id: payload.external_client_id, confirmed: true }),
  });
}

export async function getQualityCalls(limit = 200): Promise<QualityCallRecord[]> {
  return controlApi<QualityCallRecord[]>(`/v1/quality/calls?limit=${limit}`);
}

export async function getSurveyVoiceConfig(): Promise<{ policy_id?: string; voice_id?: string; model_id?: string; enforced?: boolean } | null> {
  try { return await controlApi<{ policy_id?: string; voice_id?: string; model_id?: string; enforced?: boolean }>("/v1/configuration/collections-voice", undefined, "survey"); }
  catch { return null; }
}

export async function getQualityConversation(callUuid: string): Promise<QualityConversation> {
  return controlApi<QualityConversation>(`/v1/quality/calls/${encodeURIComponent(callUuid)}`);
}

export async function getRecordingUrl(callUuid: string, download = false): Promise<QualityRecording> {
  return controlApi<QualityRecording>(`/v1/quality/calls/${encodeURIComponent(callUuid)}/recording${download ? "?download=true" : ""}`);
}

export async function getCampaign(id: string): Promise<CampaignDetail> {
  return controlApi<CampaignDetail>(`/v1/campaigns/${encodeURIComponent(id)}`);
}

export async function getSurveyResults(id: string): Promise<SurveyAggregateRecord[]> {
  return controlApi<SurveyAggregateRecord[]>(
    `/v1/campaigns/${encodeURIComponent(id)}/survey/results`,
  );
}

export async function getCampaignPreflight(id: string): Promise<CampaignPreflight> {
  return controlApi<CampaignPreflight>(`/v1/campaigns/${encodeURIComponent(id)}/preflight`);
}

export async function getCampaignExecutions(id: string): Promise<CampaignExecutionRecord[]> {
  return controlApi<CampaignExecutionRecord[]>(`/v1/campaigns/${encodeURIComponent(id)}/executions`);
}

export async function getCampaignAttempts(id: string): Promise<CampaignCallAttemptRecord[]> {
  return controlApi<CampaignCallAttemptRecord[]>(`/v1/campaigns/${encodeURIComponent(id)}/attempts`);
}

export async function getCampaignAuditEvents(id: string): Promise<AuditEventRecord[]> {
  return controlApi<AuditEventRecord[]>(`/v1/campaigns/${encodeURIComponent(id)}/audit-events`);
}

export async function getAuditEvents(): Promise<AuditEventRecord[]> {
  return controlApi<AuditEventRecord[]>("/v1/audit-events");
}

export async function changeCampaignStatus(
  id: string,
  status: "scheduled" | "running" | "paused" | "cancelled",
  reason?: string,
): Promise<CampaignRecord> {
  return controlApi<CampaignRecord>(`/v1/campaigns/${encodeURIComponent(id)}/status`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, reason: reason || null }),
  });
}

export async function getCurrentMembership(): Promise<CurrentMembership> {
  return controlApi<CurrentMembership>("/v1/me");
}

export async function getMembers(): Promise<MemberRecord[]> {
  return controlApi<MemberRecord[]>("/v1/members");
}

export async function getDataSources(): Promise<DataSourceRecord[]> {
  return controlApi<DataSourceRecord[]>("/v1/data-sources");
}

export async function getDataSourceVerification(id: string): Promise<DataSourceVerification> {
  return controlApi<DataSourceVerification>(
    `/v1/data-sources/${encodeURIComponent(id)}/verification`,
  );
}

export async function createDataSource(
  name: string,
  adapterType: DataSourceRecord["adapter_type"],
): Promise<DataSourceRecord> {
  return controlApi<DataSourceRecord>("/v1/data-sources", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, adapter_type: adapterType }),
  });
}

export async function syncLocalPocPortfolios(id: string): Promise<PortfolioRecord[]> {
  return controlApi<PortfolioRecord[]>(
    `/v1/data-sources/${encodeURIComponent(id)}/sync-local-portfolios`,
    { method: "POST" },
  );
}

export async function createLocalPocPortfolio(
  id: string, payload: { name: string; key?: string; description?: string },
): Promise<PortfolioRecord> {
  return controlApi<PortfolioRecord>(`/v1/data-sources/${encodeURIComponent(id)}/local-portfolios`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
}

export async function getLocalPocClients(id: string): Promise<LocalClientRecord[]> {
  return controlApi<LocalClientRecord[]>(`/v1/portfolios/${encodeURIComponent(id)}/local-clients`);
}

export async function getLocalPortfolioAgentConfig(id: string): Promise<LocalPortfolioAgentConfig> {
  return controlApi<LocalPortfolioAgentConfig>(
    `/v1/portfolios/${encodeURIComponent(id)}/test-agent`,
  );
}

export async function updateLocalPortfolioAgentConfig(
  id: string, payload: TestAgentOptions,
): Promise<LocalPortfolioAgentConfig> {
  return controlApi<LocalPortfolioAgentConfig>(
    `/v1/portfolios/${encodeURIComponent(id)}/test-agent`,
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
  );
}

export async function createLocalPocClient(
  id: string,
  payload: Omit<LocalClientRecord, "id" | "position" | "activo">,
): Promise<LocalClientRecord> {
  return controlApi<LocalClientRecord>(`/v1/portfolios/${encodeURIComponent(id)}/local-clients`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
}

export async function updateLocalPocClient(
  portfolioId: string, clientId: number,
  payload: Omit<LocalClientRecord, "id" | "position" | "activo">,
): Promise<LocalClientRecord> {
  return controlApi<LocalClientRecord>(
    `/v1/portfolios/${encodeURIComponent(portfolioId)}/local-clients/${clientId}`,
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
  );
}

export async function deactivateLocalPocClient(
  portfolioId: string, clientId: number,
): Promise<void> {
  return controlApi<void>(
    `/v1/portfolios/${encodeURIComponent(portfolioId)}/local-clients/${clientId}/deactivate`,
    { method: "POST" },
  );
}

export async function startLocalPocTestCall(
  portfolioId: string, clientId: number,
): Promise<{ call_uuid: string; status: "originating"; client_id: number; portfolio_id: string }> {
  return controlApi(
    `/v1/portfolios/${encodeURIComponent(portfolioId)}/local-clients/${clientId}/test-call`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmed: true }) },
  );
}

export async function startManualTestCall(payload: {
  agent_profile_version_id?: string; dias_atraso?: number;
  nombre_cliente: string; telefono: string; dia_pago?: string; saldo_pendiente?: number;
  articulo?: string; pagos_atrasados?: number; modalidad?: string; cuota_semanal?: number;
  agent: TestAgentOptions;
}): Promise<{ call_uuid: string; status: "originating" }> {
  return controlApi("/v1/test-calls/manual", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, confirmed: true }),
  });
}

export async function startPortfolioTestCalls(
  portfolioId: string, confirmationName: string,
): Promise<{ batch_id: string; portfolio_id: string; status: "queued"; queued: number }> {
  return controlApi(`/v1/portfolios/${encodeURIComponent(portfolioId)}/test-calls`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirmed: true, confirmation_name: confirmationName }),
  });
}

export async function getSqlDataSourceMapping(id: string): Promise<SqlDataSourceMapping> {
  return controlApi<SqlDataSourceMapping>(`/v1/data-sources/${encodeURIComponent(id)}/mapping`);
}

export async function updateSqlDataSourceMapping(
  id: string, mapping: SqlDataSourceMapping,
): Promise<SqlDataSourceMapping> {
  return controlApi<SqlDataSourceMapping>(`/v1/data-sources/${encodeURIComponent(id)}/mapping`, {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(mapping),
  });
}

export async function getSqlDataSourcePlan(id: string): Promise<SqlDataSourcePlan> {
  return controlApi<SqlDataSourcePlan>(`/v1/data-sources/${encodeURIComponent(id)}/mapping-plan`);
}

export async function getPortfolios(): Promise<PortfolioRecord[]> {
  return controlApi<PortfolioRecord[]>("/v1/portfolios");
}

export async function createPortfolio(payload: {
  data_source_id: string; external_key: string; name: string; estimated_recipients?: number;
}): Promise<PortfolioRecord> {
  return controlApi<PortfolioRecord>("/v1/portfolios", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
}

export async function getAgentProfiles(): Promise<AgentProfileRecord[]> {
  return controlApi<AgentProfileRecord[]>("/v1/agent-profiles");
}

export async function createAgentProfile(payload: {
  profile_key: string; agent_name: string; company_name: string;
  personality: string; voice_id?: string | null;
  agent_variables?: AgentVariable[];
  labels?: { name: string; criteria: string }[];
  script?: string; flow_scenarios?: string; objective?: string; additional_instructions?: string;
  source_prompt?: string;
  payment_options?: PaymentOptions;
  agent_definition_key?: "generativo" | "collections" | "rac" | "survey";
}): Promise<AgentProfileRecord> {
  return controlApi<AgentProfileRecord>("/v1/agent-profiles", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
}

export async function getAgentProfile(id: string): Promise<AgentProfileRecord> {
  return controlApi<AgentProfileRecord>(`/v1/agent-profiles/${encodeURIComponent(id)}`);
}

export async function updateAgentProfile(
  id: string,
  payload: {
    agent_name?: string; company_name?: string; personality?: string;
    agent_variables?: AgentVariable[];
    labels?: { name: string; criteria: string }[];
    voice_id?: string | null; agent_definition_key?: "generativo" | "collections" | "rac" | "survey";
    script?: string; flow_scenarios?: string;
    objective?: string; additional_instructions?: string; source_prompt?: string; profile_key?: string; payment_options?: PaymentOptions;
  },
): Promise<AgentProfileRecord> {
  return controlApi<AgentProfileRecord>(`/v1/agent-profiles/${encodeURIComponent(id)}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
}

export async function listAgentLabels(versionId: string): Promise<AgentLabelRecord[]> {
  return controlApi<AgentLabelRecord[]>(`/v1/agent-profiles/${encodeURIComponent(versionId)}/labels`);
}

export async function getAllAgentLabels(): Promise<AgentLabelRecord[]> {
  return controlApi<AgentLabelRecord[]>("/v1/agent-labels");
}

// ── Carteras CSV ─────────────────────────────────────────────────────────────

export type CsvPortfolioRecord = {
  id: string;
  name: string;
  contact_count: number;
  created_at: string;
};

export type CsvContactRecord = {
  id: string;
  position: number;
  telefono: string;
  nombre: string;
  variable_1: string | null;
  variable_2: string | null;
  variable_3: string | null;
  variable_4: string | null;
  variable_5: string | null;
  created_at: string;
};

export async function getCsvPortfolios(): Promise<CsvPortfolioRecord[]> {
  return controlApi<CsvPortfolioRecord[]>("/v1/csv-portfolios");
}

export async function getCsvPortfolio(id: string): Promise<CsvPortfolioRecord> {
  return controlApi<CsvPortfolioRecord>(`/v1/csv-portfolios/${encodeURIComponent(id)}`);
}

export async function createCsvPortfolio(name: string): Promise<CsvPortfolioRecord> {
  return controlApi<CsvPortfolioRecord>("/v1/csv-portfolios", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

export async function getCsvContacts(portfolioId: string): Promise<CsvContactRecord[]> {
  return controlApi<CsvContactRecord[]>(`/v1/csv-portfolios/${encodeURIComponent(portfolioId)}/contacts`);
}

export async function createAgentLabel(
  versionId: string,
  payload: { name: string; criteria: string; position?: number },
): Promise<AgentLabelRecord> {
  return controlApi<AgentLabelRecord>(`/v1/agent-profiles/${encodeURIComponent(versionId)}/labels`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
}

export async function updateAgentLabel(
  versionId: string, labelId: string,
  payload: { name?: string; criteria?: string; position?: number },
): Promise<AgentLabelRecord> {
  return controlApi<AgentLabelRecord>(
    `/v1/agent-profiles/${encodeURIComponent(versionId)}/labels/${encodeURIComponent(labelId)}`,
    { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
  );
}

export async function deleteAgentLabel(versionId: string, labelId: string): Promise<void> {
  return controlApi<void>(
    `/v1/agent-profiles/${encodeURIComponent(versionId)}/labels/${encodeURIComponent(labelId)}`,
    { method: "DELETE" },
  );
}

export async function deleteAgentProfile(versionId: string): Promise<void> {
  return controlApi<void>(
    `/v1/agent-profiles/${encodeURIComponent(versionId)}`,
    { method: "DELETE" },
  );
}

export async function getTelephonyResults(): Promise<TelephonyResultOption[]> {
  return controlApi<TelephonyResultOption[]>("/v1/telephony-results");
}

export async function getMonitoringCalls(params?: {
  campaign_id?: string; search?: string; limit?: number;
}): Promise<MonitoringCallRecord[]> {
  const qs = new URLSearchParams();
  if (params?.campaign_id) qs.set("campaign_id", params.campaign_id);
  if (params?.search) qs.set("search", params.search);
  if (params?.limit) qs.set("limit", String(params.limit));
  const query = qs.toString();
  return controlApi<MonitoringCallRecord[]>(`/v1/monitoring/calls${query ? `?${query}` : ""}`);
}

export async function updateCampaign(
  id: string,
  payload: { name?: string; notes?: string; schedule?: CampaignCreatePayload["schedule"] },
): Promise<CampaignRecord> {
  return controlApi<CampaignRecord>(`/v1/campaigns/${encodeURIComponent(id)}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function createCampaign(payload: CampaignCreatePayload): Promise<CampaignRecord> {
  return controlApi<CampaignRecord>("/v1/campaigns", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
}

export async function inviteMember(email: string, role: MemberRole): Promise<MemberInvitationRecord> {
  return controlApi<MemberInvitationRecord>("/v1/member-invitations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, role }),
  });
}

export async function changeMemberRole(id: string, role: MemberRole): Promise<MemberRecord> {
  return controlApi<MemberRecord>(`/v1/members/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
}

export async function revokeMember(id: string): Promise<void> {
  return controlApi<void>(`/v1/members/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function revokeInvitation(id: string): Promise<void> {
  return controlApi<void>(`/v1/member-invitations/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function resendInvitation(id: string): Promise<{ delivery_status: "sent" | "not_configured" | "failed" }> {
  return controlApi(`/v1/member-invitations/${encodeURIComponent(id)}/resend`, { method: "POST" });
}

export async function preAcceptInvitation(id: string): Promise<void> {
  return controlApi<void>(`/v1/member-invitations/${encodeURIComponent(id)}/pre-accept`, { method: "POST" });
}

export type FailureDiagnostics = {
  unresolved_attempts: number; total_failed: number; with_ami_reason: number; with_hangup_cause: number;
  with_sip_status: number; without_codes: number;
  buckets: { ami_reason: number | null; hangup_cause: number | null; sip_status: number | null;
    error_code: string; description: string; count: number }[];
};
export type CampaignResults = {
  total_attempts: number; finished_attempts: number; without_labels: number;
  telephony: { result: string; count: number }[];
  failure_diagnostics?: FailureDiagnostics | null;
  labels: { id: string; name: string; criteria: string; count: number }[];
};
export async function getCampaignResults(id: string): Promise<CampaignResults> {
  return controlApi<CampaignResults>(`/v1/campaigns/${encodeURIComponent(id)}/results`);
}


export type QualityImprovementProposal = {
  id: string; call_uuid: string; criterion: string; candidate_hash: string;
  status: "pending" | "approved" | "rejected" | "changes_requested";
  created_at: string; decided_at: string | null; decided_by: string | null;
  payload: { title: string; recommendation: string; limitations: string; evaluation_mode: string;
    metrics: Record<string, number | null>; evidence_ids: number[];
    telephony?: { ami_reason: number | null; hangup_cause: number | null; sip_status: number | null; error_code: string } | null };
};
export type QualityImprovementInbox = {
  schedule: "weekly"; timezone: string; pending_proposals: number; total_proposals: number;
  counts: Record<string, number>;
  runs: { id: string; started_at: string; completed_at: string | null; status: string;
    counters: Record<string, number> }[];
  proposals: QualityImprovementProposal[];
};
export function getQualityImprovements(page = 1) {
  return controlApi<QualityImprovementInbox>(`/v1/quality/improvements?page=${page}`);
}
export function decideQualityImprovement(id: string, candidateHash: string, decision: "approved" | "rejected" | "changes_requested") {
  return controlApi<void>(`/v1/quality/improvements/${encodeURIComponent(id)}/decision`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ candidate_hash: candidateHash, decision }),
  });
}

export type CollectionsVoicePolicy = {
  policy_id: string;
  enforced: boolean;
  voice_name: string;
  voice_id: string;
  model_id: string;
  speed: number;
};

export async function getCollectionsVoicePolicy(): Promise<CollectionsVoicePolicy> {
  return controlApi<CollectionsVoicePolicy>("/v1/configuration/collections-voice");
}
