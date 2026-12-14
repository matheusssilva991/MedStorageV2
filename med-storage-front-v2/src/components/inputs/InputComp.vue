<template>
  <div class="input-container">
    <span v-if="$slots.icon" class="input-icon">
      <slot name="icon"></slot>
    </span>
    <input
      :id="id"
      :name="name"
      :type="type"
      v-model="inputValue"
      :placeholder="placeholder"
      :required="isRequired"
      :disabled="isDisabled"
    />
  </div>
</template>

<script setup lang="ts">
defineProps({
  id: String,
  type: {
    type: String,
    default: 'text',
  },
  placeholder: {
    type: String,
    default: '',
  },
  isRequired: {
    type: Boolean,
    default: false,
  },
  isDisabled: {
    type: Boolean,
    default: false,
  },
  name: {
    type: String,
    default: '',
  },
});

const inputValue = defineModel();
</script>

<style scoped>
.input-container {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  position: relative;
}

.input-icon {
  color: var(--color-text-muted);
  display: inline-flex;
  align-items: center;
  font-size: 0.95rem;
  flex-shrink: 0;
}

input {
  border: 1px solid var(--color-border-input);
  border-radius: var(--border-radius);
  color: var(--color-text-input);
  background-color: var(--color-background-input);
  padding: 0.52rem 0.78rem;
  width: 100%;
  font-family: inherit;
  font-size: 0.95rem;
  line-height: 1.4;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

input::placeholder {
  color: var(--color-placeholder-input);
}

input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-focus-ring);
  outline: none;
}

input:disabled {
  background-color: var(--color-background-input-disabled);
  color: var(--color-text-input-disabled);
  cursor: default;
}
</style>
