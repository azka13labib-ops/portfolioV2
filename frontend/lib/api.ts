export type OrderStatus =
  | "PENDING"
  | "LUNAS"
  | "PRINTING"
  | "PRINTED"
  | "FAILED"
  | "EXPIRED";

export type PrintOrientation = "auto" | "portrait" | "landscape";

export interface OrderPage {
  page: number;
  type: "bw" | "color";
  colored_pixel_ratio: number;
  price_idr: number;
  included?: boolean;
  effective_type?: "bw" | "color";
  effective_price_idr?: number;
}

export interface Order {
  id: string;
  code: string;
  filename: string;
  total_pages: number;
  selected_pages?: number;
  page_spec?: string | null;
  orientation?: PrintOrientation;
  force_bw?: boolean;
  bw_pages: number;
  color_pages: number;
  copies: number;
  printed_copies?: number;
  price_per_copy_idr: number;
  total_price_idr: number;
  status: OrderStatus;
  payment_method?: string | null;
  last_error?: string | null;
  created_at: string;
  expires_at: string;
  paid_at?: string | null;
  printed_at?: string | null;
  pages: OrderPage[];
  pricing?: {
    bw_idr: number;
    color_idr: number;
  };
}

function resolveApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  // Default: backend lives on the same machine that served this page, port
  // 8000. Deriving the host from the page URL makes the kiosk work from a
  // phone on the LAN (http://192.168.x.x:3000 -> API on 192.168.x.x:8000)
  // with zero configuration.
  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:8000`;
  }
  return "http://127.0.0.1:8000";
}

export const API_BASE_URL = resolveApiBaseUrl();

async function parseError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string" && body.detail) return body.detail;
    if (Array.isArray(body.detail)) {
      const messages = body.detail
        .map((item) =>
          item && typeof item === "object" && "msg" in item
            ? String((item as { msg: unknown }).msg)
            : null,
        )
        .filter(Boolean);
      if (messages.length) return messages.join("; ");
    }
  } catch {
    // Respons bukan JSON; pakai pesan generik di bawah.
  }
  return `Permintaan gagal (HTTP ${response.status}). Coba lagi.`;
}

async function requestOrder(path: string, init?: RequestInit): Promise<Order> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      cache: "no-store",
    });
  } catch {
    throw new Error(
      "Tidak bisa terhubung ke server kiosk. Pastikan backend berjalan dan HP terhubung ke jaringan yang sama.",
    );
  }
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return (await response.json()) as Order;
}

export interface PrintOptions {
  pageRange?: string;
  orientation?: PrintOrientation;
  forceBw?: boolean;
}

export function createOrder(
  file: File,
  copies: number,
  options: PrintOptions = {},
): Promise<Order> {
  const form = new FormData();
  form.append("file", file);
  form.append("copies", String(copies));
  if (options.pageRange?.trim()) {
    form.append("page_range", options.pageRange.trim());
  }
  if (options.orientation) {
    form.append("orientation", options.orientation);
  }
  if (options.forceBw) {
    form.append("force_bw", "true");
  }
  return requestOrder("/api/v1/orders", { method: "POST", body: form });
}

export function getOrder(id: string): Promise<Order> {
  return requestOrder(`/api/v1/orders/${encodeURIComponent(id)}`);
}

export function payTest(id: string): Promise<Order> {
  return requestOrder(`/api/v1/orders/${encodeURIComponent(id)}/pay/test`, {
    method: "POST",
  });
}

export function payVoucher(id: string, code: string): Promise<Order> {
  return requestOrder(`/api/v1/orders/${encodeURIComponent(id)}/pay/voucher`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: code.trim() }),
  });
}

export function reprintOrder(id: string): Promise<Order> {
  return requestOrder(`/api/v1/orders/${encodeURIComponent(id)}/reprint`, {
    method: "POST",
  });
}

export function cancelOrder(id: string): Promise<Order> {
  return requestOrder(`/api/v1/orders/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
  });
}

function cashierHeaders(token: string): HeadersInit {
  return { "X-Cashier-Token": token };
}

export function cashierLookup(code: string, token: string): Promise<Order> {
  const normalized = code.trim().toUpperCase();
  return requestOrder(
    `/api/v1/cashier/orders/by-code/${encodeURIComponent(normalized)}`,
    { headers: cashierHeaders(token) },
  );
}

export function cashierMarkPaid(id: string, token: string): Promise<Order> {
  return requestOrder(
    `/api/v1/cashier/orders/${encodeURIComponent(id)}/mark-paid`,
    { method: "POST", headers: cashierHeaders(token) },
  );
}

export function kioskQrUrl(pageUrl: string): string {
  return `${API_BASE_URL}/api/v1/kiosk/qr?url=${encodeURIComponent(pageUrl)}`;
}

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(value: number): string {
  return rupiah.format(value);
}
