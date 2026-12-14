<template>
  <main class="landing-shell">
    <div class="landing-grid">
      <section class="hero-column">
        <span class="eyebrow">
          <font-awesome-icon icon="fa-solid fa-microscope" />
          Repositório Científico de Imagens Médicas
        </span>

        <h1 class="hero-title">
          Acervo estruturado para pesquisa em diagnóstico por imagem
        </h1>

        <p class="hero-subtitle">
          Centralize conjuntos de imagens clínicas com validação de formatos,
          metadados padronizados por modalidade de exame e rastreabilidade
          completa para grupos de pesquisa.
        </p>

        <figure class="hero-visual-card">
          <img
            src="../assets/images/research-hero.jpg"
            alt="Visualização científica de cortes axiais médicos em camadas"
            class="hero-image"
          />
        </figure>

        <div class="pillars-grid">
          <div class="pillar-card">
            <div class="pillar-icon">
              <font-awesome-icon icon="fa-solid fa-layer-group" />
            </div>
            <div>
              <h2>Formatos Clínicos</h2>
              <p>Suporte validado para DICOM, PNG, JPEG, TIFF, WebP e BMP.</p>
            </div>
          </div>

          <div class="pillar-card">
            <div class="pillar-icon">
              <font-awesome-icon icon="fa-solid fa-check-double" />
            </div>
            <div>
              <h2>Metadados Padronizados</h2>
              <p>Campos obrigatórios e opcionais verificados por tipo de imagem.</p>
            </div>
          </div>

          <div class="pillar-card">
            <div class="pillar-icon">
              <font-awesome-icon icon="fa-solid fa-shield-halved" />
            </div>
            <div>
              <h2>Governança & Auditoria</h2>
              <p>Fluxo de solicitações revisadas e histórico completo de ações.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="auth-column" aria-label="Autenticação">
        <div class="auth-card">
          <div class="auth-card-accent"></div>
          <div class="auth-card-body">
            <div class="auth-header">
              <h2>Acesso à plataforma</h2>
              <p>Entre com suas credenciais institucionais para explorar os bancos de dados.</p>
            </div>

            <form class="auth-form" @submit.prevent="login">
              <div class="field-group">
                <label for="login-email">E-mail</label>
                <InputComp
                  id="login-email"
                  type="email"
                  placeholder="pesquisador@instituicao.br"
                  v-model="email"
                  :isRequired="true"
                  name="email"
                >
                  <template #icon>
                    <font-awesome-icon icon="fa-solid fa-envelope" />
                  </template>
                </InputComp>
              </div>

              <div class="field-group">
                <label for="login-password">Senha</label>
                <InputComp
                  id="login-password"
                  type="password"
                  placeholder="Digite sua senha"
                  v-model="password"
                  :isRequired="true"
                  name="password"
                >
                  <template #icon>
                    <font-awesome-icon icon="fa-solid fa-lock" />
                  </template>
                </InputComp>
              </div>

              <ButtonComp
                id="login-btn"
                btn-type="submit"
                btn-class="btn-primary"
                :text="submitting ? 'Autenticando...' : 'Entrar na plataforma'"
                :isDisabled="submitting"
                class="submit-btn"
              >
                <template #icon>
                  <font-awesome-icon icon="fa-solid fa-arrow-right-to-bracket" />
                </template>
              </ButtonComp>
            </form>

            <div class="auth-divider">
              <span>Ainda não possui conta?</span>
            </div>

            <ButtonComp
              id="register-btn"
              btn-class="btn-outline-primary"
              text="Solicitar acesso de pesquisador"
              @click="goToRegister"
            >
              <template #icon>
                <font-awesome-icon icon="fa-solid fa-user-plus" />
              </template>
            </ButtonComp>

            <p class="auth-footnote">
              Novos cadastros passam por aprovação administrativa antes da liberação de acesso ao acervo.
            </p>
          </div>
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { library } from '@fortawesome/fontawesome-svg-core';
import {
  faArrowRightToBracket,
  faCheckDouble,
  faEnvelope,
  faLayerGroup,
  faLock,
  faMicroscope,
  faShieldHalved,
  faUserPlus,
} from '@fortawesome/free-solid-svg-icons';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import { reportApiError } from '@/helpers/api';
import { loadSession, signIn } from '@/helpers/auth';
import { toastSuccess } from '@/helpers/toast-messages';

library.add(
  faMicroscope,
  faLayerGroup,
  faCheckDouble,
  faShieldHalved,
  faEnvelope,
  faLock,
  faArrowRightToBracket,
  faUserPlus,
);

