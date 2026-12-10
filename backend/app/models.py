"""Pydantic schemas reflecting the shared CONTRACT.md data model."""

from pydantic import BaseModel, Field, field_validator, model_validator


# ---------------------------------------------------------------------------
# Output models
# ---------------------------------------------------------------------------

class Challenge(BaseModel):
    id: int
    title: str
    description: str = ""
    # Personas que REALIZAN el reto (se les asigna un usuario con nombre).
    required_users: int
    # Personas TOTALES involucradas (realizan + participan). Opcional: si es
    # None solo se tiene en cuenta required_users para la elegibilidad.
    involved_users: int | None = None
    # Si es True la carta puede salir más de una vez en la misma sesión.
    repeatable: bool = False
    is_used: bool = False
    created_at: str
    # Colección a la que pertenece el reto.
    collection_id: int


class Collection(BaseModel):
    id: int
    name: str
    # Cuenta dueña; None = preset pública de solo lectura.
    owner_id: int | None = None
    preset: bool = False
    # Qué puede hacer quien pide: "preset" (pública, solo jugar), "owner",
    # "editor" (compartida: puede tocar los retos) o "viewer" (compartida: solo jugar).
    access: str = "preset"
    # Nombre del dueño (None en las públicas).
    owner_name: str | None = None
    created_at: str


class ShareLink(BaseModel):
    token: str
    created_at: str


class CollectionMember(BaseModel):
    account_id: int
    name: str
    # Solo de quien se invitó por email (el dueño ya lo escribió); None si entró por el enlace.
    email: str | None = None
    role: str  # viewer | editor
    via_link: bool


class Sharing(BaseModel):
    # Enlace activo (None = desactivado), cuentas con acceso e invitados sin
    # cuenta que entraron por el enlace (solo se cuentan).
    link: ShareLink | None = None
    members: list[CollectionMember] = []
    guests: int = 0


class SharedPreview(BaseModel):
    # Lo que se ve de una colección al abrir su enlace, antes de unirse.
    collection_id: int
    name: str
    owner_name: str
    challenges: int


ROLES = ("viewer", "editor")


class MemberInvite(BaseModel):
    email: str
    role: str = "viewer"

    @field_validator("role")
    @classmethod
    def valid_role(cls, v: str) -> str:
        if v not in ROLES:
            raise ValueError("role debe ser 'viewer' o 'editor'")
        return v


class MemberUpdate(BaseModel):
    role: str

    @field_validator("role")
    @classmethod
    def valid_role(cls, v: str) -> str:
        if v not in ROLES:
            raise ValueError("role debe ser 'viewer' o 'editor'")
        return v


class User(BaseModel):
    id: int
    name: str
    color: str


class WordGroup(BaseModel):
    id: int
    name: str
    # Palabras del grupo (cada grupo es un rodillo en el mezclador).
    words: list[str] = []
    # True para los grupos preset (públicos y de solo lectura).
    preset: bool = False
    created_at: str


class DrawResult(BaseModel):
    challenge: Challenge
    # Usuarios con nombre asignados (los que realizan el reto).
    assigned_users: list[User]
    # Participantes adicionales que quedan anónimos (involved - required).
    anonymous_count: int = 0
    remaining: int


class Stats(BaseModel):
    total: int
    used: int
    available: int
    users: int


class ResetResult(BaseModel):
    reset: int


class ImportResult(BaseModel):
    # Retos nuevos insertados y retos omitidos por estar ya en la BD (duplicados).
    imported: int
    skipped: int


class Health(BaseModel):
    status: str


class Account(BaseModel):
    id: int
    email: str
    name: str
    has_password: bool
    has_google: bool


class AuthConfig(BaseModel):
    # Client ID público de Google; None = botón de Google oculto.
    google_client_id: str | None = None


# ---------------------------------------------------------------------------
# Input models (with validation per the contract)
# ---------------------------------------------------------------------------

