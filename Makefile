.PHONY: install dev build start lint format format-check type-check check seed \
        create-admin db-start db-stop db-reset db-push db-diff deploy help

# Default target
help:
	@echo "Available targets:"
	@echo "  make install        Install dependencies (bun)"
	@echo "  make dev            Start the Next.js dev server"
	@echo "  make build          Production build"
	@echo "  make start          Serve the production build"
	@echo "  make lint           Run ESLint"
	@echo "  make format         Format all files with Prettier"
	@echo "  make format-check   Check formatting without writing"
	@echo "  make type-check     TypeScript type check"
	@echo "  make check          format-check + type-check + lint"
	@echo "  make seed           Seed the local Supabase DB with catalogue data"
	@echo "  make create-admin   Create/promote a local admin user for /admin"
	@echo "  make db-start       Start the local Supabase stack"
	@echo "  make db-stop        Stop the local Supabase stack"
	@echo "  make db-reset       Reset the local DB (re-applies all migrations)"
	@echo "  make db-push        Push migrations to the linked Supabase project"
	@echo "  make db-diff        Diff local schema against migrations"
	@echo "  make deploy         Push to main → triggers the Vercel deploy"

install:
	bun install

dev:
	bun run dev

build:
	bun run build

start:
	bun run start

lint:
	bun run lint

format:
	bun run format

format-check:
	bun run format:check

type-check:
	bunx tsc --noEmit

# Run all checks (use before committing)
check: format-check type-check lint
	@echo "✅ All checks passed"

seed:
	bun run seed

create-admin:
	bun run create-admin

db-start:
	bunx supabase start

db-stop:
	bunx supabase stop

db-reset:
	bunx supabase db reset

db-push:
	bunx supabase db push

db-diff:
	bunx supabase db diff

deploy:
	git push origin main
