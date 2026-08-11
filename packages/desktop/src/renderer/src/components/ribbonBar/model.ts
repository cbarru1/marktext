export type RibbonIconName =
  | 'document-add'
  | 'folder-opened'
  | 'folder'
  | 'document-checked'
  | 'files'
  | 'printer'
  | 'refresh-left'
  | 'refresh-right'
  | 'list'
  | 'checked'
  | 'chat-line-square'
  | 'link'
  | 'picture'
  | 'grid'
  | 'set-up'
  | 'operation'
  | 'minus'
  | 'memo'
  | 'search'
  | 'tickets'
  | 'view'
  | 'reading'
  | 'aim'
  | 'setting'

export interface RibbonAction {
  id: string
  label: string
  command?: string
  icon?: RibbonIconName
  symbol?: string
  large?: boolean
}

export interface RibbonGroup {
  id: string
  label: string
  actions: RibbonAction[]
}

export interface RibbonTab {
  id: 'file' | 'home' | 'insert' | 'view'
  label: string
  groups: RibbonGroup[]
}

export const ribbonTabs: RibbonTab[] = [
  {
    id: 'file',
    label: 'File',
    groups: [
      {
        id: 'create-open',
        label: 'Create & Open',
        actions: [
          { id: 'new', label: 'New', command: 'file.new-tab', icon: 'document-add', large: true },
          { id: 'open', label: 'Open', command: 'file.open-file', icon: 'folder-opened', large: true },
          { id: 'folder', label: 'Folder', command: 'file.open-folder', icon: 'folder', large: true }
        ]
      },
      {
        id: 'save',
        label: 'Save',
        actions: [
          { id: 'save', label: 'Save', command: 'file.save', icon: 'document-checked', large: true },
          { id: 'save-as', label: 'Save As', command: 'file.save-as', icon: 'files', large: true }
        ]
      },
      {
        id: 'output',
        label: 'Output',
        actions: [
          { id: 'print', label: 'Print', command: 'file.print', icon: 'printer', large: true },
          { id: 'settings', label: 'Settings', command: 'file.preferences', icon: 'setting', large: true }
        ]
      }
    ]
  },
  {
    id: 'home',
    label: 'Home',
    groups: [
      {
        id: 'history',
        label: 'History',
        actions: [
          { id: 'undo', label: 'Undo', command: 'edit.undo', icon: 'refresh-left' },
          { id: 'redo', label: 'Redo', command: 'edit.redo', icon: 'refresh-right' }
        ]
      },
      {
        id: 'styles',
        label: 'Styles',
        actions: [
          { id: 'paragraph', label: 'Normal', command: 'paragraph.paragraph', symbol: '¶' },
          { id: 'heading-1', label: 'Heading 1', command: 'paragraph.heading-1', symbol: 'H1' },
          { id: 'heading-2', label: 'Heading 2', command: 'paragraph.heading-2', symbol: 'H2' },
          { id: 'heading-3', label: 'Heading 3', command: 'paragraph.heading-3', symbol: 'H3' }
        ]
      },
      {
        id: 'format',
        label: 'Text',
        actions: [
          { id: 'bold', label: 'Bold', command: 'format.strong', symbol: 'B' },
          { id: 'italic', label: 'Italic', command: 'format.emphasis', symbol: 'I' },
          { id: 'underline', label: 'Underline', command: 'format.underline', symbol: 'U' },
          { id: 'strike', label: 'Strike', command: 'format.strike', symbol: 'S' },
          { id: 'highlight', label: 'Highlight', command: 'format.highlight', symbol: 'ab' },
          { id: 'clear', label: 'Clear', command: 'format.clear-format', symbol: 'Tx' }
        ]
      },
      {
        id: 'lists',
        label: 'Paragraph',
        actions: [
          { id: 'bullets', label: 'Bullets', command: 'paragraph.bullet-list', icon: 'list' },
          { id: 'numbering', label: 'Numbering', command: 'paragraph.order-list', symbol: '1.' },
          { id: 'tasks', label: 'Tasks', command: 'paragraph.task-list', icon: 'checked' },
          { id: 'quote', label: 'Quote', command: 'paragraph.quote-block', icon: 'chat-line-square' }
        ]
      }
    ]
  },
  {
    id: 'insert',
    label: 'Insert',
    groups: [
      {
        id: 'inline',
        label: 'Inline',
        actions: [
          { id: 'link', label: 'Link', command: 'format.hyperlink', icon: 'link', large: true },
          { id: 'image', label: 'Image', command: 'format.image', icon: 'picture', large: true },
          { id: 'inline-code', label: 'Inline Code', command: 'format.inline-code', symbol: '</>', large: true }
        ]
      },
      {
        id: 'blocks',
        label: 'Blocks',
        actions: [
          { id: 'table', label: 'Table', command: 'paragraph.table', icon: 'grid', large: true },
          { id: 'code', label: 'Code Block', command: 'paragraph.code-fence', icon: 'set-up', large: true },
          { id: 'quote', label: 'Quote', command: 'paragraph.quote-block', icon: 'chat-line-square', large: true },
          { id: 'math', label: 'Math', command: 'paragraph.math-formula', icon: 'operation', large: true },
          { id: 'divider', label: 'Divider', command: 'paragraph.horizontal-line', icon: 'minus', large: true }
        ]
      }
    ]
  },
  {
    id: 'view',
    label: 'View',
    groups: [
      {
        id: 'navigation',
        label: 'Navigation',
        actions: [
          { id: 'layout.navigation', label: 'Navigation', icon: 'memo', large: true },
          { id: 'layout.files', label: 'Files', icon: 'folder', large: true },
          { id: 'layout.outline', label: 'Outline', icon: 'tickets', large: true },
          { id: 'layout.search', label: 'Search', icon: 'search', large: true }
        ]
      },
      {
        id: 'workspace',
        label: 'Workspace',
        actions: [
          { id: 'tabbar', label: 'Tab Bar', command: 'view.toggle-tabbar', icon: 'view', large: true },
          { id: 'source', label: 'Source', command: 'view.source-code-mode', icon: 'set-up', large: true }
        ]
      },
      {
        id: 'writing',
        label: 'Writing',
        actions: [
          { id: 'typewriter', label: 'Typewriter', command: 'view.typewriter-mode', icon: 'reading', large: true },
          { id: 'focus', label: 'Focus', command: 'view.focus-mode', icon: 'aim', large: true }
        ]
      }
    ]
  }
]

export const ribbonCommandIds = ribbonTabs.flatMap((tab) =>
  tab.groups.flatMap((group) => group.actions.flatMap((action) => action.command ?? []))
)
