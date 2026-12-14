# Backend do MedStorage V2

API NestJS com autenticação JWT + Refresh Token rotativo em cookie `HttpOnly`, validação rigorosa, trilha de auditoria e persistência em PostgreSQL via Prisma ORM. Consulte o [guia do projeto](../README.md) para executar o ambiente completo com Docker.

## Desenvolvimento

Use Node.js 24 LTS e `npm ci`. Copie `.env.example` para `.env`, defina `SECRET_KEY`, `DATABASE_URL` e as opções de segurança e upload.

```bash
npm run prisma:generate
npm run prisma:migrate
npm run start:dev
npm run build
npm run lint
npm test
```

O comando `npm run provision:admin` provisiona o primeiro administrador a partir de JSON na entrada padrão. Veja o [guia de início rápido](../QUICKSTART.md#3-crie-o-primeiro-administrador).

## Documentação da API

Defina `ENABLE_SWAGGER=true` para habilitar o Swagger UI em [`/api/docs`](http://localhost:5173/api/docs) (via Docker Compose) ou [`http://localhost:3000/api/docs`](http://localhost:3000/api/docs) (backend local). A especificação OpenAPI em JSON fica em `/api/docs-json`.

Para autenticar no Swagger, envie `POST /api/auth/login`, copie o `accessToken` da resposta e informe-o em **Authorize**.

## Testes

Os testes unitários usam o executor nativo do Node.js (`node --test`) e não dependem de banco em execução:

```bash
npm test
npm run test:cov
```

A suíte integrada (`bash docker/test-integration.sh` na raiz do repositório) sobe PostgreSQL, backend e frontend via Docker Compose e executa os testes ponta a ponta (`test/api.e2e-spec.ts`).
