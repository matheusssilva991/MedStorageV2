<template>
  <div class="text-area-container">
    <slot name="icon"></slot>
    <textarea
      :id="id"
      :placeholder="placeholder"
      :cols="cols"
      :rows="rows"
      :disabled="isDisabled"
      :name="name"
      :maxlength="maxLength"
      :required="isRequired"
      v-model="inputValue"
    ></textarea>
  </div>
</template>

<script setup lang="ts">
defineProps({
  id: String,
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
  maxLength: {
    type: Number,
    default: 2000,
  },
  cols: {
    type: Number,
    default: 5,
  },
  rows: {
    type: Number,
    default: 5,
  },
});

const inputValue = defineModel({ default: '' });
</script>

<style scoped>
.text-area-container {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
}

textarea {
  border: 1px solid var(--color-border-input);
  border-radius: var(--border-radius);
  color: var(--color-text-input);
  background-color: var(--color-background-input);
  padding: 0.6rem 0.78rem;
  width: 100%;
  font-family: inherit;
  font-size: 0.95rem;
  line-height: 1.45;
  resize: vertical;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

textarea::placeholder {
  color: var(--color-placeholder-input);
}

textarea:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-focus-ring);
  outline: none;
}

textarea:disabled {
  background-color: var(--color-background-input-disabled);
  color: var(--color-text-input-disabled);
  cursor: default;
}
</style>
