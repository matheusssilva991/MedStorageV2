# MedStorage V2

O MedStorage V2 gerencia usuários, solicitações e catálogos de bancos de imagens, tipos de exames e tipos de imagens. O backend usa NestJS e MongoDB. O frontend usa Vue e Vite.

## Executar com Docker

Siga o [guia de início rápido](QUICKSTART.md) para configurar o ambiente, subir os serviços e provisionar o primeiro administrador. O navegador acessa o frontend e a API pelo mesmo endereço. O Nginx encaminha `/api` ao backend, e o MongoDB fica em uma rede interna.

| Comando | Ação |
| --- | --- |
| `make up` | Inicia os serviços |
| `make rebuild` | Reconstrói as imagens e recria os serviços conforme necessário |
| `make status` | Lista os containers |
| `make logs` | Acompanha os logs |
| `make down` ou `make clean` | Remove os containers e as redes |
| `make reset-data` | Remove os containers, as redes e os volumes do MongoDB |

A interface permite solicitar a criação de uma conta de pesquisador. Um administrador aprova o cadastro ou cria usuários diretamente. A gestão dos tipos de exame está disponível pela API. A tela **Imagens de demonstração** exibe somente as amostras empacotadas no frontend.

### Migrar um volume do Compose anterior

A configuração anterior usava MongoDB sem autenticação e fora de um replica set. A inicialização automática do MongoDB cria credenciais apenas em um volume vazio. Para migrar, reserve uma janela de manutenção e mantenha o volume anterior até validar a restauração.

1. Interrompa as gravações na instalação antiga. Exporte a base a partir do container antigo com `mongodump --archive --db medstorage` e guarde o arquivo com acesso restrito.
2. Prepare o `.env` seguindo o [guia de início rápido](QUICKSTART.md), com uma chave JWT nova. Configure uma porta de frontend livre para a migração.
3. Use um nome de projeto diferente para criar um **novo volume autenticado** e aguarde a inicialização. Substitua `/caminho/medstorage.archive` pelo backup produzido no passo 1.

   ```bash
   docker compose -p medstorage-v2-migrado up -d --build --wait
   docker compose -p medstorage-v2-migrado exec -T mongodb bash -c '
     mongorestore --uri "mongodb://127.0.0.1:27017/?directConnection=true" \
       --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" \
       --authenticationDatabase admin --archive --nsInclude "medstorage.*"
   ' < /caminho/medstorage.archive
   ```

4. Confirme a contagem dos registros restaurados e o login administrativo. Revise as contas com papel de administrador e as solicitações pendentes com cadastro já criado antes de voltar a liberar o acesso. Os usuários precisarão entrar novamente após a troca da chave JWT.

## Desenvolvimento local

Use Node.js 24 LTS conforme `.nvmrc` e instale com `make install`. Para executar o backend localmente, preencha `med-storage-back-v2/.env` a partir do modelo e aponte `MONGO_URL` para um MongoDB em replica set. O Vite encaminha `/api` para `http://127.0.0.1:3000` por padrão.

```bash
nvm use
make install
make dev-backend
```

Em outro terminal, execute `make dev-frontend`. Para desenvolver apenas o frontend usando o Compose, deixe-o na porta 5173 e execute o Vite em outra porta.

```bash
API_PROXY_TARGET=http://127.0.0.1:5173 npm --prefix med-storage-front-v2 run dev -- --port 5174
```

## Documentação da API

Acesse o Swagger UI em [`/api/docs`](http://localhost:5173/api/docs) com o Compose em execução. O JSON OpenAPI está disponível em `/api/docs-json`. Veja o [guia do backend](med-storage-back-v2/README.md#documentação-da-api) para autenticar no Swagger e executar os testes unitários.

## Verificações

```bash
npm --prefix med-storage-back-v2 run lint
npm --prefix med-storage-back-v2 test
npm --prefix med-storage-back-v2 run build
npm --prefix med-storage-front-v2 run lint
npm --prefix med-storage-front-v2 run build
bash docker/test-integration.sh
```

A suíte integrada usa um Compose descartável na porta local 5191. É possível escolher outra porta pelo ambiente `MEDSTORAGE_TEST_PORT`. O script cria credenciais de teste, exercita a API publicada e confirma que o usuário de teste continua disponível após o rebuild.
