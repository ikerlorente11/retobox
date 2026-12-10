// Tipos compartidos — reflejan CONTRACT.md (fuente de verdad)

export interface Challenge {
  id: number
  title: string
  description: string
  required_users: number // personas que realizan el reto
  involved_users: number | null // personas totales involucradas (opcional)
  repeatable: boolean // puede salir más de una vez en la misma sesión
  is_used: boolean
  created_at: string
  collection_id: number // colección a la que pertenece
}

// Colección que agrupa retos (para distintas situaciones)
export interface Collection {
  id: number
  name: string
  owner_id: number | null // cuenta dueña; null = preset pública (solo lectura)
  preset: boolean
  // Qué puedes hacer tú: pública (solo jugar), tuya, compartida contigo para
  // editar sus retos o compartida contigo solo para jugar.
  access: CollectionAccess
  owner_name: string | null // nombre del dueño (null en las públicas)
  created_at: string
}

export type CollectionAccess = 'preset' | 'owner' | 'editor' | 'viewer'

export type MemberRole = 'viewer' | 'editor'

// Con quién está compartida una colección tuya
export interface Sharing {
  link: { token: string; created_at: string } | null // null = enlace desactivado
  members: CollectionMember[]
  guests: number // personas sin cuenta que entraron por el enlace
}

export interface CollectionMember {
  account_id: number
  name: string
  email: string | null // solo de quien invitaste por email
  role: MemberRole
  via_link: boolean
}

export interface CollectionInput {
  name: string
}

export interface User {
  id: number
  name: string
  color: string // hex "#RRGGBB"
}

// Grupo de palabras del mezclador (cada grupo es un rodillo)
export interface WordGroup {
  id: number
  name: string
  words: string[]
  preset: boolean // grupo público de solo lectura
  created_at: string
}

export interface DrawResult {
  challenge: Challenge
  assigned_users: User[] // los que realizan el reto (vacío si no hay usuarios)
  anonymous_count: number // participantes adicionales anónimos (involved - required)
  remaining: number // cartas elegibles restantes tras esta (informativo)
}

export interface Stats {
  total: number
  used: number
  available: number
  users: number
}

export type DrawMode = 'random' | 'selected'

export interface DrawRequest {
  mode: DrawMode
  selected_user_ids?: number[]
  collection_id?: number
}

// Payloads de creación/edición
export interface ChallengeInput {
  title: string
  description?: string
  required_users: number
  involved_users?: number | null
  repeatable?: boolean
  collection_id?: number
}

export interface ChallengeUpdate {
  title?: string
  description?: string
  required_users?: number
  involved_users?: number | null
  repeatable?: boolean
}

export interface UserInput {
  name: string
  color?: string
}

export interface WordGroupInput {
  name: string
  words: string[]
}

// Resultado de importar un fichero de retos
export interface ImportResult {
  imported: number // retos nuevos añadidos
  skipped: number // retos omitidos por estar ya en la BD (duplicados)
}

// Cuenta registrada (email+contraseña y/o Google)
export interface Account {
  id: number
  email: string
  name: string
  has_password: boolean
  has_google: boolean
}

export interface AuthConfig {
  google_client_id: string | null // null = login con Google desactivado
}

export interface RegisterInput {
  email: string
  password: string
  name?: string
}

export interface LoginInput {
  email: string
  password: string
}

export type RevealStyle = 'slot' | 'dice'

export type Theme = 'dark' | 'light'

export type Lang = 'es' | 'en'
