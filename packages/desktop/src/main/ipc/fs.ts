import fs from 'fs-extra'
import { statSync, constants, type Stats } from 'fs'
import path from 'path'
import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import { isFile as commonIsFile, isDirectory as commonIsDirectory } from 'common/filesystem'

interface SerializedStat {
  size: number
  mtimeMs: number
  ctimeMs: number
  isFile: boolean
  isDirectory: boolean
  isSymbolicLink: boolean
}

const serializeStat = (stats: Stats): SerializedStat => ({
  size: stats.size,
  mtimeMs: stats.mtimeMs,
  ctimeMs: stats.ctimeMs,
  isFile: stats.isFile(),
  isDirectory: stats.isDirectory(),
  isSymbolicLink: stats.isSymbolicLink()
})

const toBuffer = (data: unknown): unknown => {
  if (data == null) return data
  if (Buffer.isBuffer(data)) return data
  if (data instanceof Uint8Array) return Buffer.from(data)
  if (typeof data === 'string') return data
  if (
    typeof data === 'object' &&
    data !== null &&
    (data as { type?: string }).type === 'Buffer' &&
    Array.isArray((data as { data?: unknown }).data)
  ) {
    return Buffer.from((data as { data: number[] }).data)
  }
  return data
}

const isTrustedRenderer = (event: IpcMainInvokeEvent): boolean => {
  const frameUrl = event.senderFrame?.url
  if (!frameUrl) return false

  try {
    const url = new URL(frameUrl)
    if (url.protocol === 'file:') return true

    const developmentUrl = process.env.ELECTRON_RENDERER_URL
    return !!developmentUrl && url.origin === new URL(developmentUrl).origin
  } catch {
    return false
  }
}

const isSafeEmptyDirTarget = (target: unknown): target is string => {
  if (typeof target !== 'string' || !path.isAbsolute(target)) return false
  const resolvedTarget = path.resolve(target)
  return resolvedTarget.toLowerCase() !== path.parse(resolvedTarget).root.toLowerCase()
}

const isWindowsExecutable = (target: string): boolean => {
  const executableExtensions = (process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD')
    .split(';')
    .map((extension) => extension.trim().toLowerCase())
    .filter(Boolean)
  return executableExtensions.includes(path.extname(target).toLowerCase())
}

export const registerFsHandlers = (): void => {
  ipcMain.handle('mt::fs::is-file', (e, p: string) => isTrustedRenderer(e) && commonIsFile(p))
  ipcMain.handle(
    'mt::fs::is-directory',
    (e, p: string) => isTrustedRenderer(e) && commonIsDirectory(p)
  )
  ipcMain.handle('mt::fs::empty-dir', (e, p: string) => {
    if (!isTrustedRenderer(e) || !isSafeEmptyDirTarget(p)) return
    return fs.emptyDir(p)
  })
  ipcMain.handle('mt::fs::copy', (e, src: string, dest: string) => {
    if (!isTrustedRenderer(e)) return
    return fs.copy(src, dest)
  })
  ipcMain.handle('mt::fs::ensure-dir', (e, p: string) => {
    if (!isTrustedRenderer(e)) return
    return fs.ensureDir(p)
  })

  ipcMain.handle('mt::fs::output-file', (e, p: string, data: unknown) => {
    if (!isTrustedRenderer(e)) return
    return fs.outputFile(p, toBuffer(data) as string | NodeJS.ArrayBufferView)
  })
  ipcMain.handle('mt::fs::move', (e, src: string, dest: string) => {
    if (!isTrustedRenderer(e)) return
    return fs.move(src, dest, { overwrite: false })
  })
  ipcMain.handle('mt::fs::stat', async(e, p: string) => {
    if (!isTrustedRenderer(e)) return null
    return serializeStat(await fs.stat(p))
  })

  ipcMain.handle('mt::fs::write-file', (e, p: string, data: unknown) => {
    if (!isTrustedRenderer(e)) return
    return fs.writeFile(p, toBuffer(data) as string | NodeJS.ArrayBufferView)
  })
  ipcMain.handle('mt::fs::read-file', async(e, p: string, encoding?: BufferEncoding) => {
    if (!isTrustedRenderer(e)) return null
    return fs.readFile(p, encoding)
  })
  ipcMain.handle('mt::fs::path-exists', (e, p: string) => {
    if (!isTrustedRenderer(e)) return false
    return fs.pathExists(p)
  })
  ipcMain.handle('mt::fs::unlink', (e, p: string) => {
    if (!isTrustedRenderer(e)) return
    return fs.unlink(p)
  })
  ipcMain.handle('mt::fs::readdir', (e, p: string) => {
    if (!isTrustedRenderer(e)) return []
    return fs.readdir(p)
  })
  ipcMain.handle('mt::fs::is-executable', (e, p: string) => {
    if (!isTrustedRenderer(e)) return false
    try {
      const stat = statSync(p)
      if (process.platform === 'win32') return stat.isFile() && isWindowsExecutable(p)
      return (
        stat.isFile() &&
        (stat.mode & (constants.S_IXUSR | constants.S_IXGRP | constants.S_IXOTH)) !== 0
      )
    } catch {
      return false
    }
  })
}
