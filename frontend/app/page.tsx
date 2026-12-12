"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import {
  cancelOrder,
  createOrder,
  formatRupiah,
  getOrder,
  kioskQrUrl,
  payTest,
  payVoucher,
  reprintOrder,
  type Order,
  type OrderStatus,
  type PrintOrientation,
} from "@/lib/api";

const ACCEPTED_EXTENSIONS = [".pdf", ".docx"];
const MAX_COPIES = 20;

const STATUS_INFO: Record<
  OrderStatus,
  { label: string; description: string; tone: string }
> = {
  PENDING: {
    label: "Menunggu pembayaran",
    description: "Selesaikan pembayaran supaya dokumen masuk antrean cetak.",
    tone: "pending",
  },
  LUNAS: {
    label: "Lunas — menunggu printer",
    description: "Pembayaran diterima. Dokumenmu sedang antre untuk dicetak.",
    tone: "queue",
  },
  PRINTING: {
    label: "Sedang dicetak",
    description: "Printer sedang bekerja. Tunggu sebentar di dekat kiosk.",
    tone: "queue",
  },
  PRINTED: {
    label: "Selesai dicetak",
    description:
      "Ambil hasil cetakanmu di printer. File kamu sudah dihapus permanen dari server.",
    tone: "success",
  },
  FAILED: {
    label: "Gagal mencetak",
    description:
      "Ada kendala di printer. Kamu bisa mencoba cetak ulang tanpa bayar lagi, atau sebutkan kode order ke kasir.",
    tone: "error",
  },
  EXPIRED: {
    label: "Order kedaluwarsa",
    description:
      "Order ini sudah tidak aktif dan file-nya sudah dihapus. Silakan buat order baru.",
    tone: "error",
  },
};

