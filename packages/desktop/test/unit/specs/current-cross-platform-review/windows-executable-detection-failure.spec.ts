import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown

const harness = vi.hoisted(() => ({
  handlers: new Map<string, IpcCallback>(),
  statSync: vi.fn(() => ({ isFile: () => true, mode: 0 }))
}))

vi.mock('electron', () => ({
  ipcMain: {
    handle: vi.fn((channel: string, callback: IpcCallback) => {
      harness.handlers.set(channel, callback)
    })
  }
}))

vi.mock('fs', () => ({
  default: {
    statSync: harness.statSync,
    constants: { S_IXUSR: 64, S_IXGRP: 8, S_IXOTH: 1 }
  },
  statSync: harness.statSync,
  constants: { S_IXUSR: 64, S_IXGRP: 8, S_IXOTH: 1 }
}))

vi.mock('fs-extra', () => ({
  default: {
    emptyDir: vi.fn(),
    copy: vi.fn(),
    ensureDir: vi.fn(),
    outputFile: vi.fn(),
    move: vi.fn(),
    stat: vi.fn(),
    writeFile: vi.fn(),
    readFile: vi.fn(),
    pathExists: vi.fn(),
    unlink: vi.fn(),
    readdir: vi.fn()
  }
}))

vi.mock('common/filesystem', () => ({
  isFile: vi.fn(() => true),
  isDirectory: vi.fn(() => false)
}))

import { registerFsHandlers } from 'main_renderer/ipc/fs'

const platformDescriptor = Object.getOwnPropertyDescriptor(process, 'platform')

describe('CURRENT CROSS-PLATFORM REVIEW — Windows executable detection failure (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    harness.handlers.clear()
    Object.defineProperty(process, 'platform', { configurable: true, value: 'win32' })
    registerFsHandlers()
  })

  afterEach(() => {
    if (platformDescriptor) Object.defineProperty(process, 'platform', platformDescriptor)
  })

  it('does not report an ordinary text file as an executable CLI uploader', () => {
    const handler = harness.handlers.get('mt::fs::is-executable')
    if (!handler) throw new Error('is-executable handler was not registered')

    const result = handler(
      { senderFrame: { url: 'file:///marktext/index.html' } },
      'C:\\notes\\readme.txt'
    )

    expect(result).toBe(false)
  })

  it('still recognizes a Windows executable file', () => {
    const handler = harness.handlers.get('mt::fs::is-executable')
    if (!handler) throw new Error('is-executable handler was not registered')

    const result = handler(
      { senderFrame: { url: 'file:///marktext/index.html' } },
      'C:\\tools\\uploader.exe'
    )

    expect(result).toBe(true)
  })
})
