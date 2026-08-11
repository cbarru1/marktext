import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => ({
  appQuit: vi.fn(),
  unwatchByWindowId: vi.fn()
}))

vi.mock('electron', () => ({
  app: { quit: harness.appQuit },
  BrowserWindow: { fromWebContents: vi.fn() },
  ipcMain: { on: vi.fn() }
}))
vi.mock('electron-log', () => ({ default: { error: vi.fn() } }))
vi.mock('main_renderer/filesystem/watcher', () => ({
  default: class Watcher {
    close = vi.fn()
    ignoreChangedEvent = vi.fn()
    unwatchByWindowId = harness.unwatchByWindowId
  },
  WATCHER_STABILITY_POLL_INTERVAL: 100,
  WATCHER_STABILITY_THRESHOLD: 200
}))
vi.mock('main_renderer/utils/internalIpc', () => ({ onInternalChannel: vi.fn() }))

import WindowManager from 'main_renderer/app/windowManager'

describe('CURRENT ELECTRON LIFECYCLE REVIEW - macOS windows (delete this directory when fixed)', () => {
  const originalPlatform = Object.getOwnPropertyDescriptor(process, 'platform')

  beforeEach(() => {
    harness.appQuit.mockClear()
    harness.unwatchByWindowId.mockClear()
    Object.defineProperty(process, 'platform', { configurable: true, value: 'darwin' })
  })

  afterEach(() => {
    if (originalPlatform) {
      Object.defineProperty(process, 'platform', originalPlatform)
    }
  })

  it('keeps the application alive after the last macOS window closes', () => {
    const appMenu = {
      addDefaultMenu: vi.fn(),
      has: vi.fn(() => false),
      removeWindowMenu: vi.fn(),
      setActiveWindow: vi.fn(),
      updateAlwaysOnTopMenu: vi.fn()
    }
    const editorBufferStore = { handleClose: vi.fn() }
    const manager = new WindowManager(appMenu, {} as never, editorBufferStore)
    const browserWindow = { id: 23, destroy: vi.fn() }
    const window = {
      browserWindow,
      destroy: vi.fn(),
      id: 23,
      on: vi.fn(),
      removeAllListeners: vi.fn(),
      type: 'editor'
    }

    manager.add(window as never)
    manager.forceClose(browserWindow as never)

    expect(harness.appQuit).not.toHaveBeenCalled()
  })
})
