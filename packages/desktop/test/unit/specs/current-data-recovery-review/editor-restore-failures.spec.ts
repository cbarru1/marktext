import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => ({
  readFileSync: vi.fn(),
  loadMarkdownFile: vi.fn(),
  send: vi.fn(),
  addRecentlyUsedDocument: vi.fn()
}))

vi.mock('fs', () => ({
  default: {
    readFileSync: harness.readFileSync
  }
}))

vi.mock('electron', () => ({
  BrowserWindow: class {},
  dialog: {},
  ipcMain: { emit: vi.fn() }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn(), warn: vi.fn() }
}))

vi.mock('electron-window-state', () => ({
  default: vi.fn()
}))

vi.mock('main_renderer/filesystem/markdown', () => ({
  loadMarkdownFile: harness.loadMarkdownFile
}))

vi.mock('main_renderer/contextMenu/editor', () => ({
  showEditorContextMenu: vi.fn()
}))

vi.mock('main_renderer/spellchecker', () => ({
  switchLanguage: vi.fn()
}))

vi.mock('@hfelix/electron-localshortcut', () => ({
  electronLocalshortcut: { register: vi.fn() }
}))

import EditorWindow from 'main_renderer/windows/editor'
import { WindowLifecycle } from 'main_renderer/windows/base'

interface RestoreHarness {
  lifecycle: number
  browserWindow: { webContents: { send: typeof harness.send } }
  bufferStoreInfo: { id: string; filePath: string }
  _accessor: {
    menu: { addRecentlyUsedDocument: typeof harness.addRecentlyUsedDocument }
    preferences: {
      getPreferredEol: () => 'lf'
      getAll: () => Record<string, unknown>
    }
  }
  _openedFiles: string[]
  openFolder: ReturnType<typeof vi.fn>
  addToOpenedFiles: ReturnType<typeof vi.fn>
}

const restore = (
  EditorWindow.prototype as unknown as { _restoreAllState: (this: RestoreHarness) => void }
)._restoreAllState

const createHarness = (): RestoreHarness => ({
  lifecycle: WindowLifecycle.READY,
  browserWindow: { webContents: { send: harness.send } },
  bufferStoreInfo: { id: 'buffer-id', filePath: '/recovery/buffer.json' },
  _accessor: {
    menu: { addRecentlyUsedDocument: harness.addRecentlyUsedDocument },
    preferences: {
      getPreferredEol: () => 'lf',
      getAll: () => ({
        autoGuessEncoding: true,
        trimTrailingNewline: 2,
        autoNormalizeLineEndings: false
      })
    }
  },
  _openedFiles: [],
  openFolder: vi.fn(),
  addToOpenedFiles: vi.fn(function(this: RestoreHarness, pathname: string) {
    this._openedFiles.push(pathname)
  })
})

describe('CURRENT DATA RECOVERY REVIEW — editor restore failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('refreshes encoding and newline metadata when a saved file changed on disk', async() => {
    harness.readFileSync.mockReturnValue(
      JSON.stringify({
        tabs: [
          {
            id: 'tab-1',
            pathname: '/notes/example.md',
            filename: 'example.md',
            markdown: 'old text',
            isSaved: true,
            encoding: { encoding: 'utf8', isBom: false },
            lineEnding: 'lf',
            adjustLineEndingOnSave: false,
            trimTrailingNewline: 0,
            isMixedLineEndings: false
          }
        ]
      })
    )
    harness.loadMarkdownFile.mockResolvedValue({
      pathname: '/notes/example.md',
      filename: 'example.md',
      markdown: 'changed externally',
      encoding: { encoding: 'utf16le', isBom: true },
      lineEnding: 'crlf',
      adjustLineEndingOnSave: true,
      trimTrailingNewline: 2,
      isMixedLineEndings: true
    })

    restore.call(createHarness())
    await new Promise<void>((resolve) => setTimeout(resolve, 0))

    expect(harness.send).toHaveBeenCalledWith(
      'mt::load-state',
      expect.objectContaining({
        tabs: [
          expect.objectContaining({
            markdown: 'changed externally',
            encoding: { encoding: 'utf16le', isBom: true },
            lineEnding: 'crlf',
            adjustLineEndingOnSave: true,
            trimTrailingNewline: 2,
            isMixedLineEndings: true
          })
        ]
      })
    )
  })

  it('notifies the renderer when its recovery file cannot be parsed', () => {
    harness.readFileSync.mockReturnValue('{broken json')

    restore.call(createHarness())

    expect(harness.send).toHaveBeenCalledWith(
      'mt::show-notification',
      expect.objectContaining({ type: 'error' })
    )
  })
})
