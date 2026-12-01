import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "data" / "nusaguard.db"

SEED_COMMENTS: list[tuple[str, str, str, str, str, str, float, str, int, str]] = [
    (
        "init-1",
        "post-nlp-moderasi",
        "Rina_Wijayanti",
        "Setuju sekali dengan poin normalisasi bahasa slang. Banyak komentar warga yang sebenarnya baik tapi pakai singkatan.",
        "setuju sekali dengan poin normalisasi bahasa slang banyak komentar warga yang sebenarnya baik tapi pakai singkatan",
        "aman",
        0.96,
        "public",
        0,
        "10 menit lalu",
    ),
    (
        "init-2",
        "post-nlp-moderasi",
        "Dimas_Pratama",
        "Semoga media nasional lain juga mulai pakai filter komentar seperti ini biar diskusi beritanya lebih sehat.",
        "semoga media nasional lain juga mulai pakai filter komentar seperti ini biar diskusi beritanya lebih sehat",
        "aman",
        0.94,
        "public",
        0,
        "4 menit lalu",
    ),
    (
        "init-3",
        "post-qris-umkm",
        "Sari_Kuliner",
        "Di pasar tempat saya jualan hampir semua sudah pakai QRIS, memang sangat membantu pencatatan omzet.",
        "di pasar tempat saya jualan hampir semua sudah pakai qris memang sangat membantu pencatatan omzet",
        "aman",
        0.95,
        "public",
        0,
        "22 menit lalu",
    ),
    (
        "init-4",
        "post-literasi-digital",
        "Hendra_Law",
        "Fitur pemulihan oleh moderator manusia itu wajib ada supaya kritik konstruktif tidak ikut terhapus otomatis.",
        "fitur pemulihan oleh moderator manusia itu wajib ada supaya kritik konstruktif tidak ikut terhapus otomatis",
        "aman",
        0.93,
        "public",
        0,
        "1 jam lalu",
    ),
]


def _get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Initialize SQLite schema and seed initial comments if empty."""
    with _get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS comments (
                id TEXT PRIMARY KEY,
                post_id TEXT NOT NULL,
                author TEXT NOT NULL,
                text TEXT NOT NULL,
                clean_text TEXT,
                label TEXT NOT NULL,
                human_label TEXT,
                confidence REAL NOT NULL,
                status TEXT NOT NULL,
                restored_by_admin INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        columns = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(comments)").fetchall()
        }
        if "human_label" not in columns:
            conn.execute("ALTER TABLE comments ADD COLUMN human_label TEXT")
        row = conn.execute("SELECT COUNT(*) AS cnt FROM comments").fetchone()
        if row and row["cnt"] == 0:
            conn.executemany(
                """
                INSERT INTO comments (
                    id, post_id, author, text, clean_text, label,
                    confidence, status, restored_by_admin, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                SEED_COMMENTS,
            )
        conn.commit()


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "postId": row["post_id"],
        "author": row["author"],
        "text": row["text"],
        "cleanText": row["clean_text"],
        "label": row["human_label"] or row["label"],
        "predictedLabel": row["label"],
        "humanLabel": row["human_label"],
        "confidence": row["confidence"],
        "status": row["status"],
        "restoredByAdmin": bool(row["restored_by_admin"]),
        "timestamp": row["created_at"],
    }


def list_comments() -> list[dict[str, Any]]:
    """Return all persisted comments ordered newest first."""
    with _get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM comments ORDER BY rowid DESC"
        ).fetchall()
    return [_row_to_dict(row) for row in rows]


def save_comment(
    post_id: str,
    author: str,
    text: str,
    clean_text: str,
    label: str,
    confidence: float,
) -> dict[str, Any]:
    """Persist a newly classified comment to SQLite."""
    comment_id = str(uuid.uuid4())
    status = "public" if label == "aman" else "quarantined"
    created_at = datetime.now(timezone.utc).astimezone().strftime("%H:%M WIB")

    with _get_connection() as conn:
        conn.execute(
            """
            INSERT INTO comments (
                id, post_id, author, text, clean_text, label,
                confidence, status, restored_by_admin, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (
                comment_id,
                post_id,
                author,
                text,
                clean_text,
                label,
                confidence,
                status,
                created_at,
            ),
        )
        conn.commit()

    return {
        "id": comment_id,
        "postId": post_id,
        "author": author,
        "text": text,
        "cleanText": clean_text,
        "label": label,
        "confidence": confidence,
        "status": status,
        "restoredByAdmin": False,
        "timestamp": created_at,
    }


def restore_comment(comment_id: str) -> bool:
    """Move a quarantined comment to public status."""
    with _get_connection() as conn:
        cur = conn.execute(
            """
            UPDATE comments
            SET status = 'public', restored_by_admin = 1
            WHERE id = ?
            """,
            (comment_id,),
        )
        conn.commit()
        return cur.rowcount > 0


def relabel_comment(comment_id: str, new_label: str) -> bool:
    """Assign a human-corrected label for active learning and update moderation status."""
    new_status = "public" if new_label == "aman" else "quarantined"
    restored_flag = 1 if new_label == "aman" else 0
    with _get_connection() as conn:
        cur = conn.execute(
            """
            UPDATE comments
            SET human_label = ?, status = ?, restored_by_admin = ?
            WHERE id = ?
            """,
            (new_label, new_status, restored_flag, comment_id),
        )
        conn.commit()
        return cur.rowcount > 0


def export_training_csv() -> str:
    """Export all comments with predicted and human-corrected labels as CSV."""
    import csv
    import io

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        ["id", "text", "clean_text", "predicted_label", "human_label", "final_label", "created_at"]
    )
    with _get_connection() as conn:
        rows = conn.execute(
            "SELECT id, text, clean_text, label, human_label, created_at FROM comments ORDER BY rowid DESC"
        ).fetchall()
        for row in rows:
            final_label = row["human_label"] or row["label"]
            writer.writerow(
                [
                    row["id"],
                    row["text"],
                    row["clean_text"] or "",
                    row["label"],
                    row["human_label"] or "",
                    final_label,
                    row["created_at"],
                ]
            )
    return output.getvalue()


def delete_comment(comment_id: str) -> bool:
    """Delete a comment permanently by id."""
    with _get_connection() as conn:
        cur = conn.execute("DELETE FROM comments WHERE id = ?", (comment_id,))
        conn.commit()
        return cur.rowcount > 0
