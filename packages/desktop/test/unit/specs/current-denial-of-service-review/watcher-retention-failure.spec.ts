import { describe, expect, it, vi } from 'vitest'

vi.mock('chokidar', () => ({
  default: { watch: vi.fn() }
}))

vi.mock('ced', () => ({
  default: () => 'UTF-8'
}))

vi.mock('common/filesystem', () => ({
  exists: vi.fn(() => Promise.resolve(false))
}))

vi.mock('common/filesystem/paths', () => ({
  hasMarkdownExtension: vi.fn(() => true),
  checkPathExcludePattern: vi.fn(() => false)
}))

vi.mock('main_renderer/filesystem/markdown', () => ({
  loadMarkdownFile: vi.fn()
}))

vi.mock('main_renderer/config', () => ({
  isLinux: false,
  isOsx: false
}))

vi.mock('main_renderer/utils', () => ({
  getUniqueId: vi.fn(() => 'watcher-id')
}))

vi.mock('electron-log', () => ({
  default: { warn: vi.fn(), error: vi.fn() }
}))

import Watcher from 'main_renderer/filesystem/watcher'

interface WatcherInternals {
  _ignoreChangeEvents: unknown[]
}

describe('CURRENT DENIAL-OF-SERVICE REVIEW — watcher retention failure (delete this directory when fixed)', () => {
  it('prunes expired save-suppression records instead of retaining them forever', async() => {
    const preferences = { getItem: vi.fn(() => false) }
    const watcher = new Watcher(preferences as never)
    for (let index = 0; index < 100; index++) {
      watcher.ignoreChangedEvent(1, `/notes/file-${index}.md`, -1)
    }

    await watcher._shouldIgnoreEvent(1, '/notes/unrelated.md', 'file', true)

    const internals = watcher as unknown as WatcherInternals
    expect(internals._ignoreChangeEvents).toHaveLength(0)
  })
})
