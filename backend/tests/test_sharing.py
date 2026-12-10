"""Sharing collections by link and by email, leaving and copying."""

from conftest import ACCOUNT, GUEST_KEY, make_challenge, make_collection, make_user, register
from fastapi.testclient import TestClient

from app.main import app
from app.seed import seed_presets

OTHER = "other@example.com"


def other_account(email=OTHER, name="Otra"):
    c = TestClient(app)
    register(c, email=email, name=name)
    return c


def shared_collection(client, titles=("Uno", "Dos")):
    col = make_collection(client, "Fiesta de Iker")
    for t in titles:
        make_challenge(client, title=t, collection_id=col["id"])
    return col


def turn_on_link(client, col):
    r = client.post(f"/api/collections/{col['id']}/link")
    assert r.status_code == 200, r.text
    return r.json()["link"]["token"]


def invite(client, col, email=OTHER, role="viewer"):
    return client.post(f"/api/collections/{col['id']}/members", json={"email": email, "role": role})


# --------------------------------------------------------------------------
# Link
# --------------------------------------------------------------------------

def test_link_preview_needs_no_identity(client):
    col = shared_collection(client)
    token = turn_on_link(client, col)
    r = TestClient(app).get(f"/api/shared/{token}")
    assert r.status_code == 200
    assert r.json() == {
        "collection_id": col["id"], "name": "Fiesta de Iker", "owner_name": "Tester", "challenges": 2,
    }


def test_guest_joins_by_link_and_plays_with_own_state(client, guest):
    col = shared_collection(client)
    token = turn_on_link(client, col)

    assert guest.get(f"/api/challenges?collection_id={col['id']}").status_code == 404
    r = guest.post(f"/api/shared/{token}/join")
    assert r.status_code == 200
    joined = r.json()
    assert joined["access"] == "viewer" and joined["owner_name"] == "Tester"
    assert any(c["id"] == col["id"] for c in guest.get("/api/collections").json())

    make_user(guest, "Ana")
    assert guest.post("/api/draw", json={"mode": "random", "collection_id": col["id"]}).status_code == 200
    assert guest.get(f"/api/stats?collection_id={col['id']}").json()["used"] == 1
    # El progreso del invitado no toca el del dueño.
    assert client.get(f"/api/stats?collection_id={col['id']}").json()["used"] == 0
    # Y ve los cambios del dueño en vivo.
    make_challenge(client, title="Tres", collection_id=col["id"])
    assert len(guest.get(f"/api/challenges?collection_id={col['id']}").json()) == 3


def test_link_viewer_cannot_edit_rename_or_share(client):
    col = shared_collection(client)
    token = turn_on_link(client, col)
    other = other_account()
    other.post(f"/api/shared/{token}/join")
    ch = other.get(f"/api/challenges?collection_id={col['id']}").json()[0]

    assert other.post(
        "/api/challenges", json={"title": "X", "required_users": 1, "collection_id": col["id"]}
    ).status_code == 403
    assert other.put(f"/api/challenges/{ch['id']}", json={"title": "X"}).status_code == 403
    assert other.delete(f"/api/challenges/{ch['id']}").status_code == 403
    assert other.post(
        "/api/challenges/import", json={"challenges": [{"title": "X", "required_users": 1}], "collection_id": col["id"]}
    ).status_code == 403
    assert other.put(f"/api/collections/{col['id']}", json={"name": "X"}).status_code == 403
    assert other.delete(f"/api/collections/{col['id']}").status_code == 403
    assert other.get(f"/api/collections/{col['id']}/sharing").status_code == 403
    assert other.post(f"/api/collections/{col['id']}/link").status_code == 403


def test_owner_sees_who_joined_by_link_without_their_email(client, guest):
    col = shared_collection(client)
    token = turn_on_link(client, col)
    other_account().post(f"/api/shared/{token}/join")
    guest.post(f"/api/shared/{token}/join")
    sharing = client.get(f"/api/collections/{col['id']}/sharing").json()
    assert sharing["guests"] == 1
    assert [(m["name"], m["email"], m["role"], m["via_link"]) for m in sharing["members"]] == [
        ("Otra", None, "viewer", True)
    ]


