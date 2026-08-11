import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

interface CommandResult {
  id: string
  description: string
}

interface DeferredCommands {
  promise: Promise<CommandResult[]>
  resolve: (commands: CommandResult[]) => void
}

const harness = vi.hoisted(() => {
  const responses: Array<Promise<CommandResult[]>> = []
  const getCommandsWithDescriptions = vi.fn(() => responses.shift() ?? Promise.resolve([]))
  const testGlobal = globalThis as unknown as { window?: Record<string, unknown> }
  testGlobal.window ??= {}
  Object.assign(testGlobal.window, {
    electron: { ipcRenderer: { on: vi.fn() } }
  })
  return { getCommandsWithDescriptions, responses }
})

const deferred = (): DeferredCommands => {
  let resolve: DeferredCommands['resolve'] = () => {}
  const promise = new Promise<CommandResult[]>((_resolve) => {
    resolve = _resolve
  })
  return { promise, resolve }
}

vi.mock('@/commands', () => ({
  default: [],
  getCommandsWithDescriptions: harness.getCommandsWithDescriptions,
  RootCommand: class RootCommand {
    subcommands: CommandResult[] = []
  }
}))
vi.mock('@/util', () => ({ isOsx: false }))
vi.mock('electron-log', () => ({ default: { error: vi.fn() } }))

import bus from '@/bus'
import { useCommandCenterStore } from '@/store/commandCenter'

const flush = async(): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
}

describe('CURRENT ASYNC STATE REVIEW - command-description races (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    bus.all.clear()
    harness.responses.length = 0
    harness.getCommandsWithDescriptions.mockClear()
  })

  it('does not let an older language refresh replace newer command descriptions', async() => {
    harness.responses.push(Promise.resolve([{ id: 'initial', description: 'Initial' }]))
    const store = useCommandCenterStore()
    await store.LISTEN_COMMAND_CENTER_BUS()

    const olderRefresh = deferred()
    const newerRefresh = deferred()
    harness.responses.push(olderRefresh.promise, newerRefresh.promise)
    bus.emit('language-changed')
    bus.emit('language-changed')

    newerRefresh.resolve([{ id: 'newer', description: 'Newer language' }])
    await flush()
    olderRefresh.resolve([{ id: 'older', description: 'Older language' }])
    await flush()

    expect(store.rootCommand.subcommands).toEqual([
      { id: 'newer', description: 'Newer language' }
    ])
  })
})
