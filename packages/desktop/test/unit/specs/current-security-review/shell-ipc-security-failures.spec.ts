import { beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown

const harness = vi.hoisted(() => ({
  handlers: new Map<string, IpcCallback>(),
  listeners: new Map<string, IpcCallback>(),
  openExternal: vi.fn(() => Promise.resolve()),
  openPath: vi.fn(() => Promise.resolve('')),
  showItemInFolder: vi.fn(),
  writeText: vi.fn(),
  readText: vi.fn(() => ''),
  hasClipboardType: vi.fn(() => false),
  readClipboardType: vi.fn(() => Buffer.from([]))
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
    openExternal: harness.openExternal,
    openPath: harness.openPath,
    showItemInFolder: harness.showItemInFolder
  },
  clipboard: {
    writeText: harness.writeText,
    readText: harness.readText,
    has: harness.hasClipboardType,
    read: harness.readClipboardType
  }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn() }
}))

vi.mock('plist', () => ({
  parse: vi.fn(() => [])
}))

import { registerShellHandlers } from 'main_renderer/ipc/shell'

const getCallback = (callbacks: Map<string, IpcCallback>, channel: string): IpcCallback => {
  const callback = callbacks.get(channel)
  if (!callback) throw new Error(`IPC callback was not registered for ${channel}`)
  return callback
}

describe('CURRENT SECURITY REVIEW — shell IPC failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    harness.handlers.clear()
    harness.listeners.clear()
    registerShellHandlers()
  })

  it('rejects non-web protocols before passing a URL to the operating system', async() => {
    const openExternal = getCallback(harness.handlers, 'mt::shell::open-external')

    await openExternal({}, 'file:///C:/Windows/System32/calc.exe')

    expect(harness.openExternal).not.toHaveBeenCalled()
  })

  it('applies the same protocol guard to the legacy send listener', () => {
    const openExternal = getCallback(harness.listeners, 'mt::shell::open-external')

    openExternal({}, 'file:///C:/Windows/System32/calc.exe')

    expect(harness.openExternal).not.toHaveBeenCalled()
  })

  it.each(['https://marktext.cc/', 'http://example.test/', 'mailto:user@example.test'])(
    'allows the expected external protocol for %s',
    async(url) => {
      const openExternal = getCallback(harness.handlers, 'mt::shell::open-external')

      await openExternal({}, url)

      expect(harness.openExternal).toHaveBeenCalledWith(url)
    }
  )

  it('does not execute a dangerous file through the unguarded open-path IPC', async() => {
    const openPath = getCallback(harness.handlers, 'mt::shell::open-path')

    await openPath({}, 'C:\\Temp\\payload.exe')

    expect(harness.openPath).not.toHaveBeenCalled()
  })

  it('continues to open non-executable local files', async() => {
    const openPath = getCallback(harness.handlers, 'mt::shell::open-path')

    await openPath({}, 'C:\\Temp\\notes.pdf')

    expect(harness.openPath).toHaveBeenCalledWith('C:\\Temp\\notes.pdf')
  })
})
