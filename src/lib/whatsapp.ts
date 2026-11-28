import type { AutomationLog } from "./types";

export interface WhatsAppIntegrationStatus {
  configured: boolean;
  provider: "Meta WhatsApp Cloud API";
  phoneNumberIdSet: boolean;
  accessTokenSet: boolean;
}

export function getWhatsAppStatus(): WhatsAppIntegrationStatus {
  const phoneNumberIdSet = Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());
  const accessTokenSet = Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim());
  return {
    configured: phoneNumberIdSet && accessTokenSet,
    provider: "Meta WhatsApp Cloud API",
    phoneNumberIdSet,
    accessTokenSet,
  };
}

export function buildWaMeUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function renderTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? "");
}

export async function dispatchWhatsAppMessage(params: {
  recipientPhone: string;
  messageText: string;
  optIn: boolean;
  templateEnabled: boolean;
}): Promise<{
  deliveryStatus: AutomationLog["deliveryStatus"];
  providerMessageId: string | null;
  errorDetail: string | null;
  waMeUrl: string;
}> {
  const waMeUrl = buildWaMeUrl(params.recipientPhone, params.messageText);

  if (!params.templateEnabled) {
    return {
      deliveryStatus: "opted_out",
      providerMessageId: null,
      errorDetail: "Automation template is disabled in Admin Settings.",
      waMeUrl,
    };
  }

  if (!params.optIn) {
    return {
      deliveryStatus: "opted_out",
      providerMessageId: null,
      errorDetail: "Customer has opted out of WhatsApp notifications.",
      waMeUrl,
    };
  }

  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!token || !phoneNumberId) {
    return {
      deliveryStatus: "not_configured",
      providerMessageId: null,
      errorDetail:
        "WhatsApp Business API credentials (WHATSAPP_ACCESS_TOKEN & WHATSAPP_PHONE_NUMBER_ID) are not configured on the server.",
      waMeUrl,
    };
  }

  const digits = params.recipientPhone.replace(/\D/g, "");
  const to = digits.length === 10 ? `91${digits}` : digits;

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: params.messageText },
        }),
      }
    );

    const data = (await res.json()) as {
      messages?: Array<{ id: string }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        deliveryStatus: "failed",
        providerMessageId: null,
        errorDetail: data.error?.message || `Meta API HTTP ${res.status}`,
        waMeUrl,
      };
    }

    return {
      deliveryStatus: "sent",
      providerMessageId: data.messages?.[0]?.id ?? null,
      errorDetail: null,
      waMeUrl,
    };
  } catch (err) {
    return {
      deliveryStatus: "failed",
      providerMessageId: null,
      errorDetail: err instanceof Error ? err.message : "Network error contacting Meta API",
      waMeUrl,
    };
  }
}
