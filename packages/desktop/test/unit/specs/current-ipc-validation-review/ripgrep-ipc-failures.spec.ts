import { beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown

const harness = vi.hoisted(() => {
  const handlers = new Map<string, IpcCallback>()
  const listeners = new Map<string, IpcCallback>()
  const children: Array<{
    kill: ReturnType<typeof vi.fn>
    on: ReturnType<typeof vi.fn>
    stdout: { on: ReturnType<typeof vi.fn> }
    stderr: { on: ReturnType<typeof vi.fn> }
  }> = []
  const spawn = vi.fn(() => {
    const child = {
      kill: vi.fn(),
      on: vi.fn(),
      stdout: { on: vi.fn() },
      stderr: { on: vi.fn() }
    }
    children.push(child)
    return child
  })
  return { handlers, listeners, children, spawn }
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

const sender = () => ({
  once: vi.fn(),
  send: vi.fn(),
  isDestroyed: vi.fn(() => false)
})

const request = (searchId: string, directories: string[] = ['/project']) => ({
  searchId,
  mode: 'files',
  directories,
  pattern: '',
  options: {}
})

describe('CURRENT IPC VALIDATION REVIEW — ripgrep boundary failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    harness.handlers.clear()
    harness.listeners.clear()
    harness.children.length = 0
    registerRipgrepHandlers()
  })

  it('returns the search identifier promised by the shared IPC contract', () => {
    const start = harness.handlers.get('mt::rg::start')
    if (!start) throw new Error('mt::rg::start handler was not registered')

    const result = start({ sender: sender() }, request('contract-search'))

    expect(result).toEqual({ searchId: 'contract-search' })
  })

  it('rejects a search request with no directories instead of leaving it active forever', () => {
    const start = harness.handlers.get('mt::rg::start')
    if (!start) throw new Error('mt::rg::start handler was not registered')

    expect(() => start({ sender: sender() }, request('empty-search', []))).toThrow(/directories/i)
  })

  it('does not let a different renderer cancel another window’s active search', () => {
    const start = harness.handlers.get('mt::rg::start')
    const cancel = harness.listeners.get('mt::rg::cancel')
    if (!start || !cancel) throw new Error('ripgrep IPC handlers were not registered')
    const owner = sender()
    const otherWindow = sender()

    start({ sender: owner }, request('owned-search'))
    cancel({ sender: otherWindow }, 'owned-search')

    expect(harness.children[0].kill).not.toHaveBeenCalled()
  })
})
