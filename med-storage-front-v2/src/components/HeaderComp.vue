<template>
    <header :class="{ 'header-container': true, 'header-container-clicked': isClicked }">
        <div class="header">
            <div class="header-logo">
                <router-link to="/" v-if="!isLogged">
                    <img src="../assets/images/logo.png" alt="Logo MedStorage" width="150px"/>
                </router-link>
                <router-link to="/databases" v-else>
                    <img src="../assets/images/logo.png" alt="Logo MedStorage" width="150px"/>
                </router-link>
            </div>
            <div v-if="isSmallScreen && !isLogged" class="header-login-sandwich" @click="isClicked = !isClicked">
                <font-awesome-icon icon="fa-solid fa-bars" :class="{ rotated: isClicked }" />
            </div>
            <form v-if="(isSmallScreen && isClicked || !isSmallScreen) && !isLogged" class="header-login-form"
                @submit.prevent="login">
                <div class="header-login-form-inputs">
                    <InputComp type="email" placeholder="E-mail" class="input-login" v-model="email" :is-required="true">
                        <template #icon>
                            <font-awesome-icon icon="fa-solid fa-user" />
                        </template>
                    </InputComp>

                    <InputComp type="password" placeholder="Senha" class="input-login" v-model="password"
                        :is-required="true">
                        <template #icon>
                            <font-awesome-icon icon="fa-solid fa-key" />
                        </template>
                    </InputComp>
                </div>
                <div class="header-login-form-btn">
                    <ButtonComp btn-type="submit" text="Login" class="btn-login" id="login-btn">
                        <template #icon>
                            <font-awesome-icon icon="fa fa-arrow-right-to-bracket" />
                        </template>
                    </ButtonComp>

                    <ButtonComp @click="goToRegister" text="Registrar" btn-class="btn-outline-primary" 
                    class="btn-login" id="register-btn">
                        <template #icon>
                            <font-awesome-icon icon="fa-solid fa-user-plus" />
                        </template>
                    </ButtonComp>
                </div>

            </form>
            <div v-if="user" class="logged-menu-dropdown">
                <ButtonDropdownComp :text="user.name">
                    <template #icon>
                        <font-awesome-icon icon="fa-solid fa-circle-user" />
                    </template>
                    <template #dropdownItens>
                        <li @click="isOpenEditProfileModal = !isOpenEditProfileModal">
                            Editar Perfil
                        </li>
                        <li @click="logout">
                            Logout
                        </li>
                    </template>
                </ButtonDropdownComp>
            </div>
        </div>
        <EditUserProfileModalComp v-if="user && isOpenEditProfileModal" :open="isOpenEditProfileModal"
         @close="isOpenEditProfileModal = !isOpenEditProfileModal" :userId="user._id" />
    </header>
</template>

<script setup lang="ts">
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import ButtonDropdownComp from './buttons/ButtonDropdownComp.vue';
import { library } from '@fortawesome/fontawesome-svg-core';
import {
    faArrowRightToBracket, faUserPlus, faUser,
    faKey, faBars, faCircleUser
} from '@fortawesome/free-solid-svg-icons';
import { useRouter } from 'vue-router';
import { toastSuccess } from '@/helpers/toast-messages';
import { reportApiError } from '@/helpers/api';
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { loadSession, sessionUser as user, signIn, signOut } from '@/helpers/auth';
import EditUserProfileModalComp from './modals/user/EditUserProfileModalComp.vue';

const router = useRouter();
library.add(faArrowRightToBracket, faUserPlus, faUser, faKey, faBars, faCircleUser);

const email = ref('');
const password = ref('');
const isSmallScreen = ref(window.innerWidth < 768);
const isClicked = ref(false);
const isLogged = computed(() => !!user.value);
const isOpenEditProfileModal = ref(false);

async function login() {
    try {
        if (!await signIn(email.value, password.value)) return;
        password.value = '';
        isClicked.value = false;
        await router.push({ name: 'databases' });
        toastSuccess('Login efetuado com sucesso!');
    } catch (error) {
        reportApiError(error);
    }
}

function logout() {
    signOut();
    email.value = '';
    password.value = '';
    isOpenEditProfileModal.value = false;
    toastSuccess('Logout efetuado com sucesso!');
}

function goToRegister() {
    void router.push({ name: 'register' });
}

function handleResize() {
    isSmallScreen.value = window.innerWidth < 768;
    if (!isSmallScreen.value) isClicked.value = false;
}

onMounted(async () => {
    window.addEventListener('resize', handleResize);
    await router.isReady();
    if (router.currentRoute.value.name !== 'home') return;
    try {
        if (await loadSession() && router.currentRoute.value.name === 'home') {
            await router.replace({ name: 'databases' });
        }
    } catch (error) {
        reportApiError(error);
    }
});

onUnmounted(() => window.removeEventListener('resize', handleResize));
</script>

<style scoped>
.header-container {
    color: white;
    width: 100%;
    height: 80px;
    background-color: var(--color-background-header);
    display: flex;
    justify-content: center;
    box-shadow: rgba(0, 0, 0, 0.16) 0px 3px 6px;
    flex-wrap: wrap;
}

.header-container-clicked {
    height: 180px;
}

.header {
    width: 98%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.header-login-form {
    display: flex;
    align-items: center;
    width: 60%;
    color: var(--color-heading);
    justify-content: flex-end;
    gap: 1.5rem;
}

.header-login-form-inputs {
    display: flex;
    width: 50%;
    gap: 0.5rem;
}

.header-login-form-btn {
    display: flex;
    justify-content: flex-end;
    width: fit-content;
    gap: 0.7rem;
}

.header-login-sandwich {
    font-size: 1rem;
    color: var(--color-text);
}

.header-login-sandwich:hover {
    cursor: pointer;
    color: var(--color-heading);
}

.input-login {
    width: 100%;
}

.btn-login {
    width: fit-content;
}

.rotated {
    transform: rotate(90deg);
}


@media only screen and (max-width: 768px) {

    .header {
        gap: 1rem;
        justify-content: space-around;
        width: 100vw;
        flex-wrap: wrap;
    }

    .header-login-form {
        flex-direction: column;
        width: 70%;
        justify-content: flex-start;
        gap: 0.5rem;
    }

    .header-login-form-inputs {
        flex-direction: column;
        gap: 0.5rem;
        width: 60%;
    }

    .header-login-form-btn {
        gap: 1rem;
        width: 60%;
    }
}
</style>