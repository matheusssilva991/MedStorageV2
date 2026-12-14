# MedStorage V2

O MedStorage V2 gerencia usuários, solicitações, tipos de exames, tipos de imagens, bancos de imagens médicas, uploads de imagens e trilha de auditoria. O backend utiliza NestJS com Prisma e PostgreSQL, e o frontend utiliza Vue 3 com Vite.

## Executar com Docker

Siga o [guia de início rápido](QUICKSTART.md) para configurar as variáveis de ambiente, subir os serviços e provisionar o primeiro administrador. O navegador acessa o frontend e a API pelo mesmo endereço. O Nginx encaminha `/api` para o backend, enquanto o PostgreSQL permanece isolado em uma rede interna.

Comandos principais do Docker Compose:

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f
docker compose down
docker compose down --volumes   # remove containers, redes e volumes de dados
```

## Desenvolvimento local

Use Node.js 24 LTS conforme `.nvmrc`. Instale as dependências em cada aplicação e configure `med-storage-back-v2/.env` a partir de `med-storage-back-v2/.env.example` apontando `DATABASE_URL` para uma instância PostgreSQL 17.

```bash
nvm use
npm --prefix med-storage-back-v2 ci
npm --prefix med-storage-front-v2 ci
```

Aplique as migrations do Prisma e inicie o backend e o frontend em terminais separados:

```bash
npm --prefix med-storage-back-v2 run prisma:deploy
npm --prefix med-storage-back-v2 run build
npm --prefix med-storage-back-v2 run seed   # opcional: popula usuários e acervo demo
npm --prefix med-storage-back-v2 run start:dev
npm --prefix med-storage-front-v2 run dev
```

Por padrão, o Vite encaminha `/api` para `http://127.0.0.1:3000`. Para desenvolver apenas o frontend apontando para o Docker Compose na porta 5173:

```bash
API_PROXY_TARGET=http://127.0.0.1:5173 npm --prefix med-storage-front-v2 run dev -- --port 5174
```

## Documentação da API

Quando `ENABLE_SWAGGER=true`, o Swagger UI fica disponível em [`/api/docs`](http://localhost:5173/api/docs) e a especificação OpenAPI em `/api/docs-json`. Consulte o [guia do backend](med-storage-back-v2/README.md#documentação-da-api) para detalhes.

## Verificações

```bash
npm --prefix med-storage-back-v2 run lint
npm --prefix med-storage-back-v2 test
npm --prefix med-storage-back-v2 run build
npm --prefix med-storage-front-v2 run lint
npm --prefix med-storage-front-v2 run build
bash docker/test-integration.sh
```

A suíte integrada (`docker/test-integration.sh`) sobe um ambiente Docker Compose descartável na porta local 5191 (ou `MEDSTORAGE_TEST_PORT`), provisiona um administrador inicial, executa os testes ponta a ponta e valida a persistência após rebuild.
