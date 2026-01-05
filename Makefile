.PHONY: help build up down restart logs logs-backend logs-frontend logs-mongodb clean rebuild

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
	docker-compose build

up: ## Inicia todos os serviços
	@echo "$(GREEN)Iniciando serviços...$(NC)"
	docker-compose up -d
	@echo "$(GREEN)Serviços iniciados!$(NC)"
	@echo "Frontend: http://localhost:5173"
	@echo "Backend:  http://localhost:3000"
	@echo "MongoDB:  localhost:27017"

down: ## Para todos os serviços
	@echo "$(YELLOW)Parando serviços...$(NC)"
	docker-compose down

restart: down up ## Reinicia todos os serviços

logs: ## Mostra logs de todos os serviços
	docker-compose logs -f

logs-backend: ## Mostra logs do backend
	docker-compose logs -f backend

logs-frontend: ## Mostra logs do frontend
	docker-compose logs -f frontend

logs-mongodb: ## Mostra logs do MongoDB
	docker-compose logs -f mongodb

clean: ## Remove containers, volumes e imagens
	@echo "$(YELLOW)Removendo containers, volumes e imagens...$(NC)"
	docker-compose down -v --rmi all

rebuild: clean build up ## Reconstrói tudo do zero

dev-backend: ## Inicia o backend em modo desenvolvimento (local)
	@echo "$(GREEN)Iniciando backend em modo desenvolvimento...$(NC)"
	cd med-storage-back-v2 && npm run start:dev

dev-frontend: ## Inicia o frontend em modo desenvolvimento (local)
	@echo "$(GREEN)Iniciando frontend em modo desenvolvimento...$(NC)"
	cd med-storage-front-v2 && npm run dev

install-backend: ## Instala dependências do backend
	@echo "$(GREEN)Instalando dependências do backend...$(NC)"
	cd med-storage-back-v2 && npm install

install-frontend: ## Instala dependências do frontend
	@echo "$(GREEN)Instalando dependências do frontend...$(NC)"
	cd med-storage-front-v2 && npm install

install: install-backend install-frontend ## Instala todas as dependências

status: ## Mostra o status dos containers
	docker-compose ps
