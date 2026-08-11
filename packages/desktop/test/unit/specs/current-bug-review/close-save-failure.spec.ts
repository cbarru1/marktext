import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => {
  const handlers = new Map<string, (...args: unknown[]) => unknown>()
  const ipcEmit = vi.fn()
  const rendererSend = vi.fn()
  const writeMarkdownFile = vi.fn(() => Promise.reject(new Error('disk is read-only')))
  const win = {
    id: 41,
    webContents: {
      send: rendererSend,
      printToPDF: vi.fn(),
      print: vi.fn()
    }
  }
  const dialog = {
    showMessageBox: vi.fn()
      .mockResolvedValueOnce({ response: 0 })
      .mockResolvedValue({ response: 1 }),
    showSaveDialog: vi.fn(),
    showOpenDialog: vi.fn()
  }
  return { dialog, handlers, ipcEmit, rendererSend, win, writeMarkdownFile }
})

vi.mock('electron', () => ({
  app: { quit: vi.fn() },
  BrowserWindow: { fromWebContents: () => harness.win },
  dialog: harness.dialog,
  ipcMain: {
    emit: harness.ipcEmit,
    on: (channel: string, handler: (...args: unknown[]) => unknown) => {
      harness.handlers.set(channel, handler)
    }
  },
  shell: { openExternal: vi.fn(), openPath: vi.fn() }
}))
vi.mock('electron-log', () => ({ default: { error: vi.fn(), info: vi.fn(), warn: vi.fn() } }))
vi.mock('fs-extra', () => ({ rename: vi.fn() }))
vi.mock('common/filesystem', () => ({
  exists: vi.fn(() => Promise.resolve(false)),
  isDirectory: vi.fn(() => false),
  isFile: vi.fn(() => false)
}))
vi.mock('common/filesystem/paths', () => ({
  MARKDOWN_EXTENSIONS: ['md'],
  isDangerousExecutableFile: vi.fn(() => false),
  isMarkdownFile: vi.fn(() => true)
}))
vi.mock('main_renderer/menu/actions/marktext', () => ({
  checkUpdates: vi.fn(),
  userSetting: vi.fn()
}))
vi.mock('main_renderer/menu/actions/view', () => ({ showTabBar: vi.fn() }))
vi.mock('main_renderer/commands', () => ({ COMMANDS: {} }))
vi.mock('main_renderer/config', () => ({
  EXTENSION_HASN: {},
  PANDOC_EXTENSIONS: [],
  URL_REG: /^https?:/
}))
vi.mock('main_renderer/filesystem', () => ({
  normalizeAndResolvePath: (p: string) => p,
  writeFile: vi.fn()
}))
vi.mock('main_renderer/filesystem/markdown', () => ({
  writeMarkdownFile: harness.writeMarkdownFile
}))
vi.mock('main_renderer/utils', () => ({
  getPath: () => '/documents',
  getRecommendTitleFromMarkdownString: () => ''
}))
vi.mock('main_renderer/utils/pandoc', () => ({
  default: Object.assign(vi.fn(), { exists: vi.fn(() => false) })
}))
vi.mock('main_renderer/i18n', () => ({ t: (key: string) => key }))

import 'main_renderer/menu/actions/file'

describe('CURRENT BUG REVIEW — close-after-save-failure (delete this directory when fixed)', () => {
  beforeEach(() => {
    harness.ipcEmit.mockClear()
    harness.rendererSend.mockClear()
    harness.writeMarkdownFile.mockClear()
    harness.dialog.showMessageBox.mockReset()
    harness.dialog.showMessageBox
      .mockResolvedValueOnce({ response: 0 })
      .mockResolvedValue({ response: 1 })
  })

  it('keeps the window open when saving an unsaved tab fails', async() => {
    const closeHandler = harness.handlers.get('mt::close-window-confirm')
    expect(closeHandler).toBeTypeOf('function')

    await closeHandler?.(
      { sender: {} },
      [{
        id: 'tab-1',
        filename: 'note.md',
        pathname: '/project/note.md',
        markdown: 'unsaved text',
        options: {
          encoding: { encoding: 'utf8', isBom: false },
          lineEnding: 'lf',
          adjustLineEndingOnSave: false,
          trimTrailingNewline: 0
        }
      }]
    )

    await vi.waitFor(() => expect(harness.writeMarkdownFile).toHaveBeenCalled())
    await vi.waitFor(() =>
      expect(harness.rendererSend).toHaveBeenCalledWith(
        'mt::tab-save-failure',
        'tab-1',
        'disk is read-only'
      )
    )
    // handleResponseForSave catches the write rejection before the enclosing
    // Promise.all continuation runs. Let that continuation settle so this
    // assertion observes an erroneous queued close instead of passing early.
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(harness.ipcEmit).not.toHaveBeenCalledWith('window-close-by-id', harness.win.id)
  })
})
