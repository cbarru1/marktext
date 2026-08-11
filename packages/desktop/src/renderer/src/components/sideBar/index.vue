<template>
  <aside
    v-show="showSideBar"
    ref="sideBar"
    class="side-bar"
    :class="{ collapsed: !rightColumn }"
    :style="[{ width: `${finalSideBarWidth}px` }]"
    aria-label="Navigation"
  >
    <template v-if="rightColumn">
      <div class="navigation-pane">
        <header class="navigation-header">
          <span>Navigation</span>
          <div class="navigation-controls">
            <button
              type="button"
              title="Collapse navigation"
              aria-label="Collapse navigation"
              @click="collapseNavigation"
            >
              <ArrowLeft />
            </button>
            <button
              type="button"
              title="Close navigation"
              aria-label="Close navigation"
              @click="closeNavigation"
            >
              <Close />
            </button>
          </div>
        </header>

        <nav
          class="navigation-tabs"
          aria-label="Navigation views"
        >
          <button
            v-for="item in sideBarIcons"
            :key="item.id"
            type="button"
            :class="{ active: item.id === rightColumn }"
            @click="handleLeftIconClick(item.id)"
          >
            <component :is="item.icon" />
            <span>{{ navigationLabel(item.id) }}</span>
          </button>
        </nav>

        <div class="right-column">
          <tree
            v-if="rightColumn === 'files'"
            :project-tree="projectTree"
            :opened-files="openedFiles"
            :tabs="tabs"
          />
          <side-bar-search v-else-if="rightColumn === 'search'" />
          <toc v-else-if="rightColumn === 'toc'" />
        </div>

        <button
          type="button"
          class="navigation-settings"
          @click="handleLeftBottomClick('settings')"
        >
          <Setting />
          <span>Settings</span>
        </button>
      </div>
      <div
        ref="dragBar"
        class="drag-bar"
      />
    </template>

    <div
      v-else
      class="collapsed-rail"
    >
      <button
        type="button"
        title="Expand navigation"
        aria-label="Expand navigation"
        @click="expandNavigation"
      >
        <ArrowRight />
      </button>
      <button
        v-for="item in sideBarIcons"
        :key="item.id"
        type="button"
        :title="navigationLabel(item.id)"
        :aria-label="navigationLabel(item.id)"
        @click="handleLeftIconClick(item.id)"
      >
        <component :is="item.icon" />
      </button>
      <button
        type="button"
        class="rail-settings"
        title="Settings"
        aria-label="Settings"
        @click="handleLeftBottomClick('settings')"
      >
        <Setting />
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { ArrowLeft, ArrowRight, Close, Setting } from '@element-plus/icons-vue'
import { storeToRefs } from 'pinia'
import { useLayoutStore } from '@/store/layout'
import { useProjectStore } from '@/store/project'
import { useEditorStore } from '@/store/editor'
import { sideBarIcons } from './help'
import Tree from './tree.vue'
import SideBarSearch from './search.vue'
import Toc from './toc.vue'
import type { TabDescriptor } from './types'

const layoutStore = useLayoutStore()
const projectStore = useProjectStore()
const editorStore = useEditorStore()

const sideBar = ref<HTMLElement | null>(null)
const dragBar = ref<HTMLDivElement | null>(null)
const openedFiles = ref<TabDescriptor[]>([])
const sideBarViewWidth = ref(280)
const lastRightColumn = ref('toc')

const { rightColumn, showSideBar, sideBarWidth } = storeToRefs(layoutStore)
const { projectTree } = storeToRefs(projectStore)
const { tabs } = storeToRefs(editorStore)

const finalSideBarWidth = computed<number>(() => {
  if (!showSideBar.value) return 0
  if (!rightColumn.value) return 48
  return sideBarViewWidth.value < 220 ? 220 : sideBarViewWidth.value
})

watch(rightColumn, (value) => {
  if (value) lastRightColumn.value = value
})

