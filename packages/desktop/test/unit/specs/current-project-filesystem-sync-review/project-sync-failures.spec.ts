import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => {
  const ipcHandlers = new Map<string, (...args: unknown[]) => void>()
  return {
    ipcHandlers,
    paste: vi.fn(() => Promise.resolve()),
    rename: vi.fn(() => Promise.resolve())
  }
})

vi.hoisted(() => {
  const splitPath = (pathname: string): string[] => pathname.split('/').filter(Boolean)
  const relative = (from: string, to: string): string => {
    const fromParts = splitPath(from)
    const toParts = splitPath(to)
    let common = 0
    while (common < fromParts.length && fromParts[common] === toParts[common]) common++
    return [...Array(fromParts.length - common).fill('..'), ...toParts.slice(common)].join('/')
  }
  const globalWithWindow = globalThis as unknown as { window?: Record<string, unknown> }
  globalWithWindow.window ??= {}
  Object.assign(globalWithWindow.window, {
    path: {
      sep: '/',
      normalize: (pathname: string) => pathname,
      basename: (pathname: string) => splitPath(pathname).pop() ?? '',
      dirname: (pathname: string) => {
        const parts = splitPath(pathname)
        parts.pop()
        return `/${parts.join('/')}`
      },
      join: (...parts: string[]) => parts.join('/').replace(/\/+/g, '/'),
      relative,
      resolve: (...parts: string[]) => parts.join('/').replace(/\/+/g, '/'),
      isAbsolute: (pathname: string) => pathname.startsWith('/'),
      extname: (pathname: string) => /\.[^./]+$/.exec(pathname)?.[0] ?? ''
    },
    fileUtils: {
      hasMarkdownExtension: (name: string) => name.toLowerCase().endsWith('.md'),
      pathExists: vi.fn(() => Promise.resolve(false)),
      isSamePathSync: (first: string, second: string) => first === second,
      isChildOfDirectory: (child: string, parent: string) => child.startsWith(`${parent}/`)
    },
    electron: {
      process: { platform: 'linux', env: { NODE_ENV: 'test' } },
      clipboard: { writeText: vi.fn() },
      shell: { showItemInFolder: vi.fn() },
      ipcRenderer: {
        send: vi.fn(),
        invoke: vi.fn(),
        on: (channel: string, handler: (...args: unknown[]) => void) => {
          harness.ipcHandlers.set(channel, handler)
        }
      }
    },
    marktext: { env: { windowId: 1 } },
    DIRNAME: ''
  })
})

vi.mock('@/services/notification', () => ({
  default: { notify: vi.fn(), name: 'notify' }
}))

vi.mock('@/util/fileSystem', () => ({
  create: vi.fn(() => Promise.resolve()),
  paste: harness.paste,
  rename: harness.rename
}))

import bus from '@/bus'
import { useEditorStore } from '@/store/editor'
import { useProjectStore } from '@/store/project'
import { addDirectory, addFile } from '@/store/treeCtrl'

const makeTree = (pathname = '/active-project') => ({
  pathname,
  name: pathname.split('/').pop() ?? pathname,
  isDirectory: true as const,
  isFile: false as const,
  isMarkdown: false as const,
  folders: [],
  files: []
})

describe('CURRENT PROJECT/FILESYSTEM SYNC REVIEW — tree reconciliation (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    harness.ipcHandlers.clear()
    bus.all.clear()
  })

  it('ignores an add-file watcher event outside the active project root', () => {
    const tree = makeTree()

    addFile(tree, {
      pathname: '/other-project/note.md',
      name: 'note.md',
      isDirectory: false,
      isFile: true,
      isMarkdown: true
    })

    expect(tree).toMatchObject({ folders: [], files: [] })
  })

  it('ignores an add-directory watcher event outside the active project root', () => {
    const tree = makeTree()

    addDirectory(tree, { pathname: '/other-project/assets' })

    expect(tree.folders).toEqual([])
  })

  it('does not replay a stale queued watcher event into a newly opened project', () => {
    const store = useProjectStore()
    store.LISTEN_FOR_UPDATE_PROJECT()
    const updateProject = harness.ipcHandlers.get('mt::update-object-tree')

    updateProject?.({}, {
      type: 'add',
      change: {
        pathname: '/old-project/stale.md',
        name: 'stale.md',
        isDirectory: false,
        isFile: true,
        isMarkdown: true
      }
    })
    store.OPEN_PROJECT('/new-project')

    expect(store.projectTree).toMatchObject({ folders: [], files: [] })
  })

  it('updates sidebar selection and rename state after a successful rename', async() => {
    const store = useProjectStore()
    store.activeItem = {
      pathname: '/project/old.md',
      name: 'old.md',
      isDirectory: false,
      isFile: true,
      isMarkdown: true
    }
    store.renameCache = '/project/old.md'

    store.RENAME_IN_SIDEBAR('new.md')
    await vi.waitFor(() => expect(harness.rename).toHaveBeenCalled())

    expect.soft(store.activeItem.pathname).toBe('/project/new.md')
    expect.soft(store.renameCache).toBeNull()
  })

  it('retargets open child tabs when a folder is moved by cut and paste', async() => {
    const projectStore = useProjectStore()
    const editorStore = useEditorStore()
    const tab = {
      id: 'open-child',
      pathname: '/project/source/note.md',
      filename: 'note.md'
    }
    editorStore.tabs = [tab] as unknown as typeof editorStore.tabs
    projectStore.activeItem = {
      pathname: '/project/destination',
      isDirectory: true
    }
    projectStore.clipboard = {
      type: 'cut',
      src: '/project/source'
    }
    projectStore.LISTEN_FOR_SIDEBAR_CONTEXT_MENU()

    bus.emit('SIDEBAR::paste')
    await vi.waitFor(() => expect(harness.paste).toHaveBeenCalledWith({
      type: 'cut',
      src: '/project/source',
      dest: '/project/destination/source'
    }))

    expect(tab.pathname).toBe('/project/destination/source/note.md')
  })
})