function unitPrices(order: Order): { bw: number; color: number } {
  const fromPages = (type: "bw" | "color") =>
    order.pages.find((page) => page.type === type)?.price_idr;
  return {
    bw: order.pricing?.bw_idr ?? fromPages("bw") ?? 500,
    color: order.pricing?.color_idr ?? fromPages("color") ?? 1500,
  };
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function HomePage() {
  const [file, setFile] = useState<File | null>(null);
  const [copies, setCopies] = useState(1);
  const [pageRange, setPageRange] = useState("");
  const [orientation, setOrientation] = useState<PrintOrientation>("auto");
  const [forceBw, setForceBw] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [voucher, setVoucher] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [qrSrc, setQrSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQrSrc(kioskQrUrl(window.location.origin));
  }, []);

  // Polling status antrean setelah lunas, sampai status final.
  const orderId = order?.id;
  const orderStatus = order?.status;
  useEffect(() => {
    if (!orderId || (orderStatus !== "LUNAS" && orderStatus !== "PRINTING")) {
      return;
    }
    let cancelled = false;
    const timer = window.setInterval(async () => {
      try {
        const fresh = await getOrder(orderId);
        if (!cancelled) setOrder(fresh);
      } catch {
        // Gagal polling sesaat tidak perlu mengganggu user; coba lagi
        // pada interval berikutnya.
      }
    }, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [orderId, orderStatus]);

  const pickFile = useCallback((candidate: File | null) => {
    setError(null);
    if (!candidate) {
      setFile(null);
      return;
    }
    const name = candidate.name.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext))) {
      setFile(null);
      setError("Format file tidak didukung. Upload file .pdf atau .docx.");
      return;
    }
    setFile(candidate);
    setOrder(null);
  }, []);

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files?.[0] ?? null);
  };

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

  const handleCalculate = () => {
    if (!file) {
      setError("Pilih file PDF atau DOCX dulu.");
      return;
    }
    void run("create", () =>
      createOrder(file, copies, { pageRange, orientation, forceBw }),
    );
  };

  const handleVoucher = () => {
    if (!order) return;
    if (!voucher.trim()) {
      setError("Masukkan kode voucher dulu.");
      return;
    }
    void run("voucher", async () => {
      const paid = await payVoucher(order.id, voucher);
      setVoucher("");
      return paid;
    });
  };

  const reset = () => {
    setFile(null);
    setCopies(1);
    setPageRange("");
    setOrientation("auto");
    setForceBw(false);
    setOrder(null);
    setVoucher("");
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const prices = useMemo(() => (order ? unitPrices(order) : null), [order]);
  const statusInfo = order ? STATUS_INFO[order.status] : null;
  const step = !order ? 1 : order.status === "PENDING" ? 2 : 3;

  return (
    <main className="page">
      <header className="hero">
        <p className="eyebrow">Kiosk Print Mandiri</p>
        <h1>Cetak dokumen dari HP, tanpa antre kasir.</h1>
        <p className="hero-sub">
          Upload PDF atau DOCX, lihat harga otomatis, bayar, lalu dokumen
          langsung tercetak. File kamu dihapus setelah selesai.
        </p>
        <ol className="steps" aria-label="Langkah">
          {["Upload & hitung harga", "Bayar", "Ambil cetakan"].map(
            (label, index) => (
              <li
                key={label}
                className={step === index + 1 ? "step active" : "step"}
              >
                <span className="step-number">{index + 1}</span>
                {label}
              </li>
            ),
          )}
        </ol>
      </header>

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}

      <section className="card" aria-labelledby="upload-title">
        <h2 id="upload-title">1. Upload dokumen</h2>
        <div
          className={dragging ? "dropzone dragging" : "dropzone"}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          aria-label="Pilih file PDF atau DOCX"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            hidden
            onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
          />
          {file ? (
            <>
              <p className="file-name">{file.name}</p>
              <p className="muted">
                {formatFileSize(file.size)} — ketuk untuk ganti file
              </p>
            </>
          ) : (
            <>
              <p className="dropzone-title">Ketuk atau seret file ke sini</p>
              <p className="muted">Format .pdf atau .docx</p>
            </>
          )}
        </div>

        <div className="copies-row">
          <span id="copies-label">Jumlah copy</span>
          <div className="stepper" role="group" aria-labelledby="copies-label">
            <button
              type="button"
              onClick={() => setCopies((value) => Math.max(1, value - 1))}
              disabled={copies <= 1 || busy !== null}
              aria-label="Kurangi copy"
            >
              −
            </button>
            <output aria-live="polite">{copies}</output>
            <button
              type="button"
              onClick={() =>
                setCopies((value) => Math.min(MAX_COPIES, value + 1))
              }
              disabled={copies >= MAX_COPIES || busy !== null}
              aria-label="Tambah copy"
            >
              +
            </button>
          </div>
        </div>

        <div className="copies-row">
          <label htmlFor="page-range-input">Halaman</label>
          <input
            id="page-range-input"
            type="text"
            className="input"
            placeholder="Semua (mis. 1-3,5)"
            value={pageRange}
            onChange={(event) => setPageRange(event.target.value)}
            disabled={busy !== null}
            style={{ maxWidth: "12rem" }}
          />
        </div>

        <div className="copies-row">
          <label htmlFor="orientation-select">Orientasi</label>
          <select
            id="orientation-select"
            className="input"
            value={orientation}
            onChange={(event) =>
              setOrientation(event.target.value as PrintOrientation)
            }
            disabled={busy !== null}
            style={{ maxWidth: "12rem" }}
          >
            <option value="auto">Otomatis</option>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </div>

        <label className="copies-row" style={{ cursor: "pointer" }}>
          <span>Paksa Hitam Putih (B&amp;W)</span>
          <input
            type="checkbox"
            checked={forceBw}
            onChange={(event) => setForceBw(event.target.checked)}
            disabled={busy !== null}
          />
        </label>

        <button
          type="button"
          className="button primary"
          onClick={handleCalculate}
          disabled={!file || busy !== null}
        >
          {busy === "create" ? "Menghitung…" : "Hitung Harga"}
        </button>
      </section>

      {order && prices && statusInfo && (
        <section className="card" aria-labelledby="summary-title">
          <h2 id="summary-title">2. Rincian &amp; pembayaran</h2>

          <div className="order-code">
            <span>Kode order</span>
            <strong>{order.code}</strong>
            <span className="muted">
              Sebutkan kode ini ke kasir kalau ada kendala.
            </span>
          </div>

          <dl className="summary">
            <div>
              <dt>File</dt>
              <dd>{order.filename}</dd>
            </div>
            <div>
              <dt>Total halaman</dt>
              <dd>{order.total_pages} halaman</dd>
            </div>
            <div>
              <dt>
                Hitam-putih {order.bw_pages} × {formatRupiah(prices.bw)}
              </dt>
              <dd>{formatRupiah(order.bw_pages * prices.bw)}</dd>
            </div>
            <div>
              <dt>
                Berwarna {order.color_pages} × {formatRupiah(prices.color)}
              </dt>
              <dd>{formatRupiah(order.color_pages * prices.color)}</dd>
            </div>
            <div>
              <dt>Harga per copy</dt>
              <dd>{formatRupiah(order.price_per_copy_idr)}</dd>
            </div>
            <div>
              <dt>Jumlah copy</dt>
              <dd>{order.copies}×</dd>
            </div>
            <div className="summary-total">
              <dt>Total bayar</dt>
              <dd>{formatRupiah(order.total_price_idr)}</dd>
            </div>
          </dl>

          {order.pages.length > 0 && (
            <div className="page-chips" aria-label="Jenis tiap halaman">
              {order.pages.map((page) => (
                <span
                  key={page.page}
                  className={page.type === "color" ? "chip color" : "chip bw"}
                  title={`Halaman ${page.page}: ${
                    page.type === "color" ? "berwarna" : "hitam-putih"
                  }`}
                >
                  {page.page}
                </span>
              ))}
              <span className="muted chip-legend">
                abu-abu = B&amp;W, berwarna = warna
              </span>
            </div>
          )}

          <div className={`status status-${statusInfo.tone}`} role="status">
            <strong>{statusInfo.label}</strong>
            <p>{statusInfo.description}</p>
            {(order.status === "LUNAS" || order.status === "PRINTING") && (
              <p className="muted">Status diperbarui otomatis…</p>
            )}
          </div>

          {order.status === "PENDING" && (
            <div className="payment">
              <button
                type="button"
                className="button primary"
                onClick={() => void run("pay", () => payTest(order.id))}
                disabled={busy !== null}
              >
                {busy === "pay"
                  ? "Memproses…"
                  : `Bayar (Simulasi) ${formatRupiah(order.total_price_idr)}`}
              </button>

              <div className="voucher">
                <label htmlFor="voucher-code">Punya kode voucher?</label>
                <div className="voucher-row">
                  <input
                    id="voucher-code"
                    type="text"
                    value={voucher}
                    onChange={(event) => setVoucher(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") handleVoucher();
                    }}
                    placeholder="Masukkan kode voucher"
                    autoComplete="off"
                    autoCapitalize="characters"
                  />
                  <button
                    type="button"
                    className="button secondary"
                    onClick={handleVoucher}
                    disabled={busy !== null}
                  >
                    {busy === "voucher" ? "Memproses…" : "Pakai Voucher"}
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="button danger"
                onClick={() => {
                  if (
                    window.confirm(
                      "Batalkan order ini? File yang sudah diupload akan dihapus.",
                    )
                  ) {
                    void run("cancel", () => cancelOrder(order.id));
                  }
                }}
                disabled={busy !== null}
              >
                {busy === "cancel" ? "Membatalkan…" : "Batalkan order"}
              </button>
            </div>
          )}

          {order.status === "FAILED" && (
            <button
              type="button"
              className="button primary"
              onClick={() => void run("reprint", () => reprintOrder(order.id))}
              disabled={busy !== null}
            >
              {busy === "reprint" ? "Mengantrekan…" : "Cetak Ulang"}
            </button>
          )}

          {(order.status === "PRINTED" || order.status === "EXPIRED") && (
            <button type="button" className="button primary" onClick={reset}>
              Cetak Dokumen Lain
            </button>
          )}
        </section>
      )}

      <section className="card qr-card" aria-labelledby="qr-title">
        <div>
          <h2 id="qr-title">QR untuk HP</h2>
          <p className="muted">
            Tempel QR ini di kiosk. Pelanggan scan untuk membuka halaman ini
            dari HP mereka.
          </p>
        </div>
        {qrSrc && (
          // QR dibuat backend; <img> biasa memang yang dibutuhkan di sini.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="qr-image"
            src={qrSrc}
            alt="QR code untuk membuka halaman print mandiri"
            width={160}
            height={160}
          />
        )}
      </section>

      <footer className="footer muted">
        <p>
          Dokumen hanya dipakai untuk mencetak dan dihapus permanen setelah
          selesai atau kedaluwarsa.
        </p>
        <p>
          <Link href="/kasir">Halaman kasir</Link>
        </p>
      </footer>
    </main>
  );
}