onMounted(() => {
  sideBarViewWidth.value = +sideBarWidth.value

  nextTick(() => {
    const dragBarEl = dragBar.value
    if (!dragBarEl) return
    let startX = 0
    let currentSideBarWidth = +sideBarWidth.value
    let startWidth = currentSideBarWidth

    const mouseUpHandler = (): void => {
      document.removeEventListener('mousemove', mouseMoveHandler, false)
      document.removeEventListener('mouseup', mouseUpHandler, false)
      layoutStore.CHANGE_SIDE_BAR_WIDTH(currentSideBarWidth < 220 ? 220 : currentSideBarWidth)
    }

    const mouseMoveHandler = (event: MouseEvent): void => {
      const offset = event.clientX - startX
      currentSideBarWidth = startWidth + offset
      sideBarViewWidth.value = currentSideBarWidth
    }

    const mouseDownHandler = (event: MouseEvent): void => {
      startX = event.clientX
      startWidth = +sideBarWidth.value
      document.addEventListener('mousemove', mouseMoveHandler, false)
      document.addEventListener('mouseup', mouseUpHandler, false)
    }

    dragBarEl.addEventListener('mousedown', mouseDownHandler, false)
  })
})

const navigationLabel = (id: string): string => {
  if (id === 'toc') return 'Outline'
  return id.charAt(0).toUpperCase() + id.slice(1)
}

const dispatchLayout = (): void => {
  layoutStore.DISPATCH_LAYOUT_MENU_ITEMS()
}

const handleLeftIconClick = (name: string): void => {
  if (rightColumn.value === name) return
  layoutStore.SET_LAYOUT({ rightColumn: name, showSideBar: true })
  sideBarViewWidth.value = +sideBarWidth.value
  dispatchLayout()
}

const collapseNavigation = (): void => {
  const widthToPersist = finalSideBarWidth.value
  layoutStore.SET_LAYOUT({ rightColumn: '' })
  layoutStore.CHANGE_SIDE_BAR_WIDTH(widthToPersist)
  dispatchLayout()
}

const expandNavigation = (): void => {
  handleLeftIconClick(lastRightColumn.value)
}

const closeNavigation = (): void => {
  layoutStore.SET_LAYOUT({ showSideBar: false })
  dispatchLayout()
}

const handleLeftBottomClick = (name: string): void => {
  if (name === 'settings') {
    projectStore.OPEN_SETTING_WINDOW()
  }
}
</script>

<style scoped>
.side-bar {
  display: flex;
  flex: 0 0 auto;
  min-width: 220px;
  height: 100%;
  position: relative;
  color: var(--sideBarColor);
  background: color-mix(in srgb, var(--sideBarBgColor) 92%, var(--editorBgColor));
  border-right: 1px solid var(--itemBgColor);
  box-sizing: border-box;
  user-select: none;
}

.side-bar.collapsed {
  min-width: 48px;
}

.navigation-pane {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.navigation-header {
  height: 40px;
  flex: 0 0 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 9px 0 13px;
  color: var(--sideBarTitleColor);
  font-size: 15px;
  border-bottom: 1px solid var(--itemBgColor);
}

.navigation-controls {
  display: flex;
  gap: 2px;
}

.navigation-controls button,
.navigation-tabs button,
.navigation-settings,
.collapsed-rail button {
  border: 0;
  color: inherit;
  background: transparent;
  cursor: pointer;
}

.navigation-controls button {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 3px;
}

.navigation-controls button:hover,
.collapsed-rail button:hover,
.navigation-settings:hover {
  color: var(--sideBarTitleColor);
  background: var(--sideBarItemHoverBgColor);
}

.navigation-controls svg {
  width: 14px;
}

.navigation-tabs {
  height: 38px;
  flex: 0 0 38px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  padding: 0 8px;
  border-bottom: 1px solid var(--itemBgColor);
}

.navigation-tabs button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  position: relative;
  font-size: 12px;
}

.navigation-tabs button::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 0;
  height: 2px;
  background: transparent;
}

.navigation-tabs button:hover,
.navigation-tabs button.active {
  color: var(--sideBarTitleColor);
}

.navigation-tabs button.active::after {
  background: var(--themeColor);
}

.navigation-tabs svg,
.navigation-settings svg,
.collapsed-rail svg {
  width: 16px;
  height: 16px;
}

.right-column {
  min-height: 0;
  flex: 1;
  overflow: hidden;
}

.navigation-settings {
  height: 36px;
  flex: 0 0 36px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 13px;
  border-top: 1px solid var(--itemBgColor);
  text-align: left;
}

.collapsed-rail {
  width: 48px;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 5px 0;
  box-sizing: border-box;
}

.collapsed-rail button {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 4px;
}

.collapsed-rail .rail-settings {
  margin-top: auto;
}

.drag-bar {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 4px;
  cursor: col-resize;
}

.drag-bar:hover {
  border-right: 2px solid var(--themeColor);
}
</style>
