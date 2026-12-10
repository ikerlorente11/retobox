// Enlaces para compartir colecciones: https://<web>/c/<token>. nginx (y Vite en
// desarrollo) sirven la SPA en cualquier ruta, así que la app lee el token al
// arrancar, se une a la colección y deja la barra de direcciones en "/".

const PATH_RE = /^\/c\/([A-Za-z0-9_-]{16,64})\/?$/

export function shareTokenFromPath(pathname: string): string | null {
  return PATH_RE.exec(pathname)?.[1] ?? null
}

export function shareUrl(token: string, origin = window.location.origin): string {
  return `${origin}/c/${token}`
}

// Lee el token de la URL actual (si lo hay) y la limpia para que recargar la
// página no vuelva a procesar el enlace.
export function takeShareToken(): string | null {
  const token = shareTokenFromPath(window.location.pathname)
  if (token) window.history.replaceState(null, '', '/')
  return token
}
