<template>
  <div class="box-container">
    <div class="box-header">
      <div class="title-group">
        <h1 class="title">{{ props.title }}</h1>
        <div class="title-button">
          <slot name="button"></slot>
        </div>
      </div>
      <div v-if="$slots.inputs" class="inputs">
        <slot name="inputs"></slot>
      </div>
    </div>

    <div class="content">
      <slot name="content"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps({
  title: {
    type: String,
    required: true,
  },
});
</script>

<style scoped>
.box-container {
  width: 100%;
  background-color: var(--color-background-box);
  border: 1px solid var(--color-border-surface);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  padding: 1.75rem 2rem;
}

.box-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--color-border-surface);
}

.title-group {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  flex-wrap: wrap;
}

.title {
  font-size: 1.55rem;
  font-weight: 700;
  color: var(--color-heading);
}

.title-button:empty {
  display: none;
}

.inputs {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  flex-wrap: wrap;
  min-width: 280px;
}

.inputs:deep(> *) {
  flex: 1 1 180px;
}

.content {
  width: 100%;
  margin-top: 1.4rem;
}

@media only screen and (max-width: 780px) {
  .box-container {
    padding: 1.25rem;
  }

  .inputs {
    width: 100%;
  }
}
</style>