const router = useRouter();
const email = ref('');
const password = ref('');
const submitting = ref(false);

async function login() {
  if (submitting.value) return;
  submitting.value = true;
  try {
    const logged = await signIn(email.value, password.value);
    if (!logged) return;
    password.value = '';
    await router.push({ name: 'dashboard' });
    toastSuccess('Login efetuado com sucesso!');
  } catch (error) {
    reportApiError(error);
  } finally {
    submitting.value = false;
  }
}

function goToRegister() {
  void router.push({ name: 'register' });
}

onMounted(async () => {
  try {
    if (await loadSession()) {
      await router.replace({ name: 'dashboard' });
    }
  } catch {
    // Sessão ausente permanece na página inicial
  }
});
</script>

<style scoped>
.landing-shell {
  min-height: calc(100vh - 68px);
  background:
    radial-gradient(circle at 12% 18%, rgba(20, 184, 166, 0.1), transparent 42%),
    radial-gradient(circle at 88% 82%, rgba(15, 118, 110, 0.08), transparent 44%),
    var(--color-background);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2.5rem 1.5rem 3rem;
}

.landing-grid {
  width: 100%;
  max-width: 1180px;
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(340px, 430px);
  gap: 2.75rem;
  align-items: center;
}

.hero-column {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  width: fit-content;
  padding: 0.3rem 0.78rem;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  background-color: var(--color-primary-soft);
  color: var(--color-primary);
  border: 1px solid rgba(15, 118, 110, 0.2);
}

.hero-title {
  font-size: clamp(1.9rem, 3vw, 2.55rem);
  font-weight: 800;
  line-height: 1.16;
  color: var(--color-heading);
  letter-spacing: -0.025em;
}

.hero-subtitle {
  margin: 0;
  font-size: 1.04rem;
  line-height: 1.6;
  color: var(--color-text-muted);
  max-width: 620px;
}

.hero-visual-card {
  margin: 0.35rem 0 0;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #1E293B;
  background-color: #0F172A;
  box-shadow: var(--shadow-lg);
}

.hero-image {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}

.pillars-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.85rem;
  margin-top: 0.25rem;
}

.pillar-card {
  background-color: var(--color-background-box);
  border: 1px solid var(--color-border-surface);
  border-radius: var(--border-radius);
  padding: 0.85rem 0.95rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  box-shadow: var(--shadow-sm);
}

.pillar-icon {
  width: 30px;
  height: 30px;
  border-radius: 7px;
  background-color: var(--color-primary-soft);
  color: var(--color-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
}

.pillar-card h2 {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--color-heading);
  margin: 0;
}

.pillar-card p {
  margin: 0.15rem 0 0;
  font-size: 0.82rem;
  line-height: 1.4;
  color: var(--color-text-muted);
}

.auth-column {
  width: 100%;
}

.auth-card {
  background-color: var(--color-background-box);
  border: 1px solid var(--color-border-surface);
  border-radius: 14px;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.auth-card-accent {
  height: 4px;
  background: linear-gradient(90deg, #0F766E, #14B8A6);
}

.auth-card-body {
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.auth-header h2 {
  font-size: 1.45rem;
  font-weight: 700;
  color: var(--color-heading);
}

.auth-header p {
  margin: 0.35rem 0 0;
  font-size: 0.92rem;
  color: var(--color-text-muted);
  line-height: 1.45;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
}

.field-group label {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--color-heading);
}

.submit-btn {
  margin-top: 0.35rem;
  padding-top: 0.65rem;
  padding-bottom: 0.65rem;
}

.auth-divider {
  position: relative;
  text-align: center;
  margin: 0.25rem 0;
}

.auth-divider::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background-color: var(--color-border-surface);
}

.auth-divider span {
  position: relative;
  background-color: var(--color-background-box);
  padding: 0 0.75rem;
  font-size: 0.84rem;
  color: var(--color-text-muted);
}

.auth-footnote {
  margin: 0;
  font-size: 0.8rem;
  line-height: 1.45;
  color: var(--color-text-muted);
  text-align: center;
}

@media screen and (max-width: 960px) {
  .landing-grid {
    grid-template-columns: 1fr;
    gap: 2rem;
  }

  .auth-column {
    max-width: 480px;
    margin: 0 auto;
  }
}

@media screen and (max-width: 640px) {
  .landing-shell {
    padding: 1.5rem 1rem 2rem;
  }

  .pillars-grid {
    grid-template-columns: 1fr;
  }

  .auth-card-body {
    padding: 1.4rem;
  }
}
</style>
