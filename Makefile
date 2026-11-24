.PHONY: help build up down restart logs logs-backend logs-frontend logs-mongodb clean reset-data rebuild dev-backend dev-frontend install-backend install-frontend install status

# Cores para output
GREEN := \033[0;32m
YELLOW := \033[0;33m
NC := \033[0m # No Color

help: ## Mostra esta mensagem de ajuda
	@echo "$(GREEN)MedStorage V2 - Comandos Disponíveis:$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(YELLOW)%-15s$(NC) %s\n", $$1, $$2}'
	@echo ""

build: ## Constrói as imagens Docker
	@echo "$(GREEN)Construindo imagens Docker...$(NC)"
	docker compose build

up: ## Inicia todos os serviços
	@echo "$(GREEN)Iniciando serviços...$(NC)"
	docker compose up -d
	docker compose port frontend 80

down: ## Para todos os serviços
	@echo "$(YELLOW)Parando serviços...$(NC)"
	docker compose down

restart: ## Reinicia todos os serviços
	docker compose restart

logs: ## Mostra logs de todos os serviços
	docker compose logs -f

logs-backend: ## Mostra logs do backend
	docker compose logs -f backend

logs-frontend: ## Mostra logs do frontend
	docker compose logs -f frontend

logs-mongodb: ## Mostra logs do MongoDB
	docker compose logs -f mongodb

clean: ## Remove containers e redes
	docker compose down

reset-data: ## Remove containers e apaga os volumes do MongoDB
	docker compose down --volumes

rebuild: ## Reconstrói as imagens e preserva os volumes
	docker compose up -d --build

dev-backend: ## Inicia o backend em modo desenvolvimento (local)
	@echo "$(GREEN)Iniciando backend em modo desenvolvimento...$(NC)"
	cd med-storage-back-v2 && npm run start:dev

dev-frontend: ## Inicia o frontend em modo desenvolvimento (local)
	@echo "$(GREEN)Iniciando frontend em modo desenvolvimento...$(NC)"
	cd med-storage-front-v2 && npm run dev

install-backend: ## Instala dependências do backend
	@echo "$(GREEN)Instalando dependências do backend...$(NC)"
	cd med-storage-back-v2 && npm ci

install-frontend: ## Instala dependências do frontend
	@echo "$(GREEN)Instalando dependências do frontend...$(NC)"
	cd med-storage-front-v2 && npm ci

install: install-backend install-frontend ## Instala todas as dependências

status: ## Mostra o status dos containers
	docker compose ps
