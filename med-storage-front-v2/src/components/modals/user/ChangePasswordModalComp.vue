<template>
  <form @submit.prevent="onSubmit">
    <ModalComp :open="open" title="Alterar senha" @close="close">
      <template #content>
        <div class="form-container">
          <div class="input-field">
            <label for="currentPassword">Senha atual *</label>
            <InputComp
              id="currentPassword"
              type="password"
              :isRequired="true"
              v-model="currentPassword"
              name="currentPassword"
              placeholder="Informe sua senha atual"
            />
            <ul class="input-field-error" v-if="errors?.currentPassword">
              <li v-for="(err, idx) in errors.currentPassword._errors" :key="idx">
                {{ err }}
              </li>
            </ul>
          </div>

          <div class="input-field">
            <label for="newPassword">Nova senha *</label>
            <InputComp
              id="newPassword"
              type="password"
              :isRequired="true"
              v-model="newPassword"
              name="newPassword"
              placeholder="Mínimo 8 caracteres fortes"
            />
            <ul class="input-field-error" v-if="errors?.newPassword">
              <li v-for="(err, idx) in errors.newPassword._errors" :key="idx">
                {{ err }}
              </li>
            </ul>
          </div>

          <div class="input-field">
            <label for="confirmNewPassword">Confirmar nova senha *</label>
            <InputComp
              id="confirmNewPassword"
              type="password"
              :isRequired="true"
              v-model="confirmNewPassword"
              name="confirmNewPassword"
              placeholder="Repita a nova senha"
            />
            <ul class="input-field-error" v-if="errors?.confirmNewPassword">
              <li
                v-for="(err, idx) in errors.confirmNewPassword._errors"
                :key="idx"
              >
                {{ err }}
              </li>
            </ul>
          </div>
        </div>
      </template>

      <template #footer>
        <div class="button-field">
          <ButtonComp
            btn-class="btn-danger"
            text="Encerrar todas as sessões"
            @click="handleLogoutAll"
          />
          <div class="right-actions">
            <ButtonComp btn-class="btn-secondary" text="Cancelar" @click="close" />
            <ButtonComp btn-class="btn-primary" text="Salvar" btn-type="submit" />
          </div>
        </div>
      </template>
    </ModalComp>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import * as z from 'zod';
import { reportApiError } from '@/helpers/api';
import { changePassword, signOutAll } from '@/helpers/auth';
import { toastSuccess } from '@/helpers/toast-messages';
import ButtonComp from '../../buttons/ButtonComp.vue';
import InputComp from '../../inputs/InputComp.vue';
import ModalComp from '../ModalComp.vue';

defineProps({
  open: { type: Boolean, required: true },
});

const emit = defineEmits(['close']);

const currentPassword = ref('');
const newPassword = ref('');
const confirmNewPassword = ref('');

const formSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, { message: 'Informe a senha atual.' }),
    newPassword: z
      .string()
      .min(8, { message: 'A senha deve ter no mínimo 8 caracteres.' })
      .regex(/[a-z]/, { message: 'Inclua pelo menos uma letra minúscula.' })
      .regex(/[A-Z]/, { message: 'Inclua pelo menos uma letra maiúscula.' })
      .regex(/[0-9]/, { message: 'Inclua pelo menos um número.' })
      .regex(/[^a-zA-Z0-9]/, {
        message: 'Inclua pelo menos um caractere especial.',
      }),
    confirmNewPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmNewPassword'],
  });

type FormValues = z.infer<typeof formSchema>;
const errors = ref<z.ZodFormattedError<FormValues> | null>(null);

async function onSubmit() {
  const valid = formSchema.safeParse({
    currentPassword: currentPassword.value,
    newPassword: newPassword.value,
    confirmNewPassword: confirmNewPassword.value,
  });

  if (!valid.success) {
    errors.value = valid.error.format();
    return;
  }

  errors.value = null;
  try {
    await changePassword(currentPassword.value, newPassword.value);
    toastSuccess('Senha alterada com sucesso!');
    close();
  } catch (error) {
    reportApiError(error);
  }
}

async function handleLogoutAll() {
  try {
    await signOutAll();
    toastSuccess('Todas as sessões foram encerradas.');
    close();
  } catch (error) {
    reportApiError(error);
  }
}

function close() {
  emit('close');
}
</script>

<style scoped>
.form-container {
  width: 440px;
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
}

.input-field {
  width: 100%;
  display: flex;
  flex-direction: column;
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
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.right-actions {
  display: flex;
  gap: 0.5rem;
}

.button-field button {
  width: fit-content;
}

@media only screen and (max-width: 768px) {
  .form-container {
    width: 300px;
  }
}
</style>
