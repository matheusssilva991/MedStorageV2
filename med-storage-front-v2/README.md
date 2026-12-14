# Frontend do MedStorage V2

Interface web construída com **Vue 3**, **TypeScript**, **Vite 8** e **Vue Router**, estilizada com design tokens próprios (*Clinical Precision*) e comunicando-se com a API NestJS por `/api`.

Consulte o [guia principal](../README.md) para subir o projeto completo com Docker Compose.

## Estrutura de Pastas

```text
src/
├── assets/
│   ├── css/                  # base.css (design tokens) e main.css (estilos globais/tabelas)
│   └── images/               # Logo e ilustração científica da tela inicial
├── components/
│   ├── buttons/              # ButtonComp e ButtonDropdownComp
│   ├── confirmDialog/        # Diálogos de confirmação (com Teleport para body)
│   ├── inputs/               # InputComp, SelectInputComp e TextAreaComp
│   ├── modals/               # Modais de usuário, troca de senha, tipos, bancos, imagens e solicitações
│   ├── BoxComp.vue           # Container padrão das páginas internas
│   ├── HeaderComp.vue        # Cabeçalho sticky com marca SVG e menu do usuário
│   ├── LoggedTemplateComp.vue
│   └── NavSideComp.vue       # Navegação lateral segmentada por papel
├── helpers/
│   ├── api.ts                # Cliente Axios, token em memória e refresh automático
│   ├── auth.ts               # Estado reativo de sessão (signIn, signOut, changePassword)
│   ├── models.ts             # Tipagens alinhadas ao contrato REST da API
│   ├── pagination.ts         # Hook usePagedList consumindo { data, meta }
│   └── toast-messages.ts     # Notificações via vue3-toastify
├── router/                   # Rotas e guards de autenticação/papel
└── views/                    # Páginas públicas e autenticadas
```

## Rotas e Permissões

| Rota | View | Acesso |
| --- | --- | --- |
| `/` | `HomeView` (apresentação para pesquisadores + login) | Público |
| `/register` | `RegisterView` (solicitação de acesso de pesquisador) | Público |
| `/dashboard` | `DashboardView` (KPIs, gráficos de distribuição e resumo) | Autenticado |
| `/databases` | `DatabaseListView` | Autenticado (CRUD completo para Admin) |
| `/images` | `ImageListView` (upload, preview via Blob e download) | Autenticado (upload/edição/exclusão para Admin) |
| `/exam-types` | `ExamTypeListView` | Autenticado (CRUD completo para Admin) |
| `/image-types` | `ImageTypeListView` | Autenticado (CRUD completo para Admin) |
| `/my-solicitations` | `MySolicitationsView` (solicitações e justificativas) | Autenticado |
| `/solicitations` | `SolicitationListView` (aprovação e rejeição com motivo) | Administrador |
| `/users` | `UserListView` | Administrador |
| `/audit-logs` | `AuditLogListView` | Administrador |

## Autenticação, Uploads e Segurança no Cliente

- **Access Token em memória**: o token JWT nunca é gravado em `localStorage`. Ao recarregar a página, `loadSession()` restaura a sessão via cookie `HttpOnly` em `POST /api/auth/refresh`.
- **Renovação automática single-flight**: ao receber `401`, o interceptor em [src/helpers/api.ts](src/helpers/api.ts) executa um único refresh compartilhado e reenvia as requisições pendentes.
- **Imagens autenticadas**: pré-visualizações e downloads buscam os arquivos em `/api/images/:id/file` via `Axios` (`responseType: 'blob'`), criando `ObjectURL` temporário e revogando-o em `onUnmounted`.
- **Modais com `<Teleport to="body">`**: evita conflitos de empilhamento com o cabeçalho `sticky` (`backdrop-filter`).
- **Nginx em produção**: [nginx.conf](nginx.conf) aplica `server_tokens off`, `client_max_body_size 20m` para uploads, `Content-Security-Policy` e cabeçalhos de proteção (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).

## Desenvolvimento e Scripts

Use **Node.js 24 LTS** e instale as dependências com `npm ci`:

```bash
npm run dev          # inicia Vite com proxy /api -> http://127.0.0.1:3000
npm run lint         # executa ESLint
npm run type-check   # valida tipos Vue + TypeScript (vue-tsc)
npm run build        # type-check + build de produção em dist/
npm run preview      # pré-visualiza o bundle gerado
```

Para apontar o proxy `/api` durante o desenvolvimento para outro destino (ex.: Docker Compose na porta `5173`):

```bash
API_PROXY_TARGET=http://127.0.0.1:5173 npm run dev -- --port 5174
```
