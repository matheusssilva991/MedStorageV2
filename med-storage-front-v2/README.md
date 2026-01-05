# MedStorage Frontend

Interface web moderna desenvolvida com Vue 3 e TypeScript para o sistema de gerenciamento de armazenamento médico.

## 🚀 Tecnologias

- **Vue 3** - Framework JavaScript progressivo
- **TypeScript** - Superset tipado do JavaScript
- **Vite** - Build tool rápido e moderno
- **Vue Router** - Roteamento oficial para Vue.js
- **Axios** - Cliente HTTP para requisições à API
- **FontAwesome** - Biblioteca de ícones
- **Vue3-Toastify** - Notificações toast elegantes
- **Zod** - Validação de schemas TypeScript-first
- **FormKit** - Framework de formulários para Vue

## 📋 Pré-requisitos

- Node.js (versão 18 ou superior)
- npm ou yarn
- Backend da aplicação rodando (med-storage-back-v2)

## 🔧 Instalação

```bash
# Instalar dependências
npm install
```

## ⚙️ Configuração

Certifique-se de que a URL da API no arquivo `src/helpers/auth.ts` e `src/helpers/api.ts` está configurada corretamente:

```typescript
// Exemplo: 'http://localhost:3000'
const API_URL = 'http://localhost:3000';
```

## 🎯 Executando o Projeto

```bash
# Modo desenvolvimento (com hot-reload)
npm run dev

# Build para produção
npm run build

# Preview da build de produção
npm run preview

# Verificação de tipos TypeScript
npm run type-check
```

A aplicação estará disponível em `http://localhost:5173`

## 📚 Estrutura do Projeto

```
src/
├── assets/              # Recursos estáticos
│   ├── css/            # Estilos globais
│   └── images/         # Imagens
├── components/          # Componentes reutilizáveis
│   ├── buttons/        # Botões customizados
│   ├── confirmDialog/  # Diálogos de confirmação
│   ├── inputs/         # Inputs customizados
│   └── modals/         # Modais do sistema
├── helpers/            # Funções auxiliares
│   ├── api.ts         # Requisições HTTP
│   ├── auth.ts        # Autenticação
│   ├── pagination.ts  # Paginação
│   └── toast-messages.ts # Notificações
├── router/            # Configuração de rotas
├── views/             # Páginas da aplicação
├── App.vue           # Componente raiz
└── main.ts          # Ponto de entrada
```

## 🎨 Funcionalidades

- ✅ Autenticação JWT
- ✅ Gerenciamento de usuários
- ✅ Gerenciamento de solicitações
- ✅ Gerenciamento de tipos de exames
- ✅ Gerenciamento de tipos de imagens
- ✅ Gerenciamento de bancos de dados médicos
- ✅ Sistema de notificações
- ✅ Validação de formulários
- ✅ Paginação de dados
- ✅ Interface responsiva

## 🔐 Autenticação

O sistema utiliza tokens JWT armazenados no localStorage. O token é automaticamente incluído nas requisições autenticadas através dos helpers em `src/helpers/api.ts`.

## 🛠️ IDE Recomendado

[VSCode](https://code.visualstudio.com/) com as seguintes extensões:

- [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) - Suporte para Vue 3
- [TypeScript Vue Plugin](https://marketplace.visualstudio.com/items?itemName=Vue.vscode-typescript-vue-plugin)

> **Nota:** Desabilite a extensão Vetur se estiver instalada, pois ela pode conflitar com Volar.

## 📝 Scripts Disponíveis

```bash
npm run dev          # Desenvolvimento com hot-reload
npm run build        # Build para produção
npm run preview      # Preview da build
npm run type-check   # Verificação de tipos
npm run build-only   # Build sem verificação de tipos
```

## 👨‍💻 Desenvolvedor

- [Matheus Santos Silva](https://github.com/matheusssilva991)
