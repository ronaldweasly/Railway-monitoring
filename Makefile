.PHONY: help up down build train generate-data test test-backend test-frontend lint clean logs status

PYTHON      ?= python
NPM         ?= npm
COMPOSE     ?= docker compose

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ─── Docker ──────────────────────────────────────────────
up: ## Start all services (docker compose up -d --build)
	$(COMPOSE) up -d --build

down: ## Stop all services
	$(COMPOSE) down

build: ## Build all Docker images without starting
	$(COMPOSE) build

logs: ## Tail logs for all services
	$(COMPOSE) logs -f --tail=80

status: ## Show running containers
	$(COMPOSE) ps

# ─── ML Pipeline ─────────────────────────────────────────
generate-data: ## Generate synthetic training dataset
	$(PYTHON) simulator/generate_historical.py --days 30 --trains 20 --output training_data_expanded.csv

generate-data-quick: ## Quick data generation (smoke test)
	$(PYTHON) simulator/generate_historical.py --quick

train: ## Train ML model (full)
	$(PYTHON) predictor/train.py --data training_data_expanded.csv

train-quick: ## Train ML model (smoke test, 500 rows)
	$(PYTHON) predictor/train.py --quick

retrain: generate-data train ## Full pipeline: generate data then train

# ─── Testing ─────────────────────────────────────────────
test: test-backend test-frontend ## Run all tests

test-backend: ## Run Python tests with pytest
	$(PYTHON) -m pytest simulator/tests/ predictor/tests/ alerter/tests/ gateway/tests/ -v --tb=short

test-frontend: ## Run frontend build check
	$(NPM) run build

lint: ## Lint Python code with ruff (if installed)
	$(PYTHON) -m ruff check simulator/ predictor/ alerter/ gateway/ shared/ ml_pipeline/ || true

# ─── Cleanup ─────────────────────────────────────────────
clean: ## Remove __pycache__, .pyc, build artifacts
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name '*.pyc' -delete 2>/dev/null || true
	rm -rf dist/ .vite/ node_modules/.vite/ || true
