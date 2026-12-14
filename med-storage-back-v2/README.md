# Backend do MedStorage V2

API REST construída com **NestJS 12**, **Prisma ORM 6** e **PostgreSQL 17**, responsável por autenticação com Refresh Token rotativo em cookie `HttpOnly`, controle de acesso baseado em papéis (`admin` e `user`), gestão do catálogo de imagens médicas, uploads validados por *magic bytes*, fluxo de solicitações e trilha de auditoria.

Consulte o [guia principal](../README.md) para subir todo o ambiente via Docker Compose.

## Arquitetura e Organização

```text
src/
├── cli/
│   ├── provision-admin.ts    # Provisionamento do 1º administrador via stdin
│   └── seed.ts               # Seed idempotente com imagens PNG reais
├── common/
│   ├── decorators/           # @Roles, @CurrentUser, @ParamUUID, @ClientIp
│   ├── enums/                # Reexportação dos enums do Prisma
│   ├── filters/              # PrismaExceptionFilter (P2002, P2003, P2025)
│   ├── guards/               # JwtAuthGuard e RolesGuard
│   ├── pagination/           # ListQueryDto, parseSort e { data, meta }
│   ├── types/                # SessionUser
│   └── validation/           # Normalização de e-mail, política de senha e URL
├── docs/                     # Configuração Swagger/OpenAPI e DTOs de resposta
├── modules/
│   ├── audit/                # AuditService global e GET /api/audit-logs
│   ├── auth/                 # Login, refresh, logout, logout-all, me, change-password
│   ├── dashboard/            # Estatísticas agregadas do acervo e usuário
│   ├── database/             # CRUD de bancos de imagens
│   ├── exam-type/            # CRUD de tipos de exame
│   ├── health/               # Healthcheck (SELECT 1 no PostgreSQL)
│   ├── image/                # Upload multipart, validação binária e streaming
│   ├── image-type/           # CRUD de tipos de imagem e esquemas de metadados
│   ├── solicitation/         # Cadastro público, solicitação de banco, aprovação/rejeição
│   └── user/                 # Gestão de usuários e proteção ao último admin
├── prisma/                   # PrismaModule global e PrismaService
├── app.module.ts
└── main.ts
```

## Banco de Dados e Prisma

O schema está em [prisma/schema.prisma](prisma/schema.prisma) com migrations em `prisma/migrations/`:

- `User` (`users`): perfil institucional, `role`, `passwordHash` e `tokenVersion`.
- `RefreshToken` (`refresh_tokens`): hash SHA-256 do refresh token, expiração, `revokedAt`, IP e User-Agent.
- `ExamType` (`exam_types`) e `ImageType` (`image_types`): catálogos com `requiredData` e `optionalData` (`String[]`), protegidos por `ON DELETE RESTRICT` ao excluir.
- `Database` (`databases`): vínculos relacionais com `ExamType` e `ImageType`, além de `imageQuality` (`Int[]`).
- `MedicalImage` (`medical_images`): arquivo armazenado em disco via UUID, `mimeType`, `sizeBytes`, `sha256`, `quality` e `metadata` (`JsonB`), com `ON DELETE CASCADE` ao remover o banco.
- `Solicitation` (`solicitations`): tipo (`newUser` / `newDatabase`), status (`pending` / `accepted` / `rejected`), `requester`, `reviewedBy`, `reviewNote` e `reviewedAt`.
- `AuditLog` (`audit_logs`): histórico de eventos de segurança e mutações administrativas.

## Variáveis de Ambiente

Copie `.env.example` para `.env`:

