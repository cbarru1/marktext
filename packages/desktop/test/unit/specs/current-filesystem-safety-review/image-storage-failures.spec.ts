import path from 'path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { moveImageToFolder } from '@/util/fileSystem'

const fileUtils = {
  ensureDir: vi.fn(() => Promise.resolve()),
  isImageFile: vi.fn(() => Promise.resolve(true)),
  readFile: vi.fn(() => Promise.resolve(new Uint8Array([1, 2, 3]))),
  copy: vi.fn(() => Promise.resolve()),
  writeFile: vi.fn((_pathname: string, _data: unknown) => Promise.resolve())
}

const pathApi = {
  dirname: path.posix.dirname,
  resolve: path.posix.resolve,
  basename: path.posix.basename,
  extname: path.posix.extname,
  join: path.posix.join,
  relative: path.posix.relative
}

describe('CURRENT FILESYSTEM SAFETY REVIEW — image storage failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-06T12:00:00.000Z'))
    Object.assign(window, { fileUtils, path: pathApi })
    Object.defineProperty(window.crypto, 'subtle', {
      configurable: true,
      value: {
        digest: vi.fn(() => Promise.resolve(Uint8Array.from([0xaa]).buffer))
      }
    })
  })

  it('hashes image bytes instead of the pathname string used to locate them', async() => {
    await moveImageToFolder('/notes/document.md', 'images/photo.png', '/assets')

    expect(fileUtils.readFile).toHaveBeenCalledWith('/notes/images/photo.png')
  })

  it('does not overwrite an earlier pasted image with the same name in the same second', async() => {
    const image = {
      name: 'photo.png',
      arrayBuffer: vi.fn(() => Promise.resolve(Uint8Array.from([1, 2, 3]).buffer))
    } as unknown as File

    await moveImageToFolder('/notes/document.md', image, '/assets')
    await moveImageToFolder('/notes/document.md', image, '/assets')

    const writtenPaths = fileUtils.writeFile.mock.calls.map(([pathname]) => pathname)
    expect(new Set(writtenPaths).size).toBe(2)
  })
})
