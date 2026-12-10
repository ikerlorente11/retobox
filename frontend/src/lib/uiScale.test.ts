import { beforeEach, describe, expect, it } from 'vitest'
import { UI_SCALE_KEY, applyUiScale, loadUiScale, uiScaleFactor } from './uiScale'

describe('uiScale', () => {
  beforeEach(() => localStorage.clear())

  it('por defecto es Normal, un 10 % más pequeño que el tamaño original (Grande)', () => {
    expect(loadUiScale()).toBe('m')
    expect(uiScaleFactor('m')).toBe(0.9)
    expect(uiScaleFactor('l')).toBe(1)
  })

  it('recuerda el tamaño guardado e ignora valores raros', () => {
    localStorage.setItem(UI_SCALE_KEY, 'xs')
    expect(loadUiScale()).toBe('xs')
    localStorage.setItem(UI_SCALE_KEY, 'enorme')
    expect(loadUiScale()).toBe('m')
  })

  it('los tamaños van de menor a mayor', () => {
    const f = (['xs', 's', 'm', 'l', 'xl'] as const).map(uiScaleFactor)
    expect([...f].sort((a, b) => a - b)).toEqual(f)
  })

  it('aplica el factor como variable CSS en <html>', () => {
    applyUiScale('xl')
    expect(document.documentElement.style.getPropertyValue('--ui-scale')).toBe('1.12')
  })
})
