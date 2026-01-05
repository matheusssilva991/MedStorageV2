# MedStorage V2

Sistema completo de gerenciamento de armazenamento médico, desenvolvido com arquitetura moderna de frontend e backend separados.

## 📋 Sobre o Projeto

O MedStorage V2 é uma aplicação web para gerenciamento de dados médicos, permitindo controle de usuários, solicitações, tipos de exames, tipos de imagens e bancos de dados médicos. O sistema conta com autenticação segura via JWT e diferentes níveis de permissão de usuários.

## 🏗️ Arquitetura

O projeto é dividido em duas aplicações independentes:

- **Backend (med-storage-back-v2)**: API RESTful desenvolvida com NestJS
- **Frontend (med-storage-front-v2)**: Interface web desenvolvida com Vue 3

## 🚀 Tecnologias Utilizadas

### Backend

- NestJS
- MongoDB com Mongoose
- JWT para autenticação
- Bcrypt para criptografia
- TypeScript

### Frontend

- Vue 3
- TypeScript
- Vite
- Axios
- Vue Router
- FontAwesome

## 📦 Estrutura do Projeto

```
MedStorageV2/
├── med-storage-back-v2/    # API Backend
│   ├── src/
│   ├── package.json
│   ├── Dockerfile
│   └── README.md
├── med-storage-front-v2/   # Interface Frontend
│   ├── src/
│   ├── package.json
│   ├── Dockerfile
│   └── README.md
├── docker-compose.yml      # Orquestração dos containers
├── Makefile               # Comandos facilitadores
└── README.md              # Este arquivo
```

## 🐳 Executando com Docker

A maneira mais fácil de executar o projeto completo é usando Docker Compose:

```bash
# Usando Docker Compose diretamente
docker-compose up -d

# OU usando Makefile (recomendado)
make up
```

### Comandos Make Disponíveis

```bash
make help           # Mostra todos os comandos disponíveis
make build          # Constrói as imagens Docker
make up             # Inicia todos os serviços
make down           # Para todos os serviços
make restart        # Reinicia todos os serviços
make logs           # Mostra logs de todos os serviços
make logs-backend   # Mostra logs apenas do backend
make logs-frontend  # Mostra logs apenas do frontend
make clean          # Remove containers, volumes e imagens
make rebuild        # Reconstrói tudo do zero
make status         # Mostra status dos containers
```

Após iniciar, a aplicação estará disponível em:

- **Frontend**: <http://localhost:5173>
- **Backend**: <http://localhost:3000>
- **MongoDB**: localhost:27017

## 💻 Desenvolvimento Local

### Pré-requisitos

- Node.js 18+
- MongoDB
- npm ou yarn

### Backend

```bash
cd med-storage-back-v2
npm install

# Configurar .env
cp .env.example .env

# Iniciar em modo desenvolvimento
npm run start:dev
```

### Frontend

```bash
cd med-storage-front-v2
npm install

# Iniciar em modo desenvolvimento
npm run dev
```

Consulte os READMEs individuais de cada projeto para instruções detalhadas:

- [README Backend](./med-storage-back-v2/README.md)
- [README Frontend](./med-storage-front-v2/README.md)

## 🔐 Funcionalidades

### Autenticação e Autorização

- Login com JWT
- Diferentes níveis de permissão (Admin, Gerente, Usuário)
- Proteção de rotas baseada em roles

### Gerenciamento

- **Usuários**: CRUD completo com diferentes papéis
- **Solicitações**: Criação e gerenciamento de solicitações
- **Tipos de Exames**: Cadastro de tipos de exames médicos
- **Tipos de Imagens**: Cadastro de tipos de imagens médicas
- **Bancos de Dados**: Gerenciamento de bancos de dados médicos

### Interface

- Design responsivo
- Notificações toast
- Validação de formulários
- Paginação de dados
- Modais de confirmação

## 🗂️ Variáveis de Ambiente

### Backend (.env)

```env
MONGO_URL=mongodb://mongodb:27017/medstorage
SECRET_KEY=sua_chave_secreta_super_segura
ACCESS_TOKEN_EXPIRATION=3600
PORT=3000
```

### Frontend

As configurações da API são definidas nos arquivos helpers (`src/helpers/api.ts` e `src/helpers/auth.ts`)

## 📝 Scripts Úteis

### Docker

```bash
# Build das imagens
docker-compose build

# Iniciar serviços
docker-compose up -d

# Ver logs
docker-compose logs -f [service_name]

# Parar serviços
docker-compose down

# Limpar volumes
docker-compose down -v
```

### Backend

```bash
npm run start:dev    # Desenvolvimento
npm run build        # Build
npm run test         # Testes
npm run lint         # Linter
```

### Frontend

```bash
npm run dev          # Desenvolvimento
npm run build        # Build
npm run preview      # Preview da build
npm run type-check   # Verificação de tipos
```

## 🧪 Testes

```bash
# Backend
cd med-storage-back-v2
npm run test

# Frontend
cd med-storage-front-v2
npm run test
```

## 📚 Documentação Adicional

- [Documentação do NestJS](https://docs.nestjs.com/)
- [Documentação do Vue 3](https://vuejs.org/)
- [Documentação do MongoDB](https://docs.mongodb.com/)

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença UNLICENSED - veja os arquivos package.json para detalhes.

## 👨‍💻 Desenvolvedor

**Matheus Santos Silva**

- GitHub: [@matheusssilva991](https://github.com/matheusssilva991)

## 📞 Suporte

Para suporte, abra uma issue no repositório do projeto.

---

⭐ Se este projeto foi útil para você, considere dar uma estrela no repositório!
