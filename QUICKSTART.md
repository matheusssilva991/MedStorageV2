# Início rápido do MedStorage V2

## 1. Configure o ambiente

Instale o Docker com o plugin Compose. Na raiz do projeto, copie o arquivo modelo e preencha `SECRET_KEY` e `POSTGRES_PASSWORD` com dois valores distintos e fortes.

```bash
cp .env.example .env
chmod 600 .env
openssl rand -hex 32
```

## 2. Suba os serviços

O Docker Compose inicia o PostgreSQL 17, aplica automaticamente as migrations do Prisma ao iniciar o backend e serve o frontend na porta definida em `FRONTEND_PORT` (`5173` por padrão).

```bash
docker compose up -d --build --wait
docker compose ps
curl --fail http://localhost:5173/api/health
```

O healthcheck deve responder com `"status":"ok"` e `"database":"up"`. Acesse [http://localhost:5173](http://localhost:5173).

## 3. Crie o primeiro administrador

Crie um arquivo JSON com permissão `600` contendo `name`, `email`, `password`, `institution` e `country` (`city` e `lattes` são opcionais). Use uma senha forte (mínimo 8 caracteres com maiúscula, minúscula, número e símbolo) e envie pela entrada padrão:

```bash
docker compose exec -T backend npm run provision:admin < /caminho/para/administrador.json
```

Em caso de sucesso, o comando exibe `Administrador inicial provisionado.`.

### Alternativa: popular dados iniciais de demonstração (Seeds)

Para criar dados de exemplo completos (administrador, pesquisador, tipos de exame, tipos de imagem, bancos, imagens PNG e solicitações) de forma idempotente:

```bash
docker compose exec -T backend npm run seed
```

Credenciais geradas pelo seed:
- **Administrador**: `admin@medstorage.local` / `Admin@123456`
- **Pesquisador**: `pesquisador@medstorage.local` / `Pesquisador@123`

## 4. Operação e atualização

```bash
# Reconstruir imagens preservando banco e imagens médicas enviadas
docker compose up -d --build

# Acompanhar logs
docker compose logs -f backend frontend

# Parar serviços mantendo volumes
docker compose down

# Remover containers e apagar volumes (PostgreSQL e uploads)
docker compose down --volumes
```
