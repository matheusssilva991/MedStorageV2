<template>
  <div ref="containerRef" class="dropdown-wrapper">
    <button
      :class="btnClass"
      :type="btnType"
      :aria-expanded="active"
      @click="active = !active"
    >
      <span v-if="$slots.icon" class="icon-container">
        <slot name="icon"></slot>
      </span>
      <span>{{ text }}</span>
      <span class="icon-container caret">
        <font-awesome-icon icon="fa-solid fa-caret-down" />
      </span>
    </button>
    <ul v-if="active" class="dropdown" @click="active = false">
      <slot name="dropdownItens"></slot>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { ButtonHTMLAttributes, PropType } from 'vue';
import { library } from '@fortawesome/fontawesome-svg-core';
import { faCaretDown } from '@fortawesome/free-solid-svg-icons';
import { onMounted, onUnmounted, ref } from 'vue';

library.add(faCaretDown);

const active = ref(false);
const containerRef = ref<HTMLElement>();

defineProps({
  text: {
    type: String,
    required: true,
  },
  btnClass: {
    type: String,
    default: 'btn-primary',
  },
  btnType: {
    type: String as PropType<ButtonHTMLAttributes['type']>,
    default: 'button',
  },
});

function handleOutsideClick(event: MouseEvent) {
  if (
    active.value &&
    containerRef.value &&
    !containerRef.value.contains(event.target as Node)
  ) {
    active.value = false;
  }
}

onMounted(() => document.addEventListener('click', handleOutsideClick));
onUnmounted(() => document.removeEventListener('click', handleOutsideClick));
</script>

<style scoped>
.dropdown-wrapper {
  position: relative;
}

button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius);
  padding: 0.45rem 0.9rem;
  font-family: inherit;
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
  min-width: fit-content;
  gap: 0.5rem;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

.btn-primary {
  border: 1px solid var(--color-border-surface);
  background-color: var(--color-surface-subtle);
  color: var(--color-heading);
}

.btn-primary:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-soft);
  color: var(--color-primary);
}

.icon-container {
  display: inline-flex;
  align-items: center;
  color: var(--color-primary);
}

.caret {
  color: var(--color-text-muted);
  font-size: 0.85rem;
}

.dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 0.4rem);
  min-width: 190px;
  background-color: var(--color-background-box);
  border-radius: var(--border-radius);
  box-shadow: var(--shadow-lg);
  z-index: 60;
  border: 1px solid var(--color-dropdown-border);
  padding: 0.35rem;
  list-style: none;
  margin: 0;
}

.dropdown:deep(li) {
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.93rem;
  font-weight: 500;
  color: var(--color-text-body);
  transition: background-color 0.14s ease, color 0.14s ease;
}

.dropdown:deep(li:hover) {
  background-color: var(--color-primary-soft);
  color: var(--color-primary);
}
</style>
