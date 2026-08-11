import { describe, expect, it, vi } from 'vitest'

import { runWhenReady } from 'main_renderer/app/runWhenReady'

describe('CURRENT ELECTRON LIFECYCLE REVIEW - application readiness', () => {
  it('starts when Electron became ready during initialization', async() => {
    const listener = vi.fn()

    await runWhenReady({ whenReady: () => Promise.resolve() }, listener)

    expect(listener).toHaveBeenCalledOnce()
  })

  it('waits for Electron readiness when initialization finishes first', async() => {
    const listener = vi.fn()
    let resolveReady!: () => void
    const ready = new Promise<void>((resolve) => {
      resolveReady = resolve
    })

    const startup = runWhenReady({ whenReady: () => ready }, listener)

    expect(listener).not.toHaveBeenCalled()

    resolveReady()
    await startup

    expect(listener).toHaveBeenCalledOnce()
  })
})
