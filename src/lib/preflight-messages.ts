const messages: Record<string, string> = {
  data_source_not_ready: "La fuente aún no está verificada.",
  adapter_not_configured: "La base de contactos no tiene conexión configurada. Revisa la cartera seleccionada.",
  healthcheck_failed: "La fuente no respondió al chequeo de salud.",
  no_eligible_recipients: "La cartera no tiene destinatarios elegibles.",
  invalid_recipients: "Hay destinatarios con datos inválidos o incompletos. Revisa la base y su mapeo.",
  recipient_count_truncated: "El conteo superó el límite de previsualización.",
  agent_definition_not_configured: "El agente seleccionado no está disponible. Revisa la versión del perfil.",
  "profile_configuration:contradictory_payment_rules": "Las instrucciones prohíben pagos parciales y también ofrecen fracciones. Corrige las reglas del agente antes de llamar.",
  "profile_configuration:group_policy_missing": "El agente necesita un grupo de atraso, pero no tiene reglas para esos grupos. Selecciona RAC o completa el prompt del perfil personalizado.",
  "profile_configuration:unsafe_policy_override": "El prompt intenta reemplazar reglas de privacidad o confirmación. Corrige las instrucciones del agente.",
  "profile_warning:custom_group_policy": "Se usará el agente personalizado con sus propias reglas de grupos; no hereda automáticamente el comportamiento RAC.",
  "recipient_configuration:invalid_overdue_group": "Falta un grupo de atraso reconocido en la base. Revisa los valores y el mapeo de grupo.",
  "recipient_configuration:invalid_collection_balance": "Hay cuentas sin un monto verificado positivo. Revisa el monto y su mapeo.",
};

export function preflightMessage(code: string): string {
  return messages[code] ?? "Esta campaña requiere revisar su configuración antes de iniciar llamadas.";
}
