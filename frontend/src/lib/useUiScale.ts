import { useStore } from '../store'
import { uiScaleFactor } from './uiScale'

// Factor del tamaño elegido en Ajustes, para las medidas en px que van por JS.
export function useUiScaleFactor(): number {
  return useStore((s) => uiScaleFactor(s.uiScale))
}

// Transformaciones de las 6 caras de un cubo de lado `size` px.
export function cubeFaces(size: number): string[] {
  const half = size / 2
  return [
    `rotateY(0deg) translateZ(${half}px)`, // front
    `rotateY(180deg) translateZ(${half}px)`, // back
    `rotateY(90deg) translateZ(${half}px)`, // right
    `rotateY(-90deg) translateZ(${half}px)`, // left
    `rotateX(90deg) translateZ(${half}px)`, // top
    `rotateX(-90deg) translateZ(${half}px)`, // bottom
  ]
}
