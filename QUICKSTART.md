# Guia Rápido de Início - MedStorage V2

## 🚀 Início Rápido com Docker (Recomendado)

### 1. Clone o repositório

```bash
git clone <url-do-repositorio>
cd MedStorageV2
```

### 2. Configure as variáveis de ambiente

```bash
# Copie o arquivo de exemplo
cp .env.example .env

# Edite o .env e configure sua SECRET_KEY
nano .env  # ou use seu editor preferido
```

### 3. Inicie a aplicação

```bash
# Usando Make (recomendado)
make up

# OU usando Docker Compose diretamente
docker-compose up -d
```

### 4. Acesse a aplicação

- Frontend: <http://localhost:5173>
- Backend API: <http://localhost:3000>
- Health Check: <http://localhost:3000/api/health>

### 5. Visualize os logs

```bash
make logs           # Todos os serviços
make logs-backend   # Apenas backend
make logs-frontend  # Apenas frontend
```

### 6. Pare a aplicação

```bash
make down
```

---

## 💻 Desenvolvimento Local (Sem Docker)

### Pré-requisitos

- Node.js 18+
- MongoDB instalado e rodando
- npm ou yarn

### 1. Instale as dependências

#### Backend

```bash
cd med-storage-back-v2
npm install

# Configure o .env
cp .env.example .env
# Edite o .env com suas configurações
```

#### Frontend

```bash
cd med-storage-front-v2
npm install
```

### 2. Inicie o MongoDB

```bash
# macOS/Linux
mongod

# Windows
mongod.exe
```

### 3. Inicie o Backend

```bash
cd med-storage-back-v2
npm run start:dev
```

### 4. Inicie o Frontend

```bash
cd med-storage-front-v2
npm run dev
```

---

## 🔧 Configuração Inicial

### Backend (.env)

```env
MONGO_URL=mongodb://localhost:27017/medstorage
SECRET_KEY=sua_chave_secreta_super_segura
ACCESS_TOKEN_EXPIRATION=3600
PORT=3000
```

### Criar Primeiro Usuário

Após iniciar a aplicação, acesse o frontend e use a página de registro para criar o primeiro usuário.

---

## 🛠️ Comandos Úteis

### Docker

```bash
make help           # Ver todos os comandos
make build          # Construir imagens
make up             # Iniciar serviços
make down           # Parar serviços
make restart        # Reiniciar
make logs           # Ver logs
make clean          # Limpar tudo
make rebuild        # Reconstruir do zero
```

### Desenvolvimento Local

#### Backend

```bash
npm run start:dev   # Modo desenvolvimento
npm run start:prod  # Modo produção
npm run build       # Compilar
npm run test        # Rodar testes
```

#### Frontend

```bash
npm run dev         # Modo desenvolvimento
npm run build       # Build para produção
npm run preview     # Preview da build
```

---

## 🐛 Troubleshooting

### Problema: Portas já em uso

```bash
# Verifique o que está usando as portas
lsof -i :3000   # Backend
lsof -i :5173   # Frontend
lsof -i :27017  # MongoDB

# Mate os processos ou altere as portas no docker-compose.yml
```

### Problema: Erro de conexão com MongoDB

```bash
# Verifique se o MongoDB está rodando
docker-compose ps

# Reinicie o MongoDB
make restart
```

### Problema: Frontend não conecta ao Backend

- Verifique se o backend está rodando: <http://localhost:3000/api/health>
- Verifique a URL da API nos arquivos `src/helpers/api.ts` e `src/helpers/auth.ts`

### Problema: Erro de autenticação

- Verifique se o SECRET_KEY está configurado corretamente
- Limpe o localStorage do navegador
- Faça login novamente

---

## 📚 Próximos Passos

1. ✅ Aplicação rodando
2. 📖 Leia a [documentação completa](./README.md)
3. 🔍 Explore as rotas da API
4. 🎨 Customize a interface
5. 🧪 Execute os testes

---

## 💡 Dicas

- Use o comando `make help` para ver todos os comandos disponíveis
- Os logs são essenciais para debugging: `make logs`
- Mantenha sempre o SECRET_KEY seguro
- Use o health check endpoint para monitoramento: `/api/health`

---

## 🆘 Suporte

Se encontrar problemas:

1. Verifique os logs: `make logs`
2. Consulte a [documentação completa](./README.md)
3. Abra uma issue no GitHub

---

**Desenvolvido por Matheus Santos Silva**
