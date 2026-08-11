import { describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => ({
  exposed: new Map<string, unknown>()
}))

vi.mock('electron', () => ({
  contextBridge: {
    exposeInMainWorld: vi.fn((name: string, value: unknown) => {
      harness.exposed.set(name, value)
    })
  },
  ipcRenderer: {
    sendSync: vi.fn((channel: string) => {
      if (channel !== 'mt::boot-info') return undefined
      return {
        platform: 'win32',
        arch: 'x64',
        versions: {},
        env: {},
        paths: {
          resources: 'C:/MarkText/resources',
          userData: 'C:/Users/test/AppData/Roaming/marktext',
          cwd: 'C:/notes',
          ripgrepBinary: 'C:/MarkText/rg.exe'
        },
        isUpdatable: false,
        MARKDOWN_INCLUSIONS: []
      }
    }),
    invoke: vi.fn(() => Promise.resolve()),
    send: vi.fn(),
    on: vi.fn(),
    once: vi.fn(),
    removeListener: vi.fn(),
    removeAllListeners: vi.fn()
  },
  webFrame: { setZoomFactor: vi.fn(), setZoomLevel: vi.fn() },
  webUtils: { getPathForFile: vi.fn() }
}))

await import('../../../../src/preload/index')

describe('CURRENT CROSS-PLATFORM REVIEW — Windows path bridge failure (delete this directory when fixed)', () => {
  it('reports the native Windows separator to renderer code that splits raw filesystem paths', () => {
    const pathApi = harness.exposed.get('path') as { sep?: string } | undefined

    expect(pathApi?.sep).toBe('\\')
  })
})
