<template>
  <Teleport to="body">
    <transition name="fade">
      <div class="confirm-dialog-container" v-show="open" @click.self="close">
        <transition name="drop-in">
          <div
            class="confirm-dialog-inner"
            v-show="open"
            role="alertdialog"
            aria-modal="true"
          >
            <div class="confirm-dialog-header">
              <div class="title">
                <h2>{{ title }}</h2>
              </div>
              <button type="button" aria-label="Fechar" @click="close">
                <font-awesome-icon icon="fa-solid fa-xmark" />
              </button>
            </div>
            <div class="confirm-dialog-content">
              <slot name="content"></slot>
            </div>
          </div>
        </transition>
      </div>
    </transition>
  </Teleport>
</template>

<script setup lang="ts">
import { library } from '@fortawesome/fontawesome-svg-core';
import { faXmark } from '@fortawesome/free-solid-svg-icons';

library.add(faXmark);

defineProps({
  open: {
    type: Boolean,
    required: true,
  },
  title: {
    type: String,
    default: 'Confirmar',
  },
});

const emit = defineEmits(['close']);
const close = () => emit('close');
</script>

<style scoped>
.confirm-dialog-container {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  background-color: rgba(15, 23, 42, 0.52);
  backdrop-filter: blur(4px);
  z-index: 1050;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.confirm-dialog-inner {
  width: min(92vw, 440px);
  background-color: var(--color-background-box);
  border: 1px solid var(--color-border-surface);
  padding: 1.4rem 1.5rem;
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-lg);
}

.confirm-dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--color-border-modal);
}

.confirm-dialog-header h2 {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--color-heading);
  margin: 0;
}

.confirm-dialog-header button {
  border: none;
  border-radius: 6px;
  padding: 0.3rem 0.45rem;
  color: var(--color-text-muted);
  background-color: transparent;
  font-size: 1.1rem;
}

.confirm-dialog-header button:hover {
  color: var(--color-heading);
  background-color: var(--color-surface-subtle);
  cursor: pointer;
}

.confirm-dialog-content {
  padding-top: 1rem;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.drop-in-enter-active,
.drop-in-leave-active {
  transition: all 0.2s ease-out;
}

.drop-in-enter-from,
.drop-in-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
