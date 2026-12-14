# MedStorage V2

Plataforma para catalogação, governança e armazenamento de conjuntos de imagens médicas voltada a pesquisadores e grupos clínicos. O sistema gerencia usuários, solicitações com fluxo de aprovação/rejeição, tipos de exame, tipos de imagem com esquema de metadados, bancos de imagens, upload real de arquivos clínicos (DICOM, PNG, JPEG, WebP, BMP e TIFF), dashboard estatístico e trilha de auditoria.

## Stack Tecnológica

| Camada | Tecnologia |
| --- | --- |
| **Backend** | NestJS 12, TypeScript, Prisma ORM 6, Passport JWT, Zod/class-validator |
| **Banco de Dados** | PostgreSQL 17 (UUIDs, chaves estrangeiras, transações ACID e JSONB) |
| **Frontend** | Vue 3 (`<script setup>`), TypeScript, Vite 8, Vue Router, Axios, Zod |
| **Proxy / Infraestrutura** | Docker Compose, Nginx 1.30 (Alpine) |

## Estrutura do Repositório

```text
MedStorageV2/
├── docker/
│   └── test-integration.sh   # Suíte integrada Docker Compose + E2E
├── med-storage-back-v2/      # API NestJS + Prisma + PostgreSQL
├── med-storage-front-v2/     # SPA Vue 3 + Vite + Nginx
├── docker-compose.yml        # Orquestração PostgreSQL + Backend + Frontend
├── .env.example              # Modelo de variáveis do Docker Compose
├── QUICKSTART.md             # Guia rápido de subida em produção/homologação
└── README.md                 # Documentação principal
```

## Principais Funcionalidades

- **Autenticação e Sessão Segura**: Access Token JWT curto mantido apenas em memória no frontend + Refresh Token rotativo em cookie `HttpOnly` (`medstorage_refresh`), detecção de reutilização de token, revogação global de sessões (`logout-all`) e troca de senha com invalidação de tokens antigos (`tokenVersion`).
- **Dashboard do Acervo**: KPIs de bancos, imagens, tipos de exame/imagem, distribuição por categoria, bancos recentes, resumo das solicitações do usuário e eventos recentes de auditoria (administradores).
- **Bancos e Tipos (Exame e Imagem)**: CRUD completo com integridade referencial no PostgreSQL (`ON DELETE RESTRICT` para tipos em uso).
- **Imagens Médicas**: upload multipart com validação por *magic bytes*, cálculo de SHA-256, validação de qualidade e metadados contra `requiredData`/`optionalData` do tipo de imagem, pré-visualização e download autenticados.
- **Solicitações**: cadastro público de pesquisador (`/register`) e solicitação autenticada de novos bancos, aprovação transacional, rejeição com justificativa obrigatória (`reviewNote`) e visão **Minhas solicitações**.
- **Trilha de Auditoria**: registro automático de logins, falhas de login, alterações de senha/cargo, CRUDs, uploads e revisões de solicitações.

## Segurança

- `helmet`, `cookie-parser`, CORS explícito e rate limiting (`@nestjs/throttler`) com limite específico em login/refresh/cadastro público.
- Comparação de senha *timing-safe* no login, hash com `bcrypt` (12 rounds) e normalização de e-mail.
- Proteção contra auto-exclusão e contra remoção/rebaixamento do último administrador ativo.
- Nginx configurado com `server_tokens off`, `client_max_body_size 20m`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` e `Permissions-Policy`.
- Swagger habilitado somente quando `ENABLE_SWAGGER=true`.

## Executar com Docker

Siga o [guia de início rápido](QUICKSTART.md) ou execute diretamente na raiz:

1. Crie `.env` a partir de `.env.example` e defina `SECRET_KEY` e `POSTGRES_PASSWORD` (dois valores aleatórios distintos gerados com `openssl rand -hex 32`).
2. Suba os containers:

```bash
docker compose up -d --build --wait
```

3. Crie apenas o primeiro administrador **ou** popule o ambiente completo de demonstração com seeds:

```bash
# Opção A: provisionar apenas o primeiro administrador via stdin
docker compose exec -T backend npm run provision:admin < /caminho/para/administrador.json