class ChallengeCreate(BaseModel):
    title: str
    description: str = ""
    required_users: int = Field(..., ge=1)
    involved_users: int | None = Field(default=None, ge=1)
    repeatable: bool = False
    # Opcional: si no se envía se usa la colección por defecto.
    collection_id: int | None = None

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("title no puede estar vacío")
        return v.strip()

    @model_validator(mode="after")
    def involved_ge_required(self) -> "ChallengeCreate":
        if (
            self.involved_users is not None
            and self.involved_users < self.required_users
        ):
            raise ValueError(
                "involved_users no puede ser menor que required_users"
            )
        return self


class ImportRequest(BaseModel):
    # Refleja el formato del fichero exportado: una lista de retos. Cada reto se
    # valida igual que al crearlo (título no vacío, required_users >= 1, etc.).
    # Campos volátiles del export (id, is_used, created_at) se ignoran.
    challenges: list[ChallengeCreate]
    # Colección destino de la importación (por defecto la colección por defecto).
    collection_id: int | None = None


class CollectionCreate(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("name no puede estar vacío")
        return v.strip()


class CollectionUpdate(BaseModel):
    name: str | None = None

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str | None) -> str | None:
        if v is None:
            return v
        if not v.strip():
            raise ValueError("name no puede estar vacío")
        return v.strip()


class ResetRequest(BaseModel):
    # Si se indica, solo se reinician los retos de esa colección.
    collection_id: int | None = None


class ChallengeUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    required_users: int | None = Field(default=None, ge=1)
    # involved_users es nullable de forma intencionada: enviar null lo limpia.
    # Para distinguir "no enviado" de "null" se usa model_fields_set en la ruta.
    involved_users: int | None = Field(default=None, ge=1)
    repeatable: bool | None = None

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, v: str | None) -> str | None:
        if v is None:
            return v
        if not v.strip():
            raise ValueError("title no puede estar vacío")
        return v.strip()


class UserCreate(BaseModel):
    name: str
    color: str | None = None

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("name no puede estar vacío")
        return v.strip()


def _clean_words(words: list[str]) -> list[str]:
    """Quita espacios, descarta vacías y elimina duplicados conservando el orden."""
    seen: set[str] = set()
    cleaned: list[str] = []
    for w in words:
        t = w.strip()
        if not t:
            continue
        key = t.lower()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(t)
    return cleaned


class WordGroupCreate(BaseModel):
    name: str
    words: list[str] = []

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("name no puede estar vacío")
        return v.strip()

    @field_validator("words")
    @classmethod
    def clean_words(cls, v: list[str]) -> list[str]:
        return _clean_words(v)


class WordGroupUpdate(BaseModel):
    name: str | None = None
    words: list[str] | None = None

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str | None) -> str | None:
        if v is None:
            return v
        if not v.strip():
            raise ValueError("name no puede estar vacío")
        return v.strip()

    @field_validator("words")
    @classmethod
    def clean_words(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return v
        return _clean_words(v)


class ImportGroupsRequest(BaseModel):
    # Refleja el fichero exportado: una lista de grupos. Cada grupo se valida
    # igual que al crearlo. Los duplicados (por nombre) se omiten en la ruta.
    groups: list[WordGroupCreate]


class RegisterRequest(BaseModel):
    email: str
    password: str = Field(..., min_length=8, max_length=128)
    name: str | None = None

    @field_validator("name")
    @classmethod
    def clean_name(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip()
        return v[:80] or None


class LoginRequest(BaseModel):
    email: str
    password: str = Field(..., max_length=128)


class GoogleLoginRequest(BaseModel):
    # ID token entregado por Google Identity Services en el navegador.
    credential: str = Field(..., min_length=1, max_length=4096)


class DrawRequest(BaseModel):
    mode: str = "random"
    selected_user_ids: list[int] | None = None
    # Si se indica, el sorteo solo considera retos de esa colección.
    collection_id: int | None = None

    @field_validator("mode")
    @classmethod
    def valid_mode(cls, v: str) -> str:
        if v not in ("random", "selected"):
            raise ValueError("mode debe ser 'random' o 'selected'")
        return v
