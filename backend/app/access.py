"""Who may read or change a collection (and its challenges).

A collection is visible to the caller when it is:

* a public preset (``owner_id IS NULL``): everyone can play it, nobody edits it;
* their own (``owner_id`` = their account): full control;
* shared with them (a row in ``collection_members`` for their ``owner_key``):
  ``editor`` may add, change and delete its challenges; ``viewer`` only plays.
  Renaming, deleting and sharing stay with the owner.

Every helper here expects the caller to hold ``_lock``.
"""

import sqlite3

from fastapi import HTTPException

from app.auth import Owner
from app.database import collection_row_to_dict
from app.models import Collection

COLLECTION_NOT_FOUND = "Colección no encontrada."
CHALLENGE_NOT_FOUND = "Reto no encontrado."
PRESET_READ_ONLY = "Las colecciones públicas no se pueden modificar."
OWNER_ONLY = "Solo el dueño de la colección puede hacer esto."
VIEWER_READ_ONLY = "Solo puedes jugar con esta colección, no editarla."

# Colección + nombre del dueño + permiso de quien pregunta (si es miembro).
_COLLECTION_SELECT = (
    "SELECT k.*, a.name AS owner_name, m.role AS member_role FROM collections k "
    "LEFT JOIN accounts a ON a.id = k.owner_id "
    "LEFT JOIN collection_members m ON m.collection_id = k.id AND m.owner_key = ? "
)


def _access(row: sqlite3.Row, owner: Owner | None) -> str | None:
    if row["owner_id"] is None:
        return "preset"
    if owner is not None and owner.account_id == row["owner_id"]:
        return "owner"
    return row["member_role"]


def _fetch(conn: sqlite3.Connection, collection_id: int, owner: Owner | None):
    return conn.execute(
        _COLLECTION_SELECT + "WHERE k.id = ?",
        (owner.key if owner else "", collection_id),
    ).fetchone()


def _to_model(row: sqlite3.Row, access: str) -> Collection:
    return Collection(**collection_row_to_dict(row, access, row["owner_name"]))


def visible_collection(
    conn: sqlite3.Connection, collection_id: int, owner: Owner | None
) -> tuple[sqlite3.Row, str]:
    """A collection the caller may read, and what they may do with it."""
    row = _fetch(conn, collection_id, owner)
    access = _access(row, owner) if row is not None else None
    if access is None:
        raise HTTPException(status_code=404, detail=COLLECTION_NOT_FOUND)
    return row, access


def owned_collection(
    conn: sqlite3.Connection, collection_id: int, owner: Owner
) -> sqlite3.Row:
    """Rename, delete and share: only the owner (presets are read-only)."""
    row, access = visible_collection(conn, collection_id, owner)
    if access == "preset":
        raise HTTPException(status_code=403, detail=PRESET_READ_ONLY)
    if access != "owner":
        raise HTTPException(status_code=403, detail=OWNER_ONLY)
    return row


def editable_collection(
    conn: sqlite3.Connection, collection_id: int, owner: Owner
) -> sqlite3.Row:
    """Add or import challenges: the owner or an editor."""
    row, access = visible_collection(conn, collection_id, owner)
    if access == "preset":
        raise HTTPException(status_code=403, detail=PRESET_READ_ONLY)
    if access == "viewer":
        raise HTTPException(status_code=403, detail=VIEWER_READ_ONLY)
    return row


def editable_challenge(
    conn: sqlite3.Connection, challenge_id: int, owner: Owner
) -> sqlite3.Row:
    """Change or delete a challenge: the owner or an editor of its collection.

    Challenges of presets and of collections the caller cannot see answer 404,
    as before sharing existed; a viewer gets 403.
    """
    row = conn.execute(
        "SELECT * FROM challenges WHERE id = ?", (challenge_id,)
    ).fetchone()
    collection = _fetch(conn, row["collection_id"], owner) if row is not None else None
    access = _access(collection, owner) if collection is not None else None
    if access in (None, "preset"):
        raise HTTPException(status_code=404, detail=CHALLENGE_NOT_FOUND)
    if access == "viewer":
        raise HTTPException(status_code=403, detail=VIEWER_READ_ONLY)
    return row


def visible_collection_filter(owner: Owner | None) -> tuple[str, list]:
    """SQL clause over ``collections`` selecting what the caller can read."""
    if owner is None:
        return "owner_id IS NULL", []
    member = "id IN (SELECT collection_id FROM collection_members WHERE owner_key = ?)"
    if owner.account_id is None:
        return f"(owner_id IS NULL OR {member})", [owner.key]
    return f"(owner_id IS NULL OR owner_id = ? OR {member})", [owner.account_id, owner.key]


def collection_out(
    conn: sqlite3.Connection, collection_id: int, owner: Owner | None
) -> Collection:
    row, access = visible_collection(conn, collection_id, owner)
    return _to_model(row, access)


def list_visible_collections(conn: sqlite3.Connection, owner: Owner | None) -> list[Collection]:
    """Presets first, then the caller's own, then those shared with them."""
    account_id = owner.account_id if owner else None
    rows = conn.execute(
        _COLLECTION_SELECT
        + "WHERE k.owner_id IS NULL OR k.owner_id = ? OR m.owner_key IS NOT NULL "
        "ORDER BY CASE WHEN k.owner_id IS NULL THEN 0 WHEN k.owner_id = ? THEN 1 ELSE 2 END, k.id",
        (owner.key if owner else "", account_id, account_id),
    ).fetchall()
    return [_to_model(r, _access(r, owner)) for r in rows]
