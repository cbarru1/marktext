<template>
  <section
    class="ribbon"
    aria-label="Editor ribbon"
  >
    <div
      class="ribbon-tabs"
      role="tablist"
      aria-label="Ribbon tabs"
    >
      <button
        v-for="tab in ribbonTabs"
        :key="tab.id"
        type="button"
        class="ribbon-tab"
        :class="{ active: activeTab === tab.id, file: tab.id === 'file' }"
        role="tab"
        :aria-selected="activeTab === tab.id"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
      <button
        type="button"
        class="command-search"
        title="Search commands"
        @click="openCommandPalette"
      >
        <Search />
        <span>Search commands</span>
      </button>
    </div>

    <div
      class="ribbon-toolbar"
      role="tabpanel"
    >
      <div
        v-for="group in currentTab.groups"
        :key="group.id"
        class="ribbon-group"
      >
        <div class="ribbon-actions">
          <button
            v-for="action in group.actions"
            :key="action.id"
            type="button"
            class="ribbon-action"
            :class="{ large: action.large, active: isActionActive(action.id) }"
            :title="action.label"
            @click="executeAction(action)"
          >
            <component
              :is="action.icon ? iconComponents[action.icon] : undefined"
              v-if="action.icon"
              class="ribbon-icon"
            />
            <span
              v-else
              class="ribbon-symbol"
              :class="action.id"
            >{{ action.symbol }}</span>
            <span class="ribbon-label">{{ action.label }}</span>
          </button>
        </div>
        <div class="ribbon-group-label">
          {{ group.label }}
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, type Component } from 'vue'
import { storeToRefs } from 'pinia'
import {
  Aim,
  ChatLineSquare,
  Checked,
  DocumentAdd,
  DocumentChecked,
  Files,
  Folder,
  FolderOpened,
  Grid,
  Link,
  List,
  Memo,
  Minus,
  Operation,
  Picture,
  Printer,
  Reading,
  RefreshLeft,
  RefreshRight,
  Search,
  Setting,
  SetUp,
  Tickets,
  View
} from '@element-plus/icons-vue'
import bus from '@/bus'
import { useLayoutStore } from '@/store/layout'
import { usePreferencesStore } from '@/store/preferences'
import {
  ribbonTabs,
  type RibbonAction,
  type RibbonIconName,
  type RibbonTab
} from './model'

const layoutStore = useLayoutStore()
const preferencesStore = usePreferencesStore()
const { rightColumn, showSideBar, showTabBar } = storeToRefs(layoutStore)
const { sourceCode, typewriter, focus } = storeToRefs(preferencesStore)

const activeTab = ref<RibbonTab['id']>('home')

const iconComponents: Record<RibbonIconName, Component> = {
  aim: Aim,
  'chat-line-square': ChatLineSquare,
  checked: Checked,
  'document-add': DocumentAdd,
  'document-checked': DocumentChecked,
  files: Files,
  folder: Folder,
  'folder-opened': FolderOpened,
  grid: Grid,
  link: Link,
  list: List,
  memo: Memo,
  minus: Minus,
  operation: Operation,
  picture: Picture,
  printer: Printer,
  reading: Reading,
  'refresh-left': RefreshLeft,
  'refresh-right': RefreshRight,
  search: Search,
  setting: Setting,
  'set-up': SetUp,
  tickets: Tickets,
  view: View
}

const currentTab = computed<RibbonTab>(() => {
  return ribbonTabs.find((tab) => tab.id === activeTab.value) ?? ribbonTabs[1]!
})

const dispatchLayout = (view?: 'files' | 'toc' | 'search'): void => {
  layoutStore.SET_LAYOUT({
    showSideBar: true,
    rightColumn: view ?? (rightColumn.value || 'toc')
  })
  layoutStore.DISPATCH_LAYOUT_MENU_ITEMS()
}

const executeAction = (action: RibbonAction): void => {
  if (action.command) {
    bus.emit('cmd::execute', action.command)
    return
  }

  switch (action.id) {
    case 'layout.navigation':
      if (showSideBar.value) {
        layoutStore.SET_LAYOUT({ showSideBar: false })
        layoutStore.DISPATCH_LAYOUT_MENU_ITEMS()
      } else {
        dispatchLayout()
      }
      break
    case 'layout.files':
      dispatchLayout('files')
      break
    case 'layout.outline':
      dispatchLayout('toc')
      break
    case 'layout.search':
      dispatchLayout('search')
      break
  }
}