| Variável | Descrição | Padrão |
| --- | --- | --- |
| `DATABASE_URL` | URI de conexão PostgreSQL | *Obrigatória* |
| `SECRET_KEY` | Segredo HS256 (mínimo 32 caracteres) | *Obrigatória* |
| `ACCESS_TOKEN_EXPIRATION` | TTL do access token em segundos | `900` |
| `REFRESH_TOKEN_EXPIRATION_DAYS` | Validade do refresh token em dias | `7` |
| `COOKIE_SECURE` | Flag `Secure` no cookie `HttpOnly` | `false` |
| `ENABLE_SWAGGER` | Habilita `/api/docs` e `/api/docs-json` | `true` (dev) / `false` (prod) |
| `CORS_ORIGINS` | Lista de origens CORS separadas por vírgula | `http://localhost:5173` |
| `UPLOAD_DIR` | Diretório de armazenamento das imagens médicas | `./uploads` |
| `MAX_UPLOAD_SIZE_MB` | Tamanho máximo por arquivo enviado | `15` |
| `AUTH_THROTTLE_LIMIT` | Limite por minuto em rotas de autenticação | `10` |
| `PORT` | Porta HTTP da aplicação | `3000` |

## Principais Endpoints REST

As listagens retornam o envelope padronizado `{ data: T[], meta: { page, limit, total, totalPages, hasNext, hasPrevious } }`.

| Recurso | Rotas | Acesso |
| --- | --- | --- |
| **Saúde** | `GET /api/health` | Público |
| **Autenticação** | `POST /api/auth/{login,refresh,logout}`<br>`POST /api/auth/{logout-all,change-password}`, `GET /api/auth/me` | Público (login/refresh/logout)<br>Autenticado |
| **Usuários** | `GET/POST /api/users`, `DELETE /api/users/:id`<br>`GET/PATCH /api/users/:id` | Admin<br>Admin ou próprio usuário |
| **Tipos de Exame** | `GET /api/exam-types`, `GET /api/exam-types/:id`<br>`POST/PATCH/DELETE /api/exam-types` | Autenticado<br>Admin |
| **Tipos de Imagem** | `GET /api/image-types`, `GET /api/image-types/:id`<br>`POST/PATCH/DELETE /api/image-types` | Autenticado<br>Admin |
| **Bancos de Imagens** | `GET /api/databases`, `GET /api/databases/:id`<br>`POST/PATCH/DELETE /api/databases` | Autenticado<br>Admin |
| **Imagens Médicas** | `GET /api/images`, `GET /api/images/:id`, `GET /api/images/:id/file`<br>`POST /api/databases/:databaseId/images`, `PATCH/DELETE /api/images/:id` | Autenticado<br>Admin |
| **Solicitações** | `POST /api/solicitations/register`<br>`POST /api/solicitations/database`, `GET /api/solicitations/mine`, `GET /api/solicitations/:id`<br>`GET /api/solicitations`, `POST /api/solicitations/:id/{approve,reject}`, `DELETE /api/solicitations/:id` | Público<br>Autenticado / Dono<br>Admin |
| **Dashboard** | `GET /api/dashboard/stats` | Autenticado |
| **Auditoria** | `GET /api/audit-logs` | Admin |

## Scripts e CLIs

```bash
npm run prisma:generate   # gera o Prisma Client
npm run prisma:migrate    # cria/aplica migration em desenvolvimento
npm run prisma:deploy     # aplica migrations pendentes (produção)
npm run start:dev         # inicia em modo watch
npm run build             # compila para dist/
npm run lint              # executa ESLint
npm test                  # executa testes unitários (node --test)
npm run test:cov          # testes unitários com cobertura
npm run provision:admin   # lê JSON via stdin e cria o primeiro administrador
npm run seed              # popula dados de demonstração de forma idempotente
```

## Swagger / OpenAPI

Com `ENABLE_SWAGGER=true`, acesse [`http://localhost:3000/api/docs`](http://localhost:3000/api/docs) (ou via proxy em `http://localhost:5173/api/docs`). Para testar rotas protegidas, autentique em `POST /api/auth/login` e informe o `accessToken` retornado no botão **Authorize**.

## Testes

- **Unitários (`npm test`)**: executados com o runner nativo do Node.js sem dependência de banco ativo, cobrindo `AuthService`, `JwtStrategy`, `RolesGuard`, `UserService`, paginação/ordenação e validação binária/metadados de imagens (`image-validation.spec.ts`).
- **Ponta a Ponta (`bash ../docker/test-integration.sh`)**: sobe PostgreSQL, backend e frontend via Docker Compose e executa [test/api.e2e-spec.ts](test/api.e2e-spec.ts).
