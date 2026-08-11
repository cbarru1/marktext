import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => ({
  readFile: vi.fn()
}))

vi.mock('ced', () => ({
  default: vi.fn(() => 'ASCII')
}))

vi.mock('fs/promises', () => ({
  default: { readFile: harness.readFile }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn() }
}))

vi.mock('common/filesystem', () => ({
  isDirectory2: vi.fn(() => false)
}))

vi.mock('common/filesystem/paths', () => ({
  isMarkdownFile: vi.fn(() => true)
}))

vi.mock('main_renderer/filesystem', () => ({
  normalizeAndResolvePath: vi.fn((pathname: string) => pathname),
  writeFile: vi.fn()
}))

import { loadMarkdownFile } from 'main_renderer/filesystem/markdown'

describe('CURRENT ENCODING AND LINE-ENDING REVIEW — line-ending detection (delete this directory when fixed)', () => {
  beforeEach(() => {
    harness.readFile.mockReset()
  })

  it('detects LF when the file starts with its only newline', async() => {
    harness.readFile.mockResolvedValue(Buffer.from('\nbody', 'utf8'))

    const document = await loadMarkdownFile('/notes/leading-lf.md', 'crlf')

    expect(document.lineEnding).toBe('lf')
    expect(document.adjustLineEndingOnSave).toBe(false)
  })

  it('reports mixed endings when the LF occurrence is at the beginning', async() => {
    harness.readFile.mockResolvedValue(Buffer.from('\nbody\r\n', 'utf8'))

    const document = await loadMarkdownFile('/notes/mixed.md', 'crlf')

    expect(document.isMixedLineEndings).toBe(true)
  })
})
