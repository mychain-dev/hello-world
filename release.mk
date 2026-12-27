.PHONY: install dev build test ready status bump bump-patch bump-minor bump-major publish verify
install:
	bun install --frozen-lockfile --ignore-scripts
ifndef CUSTOM_DEV
dev:
	bun run dev
endif
build:
	bun run build
test:
	bun run test
ready:
	bun release.ts ready
status:
	@bun --no-env-file status.ts

# Serialize release checks even under make -j.
.NOTPARALLEL:
bump: bump-patch
bump-patch bump-minor bump-major: ready install check
	bun release.ts clean
	npm version $(@:bump-%=%) --git-tag-version --tag-version-prefix=v --ignore-scripts

publish: ready install verify
	bun release.ts publish
