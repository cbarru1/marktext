import { beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown

const harness = vi.hoisted(() => ({
  listeners: new Map<string, IpcCallback>(),
  handlers: new Map<string, IpcCallback>()
}))

vi.mock('electron', () => ({
  ipcMain: {
    on: vi.fn((channel: string, callback: IpcCallback) => {
      harness.listeners.set(channel, callback)
    }),
    handle: vi.fn((channel: string, callback: IpcCallback) => {
      harness.handlers.set(channel, callback)
    }),
    emit: vi.fn()
  },
  dialog: { showOpenDialog: vi.fn() },
  BrowserWindow: { fromWebContents: vi.fn() }
}))

vi.mock('keytar', () => ({
  default: { getPassword: vi.fn(), setPassword: vi.fn() }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn() }
}))

vi.mock('common/filesystem', () => ({
  ensureDirSync: vi.fn()
}))

vi.mock('electron-store', () => ({
  default: class {
    private data: Record<string, unknown> = {}

    get(key: string): unknown {
      return this.data[key]
    }

    set(key: string | Record<string, unknown>, value?: unknown): void {
      if (typeof key === 'string') this.data[key] = value
      else Object.assign(this.data, key)
    }

    get store(): Record<string, unknown> {
      return this.data
    }
  }
}))

import DataCenter from 'main_renderer/dataCenter'

describe('CURRENT IPC VALIDATION REVIEW — data-center payload failure (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    harness.listeners.clear()
    harness.handlers.clear()
  })

  it('stores the path payload rather than the Electron event object', () => {
    const dataCenter = new DataCenter({
      dataCenterPath: '/synthetic/data-center',
      userDataPath: '/synthetic/user-data'
    })
    const listener = harness.listeners.get('set-image-folder-path')
    if (!listener) throw new Error('set-image-folder-path listener was not registered')

    listener({ sender: {} }, '/images/chosen-by-user')

    expect(dataCenter.store.get('imageFolderPath')).toBe('/images/chosen-by-user')
  })
})
