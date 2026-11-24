# Frontend do MedStorage V2

Interface Vue 3 com TypeScript e Vite. Use Node.js 24 LTS e instale as dependências com `npm ci`.

```bash
npm run dev
npm run lint
npm run build
```

As chamadas do navegador usam o caminho relativo `/api`. Em desenvolvimento, o Vite encaminha para o backend local na porta 3000. Use `API_PROXY_TARGET` ao iniciar o Vite para apontar para outro endereço. Em Docker, o Nginx faz esse encaminhamento.

Veja o [guia do projeto](../README.md) para subir os serviços e provisionar o primeiro administrador.
