"""Sharing collections: by link (anyone, with or without an account) and with
other accounts by email. Also copying any visible collection into your own.

* The owner turns on a link (random token). Whoever opens it joins the
  collection as a ``viewer`` (``via_link``) and plays it live with their own
  draw state; guests too. Turning the link off or renewing it removes everyone
  who only had the link.
* The owner invites an account by email as ``viewer`` (only plays) or
  ``editor`` (also adds, changes and deletes challenges). Renaming, deleting and
  sharing stay with the owner.
* Anyone with access can leave a shared collection.
"""

import re
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response

from app.access import collection_out, owned_collection, visible_collection
from app.auth import Owner, account_owner_key, normalize_email, require_account, require_owner
from app.database import _lock, get_connection, write_transaction
from app.models import (
    Collection,
    CollectionMember,
    MemberInvite,
    MemberUpdate,
    SharedPreview,
    ShareLink,
    Sharing,
)

router = APIRouter(prefix="/api")

TOKEN_RE = re.compile(r"^[A-Za-z0-9_-]{16,64}$")
LINK_NOT_FOUND = "Este enlace no existe o se ha desactivado."
NO_ACCOUNT = "No hay ninguna cuenta con ese email."
SELF_SHARE = "Esa cuenta es la tuya."
MEMBER_NOT_FOUND = "Esa persona no tiene acceso a la colección."
NOT_A_MEMBER = "Esta colección no está compartida contigo."
COPY_SUFFIX = " (copia)"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _sharing(conn, collection_id: int) -> Sharing:
    link = conn.execute(
        "SELECT token, created_at FROM collection_links WHERE collection_id = ?",
        (collection_id,),
    ).fetchone()
    rows = conn.execute(
        "SELECT a.id, a.name, a.email, m.role, m.via_link FROM collection_members m "
        "JOIN accounts a ON m.owner_key = 'u:' || a.id "
        "WHERE m.collection_id = ? ORDER BY m.via_link, m.created_at, a.id",
        (collection_id,),
    ).fetchall()
    guests = conn.execute(
        "SELECT COUNT(*) AS c FROM collection_members "
        "WHERE collection_id = ? AND owner_key LIKE 'g:%'",
        (collection_id,),
    ).fetchone()["c"]
    return Sharing(
        link=ShareLink(token=link["token"], created_at=link["created_at"]) if link else None,
        members=[
            CollectionMember(
                account_id=r["id"],
                name=r["name"],
                email=None if r["via_link"] else r["email"],
                role=r["role"],
                via_link=bool(r["via_link"]),
            )
            for r in rows
        ],
        guests=guests,
    )


def _drop_link_members(conn, collection_id: int) -> None:
    conn.execute(
        "DELETE FROM collection_members WHERE collection_id = ? AND via_link = 1",
        (collection_id,),
    )


def _member_key(conn, collection_id: int, account_id: int) -> str:
    key = account_owner_key(account_id)
    row = conn.execute(
        "SELECT 1 FROM collection_members WHERE collection_id = ? AND owner_key = ?",
        (collection_id, key),
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=MEMBER_NOT_FOUND)
    return key


def _link_collection(conn, token: str):
    if not TOKEN_RE.match(token):
        raise HTTPException(status_code=404, detail=LINK_NOT_FOUND)
    row = conn.execute(
        "SELECT k.*, a.name AS owner_name FROM collection_links l "
        "JOIN collections k ON k.id = l.collection_id "
        "JOIN accounts a ON a.id = k.owner_id WHERE l.token = ?",
        (token,),
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=LINK_NOT_FOUND)
    return row


# ---------------------------------------------------------------------------
# Owner: link and people
# ---------------------------------------------------------------------------

@router.get("/collections/{collection_id}/sharing", response_model=Sharing)
def get_sharing(collection_id: int, owner: Owner = Depends(require_account)) -> Sharing:
    conn = get_connection()
    with _lock:
        owned_collection(conn, collection_id, owner)
        return _sharing(conn, collection_id)


@router.post("/collections/{collection_id}/link", response_model=Sharing)
def create_link(collection_id: int, owner: Owner = Depends(require_account)) -> Sharing:
    """Turn the link on, or renew it: the old link stops working and whoever
    only had the old one loses access."""
    with write_transaction() as conn:
        owned_collection(conn, collection_id, owner)
        _drop_link_members(conn, collection_id)
        conn.execute(
            "INSERT INTO collection_links (collection_id, token, created_at) VALUES (?, ?, ?) "
            "ON CONFLICT(collection_id) DO UPDATE SET token = excluded.token, "
            "created_at = excluded.created_at",
            (collection_id, secrets.token_urlsafe(16), _now()),
        )
        conn.commit()
        return _sharing(conn, collection_id)


@router.delete("/collections/{collection_id}/link", response_model=Sharing)
def delete_link(collection_id: int, owner: Owner = Depends(require_account)) -> Sharing:
    with write_transaction() as conn:
        owned_collection(conn, collection_id, owner)
        conn.execute("DELETE FROM collection_links WHERE collection_id = ?", (collection_id,))
        _drop_link_members(conn, collection_id)
        conn.commit()
        return _sharing(conn, collection_id)


