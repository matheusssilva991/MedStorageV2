<template>
  <div class="workspace-shell">
    <SideNavComp class="nav-side" />
    <main class="workspace-main">
      <slot name="box-content"></slot>
    </main>
  </div>
</template>

<script setup lang="ts">
import SideNavComp from '@/components/NavSideComp.vue';
</script>

<style scoped>
.workspace-shell {
  max-width: 1400px;
  margin: 1.75rem auto 2.5rem;
  padding: 0 1.5rem;
  display: flex;
  align-items: flex-start;
  gap: 1.5rem;
  width: 100%;
}

.nav-side {
  width: 248px;
  flex-shrink: 0;
}

.workspace-main {
  flex: 1;
  min-width: 0;
}

@media screen and (max-width: 960px) {
  .workspace-shell {
    flex-direction: column;
    padding: 0 1rem;
    margin-top: 1.25rem;
  }

  .nav-side {
    width: 100%;
  }

  .workspace-main {
    width: 100%;
  }
}
</style>
