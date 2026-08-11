import path from 'path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown

const harness = vi.hoisted(() => ({
  handlers: new Map<string, IpcCallback>(),
  emptyDir: vi.fn(() => Promise.resolve()),
  copy: vi.fn(() => Promise.resolve()),
  ensureDir: vi.fn(() => Promise.resolve()),
  outputFile: vi.fn(() => Promise.resolve()),
  move: vi.fn(() => Promise.resolve()),
  stat: vi.fn(() => Promise.resolve()),
  writeFile: vi.fn(() => Promise.resolve()),
  readFile: vi.fn(() => Promise.resolve(Buffer.from([]))),
  pathExists: vi.fn(() => Promise.resolve(false)),
  unlink: vi.fn(() => Promise.resolve()),
  readdir: vi.fn(() => Promise.resolve([]))
}))

vi.mock('electron', () => ({
  ipcMain: {
    handle: vi.fn((channel: string, callback: IpcCallback) => {
      harness.handlers.set(channel, callback)
    })
  }
}))

vi.mock('fs-extra', () => ({
  default: {
    emptyDir: harness.emptyDir,
    copy: harness.copy,
    ensureDir: harness.ensureDir,
    outputFile: harness.outputFile,
    move: harness.move,
    stat: harness.stat,
    writeFile: harness.writeFile,
    readFile: harness.readFile,
    pathExists: harness.pathExists,
    unlink: harness.unlink,
    readdir: harness.readdir
  }
}))

vi.mock('common/filesystem', () => ({
  isFile: vi.fn(() => false),
  isDirectory: vi.fn(() => false)
}))

import { registerFsHandlers } from 'main_renderer/ipc/fs'

const getHandler = (channel: string): IpcCallback => {
  const handler = harness.handlers.get(channel)
  if (!handler) throw new Error(`IPC handler was not registered for ${channel}`)
  return handler
}

describe('CURRENT FILESYSTEM SAFETY REVIEW — destructive IPC failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    harness.handlers.clear()
    registerFsHandlers()
  })

  it('refuses to recursively empty a filesystem root', async() => {
    const emptyDir = getHandler('mt::fs::empty-dir')
    const root = path.parse(process.cwd()).root

    await emptyDir({ senderFrame: { url: 'file:///marktext/index.html' } }, root)

    expect(harness.emptyDir).not.toHaveBeenCalled()
  })

  it('rejects destructive filesystem requests from a remote renderer origin', async() => {
    const emptyDir = getHandler('mt::fs::empty-dir')

    await emptyDir({ senderFrame: { url: 'https://attacker.invalid/' } }, 'C:/safe-test-folder')

    expect(harness.emptyDir).not.toHaveBeenCalled()
  })

  it('allows a trusted renderer to empty a non-root absolute directory', async() => {
    const emptyDir = getHandler('mt::fs::empty-dir')
    const target = path.join(path.parse(process.cwd()).root, 'safe-test-folder')

    await emptyDir({ senderFrame: { url: 'file:///marktext/index.html' } }, target)

    expect(harness.emptyDir).toHaveBeenCalledWith(target)
  })

  it('does not expose file contents to a remote renderer origin', async() => {
    const readFile = getHandler('mt::fs::read-file')

    await readFile({ senderFrame: { url: 'https://attacker.invalid/' } }, 'C:/secret.txt')

    expect(harness.readFile).not.toHaveBeenCalled()
  })
})
