import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => {
  const updaterHandlers = new Map<string, (...args: unknown[]) => unknown>()
  const ipcHandlers = new Map<string, (...args: unknown[]) => unknown>()
  const rendererSend = vi.fn()
  const win = { webContents: { send: rendererSend } }
  const autoUpdater = {
    autoDownload: true,
    checkForUpdates: vi.fn(),
    downloadUpdate: vi.fn(),
    on: vi.fn((channel: string, handler: (...args: unknown[]) => unknown) => {
      updaterHandlers.set(channel, handler)
    }),
    quitAndInstall: vi.fn()
  }

  return { autoUpdater, ipcHandlers, rendererSend, updaterHandlers, win }
})

vi.mock('electron-updater', () => ({ autoUpdater: harness.autoUpdater }))
vi.mock('electron', () => ({
  BrowserWindow: { fromWebContents: () => harness.win },
  Menu: { sendActionToFirstResponder: vi.fn() },
  ipcMain: {
    emit: vi.fn(),
    on: (channel: string, handler: (...args: unknown[]) => unknown) => {
      harness.ipcHandlers.set(channel, handler)
    }
  }
}))
vi.mock('main_renderer/commands', () => ({ COMMANDS: {} }))
vi.mock('main_renderer/config', () => ({ isOsx: false }))

import { checkUpdates } from 'main_renderer/menu/actions/marktext'

describe('CURRENT ELECTRON LIFECYCLE REVIEW - updater failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    harness.autoUpdater.checkForUpdates.mockClear()
    harness.autoUpdater.downloadUpdate.mockClear()
    harness.autoUpdater.quitAndInstall.mockClear()
    harness.rendererSend.mockClear()

    // Reset the module's private running flag through its normal terminal event.
    harness.updaterHandlers.get('update-not-available')?.({})
    harness.rendererSend.mockClear()
  })

  it('allows another update check after the updater reports an error', () => {
    checkUpdates(harness.win as never)
    harness.updaterHandlers.get('error')?.(new Error('network unavailable'))

    checkUpdates(harness.win as never)

    expect(harness.autoUpdater.checkForUpdates).toHaveBeenCalledTimes(2)
  })

  it('does not quit with potentially unsaved documents before user confirmation', async() => {
    harness.updaterHandlers.get('update-downloaded')?.({})
    await new Promise((resolve) => setImmediate(resolve))

    expect(harness.autoUpdater.quitAndInstall).not.toHaveBeenCalled()
  })
})
