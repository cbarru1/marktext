import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => ({
  ensureDir: vi.fn(() => Promise.resolve()),
  writeFileAtomic: vi.fn(() => Promise.resolve())
}))

vi.mock('fs-extra', () => ({
  ensureDir: harness.ensureDir,
  readlinkSync: vi.fn()
}))
vi.mock('write-file-atomic', () => ({ default: harness.writeFileAtomic }))
vi.mock('common/filesystem', () => ({
  isDirectory: vi.fn(() => false),
  isFile: vi.fn(() => false),
  isSymbolicLink: vi.fn(() => false)
}))

import { writeFile } from 'main_renderer/filesystem'

describe('CURRENT IMPORT/EXPORT REVIEW - extension integrity (delete this directory when fixed)', () => {
  beforeEach(() => {
    harness.ensureDir.mockClear()
    harness.writeFileAtomic.mockClear()
  })

  it.each([
    ['HTML', 'C:\\exports\\Report.HTML', '.html'],
    ['PDF', 'C:\\exports\\Report.PDF', '.pdf']
  ])('does not duplicate an existing uppercase %s extension', async(_label, pathname, extension) => {
    await writeFile(pathname, 'exported content', extension)

    expect(harness.writeFileAtomic).toHaveBeenCalledWith(pathname, 'exported content', 'utf-8')
  })
})
