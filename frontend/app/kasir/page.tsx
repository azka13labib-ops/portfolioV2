"use client";

import Link from "next/link";
import { useState } from "react";
import {
  cancelOrder,
  cashierLookup,
  cashierMarkPaid,
  formatRupiah,
  getOrder,
  reprintOrder,
  type Order,
  type OrderStatus,
} from "@/lib/api";

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Menunggu pembayaran",
  LUNAS: "Lunas — menunggu printer",
  PRINTING: "Sedang dicetak",
  PRINTED: "Selesai dicetak",
  FAILED: "Gagal mencetak",
  EXPIRED: "Kedaluwarsa",
};

export default function CashierPage() {
  const [token, setToken] = useState("");
  const [code, setCode] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: string, task: () => Promise<Order>) => {
    setBusy(action);
    setError(null);
    try {
      setOrder(await task());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setBusy(null);
    }
  };

  const handleLookup = () => {
    if (!token.trim()) {
      setError("Masukkan token kasir dulu.");
      return;
    }
    if (!code.trim()) {
      setError("Masukkan kode order.");
      return;
    }
    setOrder(null);
    void run("lookup", () => cashierLookup(code, token));
  };

  return (
    <main className="page">
      <header className="hero">
        <p className="eyebrow">Mode Kasir</p>
        <h1>Cari order &amp; tandai lunas manual.</h1>
        <p className="hero-sub">
          Untuk pembayaran tunai atau saat pembayaran online bermasalah. Token
          kasir wajib diisi dan tidak disimpan.
        </p>
      </header>

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}

      <section className="card" aria-labelledby="lookup-title">
        <h2 id="lookup-title">Cari order</h2>

        <div className="voucher">
          <label htmlFor="cashier-token">Token kasir</label>
          <div className="voucher-row">
            <input
              id="cashier-token"
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="CASHIER_TOKEN"
              autoComplete="off"
            />
          </div>
        </div>

        <div className="voucher">
          <label htmlFor="order-code">Kode order (6 karakter)</label>
          <div className="voucher-row">
            <input
              id="order-code"
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              onKeyDown={(event) => {
                if (event.key === "Enter") handleLookup();
              }}
              placeholder="ABC123"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={6}
            />
            <button
              type="button"
              className="button secondary"
              onClick={handleLookup}
              disabled={busy !== null}
            >
              {busy === "lookup" ? "Mencari…" : "Cari"}
            </button>
          </div>
        </div>
      </section>

      {order && (
        <section className="card" aria-labelledby="order-title">
          <h2 id="order-title">Order {order.code}</h2>

          <div className={`status status-${
            order.status === "PRINTED"
              ? "success"
              : order.status === "PENDING"
                ? "pending"
                : order.status === "FAILED" || order.status === "EXPIRED"
                  ? "error"
                  : "queue"
          }`} role="status">
            <strong>{STATUS_LABEL[order.status]}</strong>
            {order.last_error && <p>Error terakhir: {order.last_error}</p>}
          </div>

          <dl className="summary">
            <div>
              <dt>File</dt>
              <dd>{order.filename}</dd>
            </div>
            <div>
              <dt>Halaman</dt>
              <dd>
                {order.total_pages} ({order.bw_pages} B&amp;W,{" "}
                {order.color_pages} warna)
              </dd>
            </div>
            <div>
              <dt>Copy</dt>
              <dd>{order.copies}×</dd>
            </div>
            {(order.printed_copies ?? 0) > 0 && (
              <div>
                <dt>Sudah tercetak</dt>
                <dd>
                  {order.printed_copies} dari {order.copies} copy
                </dd>
              </div>
            )}
            <div className="summary-total">
              <dt>Total</dt>
              <dd>{formatRupiah(order.total_price_idr)}</dd>
            </div>
          </dl>

          <div className="cashier-actions">
            {order.status === "PENDING" && (
              <button
                type="button"
                className="button primary"
                onClick={() =>
                  void run("pay", () => cashierMarkPaid(order.id, token))
                }
                disabled={busy !== null}
              >
                {busy === "pay" ? "Memproses…" : "Tandai Lunas (Kasir)"}
              </button>
            )}

            {order.status === "FAILED" && (
              <button
                type="button"
                className="button primary"
                onClick={() =>
                  void run("reprint", () => reprintOrder(order.id))
                }
                disabled={busy !== null}
              >
                {busy === "reprint" ? "Mengantrekan…" : "Cetak Ulang"}
              </button>
            )}

            {(order.status === "PENDING" ||
              order.status === "LUNAS" ||
              order.status === "PRINTING") && (
              <button
                type="button"
                className="button secondary"
                onClick={() => void run("refresh", () => getOrder(order.id))}
                disabled={busy !== null}
              >
                {busy === "refresh" ? "Memuat…" : "Muat Ulang Status"}
              </button>
            )}

            {order.status === "PENDING" && (
              <button
                type="button"
                className="button danger"
                onClick={() => {
                  if (window.confirm("Batalkan dan hapus file order ini?")) {
                    void run("cancel", () => cancelOrder(order.id));
                  }
                }}
                disabled={busy !== null}
              >
                {busy === "cancel" ? "Membatalkan…" : "Batalkan Order"}
              </button>
            )}
          </div>
        </section>
      )}

      <footer className="footer muted">
        <Link href="/">← Kembali ke halaman kiosk</Link>
      </footer>
    </main>
  );
}
