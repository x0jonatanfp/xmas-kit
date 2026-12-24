.PHONY: verify check-clean publish-check publish

verify:
	pnpm typecheck
	pnpm lint
	pnpm test
	pnpm build

check-clean:
	@test -z "$$(git status --porcelain)" || { echo "ERROR: hay cambios sin commitear; commitea antes de publicar"; exit 1; }

publish-check: check-clean verify
	pnpm publish --dry-run

publish: publish-check
	pnpm publish
