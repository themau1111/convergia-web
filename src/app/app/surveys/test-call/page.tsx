import Link from "next/link";
import { getCampaign, getCampaigns, getCsvContacts, getSelectedWorkspace, getSurveyVoiceConfig } from "@/lib/control-api";
import { redirect } from "next/navigation";
import { SurveyTestCallForm } from "./test-call-form";
export default async function SurveyTestCallPage() {
  if ((await getSelectedWorkspace())?.key !== "survey") redirect("/");
  const [campaigns, voiceConfig] = await Promise.all([
    getCampaigns().then((cs) => cs.filter((c) => c.campaign_type === "survey")),
    getSurveyVoiceConfig(),
  ]);
  const details = await Promise.all(campaigns.map(async (campaign) => ({ campaign, detail: await getCampaign(campaign.id).catch(() => null) })));
  const registeredContacts = (await Promise.all(details.map(async ({ campaign, detail }) => {
    if (!detail?.portfolio || detail.portfolio.adapter_type !== "csv_upload") return [];
    const contacts = await getCsvContacts(detail.portfolio.id).catch(() => []);
    return contacts.map((contact) => ({ campaign_id: campaign.id, id: contact.id, label: `${campaign.name} · ${contact.nombre}` }));
  }))).flat();
  const voiceOk = voiceConfig && voiceConfig.policy_id && voiceConfig.voice_id;
  return (
    <main className="campaign-detail-shell">
      <Link className="back-link" href="/app/surveys">← Volver a encuestas</Link>
      <header className="campaign-detail-header"><div><p className="eyebrow">Laboratorio operativo</p><h1>Pruebas manuales</h1><p className="muted">Prueba guion y configuración con o sin contacto registrado, siempre con confirmación explícita.</p></div></header>
      {!voiceOk && (
        <div role="alert" style={{ background: "var(--color-error, #7f1d1d)", color: "#fca5a5", padding: "0.75rem 1rem", borderRadius: "0.5rem", marginBottom: "1rem", fontSize: "0.875rem" }}>
          ⚠️ <strong>Sin voz configurada en el EC2 de encuesta</strong> — la llamada conectará pero no habrá audio (se corta inmediatamente). Configura <code>collections_voice_policy.json</code> y <code>tts_voice_presets.json</code> en el backend de encuesta antes de probar.
        </div>
      )}
      {voiceOk && (
        <div style={{ background: "var(--color-success-bg, #14532d)", color: "#86efac", padding: "0.5rem 1rem", borderRadius: "0.5rem", marginBottom: "1rem", fontSize: "0.8125rem" }}>
          ✓ Voz configurada · <code>{voiceConfig.policy_id}</code> · modelo <code>{voiceConfig.model_id ?? "—"}</code>
        </div>
      )}
      <SurveyTestCallForm campaigns={campaigns} registeredContacts={registeredContacts}/>
    </main>
  );
}
