<template>
  <form @submit.prevent="onSubmit">
    <ModalComp :open="open" title="Editar perfil" @close="close">
      <template #content>
        <div class="form-container">
          <div class="input-field">
            <label for="name">Nome *</label>
            <InputComp id="name" v-model="name" name="name" :isRequired="true" />
            <ul class="input-field-error" v-if="errors?.name">
              <li v-for="(error, index) in errors.name._errors" :key="index">
                {{ error }}
              </li>
            </ul>
          </div>

          <div class="input-field">
            <label for="email">E-mail *</label>
            <InputComp
              type="email"
              id="email"
              v-model="email"
              name="email"
              :isRequired="true"
            />
            <ul class="input-field-error" v-if="errors?.email">
              <li v-for="(error, index) in errors.email._errors" :key="index">
                {{ error }}
              </li>
            </ul>
          </div>

          <div class="input-field">
            <label for="institution">Instituição *</label>
            <InputComp
              id="institution"
              v-model="institution"
              name="institution"
              :isRequired="true"
            />
            <ul class="input-field-error" v-if="errors?.institution">
              <li v-for="(error, index) in errors.institution._errors" :key="index">
                {{ error }}
              </li>
            </ul>
          </div>

          <div class="input-field">
            <label for="country">País *</label>
            <InputComp
              id="country"
              v-model="country"
              name="country"
              :isRequired="true"
            />
            <ul class="input-field-error" v-if="errors?.country">
              <li v-for="(error, index) in errors.country._errors" :key="index">
                {{ error }}
              </li>
            </ul>
          </div>

          <div class="input-field">
            <label for="city">Cidade</label>
            <InputComp id="city" v-model="city" name="city" />
          </div>

          <div class="input-field">
            <label for="lattes">Currículo Lattes</label>
            <InputComp
              id="lattes"
              v-model="lattes"
              name="lattes"
              placeholder="https://lattes.cnpq.br/..."
            />
          </div>
        </div>
      </template>

      <template #footer>
        <div class="button-field">
          <ButtonComp btn-class="btn-secondary" text="Cancelar" @click="close" />
          <ButtonComp btn-class="btn-primary" text="Salvar" btn-type="submit" />
        </div>
      </template>
    </ModalComp>
  </form>
</template>

<script setup lang="ts">
import { api, reportApiError } from '@/helpers/api';
import type { User } from '@/helpers/models';
import { updateSessionUser } from '@/helpers/auth';
import { toastSuccess } from '@/helpers/toast-messages';
import { onMounted, ref } from 'vue';
import * as z from 'zod';
import ButtonComp from '../../buttons/ButtonComp.vue';
import InputComp from '../../inputs/InputComp.vue';
import ModalComp from '../ModalComp.vue';

const name = ref('');
const email = ref('');
const institution = ref('');
const country = ref('');
const city = ref('');
const lattes = ref('');

const formSchema = z.object({
  name: z.string().min(1, { message: 'O campo nome é requerido.' }),
  email: z.string().email({ message: 'O e-mail informado é inválido.' }),
  institution: z
    .string()
    .min(1, { message: 'O campo instituição é requerido.' }),
  country: z.string().min(1, { message: 'O campo país é requerido.' }),
  city: z.string().optional(),
  lattes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;
const errors = ref<z.ZodFormattedError<FormValues> | null>(null);

const props = defineProps({
  open: { type: Boolean, required: true },
  userId: { type: String, required: true },
});

async function onSubmit() {
  const valid = formSchema.safeParse({
    name: name.value,
    email: email.value,
    institution: institution.value,
    country: country.value,
    city: city.value,
    lattes: lattes.value,
  });
  if (!valid.success) {
    errors.value = valid.error.format();
    return;
  }
  errors.value = null;

  try {
    const response = await api.patch<User>(`/users/${props.userId}`, {
      name: name.value,
      email: email.value,
      institution: institution.value,
      country: country.value,
      city: city.value,
      lattes: lattes.value,
    });
    updateSessionUser(response.data);
    toastSuccess('Perfil atualizado com sucesso.');
    close();
  } catch (error) {
    reportApiError(error);
  }
}

const emit = defineEmits(['close']);
const close = () => emit('close');

onMounted(async () => {
  try {
    const response = await api.get<User>(`/users/${props.userId}`);
    const user = response.data;
    name.value = user.name;
    email.value = user.email;
    institution.value = user.institution;
    country.value = user.country;
    city.value = user.city ?? '';
    lattes.value = user.lattes ?? '';
  } catch (error) {
    reportApiError(error);
  }
});
</script>

<style scoped>
.form-container {
  width: 500px;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 1.5rem;
}

.input-field {
  width: 47%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.3rem;
}

.input-field-error {
  font-size: 0.8rem;
  color: var(--color-text-input);
  margin: 0;
  padding-left: 1.2rem;
  padding-top: 0.2rem;
}

.button-field {
  margin-top: 1rem;
  width: 100%;
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.button-field button {
  width: fit-content;
}

@media only screen and (max-width: 1024px) {
  .form-container {
    width: 400px;
  }
}

@media only screen and (max-width: 768px) {
  .form-container {
    width: 300px;
  }

  .input-field {
    width: 100%;
  }
}
</style>
