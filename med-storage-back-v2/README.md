# MedStorage Backend API

API RESTful desenvolvida com NestJS para gerenciamento de armazenamento médico, permitindo o controle de usuários, solicitações, tipos de exames e banco de dados médicos.

## 🚀 Tecnologias

- **NestJS** - Framework Node.js para construção de aplicações server-side eficientes e escaláveis
- **MongoDB** - Banco de dados NoSQL para armazenamento de dados
- **Mongoose** - ODM (Object Data Modeling) para MongoDB
- **JWT** - Autenticação baseada em tokens
- **Bcrypt** - Criptografia de senhas
- **Passport** - Middleware de autenticação
- **Class Validator** - Validação de dados

## 📋 Pré-requisitos

- Node.js (versão 18 ou superior)
- MongoDB (local ou MongoDB Atlas)
- npm ou yarn

## 🔧 Instalação

```bash
# Instalar dependências
npm install
```

## ⚙️ Configuração

Crie um arquivo `.env` na raiz do projeto com as seguintes variáveis:

```env
# MongoDB
MONGO_URL=mongodb://localhost:27017/medstorage

# JWT
SECRET_KEY=sua_chave_secreta_aqui
ACCESS_TOKEN_EXPIRATION=3600

# Servidor
PORT=3000
```

## 🎯 Rodando a API

```bash
# Modo desenvolvimento (com hot-reload)
npm run start:dev

# Modo produção
npm run start:prod

# Modo debug
npm run start:debug
```

A API estará disponível em `http://localhost:3000`

## 📚 Estrutura do Projeto

```
src/
├── decorators/          # Decorators customizados
│   ├── params-id.decorator.ts
│   └── role.decorator.ts
├── enum/               # Enumerações
│   ├── solicitationStatus.enum.ts
│   ├── solicitationType.enum.ts
│   └── userRole.enum.ts
├── guards/             # Guards de autenticação/autorização
│   ├── auth.guard.ts
│   └── role.guard.ts
├── modules/            # Módulos da aplicação
│   ├── auth/          # Autenticação JWT
│   ├── database/      # Gerenciamento de databases médicos
│   ├── exam-type/     # Tipos de exames
│   ├── image-type/    # Tipos de imagens
│   ├── solicitation/  # Solicitações
│   └── user/          # Usuários
├── types/             # Tipos TypeScript
├── app.module.ts      # Módulo principal
└── main.ts           # Ponto de entrada
```

## 🔐 Autenticação

A API utiliza autenticação JWT. Para acessar rotas protegidas:

1. Faça login em `/api/auth/login` com email e senha
2. Receba o token JWT na resposta
3. Inclua o token no header Authorization: `Bearer {token}`

## 🧪 Testes

```bash
# Testes unitários
npm run test

# Testes com coverage
npm run test:cov

# Testes e2e
npm run test:e2e
```

## 📝 Scripts Disponíveis

```bash
npm run build       # Compilar o projeto
npm run format      # Formatar código com Prettier
npm run lint        # Verificar e corrigir problemas com ESLint
npm run start       # Iniciar em modo produção
npm run start:dev   # Iniciar em modo desenvolvimento
```

## 👨‍💻 Desenvolvedor

- [Matheus Santos Silva](https://github.com/matheusssilva991)
