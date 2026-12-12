from __future__ import annotations

import json
import sqlite3
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any


STATUSES = ("PENDING", "LUNAS", "PRINTING", "PRINTED", "FAILED", "EXPIRED")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat()


class OrderStore:
    """SQLite-backed order + voucher store. One process, one lock: plenty
    for a single kiosk, and the interface is small enough to swap for
    Postgres if this ever grows beyond one printer."""

    def __init__(self, database_path: Path) -> None:
        database_path.parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(database_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._lock = threading.Lock()
        with self._lock:
            self._conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS orders (
                    id TEXT PRIMARY KEY,
                    code TEXT NOT NULL UNIQUE,
                    filename TEXT NOT NULL,
                    file_path TEXT NOT NULL,
                    total_pages INTEGER NOT NULL,
                    selected_pages INTEGER NOT NULL DEFAULT 0,
                    page_spec TEXT,
                    orientation TEXT NOT NULL DEFAULT 'auto',
                    force_bw INTEGER NOT NULL DEFAULT 0,
                    bw_pages INTEGER NOT NULL,
                    color_pages INTEGER NOT NULL,
                    copies INTEGER NOT NULL,
                    printed_copies INTEGER NOT NULL DEFAULT 0,
                    price_per_copy_idr INTEGER NOT NULL,
                    total_price_idr INTEGER NOT NULL,
                    pages_json TEXT NOT NULL,
                    status TEXT NOT NULL,
                    payment_method TEXT,
                    last_error TEXT,
                    created_at TEXT NOT NULL,
                    expires_at TEXT NOT NULL,
                    paid_at TEXT,
                    printed_at TEXT,
                    claimed_at TEXT,
                    failed_at TEXT
                );
                CREATE TABLE IF NOT EXISTS vouchers (
                    code TEXT PRIMARY KEY,
                    used_by_order TEXT,
                    used_at TEXT
                );
                """
            )
            self._migrate_locked()
            self._conn.commit()

    def _migrate_locked(self) -> None:
        """Add columns introduced after the first release to existing DBs.

        CREATE TABLE IF NOT EXISTS never alters an existing table, so a kiosk
        that already has a kiosk.db would otherwise be missing these columns.
        """
        columns = {
            row["name"]
            for row in self._conn.execute("PRAGMA table_info(orders)").fetchall()
        }
        for column in ("claimed_at", "failed_at"):
            if column not in columns:
                self._conn.execute(f"ALTER TABLE orders ADD COLUMN {column} TEXT")
        if "printed_copies" not in columns:
            self._conn.execute(
                "ALTER TABLE orders ADD COLUMN printed_copies "
                "INTEGER NOT NULL DEFAULT 0"
            )
        if "page_spec" not in columns:
            self._conn.execute("ALTER TABLE orders ADD COLUMN page_spec TEXT")
        if "selected_pages" not in columns:
            self._conn.execute(
                "ALTER TABLE orders ADD COLUMN selected_pages "
                "INTEGER NOT NULL DEFAULT 0"
            )
            # Older orders printed the whole document.
            self._conn.execute(
                "UPDATE orders SET selected_pages = total_pages WHERE total_pages > 0"
            )
        if "orientation" not in columns:
            self._conn.execute(
                "ALTER TABLE orders ADD COLUMN orientation TEXT NOT NULL DEFAULT 'auto'"
            )
        if "force_bw" not in columns:
            self._conn.execute(
                "ALTER TABLE orders ADD COLUMN force_bw INTEGER NOT NULL DEFAULT 0"
            )

    def close(self) -> None:
        with self._lock:
            self._conn.close()

    # -- helpers ---------------------------------------------------------
    def _row_to_order(self, row: sqlite3.Row | None) -> dict[str, Any] | None:
        if row is None:
            return None
        order = dict(row)
        order["pages"] = json.loads(order.pop("pages_json"))
        return order

    def _get_locked(self, order_id: str) -> dict[str, Any] | None:
        row = self._conn.execute(
            "SELECT * FROM orders WHERE id = ?", (order_id,)
        ).fetchone()
        return self._row_to_order(row)

    # -- orders ----------------------------------------------------------
    def create_order(self, order: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            self._conn.execute(
                """
                INSERT INTO orders (
                    id, code, filename, file_path, total_pages, selected_pages,
                    page_spec, orientation, force_bw, bw_pages, color_pages, copies,
                    price_per_copy_idr, total_price_idr, pages_json, status,
                    created_at, expires_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)
                """,
                (
                    order["id"],
                    order["code"],
                    order["filename"],
                    order["file_path"],
                    order["total_pages"],
                    order["selected_pages"],
                    order.get("page_spec"),
                    order.get("orientation", "auto"),
                    1 if order.get("force_bw") else 0,
                    order["bw_pages"],
                    order["color_pages"],
                    order["copies"],
                    order["price_per_copy_idr"],
                    order["total_price_idr"],
                    json.dumps(order["pages"]),
                    order["created_at"],
                    order["expires_at"],
                ),
            )
            self._conn.commit()
            created = self._get_locked(order["id"])
        assert created is not None
        return created

    def get_order(self, order_id: str) -> dict[str, Any] | None:
        with self._lock:
            return self._get_locked(order_id)

    def get_order_by_code(self, code: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM orders WHERE code = ?", (code.upper(),)
            ).fetchone()
            return self._row_to_order(row)

    def transition(
        self,
        order_id: str,
        from_statuses: tuple[str, ...],
        to_status: str,
        *,
        payment_method: str | None = None,
        last_error: str | None = None,
    ) -> dict[str, Any] | None:
        """Move an order to a new status only if it is in an allowed state.
        Returns the updated order, or None if the transition did not apply."""
        placeholders = ",".join("?" for _ in from_statuses)
        now = iso(utcnow())
        with self._lock:
            cursor = self._conn.execute(
                f"""
                UPDATE orders
                SET status = ?,
                    payment_method = COALESCE(?, payment_method),
                    last_error = ?,
                    paid_at = CASE WHEN ? = 'LUNAS' AND paid_at IS NULL
                                   THEN ? ELSE paid_at END,
                    printed_at = CASE WHEN ? = 'PRINTED' THEN ?
                                      ELSE printed_at END,
                    failed_at = CASE WHEN ? = 'FAILED' THEN ?
                                     WHEN ? = 'LUNAS' THEN NULL
                                     ELSE failed_at END,
                    claimed_at = CASE WHEN ? = 'LUNAS' THEN NULL
                                      ELSE claimed_at END
                WHERE id = ? AND status IN ({placeholders})
                """,
                (
                    to_status,
                    payment_method,
                    last_error,
                    to_status,
                    now,
                    to_status,
                    now,
                    to_status,
                    now,
                    to_status,
                    to_status,
                    order_id,
                    *from_statuses,
                ),
            )
            self._conn.commit()
            if cursor.rowcount == 0:
                return None
            return self._get_locked(order_id)

    def set_printed_copies(self, order_id: str, printed_copies: int) -> None:
        """Record how many copies have reached the spooler so a reprint only
        prints the remainder instead of duplicating already-printed copies."""
        with self._lock:
            self._conn.execute(
                "UPDATE orders SET printed_copies = ? WHERE id = ?",
                (max(0, printed_copies), order_id),
            )
            self._conn.commit()

    def claim_next_paid(self) -> dict[str, Any] | None:
        """Atomically claim the oldest LUNAS order for printing."""
        with self._lock:
            row = self._conn.execute(
                "SELECT id FROM orders WHERE status = 'LUNAS' "
                "ORDER BY paid_at ASC, created_at ASC LIMIT 1"
            ).fetchone()
            if row is None:
                return None
            cursor = self._conn.execute(
                "UPDATE orders SET status = 'PRINTING', claimed_at = ? "
                "WHERE id = ? AND status = 'LUNAS'",
                (iso(utcnow()), row["id"]),
            )
            self._conn.commit()
            if cursor.rowcount == 0:
                return None
            return self._get_locked(row["id"])

    def expire_unpaid(self) -> list[dict[str, Any]]:
        """Expire PENDING orders past their TTL. Returns them so the caller
        can delete their files."""
        now = iso(utcnow())
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM orders WHERE status = 'PENDING' AND expires_at < ?",
                (now,),
            ).fetchall()
            expired = [self._row_to_order(row) for row in rows]
            self._conn.execute(
                "UPDATE orders SET status = 'EXPIRED' "
                "WHERE status = 'PENDING' AND expires_at < ?",
                (now,),
            )
            self._conn.commit()
        return [order for order in expired if order is not None]

    def expire_failed(self, retention_minutes: int) -> list[dict[str, Any]]:
        """Expire FAILED orders whose reprint window has passed.

        The file is kept after a failed print so the user can reprint without
        paying again, but only for a bounded time. Returns expired orders so
        the caller can delete their files.
        """
        cutoff = iso(utcnow() - timedelta(minutes=retention_minutes))
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM orders WHERE status = 'FAILED' "
                "AND COALESCE(failed_at, created_at) < ?",
                (cutoff,),
            ).fetchall()
            expired = [self._row_to_order(row) for row in rows]
            self._conn.execute(
                "UPDATE orders SET status = 'EXPIRED' "
                "WHERE status = 'FAILED' "
                "AND COALESCE(failed_at, created_at) < ?",
                (cutoff,),
            )
            self._conn.commit()
        return [order for order in expired if order is not None]

    def reclaim_stale_printing(self, lease_minutes: int) -> list[dict[str, Any]]:
        """Move PRINTING orders whose agent never reported back to FAILED.

        A crashed agent, a reboot, or a network drop after claiming a job
        would otherwise leave the order stuck in PRINTING forever. Moving it
        to FAILED (rather than silently re-queuing it) avoids double-printing
        if the job actually reached the spooler: the user/cashier decides
        whether to reprint.
        """
        cutoff = iso(utcnow() - timedelta(minutes=lease_minutes))
        now = iso(utcnow())
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM orders WHERE status = 'PRINTING' "
                "AND COALESCE(claimed_at, created_at) < ?",
                (cutoff,),
            ).fetchall()
            reclaimed = [self._row_to_order(row) for row in rows]
            self._conn.execute(
                "UPDATE orders SET status = 'FAILED', failed_at = ?, "
                "last_error = 'Agent tidak melapor setelah klaim job.' "
                "WHERE status = 'PRINTING' "
                "AND COALESCE(claimed_at, created_at) < ?",
                (now, cutoff),
            )
            self._conn.commit()
        return [order for order in reclaimed if order is not None]

    # -- vouchers --------------------------------------------------------
    def redeem_voucher(self, code: str, order_id: str) -> str:
        """Redeem a single-use voucher for an order, atomically with marking
        the order LUNAS. Returns 'ok', 'used', or 'not_pending'."""
        now = iso(utcnow())
        with self._lock:
            order = self._get_locked(order_id)
            if order is None or order["status"] != "PENDING":
                return "not_pending"
            existing = self._conn.execute(
                "SELECT used_by_order FROM vouchers WHERE code = ?", (code,)
            ).fetchone()
            if existing is not None and existing["used_by_order"]:
                return "used"
            self._conn.execute(
                "INSERT OR REPLACE INTO vouchers (code, used_by_order, used_at) "
                "VALUES (?, ?, ?)",
                (code, order_id, now),
            )
            self._conn.execute(
                "UPDATE orders SET status = 'LUNAS', payment_method = 'voucher', "
                "paid_at = ? WHERE id = ? AND status = 'PENDING'",
                (now, order_id),
            )
            self._conn.commit()
            return "ok"


def new_expiry(ttl_minutes: int) -> tuple[str, str]:
    now = utcnow()
    return iso(now), iso(now + timedelta(minutes=ttl_minutes))
