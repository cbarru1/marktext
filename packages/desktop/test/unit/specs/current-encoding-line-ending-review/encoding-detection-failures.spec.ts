import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => ({
  ced: vi.fn(() => 'UTF-16LE')
}))

vi.mock('ced', () => ({ default: harness.ced }))

import { guessEncoding } from 'main_renderer/filesystem/encoding'

describe('CURRENT ENCODING AND LINE-ENDING REVIEW — encoding detection (delete this directory when fixed)', () => {
  beforeEach(() => {
    harness.ced.mockReset()
    harness.ced.mockReturnValue('UTF-16LE')
  })

  it('recognizes a UTF-32 LE byte-order mark before its UTF-16 prefix', () => {
    const buffer = Buffer.from([0xff, 0xfe, 0x00, 0x00, 0x41, 0x00, 0x00, 0x00])

    expect(guessEncoding(buffer, true)).toEqual({ encoding: 'utf32le', isBom: true })
  })

  it('normalizes separators in a detected encoding to its canonical preference key', () => {
    const buffer = Buffer.from([0x61, 0x00, 0x62, 0x00])

    expect(guessEncoding(buffer, true).encoding).toBe('utf16le')
  })
})
