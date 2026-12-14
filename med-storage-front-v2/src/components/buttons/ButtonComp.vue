<template>
  <button :class="buttonClasses" :type="btnType" :disabled="isDisabled">
    <span v-if="$slots.icon" class="icon-container">
      <slot name="icon"></slot>
    </span>
    <span>{{ text }}</span>
  </button>
</template>

<script setup lang="ts">
import type { ButtonHTMLAttributes, PropType } from 'vue';
import { computed } from 'vue';

const props = defineProps({
  text: {
    type: String,
    required: true,
  },
  btnClass: {
    type: String,
    default: 'btn-primary',
    validator: (value: string) =>
      [
        'btn-primary',
        'btn-outline-primary',
        'btn-secondary',
        'btn-outline-secondary',
        'btn-danger',
        'btn-outline-danger',
      ].includes(value),
  },
  btnType: {
    type: String as PropType<ButtonHTMLAttributes['type']>,
    default: 'button',
    validator: (value: string | undefined) =>
      ['button', 'submit', 'reset', undefined].includes(value),
  },
  isDisabled: {
    type: Boolean,
    default: false,
  },
});

const buttonClasses = computed(() => [
  props.btnClass,
  { disabled: props.isDisabled },
]);
</script>

<style scoped>
button {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius);
  padding: 0.5rem 1rem;
  font-family: inherit;
  font-weight: 600;
  font-size: 0.95rem;
  line-height: 1.25;
  cursor: pointer;
  min-width: fit-content;
  gap: 0.45rem;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.12s ease;
}

button:active:not(:disabled) {
  transform: translateY(1px);
}

.icon-container {
  display: inline-flex;
  align-items: center;
}

.icon-container:deep(*) {
  font-size: 0.95em;
}

button.disabled,
button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
  background-color: var(--color-background-btn-disabled);
  border-color: var(--color-background-btn-disabled);
  color: #ffffff;
}

.btn-primary {
  border: 1px solid var(--color-border-btn-primary);
  background-color: var(--color-background-btn-primary);
  color: var(--color-text-btn-primary);
}

.btn-primary:hover:not(:disabled) {
  border-color: var(--color-border-btn-primary-hover);
  background-color: var(--color-background-btn-primary-hover);
}

.btn-outline-primary {
  border: 1px solid var(--color-background-btn-primary);
  background-color: transparent;
  color: var(--color-background-btn-primary);
}

.btn-outline-primary:hover:not(:disabled) {
  background-color: var(--color-primary-soft);
  border-color: var(--color-background-btn-primary-hover);
  color: var(--color-background-btn-primary-hover);
}

.btn-secondary {
  border: 1px solid var(--color-border-btn-secondary);
  background-color: var(--color-background-btn-secondary);
  color: var(--color-text-btn-secondary);
}

.btn-secondary:hover:not(:disabled) {
  border-color: var(--color-border-btn-secondary-hover);
  background-color: var(--color-background-btn-secondary-hover);
}

.btn-outline-secondary {
  border: 1px solid var(--color-border-input);
  background-color: #ffffff;
  color: var(--color-text-body);
}

.btn-outline-secondary:hover:not(:disabled) {
  background-color: var(--color-surface-subtle);
  border-color: var(--color-background-btn-secondary);
}

.btn-danger {
  border: 1px solid var(--color-border-btn-danger);
  background-color: var(--color-background-btn-danger);
  color: var(--color-text-btn-danger);
}

.btn-danger:hover:not(:disabled) {
  border-color: var(--color-border-btn-danger-hover);
  background-color: var(--color-background-btn-danger-hover);
}

.btn-outline-danger {
  border: 1px solid var(--color-background-btn-danger);
  background-color: transparent;
  color: var(--color-background-btn-danger);
}

.btn-outline-danger:hover:not(:disabled) {
  background-color: var(--color-background-btn-danger);
  color: var(--color-text-btn-danger);
}
</style>
