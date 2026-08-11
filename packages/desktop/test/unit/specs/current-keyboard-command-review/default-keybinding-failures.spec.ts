import { describe, expect, it } from 'vitest'
import keybindingsLinux from 'main_renderer/keyboard/keybindingsLinux'
import keybindingsWindows from 'main_renderer/keyboard/keybindingsWindows'

const modifierBindings = (bindings: Map<string, string>, ...modifiers: string[]): string[] => {
  return [...bindings]
    .filter(([, accelerator]) => {
      const parts = accelerator.toLowerCase().split('+')
      return accelerator !== '' && modifiers.every((modifier) => parts.includes(modifier))
    })
    .map(([id, accelerator]) => `${id}=${accelerator}`)
}

describe('CURRENT KEYBOARD AND COMMAND REVIEW — default shortcuts (delete this directory when fixed)', () => {
  it('assigns each non-empty Windows accelerator to only one command', () => {
    const owners = new Map<string, string>()
    const duplicates: string[] = []
    for (const [id, accelerator] of keybindingsWindows) {
      if (!accelerator) continue
      const normalized = accelerator.toLowerCase()
      const previous = owners.get(normalized)
      if (previous) duplicates.push(`${accelerator}: ${previous}, ${id}`)
      else owners.set(normalized, id)
    }

    expect(duplicates).toEqual([])
  })

  it('does not consume Windows Ctrl+Alt combinations used for AltGr text entry', () => {
    expect(modifierBindings(keybindingsWindows, 'ctrl', 'alt')).toEqual([])
  })

  it('does not register Linux Ctrl+Alt combinations reserved by desktop environments', () => {
    expect(modifierBindings(keybindingsLinux, 'ctrl', 'alt')).toEqual([])
  })
})
