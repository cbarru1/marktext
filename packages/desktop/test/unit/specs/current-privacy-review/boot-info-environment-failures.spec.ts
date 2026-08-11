import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown

const harness = vi.hoisted(() => ({
  handlers: new Map<string, IpcCallback>(),
  listeners: new Map<string, IpcCallback>()
}))

vi.mock('electron', () => ({
  app: { getPath: vi.fn(() => '/synthetic/user-data') },
  ipcMain: {
    handle: vi.fn((channel: string, callback: IpcCallback) => {
      harness.handlers.set(channel, callback)
    }),
    on: vi.fn((channel: string, callback: IpcCallback) => {
      harness.listeners.set(channel, callback)
    })
  }
}))

vi.mock('fs-extra', () => ({
  default: { pathExistsSync: vi.fn(() => false) }
}))

vi.mock('@vscode/ripgrep', () => ({
  rgPath: '/synthetic/rg'
}))

import { registerBootInfo } from 'main_renderer/ipc/bootInfo'

interface BootInfoResult {
  env: Record<string, string>
}

const originalHome = process.env.HOME
const originalPath = process.env.PATH

describe('CURRENT PRIVACY REVIEW — renderer environment disclosure (delete this directory when fixed)', () => {
  beforeAll(() => {
    process.env.HOME = '/synthetic/private-home'
    process.env.PATH = '/synthetic/private-bin'
  })

  afterAll(() => {
    if (originalHome === undefined) delete process.env.HOME
    else process.env.HOME = originalHome
    if (originalPath === undefined) delete process.env.PATH
    else process.env.PATH = originalPath
  })

  beforeEach(() => {
    harness.handlers.clear()
    harness.listeners.clear()
    registerBootInfo()
  })

  const getBootInfo = (): BootInfoResult => {
    const handler = harness.handlers.get('mt::boot-info-async')
    if (!handler) throw new Error('mt::boot-info-async handler was not registered')
    return handler({}) as BootInfoResult
  }

  it('does not expose the user home directory through the renderer bridge', () => {
    const info = getBootInfo()

    expect(Object.hasOwn(info.env, 'HOME')).toBe(false)
  })

  it('does not expose the full executable search path through the renderer bridge', () => {
    const info = getBootInfo()

    expect(Object.hasOwn(info.env, 'PATH')).toBe(false)
  })
})