def test_turning_off_or_renewing_link_drops_link_members_only(client, guest):
    col = shared_collection(client)
    token = turn_on_link(client, col)
    guest.post(f"/api/shared/{token}/join")
    invited = other_account()
    assert invite(client, col, role="editor").status_code == 200

    new_token = turn_on_link(client, col)  # renovar
    assert new_token != token
    assert guest.get(f"/api/challenges?collection_id={col['id']}").status_code == 404
    assert guest.post(f"/api/shared/{token}/join").status_code == 404
    assert guest.post(f"/api/shared/{new_token}/join").status_code == 200

    r = client.delete(f"/api/collections/{col['id']}/link")
    assert r.status_code == 200 and r.json()["link"] is None
    assert guest.get(f"/api/challenges?collection_id={col['id']}").status_code == 404
    assert TestClient(app).get(f"/api/shared/{new_token}").status_code == 404
    # La invitación por email sigue.
    assert [m["email"] for m in r.json()["members"]] == [OTHER]
    assert invited.get(f"/api/challenges?collection_id={col['id']}").status_code == 200


def test_invalid_link_404(guest):
    assert guest.get("/api/shared/not-a-token").status_code == 404
    assert guest.post("/api/shared/aaaaaaaaaaaaaaaaaaaaaa/join").status_code == 404


def test_owner_opening_own_link_changes_nothing(client):
    col = shared_collection(client)
    token = turn_on_link(client, col)
    r = client.post(f"/api/shared/{token}/join")
    assert r.status_code == 200 and r.json()["access"] == "owner"
    assert client.get(f"/api/collections/{col['id']}/sharing").json()["members"] == []


def test_guest_link_access_moves_to_account_on_login(client):
    col = shared_collection(client)
    token = turn_on_link(client, col)
    other_account()  # existe, pero entra desde otro navegador como invitado
    g = TestClient(app, headers={"X-Guest-Key": GUEST_KEY})
    g.post(f"/api/shared/{token}/join")
    r = g.post("/api/auth/login", json={"email": OTHER, "password": ACCOUNT["password"]})
    assert r.status_code == 200
    g.headers.pop("X-Guest-Key")
    cols = {c["id"]: c for c in g.get("/api/collections").json()}
    assert cols[col["id"]]["access"] == "viewer"
    assert client.get(f"/api/collections/{col['id']}/sharing").json()["guests"] == 0


def test_owner_logging_in_after_opening_own_link_as_guest_keeps_ownership(client):
    col = shared_collection(client)
    token = turn_on_link(client, col)
    g = TestClient(app, headers={"X-Guest-Key": GUEST_KEY})
    g.post(f"/api/shared/{token}/join")
    g.post("/api/auth/login", json={"email": ACCOUNT["email"], "password": ACCOUNT["password"]})
    g.headers.pop("X-Guest-Key")
    cols = {c["id"]: c for c in g.get("/api/collections").json()}
    assert cols[col["id"]]["access"] == "owner"
    assert client.get(f"/api/collections/{col['id']}/sharing").json()["members"] == []


# --------------------------------------------------------------------------
# People (by email)
# --------------------------------------------------------------------------

def test_invite_viewer_then_editor(client):
    col = shared_collection(client)
    other = other_account()
    r = invite(client, col)
    assert r.status_code == 200
    assert r.json()["members"] == [
        {"account_id": 2, "name": "Otra", "email": OTHER, "role": "viewer", "via_link": False}
    ]
    shared = next(c for c in other.get("/api/collections").json() if c["id"] == col["id"])
    assert shared["access"] == "viewer" and shared["owner_name"] == "Tester"
    assert other.post(
        "/api/challenges", json={"title": "X", "required_users": 1, "collection_id": col["id"]}
    ).status_code == 403

    r = client.put(f"/api/collections/{col['id']}/members/2", json={"role": "editor"})
    assert r.status_code == 200 and r.json()["members"][0]["role"] == "editor"
    created = other.post(
        "/api/challenges", json={"title": "De Otra", "required_users": 1, "collection_id": col["id"]}
    )
    assert created.status_code == 201
    assert other.put(f"/api/challenges/{created.json()['id']}", json={"title": "Editado"}).status_code == 200
    assert other.delete(f"/api/challenges/{created.json()['id']}").status_code == 204
    imp = other.post(
        "/api/challenges/import",
        json={"challenges": [{"title": "Importado", "required_users": 1}], "collection_id": col["id"]},
    )
    assert imp.json() == {"imported": 1, "skipped": 0}
    # Un editor no renombra, ni borra, ni comparte.
    assert other.put(f"/api/collections/{col['id']}", json={"name": "X"}).status_code == 403
    assert other.delete(f"/api/collections/{col['id']}").status_code == 403
    assert invite(other, col, email=ACCOUNT["email"]).status_code == 403


def test_invite_errors(client):
    col = shared_collection(client)
    assert invite(client, col, email="nadie@example.com").status_code == 404
    assert invite(client, col, email=ACCOUNT["email"]).status_code == 400
    assert invite(client, col, email="no-es-un-email").status_code == 422
    assert invite(client, col, role="admin").status_code == 422
    assert client.put(f"/api/collections/{col['id']}/members/99", json={"role": "editor"}).status_code == 404
    assert client.delete(f"/api/collections/{col['id']}/members/99").status_code == 404


