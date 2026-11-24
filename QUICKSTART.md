# Início rápido do MedStorage V2

## 1. Configure o ambiente

Instale o Docker com o plugin Compose. Na raiz do projeto, copie o modelo de variáveis e preencha `SECRET_KEY`, `MONGO_ROOT_PASSWORD` e `MONGO_APP_PASSWORD` com três valores distintos. A senha da API usa somente caracteres seguros em URI. O comando abaixo gera um valor compatível para cada variável.

```bash
cp .env.example .env
chmod 600 .env
openssl rand -hex 32
```

Se o projeto já tem dados em um volume da versão anterior, siga primeiro o [procedimento de migração](README.md#migrar-um-volume-do-compose-anterior).

## 2. Suba os serviços

O Compose inicia o MongoDB, configura o replica set e cria um usuário com acesso de leitura e escrita à base da aplicação. O frontend fica disponível na porta definida em `FRONTEND_PORT`, com `5173` como padrão.

```bash
docker compose up -d --build --wait
docker compose ps
curl --fail http://localhost:5173/api/health
```

O healthcheck deve responder com `"status":"ok"`. Acesse [http://localhost:5173](http://localhost:5173).

## 3. Crie o primeiro administrador

Crie um arquivo JSON com permissão `600` contendo `name`, `email`, `password`, `institution` e `country`. Os campos `city` e `lattes` são opcionais. Escolha uma senha forte e envie o arquivo pela entrada padrão para manter a senha fora dos argumentos do processo.

```bash
docker compose exec -T backend npm run provision:admin < /caminho/para/administrador.json
```

Em caso de sucesso, o comando mostra `Administrador inicial provisionado.`. A partir daí, o administrador já pode entrar pela interface e aprovar as solicitações de novos pesquisadores.

## 4. Atualize a aplicação

Use `make rebuild` para reconstruir as imagens preservando os dados. `make clean` remove os containers e as redes do projeto. `make reset-data` também apaga os volumes do MongoDB.

```bash
make rebuild
docker compose ps
```
