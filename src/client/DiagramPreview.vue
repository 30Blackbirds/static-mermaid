<script setup lang="ts">
import { ref, onBeforeUnmount, nextTick } from 'vue'

const tab = ref<'preview' | 'code'>('preview')
const fullscreen = ref(false)
const overlay = ref<HTMLDialogElement | null>(null)
const opener = ref<HTMLButtonElement | null>(null)

let scale = 1
let panX = 0
let panY = 0
let isPanning = false
let startX = 0
let startY = 0

function openFullscreen() {
  scale = 1
  panX = 0
  panY = 0
  isPanning = false
  fullscreen.value = true
  nextTick(() => {
    // A modal dialog keeps the focus inside, and closes with Esc
    overlay.value?.showModal()
    useOwnIds()
    applyTransform()
  })
  document.body.style.overflow = 'hidden'
}

/** Runs when the dialog has closed, by its button or by Esc */
function onClosed() {
  fullscreen.value = false
  document.body.style.overflow = ''
  // Safari does not remember a button that was clicked
  opener.value?.focus()
}

onBeforeUnmount(() => {
  if (fullscreen.value) document.body.style.overflow = ''
})

function getSvgContainer(): HTMLElement | null {
  return overlay.value?.querySelector('.vp-dp-fs-svg-wrap') as HTMLElement | null
}

/** The copy would use the shapes of the diagram on the page, and that one can be hidden. */
function useOwnIds() {
  for (const el of getSvgContainer()?.querySelectorAll('*') ?? []) {
    if (el.id) el.id = `fs-${el.id}`
    for (const { name, value } of [...el.attributes]) {
      if (value.startsWith('url(#')) el.setAttribute(name, value.replace('#', '#fs-'))
      if (name === 'aria-describedby') el.setAttribute(name, `fs-${value}`)
    }
  }
}