# Opção B: popular dados de demonstração idempotentes (usuários, tipos, bancos, imagens e solicitações)
docker compose exec -T backend npm run seed
```

Acesse `http://localhost:5173`. O Nginx encaminha `/api` para o backend, e o PostgreSQL permanece isolado na rede interna `database`.

### Variáveis de Ambiente (`.env` na raiz)

| Variável | Descrição | Padrão |
| --- | --- | --- |
| `SECRET_KEY` | Chave de assinatura HS256 do JWT (mín. 32 caracteres) | *Obrigatória* |
| `POSTGRES_PASSWORD` | Senha do banco `medstorage` no PostgreSQL | *Obrigatória* |
| `ACCESS_TOKEN_EXPIRATION` | Expiração do access token em segundos | `900` |
| `REFRESH_TOKEN_EXPIRATION_DAYS` | Validade do refresh token em dias | `7` |
| `COOKIE_SECURE` | Define flag `Secure` no cookie de refresh (`true` em HTTPS) | `false` |
| `ENABLE_SWAGGER` | Habilita `/api/docs` e `/api/docs-json` | `false` |
| `CORS_ORIGINS` | Origens permitidas separadas por vírgula | `http://localhost:5173` |
| `MAX_UPLOAD_SIZE_MB` | Limite máximo de upload de imagem em MB | `15` |
| `AUTH_THROTTLE_LIMIT` | Máximo de requisições por minuto em rotas de autenticação | `10` |
| `FRONTEND_PORT` | Porta exposta pelo Nginx no host | `5173` |

### Comandos úteis do Docker Compose

```bash
docker compose ps               # status e healthcheck dos serviços
docker compose logs -f          # logs em tempo real
docker compose up -d --build    # rebuild preservando volumes
docker compose down             # para os containers mantendo dados
docker compose down --volumes   # apaga volumes (PostgreSQL e uploads)
```

## Desenvolvimento Local

Use **Node.js 24 LTS** (`.nvmrc`) e uma instância PostgreSQL 17 em execução. Configure `med-storage-back-v2/.env` a partir de [med-storage-back-v2/.env.example](med-storage-back-v2/.env.example).

```bash
nvm use
npm --prefix med-storage-back-v2 ci
npm --prefix med-storage-front-v2 ci

npm --prefix med-storage-back-v2 run prisma:deploy
npm --prefix med-storage-back-v2 run build
npm --prefix med-storage-back-v2 run seed   # opcional

npm --prefix med-storage-back-v2 run start:dev
npm --prefix med-storage-front-v2 run dev
```

Por padrão, o Vite encaminha `/api` para `http://127.0.0.1:3000`. Para apontar o frontend local para o Docker Compose na porta `5173`:

```bash
API_PROXY_TARGET=http://127.0.0.1:5173 npm --prefix med-storage-front-v2 run dev -- --port 5174
```

## Documentação Complementar

- [Guia do Backend](med-storage-back-v2/README.md) — arquitetura modular, schema Prisma, endpoints REST e testes.
- [Guia do Frontend](med-storage-front-v2/README.md) — rotas, fluxo de sessão em memória, componentes e proxy.
- [Guia de Início Rápido](QUICKSTART.md) — passo a passo resumido para subir com Docker.

## Verificações e Testes

```bash
npm --prefix med-storage-back-v2 run lint
npm --prefix med-storage-back-v2 test
npm --prefix med-storage-back-v2 run build
npm --prefix med-storage-front-v2 run lint
npm --prefix med-storage-front-v2 run build
bash docker/test-integration.sh
```

A suíte [docker/test-integration.sh](docker/test-integration.sh) sobe um ambiente Compose descartável na porta `5191` (configurável via `MEDSTORAGE_TEST_PORT`), provisiona um administrador, executa os testes ponta a ponta (`test/api.e2e-spec.ts`) e valida persistência e cookies após rebuild completo.
