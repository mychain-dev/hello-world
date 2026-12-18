include release.mk

.PHONY: check
check:
	bun run check

.PHONY: verify
verify: check
