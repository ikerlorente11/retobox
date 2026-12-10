import { describe, expect, it } from 'vitest'
import { shareTokenFromPath, shareUrl } from './shareLink'

describe('shareTokenFromPath', () => {
  it('lee el token de /c/<token>', () => {
    expect(shareTokenFromPath('/c/AbC_def-1234567890xy')).toBe('AbC_def-1234567890xy')
    expect(shareTokenFromPath('/c/AbC_def-1234567890xy/')).toBe('AbC_def-1234567890xy')
  })

  it('ignora otras rutas y tokens raros', () => {
    expect(shareTokenFromPath('/')).toBeNull()
    expect(shareTokenFromPath('/c/')).toBeNull()
    expect(shareTokenFromPath('/c/corto')).toBeNull()
    expect(shareTokenFromPath('/c/con espacios 1234567890')).toBeNull()
    expect(shareTokenFromPath('/x/AbC_def-1234567890xy')).toBeNull()
  })
})

describe('shareUrl', () => {
  it('construye el enlace con el origen', () => {
    expect(shareUrl('tok', 'https://retobox.example')).toBe('https://retobox.example/c/tok')
  })
})