@router.post("/collections/{collection_id}/members", response_model=Sharing)
def invite_member(
    collection_id: int, payload: MemberInvite, owner: Owner = Depends(require_account)
) -> Sharing:
    """Share with a registered account by email. Inviting someone who already
    has access changes their role (and they no longer depend on the link)."""
    email = normalize_email(payload.email)
    with write_transaction() as conn:
        owned_collection(conn, collection_id, owner)
        account = conn.execute("SELECT id FROM accounts WHERE email = ?", (email,)).fetchone()
        if account is None:
            raise HTTPException(status_code=404, detail=NO_ACCOUNT)
        if account["id"] == owner.account_id:
            raise HTTPException(status_code=400, detail=SELF_SHARE)
        conn.execute(
            "INSERT INTO collection_members (collection_id, owner_key, role, via_link, created_at) "
            "VALUES (?, ?, ?, 0, ?) ON CONFLICT(collection_id, owner_key) DO UPDATE SET "
            "role = excluded.role, via_link = 0",
            (collection_id, account_owner_key(account["id"]), payload.role, _now()),
        )
        conn.commit()
        return _sharing(conn, collection_id)


@router.put("/collections/{collection_id}/members/{account_id}", response_model=Sharing)
def update_member(
    collection_id: int,
    account_id: int,
    payload: MemberUpdate,
    owner: Owner = Depends(require_account),
) -> Sharing:
    with write_transaction() as conn:
        owned_collection(conn, collection_id, owner)
        key = _member_key(conn, collection_id, account_id)
        # Elegido por el dueño: ya no depende del enlace.
        conn.execute(
            "UPDATE collection_members SET role = ?, via_link = 0 "
            "WHERE collection_id = ? AND owner_key = ?",
            (payload.role, collection_id, key),
        )
        conn.commit()
        return _sharing(conn, collection_id)


@router.delete("/collections/{collection_id}/members/{account_id}", response_model=Sharing)
def remove_member(
    collection_id: int, account_id: int, owner: Owner = Depends(require_account)
) -> Sharing:
    with write_transaction() as conn:
        owned_collection(conn, collection_id, owner)
        key = _member_key(conn, collection_id, account_id)
        conn.execute(
            "DELETE FROM collection_members WHERE collection_id = ? AND owner_key = ?",
            (collection_id, key),
        )
        conn.commit()
        return _sharing(conn, collection_id)


# ---------------------------------------------------------------------------
# Anyone: open a link, leave, copy
# ---------------------------------------------------------------------------

@router.get("/shared/{token}", response_model=SharedPreview)
def preview_link(token: str) -> SharedPreview:
    conn = get_connection()
    with _lock:
        row = _link_collection(conn, token)
        count = conn.execute(
            "SELECT COUNT(*) AS c FROM challenges WHERE collection_id = ?", (row["id"],)
        ).fetchone()["c"]
    return SharedPreview(
        collection_id=row["id"], name=row["name"], owner_name=row["owner_name"], challenges=count
    )


@router.post("/shared/{token}/join", response_model=Collection)
def join_link(token: str, owner: Owner = Depends(require_owner)) -> Collection:
    """Add the collection to the caller's list (as viewer). Opening it again,
    or opening it as its owner or as an invited editor, changes nothing."""
    with write_transaction() as conn:
        row = _link_collection(conn, token)
        if row["owner_id"] != owner.account_id:
            conn.execute(
                "INSERT INTO collection_members (collection_id, owner_key, role, via_link, created_at) "
                "VALUES (?, ?, 'viewer', 1, ?) ON CONFLICT(collection_id, owner_key) DO NOTHING",
                (row["id"], owner.key, _now()),
            )
            conn.commit()
        return collection_out(conn, row["id"], owner)


@router.delete("/collections/{collection_id}/membership", status_code=204)
def leave_collection(collection_id: int, owner: Owner = Depends(require_owner)) -> Response:
    with write_transaction() as conn:
        cur = conn.execute(
            "DELETE FROM collection_members WHERE collection_id = ? AND owner_key = ?",
            (collection_id, owner.key),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail=NOT_A_MEMBER)
        # Su progreso en esa colección ya no le sirve.
        conn.execute(
            "DELETE FROM draw_state WHERE owner_key = ? AND challenge_id IN "
            "(SELECT id FROM challenges WHERE collection_id = ?)",
            (owner.key, collection_id),
        )
        conn.commit()
    return Response(status_code=204)


@router.post("/collections/{collection_id}/copy", response_model=Collection, status_code=201)
def copy_collection(collection_id: int, owner: Owner = Depends(require_account)) -> Collection:
    """Copy any collection the caller can see (preset, own or shared) into a
    new collection of theirs, with all its challenges."""
    now = _now()
    with write_transaction() as conn:
        row, _access = visible_collection(conn, collection_id, owner)
        cur = conn.execute(
            "INSERT INTO collections (name, owner_id, created_at) VALUES (?, ?, ?)",
            (row["name"] + COPY_SUFFIX, owner.account_id, now),
        )
        new_id = cur.lastrowid
        conn.execute(
            "INSERT INTO challenges "
            "(title, description, required_users, involved_users, repeatable, created_at, collection_id) "
            "SELECT title, description, required_users, involved_users, repeatable, ?, ? "
            "FROM challenges WHERE collection_id = ? ORDER BY id",
            (now, new_id, collection_id),
        )
        conn.commit()
        return collection_out(conn, new_id, owner)
