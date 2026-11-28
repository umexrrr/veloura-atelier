import { getBusinessSettings, getWhatsAppTemplates } from "./queries";
import { getDb, plainRow } from "./sqlite";
import { dispatchWhatsAppMessage, renderTemplate } from "./whatsapp";

export async function triggerWhatsAppAutomation(params: {
  eventKey: string;
  recipientPhone: string;
  vars: Record<string, string>;
}) {
  const db = getDb();
  const settings = getBusinessSettings();
  const templates = getWhatsAppTemplates();
  const tpl = templates.find((t) => t.eventKey === params.eventKey);

  // Respect customer opt-in if profile exists
  const cleanPhone = params.recipientPhone.replace(/\D/g, "").slice(-10);
  const custRow = db
    .prepare("SELECT whatsapp_opt_in FROM customer_profiles WHERE phone LIKE ?")
    .get(`%${cleanPhone}%`);
  const optIn = custRow
    ? Boolean(plainRow<{ whatsapp_opt_in: number }>(custRow).whatsapp_opt_in)
    : true;

  const messageText = renderTemplate(
    tpl?.templateBody || "Hello from {{salon_name}}!",
    {
      salon_name: settings.salon_name || "Veloura Atelier",
      address: settings.address || "",
      phone: settings.phone || "",
      ...params.vars,
    }
  );

  const result = await dispatchWhatsAppMessage({
    recipientPhone: params.recipientPhone,
    messageText,
    optIn,
    templateEnabled: Boolean(tpl?.isEnabled ?? true),
  });

  db.prepare(
    "INSERT INTO automation_logs (id, event_key, recipient_phone, message_preview, delivery_status, provider_message_id, error_detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    `alog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    params.eventKey,
    params.recipientPhone,
    messageText.slice(0, 160),
    result.deliveryStatus,
    result.providerMessageId,
    result.errorDetail,
    new Date().toISOString()
  );

  return {
    ...result,
    messageText,
  };
}
