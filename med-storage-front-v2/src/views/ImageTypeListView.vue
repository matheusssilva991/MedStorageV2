<template>
	<LoggedTemplateComp>
		<template #box-content>
			<BoxComp title="Tipos de imagem" class="container">
				<template #button>
					<ButtonComp v-if="user?.role === 'admin'" btn-class="btn-primary" text="Novo"
						@click="isOpenCreateModal = !isOpenCreateModal">
						<template #icon>
							<font-awesome-icon icon="fa-solid fa-plus" />
						</template>
					</ButtonComp>
				</template>

				<template #inputs>
					<InputComp type="text" placeholder="Buscar tipo de imagem" v-model="search">
						<template #icon>
							<font-awesome-icon icon="fa-solid fa-magnifying-glass" />
						</template>
					</InputComp>
				</template>

				<template #content>
					<p v-if="loading" role="status">Carregando…</p>
                    <table class="table" border="0">
						<thead>
							<tr>
								<th>Nome</th>
								<th>Quantidade de dados requeridos</th>
								<th>Quantidade de dados opcionais</th>
								<th>Ações</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="imageType in imageTypes" :key="imageType._id">
								<td>{{ imageType.name }}</td>
								<td>{{ imageType.requiredData.length }}</td>
								<td>{{ imageType.optionalData?.length ?? 0 }}</td>
								<td class="table-actions">
									<button aria-label="Visualizar" @click="openViewModal(imageType._id)">
										<font-awesome-icon icon="fa-solid fa-eye" />
									</button>
									<button v-if="user?.role === 'admin'" aria-label="Editar"
										@click="openEditModal(imageType._id)">
										<font-awesome-icon icon="fa-solid fa-pen-to-square" />
									</button>
									<button v-if="user?.role === 'admin'" aria-label="Excluir"
									@click="openDeleteConfirmDialog(imageType._id)">
										<font-awesome-icon icon="fa-solid fa-trash" />
									</button>
								</td>
							</tr>
						</tbody>
					</table>

					<div class="buttons-container">
						<ButtonComp btn-class="btn-primary" text="Anterior" @click="previous" :isDisabled="loading || page === 1" />
						<ButtonComp btn-class="btn-primary" text="Próximo" @click="next" :isDisabled="loading || !hasNext" />
					</div>
				</template>
			</BoxComp>
		</template>
	</LoggedTemplateComp>
	<CreateImageTypeModalComp :open="isOpenCreateModal" @close="closeCreateModal" />
	<ViewImageTypeModalComp v-if="isOpenViewModal" :open="isOpenViewModal" @close="closeViewModal"
		:imageTypeId="imageTypeId" />
	<EditImageTypeModalComp v-if="isOpenEditModal" :open="isOpenEditModal" @close="closeEditModal"
		:imageTypeId="imageTypeId" />
	<ConfirmDialogComp v-if="isOpenDeleteConfirmDialog" :open="isOpenDeleteConfirmDialog" title="Confirmar"
        @close="closeDeleteConfirmDialog"
        :reject-function="closeDeleteConfirmDialog"
        :accept-function="deleteImageType"
        message="Deseja realmente excluir esse tipo de imagem?"
        accept-class="btn-danger">
        <template #icon>
            <font-awesome-icon icon="fa-solid fa-circle-exclamation" />
        </template>
    </ConfirmDialogComp>
</template>

<script setup lang="ts">
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import ConfirmDialogComp from '@/components/confirmDialog/ConfirmDialogComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import CreateImageTypeModalComp from '@/components/modals/imageType/CreateImageTypeModalComp.vue';
import EditImageTypeModalComp from '@/components/modals/imageType/EditImageTypeModalComp.vue';
import ViewImageTypeModalComp from '@/components/modals/imageType/ViewImageTypeModalComp.vue';
import { api, reportApiError } from '@/helpers/api';
import { usePagedList } from '@/helpers/pagination';
import { library } from '@fortawesome/fontawesome-svg-core';
import { faCircleExclamation, faEye, faFilter, faMagnifyingGlass, faPenToSquare, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import { ref } from 'vue';

import { sessionUser as user } from '@/helpers/auth';
import type { ImageType } from '@/helpers/models';

library.add(faPlus, faEye, faPenToSquare, faTrash, faMagnifyingGlass, faFilter, faCircleExclamation);

const isOpenViewModal = ref(false);
const isOpenCreateModal = ref(false);
const isOpenEditModal = ref(false);
const isOpenDeleteConfirmDialog = ref(false);
const imageTypeId = ref('');
const search = ref('');
const { items: imageTypes, page, hasNext, loading, refresh, previous, next } =
    usePagedList<ImageType>('/image-types', () => ({
        name: search.value.trim() || undefined,
    }));

const openViewModal = (id: string) => {
    imageTypeId.value = id;
    isOpenViewModal.value = true;
};

const openDeleteConfirmDialog = (id: string) => {
    imageTypeId.value = id;
    isOpenDeleteConfirmDialog.value = true;
};

const closeCreateModal = async () => {
    isOpenCreateModal.value = !isOpenCreateModal.value;
    await refresh();
};

const openEditModal = (id: string) => {
    isOpenEditModal.value = !isOpenEditModal.value;
    imageTypeId.value = id;
};

const closeViewModal = () => {
    isOpenViewModal.value = !isOpenViewModal.value;
    imageTypeId.value = '';
};

const closeEditModal = async () => {
    isOpenEditModal.value = !isOpenEditModal.value;
    imageTypeId.value = '';
    await refresh();
};

const closeDeleteConfirmDialog = () => {
    isOpenDeleteConfirmDialog.value = !isOpenDeleteConfirmDialog.value;
    imageTypeId.value = '';
};

async function deleteImageType() {
    try {
        await api.delete(`/image-type/${imageTypeId.value}`);
        closeDeleteConfirmDialog();
        await refresh();
    } catch (error) {
        reportApiError(error);
    }
}

</script>

<style scoped>
.container {
    max-height: 800px;
}

.table {
    border-collapse: collapse;
    width: 100%;
    margin-top: 1rem;
    margin: 0 auto;
    /* border-top: 1px solid var(--color-border-table); */
}

.table tr {
    border-bottom: 1px solid var(--color-border-table);
}

.table th,
.table td {
    text-align: center;
    padding: 0.4rem;
}

.table th {
    color: var(--color-text-heading);
    font-size: 1.2rem;
    font-weight: 800;
}

.table tr td {
    font-size: 1.1rem;
}

.table tbody tr {
    color: var(--color-body-table);
}

.table tbody tr:hover {
    /*     color: var(--color-text-table-hover); */
    background-color: var(--color-background-table-hover);
}

.table-actions {
    display: flex;
    justify-content: center;
    gap: 0.5rem;
}

.table-actions button {
    border: none;
    padding: 0;
    width: fit-content;
    color: var(--color-body-table);
    background-color: transparent;
}

.table-actions button * {
    font-size: 1.1rem;
}

.table-actions button:hover {
    color: var(--color-heading);
    cursor: pointer;
}

.table-actions button:active {
    transform: scale(0.9);
}

.table-actions button:focus {
    outline: none;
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

@media only screen and (max-width: 1024px) {
    .table th {
        font-size: 1.1rem;
    }

    .table tr td {
        font-size: 1rem;
    }

    .table-actions button * {
        font-size: 1rem;
    }
}

@media only screen and (max-width: 720px) {   
    .table th {
        font-size: 0.9rem;
    }

    .table tr td {
        font-size: 0.9rem;
    }

    .table-actions button * {
        font-size: 0.9rem;
    }
}
</style>