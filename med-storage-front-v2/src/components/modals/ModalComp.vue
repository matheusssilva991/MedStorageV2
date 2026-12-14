<template>
  <Teleport to="body">
    <transition name="fade">
      <div class="modal-container" v-show="open" @click.self="close">
        <transition name="drop-in">
          <div class="modal-inner" v-show="open" role="dialog" aria-modal="true">
            <div class="modal-header">
              <div class="title">
                <h2>{{ title }}</h2>
              </div>
              <button type="button" aria-label="Fechar" @click="close">
                <font-awesome-icon icon="fa-solid fa-xmark" />
              </button>
            </div>
            <div class="modal-content">
              <slot name="content"></slot>
            </div>
            <div v-if="$slots.footer" class="modal-footer">
              <slot name="footer"></slot>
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
    default: 'Modal',
  },
});

const emit = defineEmits(['close']);
const close = () => emit('close');
</script>

<style scoped>
.modal-container {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  background-color: rgba(15, 23, 42, 0.52);
  backdrop-filter: blur(4px);
  z-index: 1000;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 2.5rem 1rem;
}

.modal-inner {
  width: fit-content;
  max-width: min(94vw, 720px);
  background-color: var(--color-background-box);
  border: 1px solid var(--color-border-surface);
  padding: 1.5rem 1.75rem;
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-lg);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1.25rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border-modal);
}

.modal-header h2 {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--color-heading);
  margin: 0;
}

.modal-header button {
  border: 1px solid transparent;
  border-radius: 6px;
  padding: 0.3rem 0.45rem;
  color: var(--color-text-muted);
  background-color: transparent;
  display: inline-flex;
  align-items: center;
  font-size: 1.15rem;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.modal-header button:hover {
  color: var(--color-heading);
  background-color: var(--color-surface-subtle);
  cursor: pointer;
}

.modal-content {
  padding: 1.25rem 0;
}

.modal-footer {
  padding-top: 0.9rem;
  border-top: 1px solid var(--color-border-modal);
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
  transform: translateY(-14px);
}
</style>
