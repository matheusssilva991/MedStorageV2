<template>
    <div class="container">
        <BoxComp class="box" title="Solicitar cadastro">

            <template #content>
                <form class="form" @submit.prevent="onSubmit">
                    <div class="input-field">
                        <label for="name">Nome *</label>
                        <InputComp placeholder="Informe seu nome" id="name" :isRequired="true" v-model="name" name="name" />
                        <ul class="input-field-error" v-if="errors?.name">
                            <li v-for="(error, index) in errors?.name?._errors" :key="index"> {{ error }}</li>
                        </ul>
                    </div>

                    <div class="input-field">
                        <label for="email">E-mail *</label>
                        <InputComp placeholder="Informe seu e-mail" type="email" id="email" :isRequired="true"
                            v-model="email" name="email" />
                        <ul class="input-field-error" v-if="errors?.email">
                            <li v-for="(error, index) in errors?.email?._errors" :key="index"> {{ error }}</li>
                        </ul>
                    </div>

                    <div class="input-field">
                        <label for="password">Senha *</label>
                        <InputComp placeholder="Informe sua senha" type="password" :isRequired="true" id="password"
                            v-model="password" name="password" />
                        <ul class="input-field-error" v-if="errors?.password">
                            <li v-for="(error, index) in errors?.password?._errors" :key="index"> {{ error }}</li>
                        </ul>
                    </div>

                    <div class="input-field">
                        <label for="confirmPassword">Confirmar senha *</label>
                        <InputComp placeholder="Informe sua senha" type="password" :isRequired="true" id="confirmPassword"
                            v-model="confirmPassword" name="confirmPassword" />
                        <ul class="input-field-error" v-if="errors?.confirmPassword">
                            <li v-for="(error, index) in errors?.confirmPassword?._errors" :key="index"> {{ error }}</li>
                        </ul>
                    </div>

                    <div class="input-field">
                        <label for="institution">Instituição *</label>
                        <InputComp placeholder="Informe sua instituição" id="institution" :isRequired="true"
                            v-model="institution" name="institution" />
                        <ul class="input-field-error" v-if="errors?.institution">
                            <li v-for="(error, index) in errors?.institution?._errors" :key="index"> {{ error }}</li>
                        </ul>
                    </div>

                    <div class="input-field">
                        <label for="country">País *</label>
                        <InputComp placeholder="Informe seu país" id="country" :isRequired="true" v-model="country"
                            name="country" />
                        <ul class="input-field-error" v-if="errors?.country">
                            <li v-for="(error, index) in errors?.country?._errors" :key="index"> {{ error }}</li>
                        </ul>
                    </div>

                    <div class="input-field">
                        <label for="city">Cidade</label>
                        <InputComp placeholder="Informe sua Cidade" id="city" v-model="city" name="city" />
                        <ul class="input-field-error" v-if="errors?.city">
                            <li v-for="(error, index) in errors?.city?._errors" :key="index"> {{ error }}</li>
                        </ul>
                    </div>


                    <div class="input-field">
                        <label for="lattes">Currículo Lattes</label>
                        <InputComp placeholder="Informe o link do Lattes" id="lattes" v-model="lattes" name="lattes" />
                        <ul class="input-field-error" v-if="errors?.lattes">
                            <li v-for="(error, index) in errors?.lattes?._errors" :key="index"> {{ error }}</li>
                        </ul>
                    </div>

                    <div class="button-field">
                        <ButtonComp btn-class="btn-secondary" text="Voltar" @click="goHome" id="return-register"></ButtonComp>
                        <ButtonComp btn-class="btn-primary" text="Cadastrar" btn-type="submit" id="register-confirm"></ButtonComp>
                    </div>
                </form>
            </template>
        </BoxComp>
    </div>
</template>

<script setup lang="ts">
import { api, reportApiError } from '@/helpers/api';
import BoxComp from '@/components/BoxComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import { toastSuccess } from '@/helpers/toast-messages';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import * as z from 'zod';

// Variáveis
const router = useRouter(); // Para navegação
const name = ref("");
const email = ref("");
const password = ref("");
const confirmPassword = ref("");
const institution = ref("");
const country = ref("");
const city = ref("");
const lattes = ref("");

const formSchema = z.object({
    name: z.string()
        .min(1, { message: 'O campo nome é requerido.' }),
    email: z.string()
        .email({ message: 'O e-mail informado é inválido.' })
        .min(1, { message: 'O campo e-mail é requerido.' }),
    password: z.string()
        .min(8, { message: 'A senha deve ter no mínimo 8 caracteres.' })
        .regex(/[a-z]/, { message: 'A senha deve ter pelo menos uma letra minúscula.' })
        .regex(/[A-Z]/, { message: 'A senha deve ter pelo menos uma letra maiúscula.' })
        .regex(/[0-9]/, { message: 'A senha deve ter pelo menos um número.' })
        .regex(/[^a-zA-Z0-9]/, { message: 'A senha deve ter pelo menos um caractere especial.' }),
    confirmPassword: z.string(),
    institution: z.string()
        .min(1, { message: 'O campo instituição é requerido.' }),
    country: z.string()
        .min(1, { message: 'O campo país é requerido.' }),
    city: z.string()
        .optional(),
    lattes: z.string()
        .optional()
}).refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
});


type FormValues = z.infer<typeof formSchema>;
const errors = ref<z.ZodFormattedError<FormValues> | null>(null);

async function onSubmit() {
    const valid = formSchema.safeParse({
        name: name.value,
        email: email.value,
        password: password.value,
        confirmPassword: confirmPassword.value,
        institution: institution.value,
        country: country.value,
        city: city.value,
        lattes: lattes.value
    });
    if (!valid.success) {
        errors.value = valid.error.format();
    } else {
        errors.value = null;
        await register();
    }
}

function goHome() {
    router.push({ name: 'home' });
}

async function register() {
    try {
        await api.post('/solicitations/register', {
            name: name.value,
            email: email.value,
            password: password.value,
            institution: institution.value,
            country: country.value,
            city: city.value || undefined,
            lattes: lattes.value || undefined,
        });
        toastSuccess('Solicitação de cadastro enviada com sucesso!');
        router.push({ name: 'home' });
    } catch (error) {
        reportApiError(error);
    }
}

</script>


<style scoped>
.container {
    width: 100%;
    min-height: calc(100vh - 68px);
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: 2.25rem 1.25rem 3rem;
}

.box {
    width: 100%;
    max-width: 820px;
}

.form {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1.2rem;
}

.input-field {
    width: 48%;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.input-field label {
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--color-heading);
}

.input-field-error {
    font-size: 0.82rem;
    color: var(--color-background-btn-danger);
    margin: 0;
    padding-left: 1.1rem;
}

.button-field {
    margin-top: 0.75rem;
    width: 100%;
    display: flex;
    justify-content: flex-end;
    gap: 0.65rem;
}

.button-field button {
    width: fit-content;
}

@media screen and (max-width: 768px) {
    .input-field {
        width: 100%;
    }
}
</style>


