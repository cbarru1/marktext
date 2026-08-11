import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => {
  const handlers = new Map<string, (...args: unknown[]) => unknown>()
  const ipcEmit = vi.fn()
  const openExternal = vi.fn(() => Promise.resolve())
  const openPath = vi.fn(() => Promise.resolve(''))
  const win = {
    id: 23,
    webContents: { send: vi.fn(), printToPDF: vi.fn(), print: vi.fn() }
  }
  return { handlers, ipcEmit, openExternal, openPath, win }
})

vi.mock('electron', () => ({
  app: { quit: vi.fn() },
  BrowserWindow: { fromWebContents: () => harness.win },
  dialog: {
    showMessageBox: vi.fn(),
    showOpenDialog: vi.fn(),
    showSaveDialog: vi.fn()
  },
  ipcMain: {
    emit: harness.ipcEmit,
    on: (channel: string, handler: (...args: unknown[]) => unknown) => {
      harness.handlers.set(channel, handler)
    }
  },
  shell: { openExternal: harness.openExternal, openPath: harness.openPath }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn(), info: vi.fn(), warn: vi.fn() }
}))
vi.mock('fs-extra', () => ({ rename: vi.fn() }))
vi.mock('common/filesystem', () => ({
  exists: vi.fn(() => Promise.resolve(true)),
  isDirectory: vi.fn(() => false),
  isFile: vi.fn(() => true)
}))
vi.mock('common/filesystem/paths', () => ({
  MARKDOWN_EXTENSIONS: ['md'],
  isDangerousExecutableFile: vi.fn(() => false),
  isMarkdownFile: vi.fn((pathname: string) => /\.md$/i.test(pathname))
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
  URL_REG: /^https?:\/\//i
}))
vi.mock('main_renderer/filesystem', () => ({
  normalizeAndResolvePath: (pathname: string) => pathname,
  writeFile: vi.fn()
}))
vi.mock('main_renderer/filesystem/markdown', () => ({ writeMarkdownFile: vi.fn() }))
vi.mock('main_renderer/utils', () => ({
  getPath: () => 'C:\\notes',
  getRecommendTitleFromMarkdownString: () => ''
}))
vi.mock('main_renderer/utils/pandoc', () => ({
  default: Object.assign(vi.fn(), { exists: vi.fn(() => false) })
}))
vi.mock('main_renderer/i18n', () => ({ t: (key: string) => key }))

import 'main_renderer/menu/actions/file'

const invokeLink = async(href: string): Promise<void> => {
  const handler = harness.handlers.get('mt::format-link-click')
  if (!handler) throw new Error('Link-click handler was not registered')
  await handler({ sender: {} }, { data: { href }, dirname: 'C:\\notes' })
}

describe('CURRENT LINK NAVIGATION REVIEW — main-process routing (delete this directory when fixed)', () => {
  beforeEach(() => {
    harness.ipcEmit.mockClear()
    harness.openExternal.mockClear()
    harness.openPath.mockClear()
  })

  it('opens mail links with the external protocol handler', async() => {
    await invokeLink('mailto:reader@example.com')

    expect(harness.openExternal).toHaveBeenCalledWith('mailto:reader@example.com')
    expect(harness.openPath).not.toHaveBeenCalled()
  })

  it('opens a local Markdown filename containing a literal percent sign', async() => {
    await expect(invokeLink('100%.md')).resolves.toBeUndefined()

    expect(harness.ipcEmit).toHaveBeenCalledWith(
      'app-open-file-by-id',
      harness.win.id,
      expect.stringMatching(/100%\.md$/)
    )
  })

  it('removes the fragment before opening a linked Markdown document', async() => {
    await invokeLink('chapter.md#details')

    expect(harness.ipcEmit).toHaveBeenCalledWith(
      'app-open-file-by-id',
      harness.win.id,
      expect.stringMatching(/chapter\.md$/)
    )
    expect(harness.openPath).not.toHaveBeenCalled()
  })
})