function applyTransform() {
  const el = getSvgContainer()
  if (el) el.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`
}

function zoom(factor: number) {
  scale = Math.min(Math.max(scale * factor, 0.1), 10)
  applyTransform()
}

function pan(x: number, y: number) {
  panX += x
  panY += y
  applyTransform()
}

function onWheel(e: WheelEvent) {
  zoom(e.deltaY > 0 ? 0.9 : 1.1)
}

/** The arrows show more of the diagram on that side */
const KEYS: Record<string, () => void> = {
  '+': () => zoom(1.25),
  '=': () => zoom(1.25),
  '-': () => zoom(0.8),
  '0': resetView,
  ArrowLeft: () => pan(60, 0),
  ArrowRight: () => pan(-60, 0),
  ArrowUp: () => pan(0, 60),
  ArrowDown: () => pan(0, -60),
}

function onKeydown(e: KeyboardEvent) {
  const run = KEYS[e.key]
  if (!run || e.ctrlKey || e.metaKey || e.altKey) return
  e.preventDefault()
  run()
}

function onPointerDown(e: PointerEvent) {
  isPanning = true
  startX = e.clientX - panX
  startY = e.clientY - panY
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  if (!isPanning) return
  panX = e.clientX - startX
  panY = e.clientY - startY
  applyTransform()
}

function onPointerUp() {
  isPanning = false
}

function resetView() {
  scale = 1
  panX = 0
  panY = 0
  applyTransform()
}
</script>

<template>
  <div class="vp-diagram-preview">
    <div class="vp-dp-tabs">
      <button
        type="button"
        :class="['vp-dp-tab', { active: tab === 'preview' }]"
        :aria-pressed="tab === 'preview'"
        @click="tab = 'preview'"
      >Preview</button>
      <button
        type="button"
        :class="['vp-dp-tab', { active: tab === 'code' }]"
        :aria-pressed="tab === 'code'"
        @click="tab = 'code'"
      >Code</button>
      <button
        ref="opener"
        type="button"
        class="vp-dp-tab vp-dp-fullscreen-btn"
        aria-haspopup="dialog"
        aria-label="Fullscreen"
        @click="openFullscreen"
        title="Fullscreen"
      >
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
      </button>
    </div>
    <div v-show="tab === 'preview'" class="vp-dp-preview">
      <slot name="preview" />
    </div>
    <div v-show="tab === 'code'" class="vp-dp-code">
      <slot name="code" />
    </div>
  </div>

  <Teleport to="body">
    <dialog
      v-if="fullscreen"
      ref="overlay"
      class="vp-dp-fs-overlay"
      aria-label="Diagram"
      @close="onClosed"
      @keydown="onKeydown"
      @wheel.prevent="onWheel"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <div class="vp-dp-fs-toolbar" @pointerdown.stop @pointerup.stop>
        <button type="button" class="vp-dp-fs-btn" aria-label="Zoom out" title="Zoom out (-)" @click="zoom(0.8)">−</button>
        <button type="button" class="vp-dp-fs-btn" aria-label="Zoom in" title="Zoom in (+)" @click="zoom(1.25)">+</button>
        <button type="button" class="vp-dp-fs-btn" title="Reset view (0)" @click="resetView">Reset</button>
        <button type="button" class="vp-dp-fs-btn" aria-label="Close" title="Close (Esc)" @click="overlay?.close()">
          <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="vp-dp-fs-svg-wrap">
        <slot name="preview" />
      </div>
    </dialog>
  </Teleport>
</template>

<style>
.vp-diagram-preview {
  border: 1px solid var(--vp-c-divider, #e2e8f0);
  border-radius: 8px;
  overflow: hidden;
  margin: 16px 0;
}

.vp-dp-tabs {
  display: flex;
  gap: 0;
  border-bottom: 1px solid var(--vp-c-divider, #e2e8f0);
  background: var(--vp-c-bg-soft, #f8fafc);
}

.vp-dp-tab {
  padding: 6px 16px;
  border: none;
  background: none;
  color: var(--vp-c-text-2, #475569);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  font-family: var(--vp-font-family-base, system-ui, sans-serif);
  transition: color 0.15s, border-color 0.15s;
}

.vp-dp-tab:hover {
  color: var(--vp-c-text-1, #213547);
}

.vp-dp-tab.active {
  color: var(--vp-c-brand-1, #2563eb);
  border-bottom-color: var(--vp-c-brand-1, #2563eb);
}

.vp-dp-tab:focus-visible,
.vp-dp-fs-btn:focus-visible,
.vp-dp-source:focus-visible {
  outline: 2px solid var(--vp-c-brand-1, #2563eb);
  outline-offset: -2px;
}

.vp-dp-fullscreen-btn {
  margin-left: auto;
  display: flex;
  align-items: center;
  padding: 6px 12px;
}

.vp-dp-preview {
  padding: 24px;
  display: flex;
  justify-content: center;
  overflow-x: auto;
  background: var(--vp-c-bg, #fff);
}

.vp-dp-preview svg {
  max-width: 100%;
  height: auto;
}

.vp-dp-code pre {
  margin: 0;
  border-radius: 0;
  padding: 16px 20px;
  background: var(--vp-code-block-bg, #1e1e1e);
  overflow-x: auto;
}

.vp-dp-code code {
  font-size: 13px;
  line-height: 1.7;
  color: var(--vp-c-text-1, #213547);
  white-space: pre;
}

/* Fullscreen overlay */
.vp-dp-fs-overlay {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: none;
  color: inherit;
  background: var(--vp-c-bg, #fff);
  cursor: grab;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vp-dp-fs-overlay:active {
  cursor: grabbing;
}

.vp-dp-fs-toolbar {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 10;
  display: flex;
  gap: 8px;
}

.vp-dp-fs-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border: 1px solid var(--vp-c-divider, #e2e8f0);
  border-radius: 6px;
  background: var(--vp-c-bg-soft, #f8fafc);
  color: var(--vp-c-text-2, #475569);
  font-size: 13px;
  font-family: var(--vp-font-family-base, system-ui, sans-serif);
  cursor: pointer;
  transition: color 0.15s, background 0.15s;
}

.vp-dp-fs-btn:hover {
  color: var(--vp-c-text-1, #213547);
  background: var(--vp-c-bg-mute, #f1f5f9);
}

.vp-dp-fs-svg-wrap {
  transform-origin: center center;
  transition: transform 0.05s ease-out;
}

.vp-dp-fs-svg-wrap svg {
  max-width: none;
  max-height: none;
}
</style>