def test_cannot_share_presets_or_others_collections(client):
    seed_presets()
    preset = next(c for c in client.get("/api/collections").json() if c["preset"])
    assert client.post(f"/api/collections/{preset['id']}/link").status_code == 403
    other = other_account()
    theirs = make_collection(other, "Suya")
    assert client.post(f"/api/collections/{theirs['id']}/link").status_code == 404
    assert invite(client, theirs).status_code == 404


def test_guest_cannot_share(client, guest):
    col = shared_collection(client)
    assert guest.post(f"/api/collections/{col['id']}/link").status_code == 401
    assert guest.get(f"/api/collections/{col['id']}/sharing").status_code == 401


def test_invited_member_keeps_role_when_opening_link(client):
    col = shared_collection(client)
    other = other_account()
    invite(client, col, role="editor")
    token = turn_on_link(client, col)
    r = other.post(f"/api/shared/{token}/join")
    assert r.json()["access"] == "editor"
    # Y renovar el enlace no le quita el acceso.
    turn_on_link(client, col)
    assert other.get(f"/api/challenges?collection_id={col['id']}").status_code == 200


def test_remove_member(client):
    col = shared_collection(client)
    other = other_account()
    invite(client, col)
    r = client.delete(f"/api/collections/{col['id']}/members/2")
    assert r.status_code == 200 and r.json()["members"] == []
    assert other.get(f"/api/challenges?collection_id={col['id']}").status_code == 404


def test_collections_list_order_presets_own_shared(client):
    seed_presets()
    other = other_account()
    theirs = make_collection(other, "Suya")
    invite(other, theirs, email=ACCOUNT["email"])
    accesses = [c["access"] for c in client.get("/api/collections").json()]
    assert accesses[-1] == "viewer"
    assert accesses.index("owner") > accesses.index("preset")
    assert accesses.count("owner") == 1


# --------------------------------------------------------------------------
# Leave and copy
# --------------------------------------------------------------------------

def test_leave_shared_collection(client, guest):
    col = shared_collection(client)
    token = turn_on_link(client, col)
    guest.post(f"/api/shared/{token}/join")
    make_user(guest, "Ana")
    guest.post("/api/draw", json={"mode": "random", "collection_id": col["id"]})
    assert guest.delete(f"/api/collections/{col['id']}/membership").status_code == 204
    assert all(c["id"] != col["id"] for c in guest.get("/api/collections").json())
    assert guest.delete(f"/api/collections/{col['id']}/membership").status_code == 404
    # Al volver por el enlace empieza de cero.
    guest.post(f"/api/shared/{token}/join")
    assert guest.get(f"/api/stats?collection_id={col['id']}").json()["used"] == 0


def test_owner_cannot_leave_own_collection(client):
    col = shared_collection(client)
    assert client.delete(f"/api/collections/{col['id']}/membership").status_code == 404


def test_copy_shared_collection(client):
    col = shared_collection(client, titles=("Uno", "Dos", "Tres"))
    other = other_account()
    invite(client, col)
    r = other.post(f"/api/collections/{col['id']}/copy")
    assert r.status_code == 201
    copy = r.json()
    assert copy["name"] == "Fiesta de Iker (copia)" and copy["access"] == "owner"
    titles = [c["title"] for c in other.get(f"/api/challenges?collection_id={copy['id']}").json()]
    assert titles == ["Uno", "Dos", "Tres"]
    # La copia es suya: puede editarla y el original no cambia.
    assert other.post(
        "/api/challenges", json={"title": "Cuatro", "required_users": 1, "collection_id": copy["id"]}
    ).status_code == 201
    assert len(client.get(f"/api/challenges?collection_id={col['id']}").json()) == 3


def test_copy_needs_account_and_visibility(client, guest):
    seed_presets()
    preset = next(c for c in client.get("/api/collections").json() if c["preset"])
    assert client.post(f"/api/collections/{preset['id']}/copy").status_code == 201
    assert guest.post(f"/api/collections/{preset['id']}/copy").status_code == 401
    theirs = make_collection(other_account(), "Suya")
    assert client.post(f"/api/collections/{theirs['id']}/copy").status_code == 404


def test_deleting_collection_removes_link_and_members(client, guest):
    col = shared_collection(client)
    token = turn_on_link(client, col)
    guest.post(f"/api/shared/{token}/join")
    assert client.delete(f"/api/collections/{col['id']}").status_code == 204
    assert guest.get("/api/shared/" + token).status_code == 404
    assert all(c["id"] != col["id"] for c in guest.get("/api/collections").json())
