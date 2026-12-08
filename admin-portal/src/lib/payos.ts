import crypto from "crypto";

export interface PayOSConfig {
  clientId: string;
  apiKey: string;
  checksumKey: string;
  isConfigured: boolean;
}

export function getPayOSConfig(): PayOSConfig {
  const clientId = (process.env.PAYOS_CLIENT_ID || "").trim();
  const apiKey = (process.env.PAYOS_API_KEY || "").trim();
  const checksumKey = (process.env.PAYOS_CHECKSUM_KEY || "").trim();

  return {
    clientId,
    apiKey,
    checksumKey,
    isConfigured: Boolean(clientId && apiKey && checksumKey),
  };
}

export interface CreatePayOSLinkInput {
  orderCode: number;
  amount: number;
  description: string; // max 25 chars for non-linked bank accounts on PayOS
  buyerName?: string;
  buyerEmail?: string;
  buyerPhone?: string;
  items?: { name: string; quantity: number; price: number }[];
  returnUrl: string;
  cancelUrl: string;
}

export interface PayOSPaymentData {
  bin: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  description: string;
  orderCode: number;
  currency: string;
  paymentLinkId: string;
  status: string;
  checkoutUrl: string;
  qrCode: string;
}

export function signPayOSPaymentRequest(
  params: {
    amount: number;
    cancelUrl: string;
    description: string;
    orderCode: number;
    returnUrl: string;
  },
  checksumKey: string
): string {
  const raw = `amount=${params.amount}&cancelUrl=${params.cancelUrl}&description=${params.description}&orderCode=${params.orderCode}&returnUrl=${params.returnUrl}`;
  return crypto.createHmac("sha256", checksumKey).update(raw).digest("hex");
}

function sortObjDataByKey(object: Record<string, unknown>): Record<string, unknown> {
  return Object.keys(object)
    .sort()
    .reduce<Record<string, unknown>>((acc, key) => {
      acc[key] = object[key];
      return acc;
    }, {});
}

function convertObjToQueryStr(object: Record<string, unknown>): string {
  return Object.keys(object)
    .filter((key) => object[key] !== undefined)
    .map((key) => {
      let value = object[key];
      if (value && Array.isArray(value)) {
        value = JSON.stringify(
          value.map((val) =>
            val && typeof val === "object"
              ? sortObjDataByKey(val as Record<string, unknown>)
              : val
          )
        );
      }
      if ([null, undefined, "undefined", "null"].includes(value as string)) {
        value = "";
      }
      return `${key}=${value}`;
    })
    .join("&");
}

export function verifyPayOSWebhookSignature(
  data: Record<string, unknown>,
  receivedSignature: string,
  checksumKey: string
): boolean {
  if (!receivedSignature || !checksumKey) return false;
  const sorted = sortObjDataByKey(data);
  const queryStr = convertObjToQueryStr(sorted);
  const computed = crypto
    .createHmac("sha256", checksumKey)
    .update(queryStr)
    .digest("hex");
  return computed === receivedSignature;
}

export async function createPayOSPaymentLink(
  input: CreatePayOSLinkInput
): Promise<{ ok: true; data: PayOSPaymentData } | { ok: false; error: string }> {
  const config = getPayOSConfig();
  if (!config.isConfigured) {
    return { ok: false, error: "PAYOS_NOT_CONFIGURED" };
  }

  // PayOS requires description <= 25 chars (no accents safest)
  const cleanDescription = input.description
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim()
    .slice(0, 25);

  const signature = signPayOSPaymentRequest(
    {
      amount: input.amount,
      cancelUrl: input.cancelUrl,
      description: cleanDescription,
      orderCode: input.orderCode,
      returnUrl: input.returnUrl,
    },
    config.checksumKey
  );

  const body = {
    orderCode: input.orderCode,
    amount: input.amount,
    description: cleanDescription,
    buyerName: input.buyerName,
    buyerEmail: input.buyerEmail,
    buyerPhone: input.buyerPhone,
    items: input.items,
    cancelUrl: input.cancelUrl,
    returnUrl: input.returnUrl,
    signature,
  };

  try {
    const res = await fetch("https://api-merchant.payos.vn/v2/payment-requests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": config.clientId,
        "x-api-key": config.apiKey,
      },
      body: JSON.stringify(body),
    });

    const json = await res.json();
    if (json.code !== "00" || !json.data) {
      return {
        ok: false,
        error: json.desc || "Không thể tạo liên kết thanh toán PayOS.",
      };
    }

    return { ok: true, data: json.data as PayOSPaymentData };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Lỗi kết nối tới máy chủ PayOS.",
    };
  }
}

export async function fetchPayOSOrderStatus(
  orderCode: number
): Promise<{ status: string } | null> {
  const config = getPayOSConfig();
  if (!config.isConfigured) return null;

  try {
    const res = await fetch(
      `https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`,
      {
        headers: {
          "x-client-id": config.clientId,
          "x-api-key": config.apiKey,
        },
        cache: "no-store",
      }
    );
    const json = await res.json();
    if (json.code === "00" && json.data) {
      return { status: String(json.data.status || "PENDING") };
    }
    return null;
  } catch {
    return null;
  }
}
