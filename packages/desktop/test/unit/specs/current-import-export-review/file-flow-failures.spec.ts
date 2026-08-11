import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => {
  const handlers = new Map<string, (...args: unknown[]) => unknown>()
  const rendererSend = vi.fn()
  const printToPDF = vi.fn(() => Promise.resolve(Buffer.from('pdf')))
  const writeFile = vi.fn(() => Promise.resolve())
  const converter = vi.fn(() => Promise.resolve('# converted'))
  const pandoc = Object.assign(vi.fn(() => converter), {
    exists: vi.fn(() => true)
  })
  const win = {
    id: 17,
    webContents: {
      send: rendererSend,
      printToPDF,
      print: vi.fn()
    }
  }

  return {
    converter,
    handlers,
    pandoc,
    printToPDF,
    rendererSend,
    win,
    writeFile
  }
})

vi.mock('electron', () => ({
  app: { quit: vi.fn() },
  BrowserWindow: { fromWebContents: () => harness.win },
  dialog: {
    showMessageBox: vi.fn(),
    showOpenDialog: vi.fn(),
    showSaveDialog: vi.fn(() => Promise.resolve({
      canceled: false,
      filePath: 'C:\\exports\\document.pdf'
    }))
  },
  ipcMain: {
    emit: vi.fn(),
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
  isMarkdownFile: vi.fn(() => false)
}))
vi.mock('main_renderer/menu/actions/marktext', () => ({
  checkUpdates: vi.fn(),
  userSetting: vi.fn()
}))
vi.mock('main_renderer/menu/actions/view', () => ({ showTabBar: vi.fn() }))
vi.mock('main_renderer/commands', () => ({ COMMANDS: {} }))
vi.mock('main_renderer/config', () => ({
  EXTENSION_HASN: { pdf: '.pdf', styledHtml: '.html' },
  PANDOC_EXTENSIONS: ['docx'],
  URL_REG: /^https?:/
}))
vi.mock('main_renderer/filesystem', () => ({
  normalizeAndResolvePath: (pathname: string) => pathname,
  writeFile: harness.writeFile
}))
vi.mock('main_renderer/filesystem/markdown', () => ({ writeMarkdownFile: vi.fn() }))
vi.mock('main_renderer/utils', () => ({
  getPath: () => 'C:\\documents',
  getRecommendTitleFromMarkdownString: () => ''
}))
vi.mock('main_renderer/utils/pandoc', () => ({ default: harness.pandoc }))
vi.mock('main_renderer/i18n', () => ({ t: (key: string) => key }))

import 'main_renderer/menu/actions/file'

describe('CURRENT IMPORT/EXPORT REVIEW - file flow integrity (delete this directory when fixed)', () => {
  beforeEach(() => {
    harness.converter.mockClear()
    harness.pandoc.mockClear()
    harness.pandoc.exists.mockClear()
    harness.printToPDF.mockClear()
    harness.rendererSend.mockClear()
    harness.writeFile.mockClear()
  })

  it('imports a supported Pandoc file whose extension uses uppercase letters', async() => {
    const dropHandler = harness.handlers.get('mt::window::drop')

    await dropHandler?.({ sender: {} }, ['C:\\documents\\REPORT.DOCX'])

    await vi.waitFor(() => expect(harness.pandoc).toHaveBeenCalledWith(
      'C:\\documents\\REPORT.DOCX',
      'markdown'
    ))
  })

  it('does not treat an arbitrary filename suffix as a Pandoc extension', async() => {
    const dropHandler = harness.handlers.get('mt::window::drop')

    await dropHandler?.({ sender: {} }, ['C:\\documents\\not-really-docx'])

    expect(harness.pandoc).not.toHaveBeenCalled()
  })

  it('rejects negative custom PDF dimensions instead of passing them to Chromium', async() => {
    const exportHandler = harness.handlers.get('mt::response-export')

    await exportHandler?.({ sender: {} }, {
      type: 'pdf',
      pathname: 'C:\\documents\\document.md',
      title: 'document',
      pageOptions: {
        pageSize: 'custom',
        pageSizeHeight: 297,
        pageSizeWidth: -210
      }
    })

    expect(harness.printToPDF).not.toHaveBeenCalled()
  })
})
