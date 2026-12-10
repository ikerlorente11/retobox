// Cliente API — rutas relativas /api/... (mismo origen vía nginx en prod, proxy en dev)
import { getGuestKey } from './lib/guest'
import { loadLang, translate, translateApiError } from './lib/i18n'
import type {
  Account,
  AuthConfig,
  Challenge,
  ChallengeInput,
  ChallengeUpdate,
  Collection,
  CollectionInput,
  DrawRequest,
  DrawResult,
  ImportResult,
  LoginInput,
  MemberRole,
  RegisterInput,
  Sharing,
  Stats,
  User,
  UserInput,
  WordGroup,
  WordGroupInput,
} from './types'

const BASE = '/api'

// Avisa a la app cuando el backend responde 401 fuera de las rutas de auth
// (sesión caducada o acción que requiere cuenta) para abrir el login.
let onUnauthorized: (() => void) | null = null
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

export class ApiError extends Error {
  status: number
  detail: string
  constructor(status: number, detail: string) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      // La cookie de sesión identifica la cuenta; la cabecera identifica al
      // invitado (y permite fusionar sus datos al iniciar sesión).
      headers: { 'Content-Type': 'application/json', 'X-Guest-Key': getGuestKey() },
      credentials: 'same-origin',
      ...options,
    })
  } catch {
    throw new ApiError(0, translate(loadLang(), 'app.noConnection'))
  }

  if (res.status === 204) {
    return undefined as T
  }

  let data: unknown = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.()
    const raw =
      data && typeof data === 'object' && 'detail' in data
        ? (data as { detail: unknown }).detail
        : null
    let detail: string
    if (Array.isArray(raw)) {
      // 422 de Pydantic: detail es una lista de errores -> mensaje genérico.
      detail = translate(loadLang(), 'err.validation')
    } else if (typeof raw === 'string') {
      detail = translateApiError(raw)
    } else {
      detail = `Error ${res.status}`
    }
    throw new ApiError(res.status, detail)
  }

  return data as T
}

export const api = {
  // Auth
  getAuthConfig: () => request<AuthConfig>('/auth/config'),
  me: () => request<Account>('/auth/me'),
  register: (body: RegisterInput) =>
    request<Account>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (body: LoginInput) =>
    request<Account>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  loginWithGoogle: (credential: string) =>
    request<Account>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),

  // Collections
  getCollections: () => request<Collection[]>('/collections'),
  createCollection: (body: CollectionInput) =>
    request<Collection>('/collections', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateCollection: (id: number, body: CollectionInput) =>
    request<Collection>(`/collections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteCollection: (id: number) =>
    request<void>(`/collections/${id}`, { method: 'DELETE' }),
  copyCollection: (id: number) =>
    request<Collection>(`/collections/${id}/copy`, { method: 'POST' }),
  leaveCollection: (id: number) =>
    request<void>(`/collections/${id}/membership`, { method: 'DELETE' }),

  // Compartir (solo el dueño)
  getSharing: (id: number) => request<Sharing>(`/collections/${id}/sharing`),
  createShareLink: (id: number) =>
    request<Sharing>(`/collections/${id}/link`, { method: 'POST' }),
  deleteShareLink: (id: number) =>
    request<Sharing>(`/collections/${id}/link`, { method: 'DELETE' }),
  inviteMember: (id: number, email: string, role: MemberRole) =>
    request<Sharing>(`/collections/${id}/members`, {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    }),
  updateMember: (id: number, accountId: number, role: MemberRole) =>
    request<Sharing>(`/collections/${id}/members/${accountId}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),
  removeMember: (id: number, accountId: number) =>
    request<Sharing>(`/collections/${id}/members/${accountId}`, {
      method: 'DELETE',
    }),

  // Enlaces compartidos (cualquiera)
  joinShared: (token: string) =>
    request<Collection>(`/shared/${encodeURIComponent(token)}/join`, {
      method: 'POST',
    }),

  // Challenges
  getChallenges: (collectionId?: number) =>
    request<Challenge[]>(
      collectionId != null
        ? `/challenges?collection_id=${collectionId}`
        : '/challenges',
    ),
  createChallenge: (body: ChallengeInput) =>
    request<Challenge>('/challenges', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateChallenge: (id: number, body: ChallengeUpdate) =>
    request<Challenge>(`/challenges/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteChallenge: (id: number) =>
    request<void>(`/challenges/${id}`, { method: 'DELETE' }),
  importChallenges: (challenges: ChallengeInput[], collectionId?: number) =>
    request<ImportResult>('/challenges/import', {
      method: 'POST',
      body: JSON.stringify({ challenges, collection_id: collectionId }),
    }),

  // Users
  getUsers: () => request<User[]>('/users'),
  createUser: (body: UserInput) =>
    request<User>('/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteUser: (id: number) =>
    request<void>(`/users/${id}`, { method: 'DELETE' }),

  // Word groups (mezclador)
  getWordGroups: () => request<WordGroup[]>('/word-groups'),
  createWordGroup: (body: WordGroupInput) =>
    request<WordGroup>('/word-groups', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateWordGroup: (id: number, body: Partial<WordGroupInput>) =>
    request<WordGroup>(`/word-groups/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteWordGroup: (id: number) =>
    request<void>(`/word-groups/${id}`, { method: 'DELETE' }),
  importWordGroups: (groups: WordGroupInput[]) =>
    request<ImportResult>('/word-groups/import', {
      method: 'POST',
      body: JSON.stringify({ groups }),
    }),

  // Draw / reset / stats
  draw: (body: DrawRequest) =>
    request<DrawResult>('/draw', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  reset: (collectionId?: number) =>
    request<{ reset: number }>(
      collectionId != null ? `/reset?collection_id=${collectionId}` : '/reset',
      { method: 'POST' },
    ),
  getStats: (collectionId?: number) =>
    request<Stats>(
      collectionId != null ? `/stats?collection_id=${collectionId}` : '/stats',
    ),
}
