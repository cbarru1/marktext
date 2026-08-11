import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown

const harness = vi.hoisted(() => ({
  handlers: new Map<string, IpcCallback>(),
  listeners: new Map<string, IpcCallback>(),
  clipboardHas: vi.fn((_format: string) => false),
  clipboardRead: vi.fn((_format: string) => ''),
  clipboardReadText: vi.fn(() => ''),
  clipboardWriteText: vi.fn()
}))

vi.mock('electron', () => ({
  ipcMain: {
    handle: vi.fn((channel: string, callback: IpcCallback) => {
      harness.handlers.set(channel, callback)
    }),
    on: vi.fn((channel: string, callback: IpcCallback) => {
      harness.listeners.set(channel, callback)
    })
  },
  shell: {
    openExternal: vi.fn(() => Promise.resolve()),
    openPath: vi.fn(() => Promise.resolve('')),
    showItemInFolder: vi.fn()
  },
  clipboard: {
    has: harness.clipboardHas,
    read: harness.clipboardRead,
    readText: harness.clipboardReadText,
    writeText: harness.clipboardWriteText
  }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn() }
}))

vi.mock('plist', () => ({
  parse: vi.fn(() => [])
}))

import { registerShellHandlers } from 'main_renderer/ipc/shell'

const platformDescriptor = Object.getOwnPropertyDescriptor(process, 'platform')

describe('CURRENT CROSS-PLATFORM REVIEW — Linux clipboard failure (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    harness.handlers.clear()
    harness.listeners.clear()
    Object.defineProperty(process, 'platform', { configurable: true, value: 'linux' })
    harness.clipboardHas.mockImplementation((format: string) => format === 'text/uri-list')
    harness.clipboardRead.mockImplementation((format: string) =>
      format === 'text/uri-list' ? 'file:///home/user/Pictures/photo.png\r\n' : ''
    )
    registerShellHandlers()
  })

  afterEach(() => {
    if (platformDescriptor) Object.defineProperty(process, 'platform', platformDescriptor)
  })

  it('extracts a local file path from the Linux text/uri-list clipboard format', () => {
    const handler = harness.handlers.get('mt::clipboard::guess-file-path')
    if (!handler) throw new Error('clipboard path handler was not registered')

    const result = handler({})

    expect(result).toBe('/home/user/Pictures/photo.png')
  })
})
