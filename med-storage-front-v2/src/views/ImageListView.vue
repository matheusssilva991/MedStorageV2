<template>
    <LoggedTemplateComp>
        <template #box-content>
            <BoxComp title="Imagens de demonstração" class="container">
                <template #content>
                    <div class="images-container">
                        <img v-for="(image, index) in images" :key="image" :src="image"
                            :alt="`Mamografia de demonstração ${index + 1}`" class="image-item" />
                    </div>
                </template>
            </BoxComp>
        </template>
    </LoggedTemplateComp>
</template>

<script setup lang="ts">
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';

const samples = import.meta.glob<string>('../assets/teste/*.png', {
    eager: true,
    import: 'default',
    query: '?url',
});
const images = Object.values(samples);
</script>

<style scoped>
.container {
    max-height: 800px;
}

.images-container {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
}

.image-item {
    width: 155px;
    height: 155px;
    object-fit: cover;
    border-radius: 5px;
}
</style>
