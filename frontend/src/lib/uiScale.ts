// Tamaño de la interfaz (Ajustes → Tamaño). Casi todas las medidas de la web
// son rem (Tailwind), así que basta con escalar el font-size de <html>: index.css
// lo calcula como base × --ui-scale. Lo poco que va en px desde JS (los
// rodillos y dados del sorteo) multiplica por uiScaleFactor().
//
// El factor 1 es el tamaño que tuvo la web hasta que existió este ajuste; ahora
// es «Grande». «Normal», el de por defecto, es un 10 % más pequeño.

export type UiScale = 'xs' | 's' | 'm' | 'l' | 'xl'

export const UI_SCALES: UiScale[] = ['xs', 's', 'm', 'l', 'xl']

const FACTORS: Record<UiScale, number> = {
  xs: 0.7,
  s: 0.8,
  m: 0.9,
  l: 1,
  xl: 1.12,
}

export const UI_SCALE_KEY = 'retobox.uiScale'

export function uiScaleFactor(scale: UiScale): number {
  return FACTORS[scale]
}

export function loadUiScale(): UiScale {
  const v = localStorage.getItem(UI_SCALE_KEY)
  return UI_SCALES.includes(v as UiScale) ? (v as UiScale) : 'm'
}

export function applyUiScale(scale: UiScale): void {
  document.documentElement.style.setProperty('--ui-scale', String(FACTORS[scale]))
}