const isActionActive = (id: string): boolean => {
  switch (id) {
    case 'layout.navigation':
      return showSideBar.value
    case 'layout.files':
      return showSideBar.value && rightColumn.value === 'files'
    case 'layout.outline':
      return showSideBar.value && rightColumn.value === 'toc'
    case 'layout.search':
      return showSideBar.value && rightColumn.value === 'search'
    case 'tabbar':
      return showTabBar.value
    case 'source':
      return sourceCode.value
    case 'typewriter':
      return typewriter.value
    case 'focus':
      return focus.value
    default:
      return false
  }
}

const openCommandPalette = (): void => {
  bus.emit('show-command-palette')
}
</script>

<style scoped>
.ribbon {
  --ribbon-border: color-mix(in srgb, var(--editorColor) 14%, transparent);
  flex: 0 0 auto;
  height: 126px;
  color: var(--editorColor);
  background: color-mix(in srgb, var(--sideBarBgColor) 84%, var(--editorBgColor));
  border-bottom: 1px solid var(--ribbon-border);
  box-sizing: border-box;
  user-select: none;
  z-index: 3;
}

.ribbon-tabs {
  height: 34px;
  display: flex;
  align-items: stretch;
  gap: 2px;
  padding: 0 10px;
  border-bottom: 1px solid var(--ribbon-border);
}

.ribbon-tab,
.command-search,
.ribbon-action {
  border: 0;
  color: inherit;
  background: transparent;
  font: inherit;
  cursor: pointer;
}

.ribbon-tab {
  min-width: 62px;
  padding: 0 14px;
  position: relative;
  font-size: 13px;
}

.ribbon-tab:hover,
.ribbon-tab.active {
  background: var(--itemBgColor);
}

.ribbon-tab.active::after {
  content: '';
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 0;
  height: 2px;
  background: var(--themeColor);
}

.ribbon-tab.file {
  color: #fff;
  background: var(--themeColor);
}

.command-search {
  margin: 4px 6px 4px auto;
  min-width: 190px;
  max-width: 310px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  color: var(--editorColor50);
  background: var(--editorBgColor);
  border: 1px solid var(--ribbon-border);
  border-radius: 4px;
  text-align: left;
}

.command-search:hover {
  border-color: var(--themeColor);
  color: var(--editorColor);
}

.command-search svg {
  width: 15px;
}

.ribbon-toolbar {
  height: 91px;
  display: flex;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 4px 8px 3px;
  box-sizing: border-box;
}

.ribbon-group {
  flex: 0 0 auto;
  min-width: 78px;
  display: flex;
  flex-direction: column;
  padding: 0 7px;
  border-right: 1px solid var(--ribbon-border);
}

.ribbon-group:last-child {
  border-right: 0;
}

.ribbon-actions {
  flex: 1;
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(2, 32px);
  align-content: start;
  gap: 2px;
}

.ribbon-action {
  min-width: 34px;
  height: 30px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 7px;
  border: 1px solid transparent;
  border-radius: 3px;
  box-sizing: border-box;
  white-space: nowrap;
  font-size: 12px;
}

.ribbon-action:hover,
.ribbon-action.active {
  border-color: color-mix(in srgb, var(--themeColor) 38%, transparent);
  background: color-mix(in srgb, var(--themeColor) 13%, transparent);
}

.ribbon-action.active {
  color: var(--themeColor);
}

.ribbon-action.large {
  height: 64px;
  min-width: 58px;
  grid-row: span 2;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
}

.ribbon-icon {
  width: 17px;
  height: 17px;
}

.ribbon-action.large .ribbon-icon {
  width: 27px;
  height: 27px;
  color: var(--themeColor);
}

.ribbon-symbol {
  min-width: 20px;
  font-family: Georgia, serif;
  font-size: 17px;
  font-weight: 600;
  line-height: 1;
  text-align: center;
}

.ribbon-symbol.italic {
  font-style: italic;
}

.ribbon-symbol.underline {
  text-decoration: underline;
}

.ribbon-symbol.strike {
  text-decoration: line-through;
}

.ribbon-symbol.highlight {
  padding: 2px;
  background: #fff08a;
  color: #333;
}

.ribbon-group-label {
  height: 13px;
  color: var(--editorColor30);
  font-size: 10px;
  line-height: 13px;
  text-align: center;
  white-space: nowrap;
}

@media (max-width: 900px) {
  .command-search {
    min-width: 38px;
    max-width: 38px;
    padding: 0 10px;
  }

  .command-search span,
  .ribbon-action:not(.large) .ribbon-label {
    display: none;
  }
}
</style>
