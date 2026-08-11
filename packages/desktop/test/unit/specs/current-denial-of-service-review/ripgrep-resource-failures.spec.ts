import { beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown

const harness = vi.hoisted(() => {
  const handlers = new Map<string, IpcCallback>()
  const listeners = new Map<string, IpcCallback>()
  const spawn = vi.fn(() => ({
    kill: vi.fn(),
    on: vi.fn(),
    stdout: { on: vi.fn() },
    stderr: { on: vi.fn() }
  }))
  return { handlers, listeners, spawn }
})

vi.mock('electron', () => ({
  ipcMain: {
    handle: vi.fn((channel: string, callback: IpcCallback) => {
      harness.handlers.set(channel, callback)
    }),
    on: vi.fn((channel: string, callback: IpcCallback) => {
      harness.listeners.set(channel, callback)
    })
  }
}))

vi.mock('child_process', () => ({
  default: { spawn: harness.spawn },
  spawn: harness.spawn
}))

vi.mock('@vscode/ripgrep', () => ({
  rgPath: '/synthetic/rg'
}))

vi.mock('electron-log', () => ({
  default: { warn: vi.fn() }
}))

import { registerRipgrepHandlers } from 'main_renderer/ipc/ripgrep'

const request = (searchId: string, directories: string[]) => ({
  searchId,
  mode: 'files',
  directories,
  pattern: '',
  options: {}
})

describe('CURRENT DENIAL-OF-SERVICE REVIEW — ripgrep resource failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    harness.handlers.clear()
    harness.listeners.clear()
    registerRipgrepHandlers()
  })

  it('bounds concurrent child processes for a request containing many directories', () => {
    const start = harness.handlers.get('mt::rg::start')
    if (!start) throw new Error('mt::rg::start handler was not registered')
    const sender = { once: vi.fn(), send: vi.fn(), isDestroyed: vi.fn(() => false) }
    const directories = Array.from({ length: 128 }, (_, index) => `/project-${index}`)

    start({ sender }, request('large-search', directories))

    expect(harness.spawn.mock.calls.length).toBeLessThanOrEqual(32)
  })

  it('registers only one sender-destruction cleanup listener across repeated searches', () => {
    const start = harness.handlers.get('mt::rg::start')
    if (!start) throw new Error('mt::rg::start handler was not registered')
    const sender = { once: vi.fn(), send: vi.fn(), isDestroyed: vi.fn(() => false) }

    for (let index = 0; index < 50; index++) {
      start({ sender }, request(`search-${index}`, [`/project-${index}`]))
    }

    expect(sender.once).toHaveBeenCalledTimes(1)
  })
})
