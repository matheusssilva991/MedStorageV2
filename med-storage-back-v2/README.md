# Backend do MedStorage V2

API NestJS com autenticação JWT e persistência em MongoDB. Consulte o [guia do projeto](../README.md) para executar o ambiente com Docker.

## Desenvolvimento

Use Node.js 24 LTS e `npm ci`. Copie `.env.example` para `.env`, defina uma chave JWT exclusiva e a URI do MongoDB. A aprovação de solicitações requer um replica set.

```bash
npm run start:dev
npm run build
npm run lint
npm test
```

O comando `npm run provision:admin` provisiona o primeiro administrador a partir de JSON na entrada padrão. Veja o [guia de início rápido](../QUICKSTART.md#3-crie-o-primeiro-administrador).

## Documentação da API

Com a aplicação em execução, abra o Swagger UI em [`/api/docs`](http://localhost:5173/api/docs) pelo Docker Compose ou em [`http://localhost:3000/api/docs`](http://localhost:3000/api/docs) pelo backend local. A especificação OpenAPI em JSON fica em `/api/docs-json`, no mesmo endereço.

O Swagger agrupa rotas por recurso e mostra parâmetros, corpos, respostas e os papéis aceitos nas operações protegidas. A rota de solicitações inclui exemplos de cadastro de pesquisador e de banco de imagens.

Para testar uma rota protegida, envie `POST /api/login` no Swagger, copie o `accessToken` da resposta e cole apenas o token no campo **Authorize**. Use uma conta com o papel indicado na operação.

## Testes unitários

Os testes usam o executor nativo do Node.js e rodam localmente sem MongoDB. Eles cobrem autenticação, perfis de acesso, aprovação de solicitações, omissão de senha e filtros de listagem.

```bash
npm test
npm run test:cov
```

A suíte ponta a ponta verifica a API e o Swagger através do proxy no Docker. Na raiz do projeto, execute `bash docker/test-integration.sh`.
