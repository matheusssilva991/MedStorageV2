<template>
  <div class="select-container">
    <span v-if="$slots.icon" class="select-icon">
      <slot name="icon"></slot>
    </span>
    <select
      :id="id"
      :required="isRequired"
      :disabled="isDisabled"
      :name="name"
      v-model="optionValue"
    >
      <option
        v-for="option in props.options"
        :value="option"
        :key="option.id ?? option._id ?? option.value"
      >
        {{ option.value }}
      </option>
    </select>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue';

type SelectOption = { value: string; id?: string | number; _id?: string };

const props = defineProps({
  id: String,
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
  options: {
    type: Array as PropType<SelectOption[]>,
    default: () => [],
  },
});

const optionValue = defineModel();
</script>

<style scoped>
.select-container {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
}

.select-icon {
  color: var(--color-text-muted);
  display: inline-flex;
  align-items: center;
  font-size: 0.95rem;
  flex-shrink: 0;
}

select {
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

select:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-focus-ring);
  outline: none;
}

select:disabled {
  background-color: var(--color-background-input-disabled);
  color: var(--color-text-input-disabled);
  cursor: default;
}
</style>
