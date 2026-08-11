import { beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown
type ProcessCallback = (error: Error | null, stdout: string, stderr?: string) => void

const harness = vi.hoisted(() => ({
  handlers: new Map<string, IpcCallback>(),
  exec: vi.fn(),
  execFile: vi.fn(),
  writeFile: vi.fn(() => Promise.resolve()),
  unlink: vi.fn(() => Promise.resolve())
}))

vi.mock('electron', () => ({
  ipcMain: {
    handle: vi.fn((channel: string, callback: IpcCallback) => {
      harness.handlers.set(channel, callback)
    })
  }
}))

vi.mock('child_process', () => ({
  exec: harness.exec,
  execFile: harness.execFile,
  default: {
    exec: harness.exec,
    execFile: harness.execFile
  }
}))

vi.mock('command-exists', () => ({
  default: { sync: vi.fn(() => true) }
}))

vi.mock('fs-extra', () => ({
  default: {
    pathExistsSync: vi.fn(() => true),
    writeFile: harness.writeFile,
    unlink: harness.unlink
  }
}))

vi.mock('common/filesystem/paths', () => ({
  isImageFile: vi.fn(() => true)
}))

import { registerUploaderHandlers } from 'main_renderer/ipc/uploader'

const getUploadHandler = (): IpcCallback => {
  const handler = harness.handlers.get('mt::uploader::upload')
  if (!handler) throw new Error('Uploader IPC handler was not registered')
  return handler
}

describe('CURRENT SECURITY REVIEW — uploader execution failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    harness.handlers.clear()
    harness.exec.mockImplementation((...args: unknown[]) => {
      const callback = args[2] as ProcessCallback
      callback(null, '{"success":true,"imgUrl":"https://example.test/image.png"}', '')
      return {}
    })
    harness.execFile.mockImplementation((...args: unknown[]) => {
      const callback = args[3] as ProcessCallback
      callback(null, 'https://example.test/image.png')
      return {}
    })
    registerUploaderHandlers()
  })

  it('does not interpolate an attacker-controlled image path into a shell command', async() => {
    const upload = getUploadHandler()

    await upload(
      {},
      {
        pathname: '/project/document.md',
        image: 'photo"; echo PWNED; #.png',
        isPath: true,
        preferences: { currentUploader: 'picgo', cliScript: '' }
      }
    )

    expect(harness.exec.mock.calls.length).toBe(0)
    expect(harness.execFile).toHaveBeenCalledWith(
      expect.any(String),
      ['u', expect.stringContaining('photo"; echo PWNED; #.png')],
      expect.any(Object),
      expect.any(Function)
    )
  })

  it('does not execute a renderer-supplied CLI program without main-process authorization', async() => {
    const upload = getUploadHandler()

    await upload(
      {},
      {
        pathname: '/project/document.md',
        image: 'photo.png',
        isPath: true,
        preferences: {
          currentUploader: 'cliScript',
          cliScript: 'C:\\Temp\\attacker-controlled.exe'
        }
      }
    )

    expect(harness.execFile.mock.calls.length).toBe(0)
  })

  it('does not expose unrelated parent-process secrets to uploader subprocesses', async() => {
    const upload = getUploadHandler()
    const variableName = 'MARKTEXT_SECURITY_TEST_SECRET'
    const previousValue = process.env[variableName]
    process.env[variableName] = 'synthetic-security-test-value'

    try {
      await upload(
        {},
        {
          pathname: '/project/document.md',
          image: 'photo.png',
          isPath: true,
          preferences: { currentUploader: 'picgo', cliScript: '' }
        }
      )

      const options = harness.execFile.mock.calls[0]?.[2] as
        | { env?: Record<string, string | undefined> }
        | undefined
      expect(options?.env?.[variableName]).toBeUndefined()
    } finally {
      if (previousValue === undefined) delete process.env[variableName]
      else process.env[variableName] = previousValue
    }
  })
})
