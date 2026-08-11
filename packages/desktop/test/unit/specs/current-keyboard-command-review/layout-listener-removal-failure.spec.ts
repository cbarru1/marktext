import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  ipcMain: { handle: vi.fn(), on: vi.fn() },
  shell: { openPath: vi.fn() }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn() }
}))

vi.mock('native-keymap', () => ({
  getCurrentKeyboardLayout: vi.fn(() => ({ id: 'test-layout' })),
  getKeyMap: vi.fn(() => ({})),
  onDidChangeKeyboardLayout: vi.fn()
}))

import { keyboardLayoutMonitor } from 'main_renderer/keyboard'

describe('CURRENT KEYBOARD AND COMMAND REVIEW — layout listeners (delete this directory when fixed)', () => {
  it('removes a previously registered listener without recursing', () => {
    const listener = vi.fn()
    keyboardLayoutMonitor.addListener(listener)

    expect(() => keyboardLayoutMonitor.removeListener(listener)).not.toThrow()
    expect(keyboardLayoutMonitor.listenerCount('onDidChangeKeyboardLayout')).toBe(0)
  })
})
