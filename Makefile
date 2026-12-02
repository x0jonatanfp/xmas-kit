.PHONY: verify check-clean release publish-check publish

CATV := npx -y commit-and-tag-version@13.3.0

verify:
	pnpm typecheck
	pnpm lint
	pnpm test
	pnpm build

check-clean:
	@test -z "$$(git status --porcelain)" || { echo "ERROR: hay cambios sin commitear; commitea antes de la release"; exit 1; }

release: check-clean verify
	$(CATV)
	git push --follow-tags origin main

publish-check: check-clean verify
	pnpm publish --dry-run

publish: publish-check
	pnpm publish
