<template>
    <LoggedTemplateComp>
        <template #box-content>
            <BoxComp title="Imagens" class="container">
                <template #inputs>
                    <InputComp type="text" placeholder="Buscar banco" v-model="search">
                        <template #icon>
                            <font-awesome-icon icon="fa-solid fa-magnifying-glass" />
                        </template>
                    </InputComp>

                    <SelectInputComp type="text" v-model="filter" :options="optionTypes">
                        <template #icon>
                            <font-awesome-icon icon="fa-solid fa-filter" />
                        </template>
                    </SelectInputComp>
                </template>

                <template #content>
                    <div class="images-container">
                        <button class="image-item" v-for="image in images" :key="image"  >
                            <img :src="image" alt="Image"/>
                        </button>
                    </div>

                    <div class="buttons-container">
                        <ButtonComp btn-class="btn-primary" text="< Anterior" @click="page = prevPage(page)"
                            v-if="page > 1" />
                        <ButtonComp btn-class="btn-primary" text="Anterior" v-else :isDisabled="true" />

                        <ButtonComp v-if="databases.length >= limit" btn-class="btn-primary" text="Próximo >"
                            @click="page = nextPage(page, databases.length)" />
                        <ButtonComp v-else btn-class="btn-primary" text="Próximo" :isDisabled="true" />
                    </div>
                </template>
            </BoxComp>
        </template>
    </LoggedTemplateComp>
</template>

<script setup lang="ts">
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import SelectInputComp from '@/components/inputs/SelectInputComp.vue';
import { getData } from '@/helpers/api';
import { nextPage, prevPage } from '@/helpers/pagination';
import { library } from '@fortawesome/fontawesome-svg-core';
import { faFilter, faMagnifyingGlass, faPenToSquare } from '@fortawesome/free-solid-svg-icons';
import { computed, onMounted, ref, watch } from 'vue';

library.add(faPenToSquare, faMagnifyingGlass, faFilter);

// Variáveis reativas
const databases: any = ref([]);
const user: any = ref({});
const search = ref('');
const filter = ref();
const page = ref(1);
const limit = ref(12);
const images = ref();
const optionTypes = ref();

// HOOKS
onMounted(async () => {
    const response = await getData(`http://localhost:3000/api/databases?page=${page.value}&limit=${limit.value}`);
    user.value = response.user;
    databases.value = response.data;
    filter.value = { value: 'Todos os tipos de exames', id: 0 }
    optionTypes.value = [{ value: 'Todos os tipos de exames', id: 0 }];
    
    const examTypes = databases.value.map((database: any) => database.examType.name);
    const uniqueExamTypes = [...new Set(examTypes)];
    
    uniqueExamTypes.forEach((value, index) => {
        optionTypes.value.push({ value, id: index + 1 });
    });

    images.value = [];

    for (let i = 0; i < 5; i++) {
        const imagePath = await getImageURL(`/src/assets/teste/image_resized_CBIS-DDSM_${i}.png`)
        images.value.push(imagePath);
    }

    for (let i = 0; i < 5; i++) {
        const imagePath = await getImageURL(`/src/assets/teste/image_resized_CBIS-DDSM_${i}.png`)
        images.value.push(imagePath);
    }

    for (let i = 0; i < 5; i++) {
        const imagePath = await getImageURL(`/src/assets/teste/image_resized_CBIS-DDSM_${i}.png`)
        images.value.push(imagePath);
    }

    console.log(images.value);
});

watch([search, filter], async (newValues) => {
    const newSearch = newValues[0] == '' ? undefined : newValues[0];
    let newFilter = newValues[1] == '' ? undefined : newValues[1];

    if (newFilter.value === 'Todos os tipos de exames') {
        newFilter = undefined;
    } else {
        newFilter = newFilter.value;
    }

    if (newSearch && newFilter) {
        const response = await getData(`http://localhost:3000/api/databases?name=${newSearch}
		&examType=${newFilter}`);
        user.value = response.user;
        databases.value = response.data;
    } else if (newFilter) {
        const response = await getData(`http://localhost:3000/api/databases?examType=${newFilter}`);
        user.value = response.user;
        databases.value = response.data;
        search.value = '';
    } else if (newSearch) {
        const response = await getData(`http://localhost:3000/api/databases?name=${newSearch}`);
        user.value = response.user;
        databases.value = response.data;
        filter.value = '';
    } else {
        const response = await getData(`http://localhost:3000/api/databases`);
        user.value = response.user;
        databases.value = response.data;
    }

    page.value = 1;
    return;
});

watch(page, async () => {
    const response = await getData(`http://localhost:3000/api/databases}
	&name=${search.value}&examType=${filter.value}`);
    user.value = response.user;
    databases.value = response.data;
});

const getImageURL = async (image: string) => {
    return new URL(image, import.meta.url).href;
};

const imagesPage = computed(() => {
    const start = (page.value - 1) * limit.value;
    const end = start + limit.value;
    return images.value.slice(start, end);
});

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
    overflow: hidden;
    border-radius: 5px;
    border: none;
    padding: 0;
    cursor: pointer;
}

.image-item:active {
    transform: scale(0.98);
    transition: 0.2s;
    box-shadow: 0 0 0 0
}

.images-container img {
    width: 100%;
    object-fit: cover;
    border-radius: 5px;
}

.buttons-container {
    display: flex;
    width: 100%;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-top: 1.2rem;
    padding-right: 1.3rem;
}

.buttons-container button {
    width: fit-content;
}


</style>