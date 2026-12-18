# Standalone development and releases

Use Bun 1.3.13 and npm. Run `make install` with the committed bun.lock.
On a fresh export run `bun install --ignore-scripts` first. Use `make dev`
to run the greeting or watch library tests. Run `make build` and `make test`
individually or `make check` for both, including contract generation where
applicable. Commit regenerated sources alongside the contract.

## First push

Start from a registry export. Local archive overrides are for development
only. Run `make ready install check` and inspect the Git diff. Commit the
sources, generated contract bindings, package.json and bun.lock together.
CI repeats these checks on Linux. For libraries, `make pack` also verifies
that npm includes every public JavaScript and type entry point.

## Release ownership

The starter stays private. Release it as a Git template. Libraries stay
private in this repository while the platform publishes them. Before the
first independent release, remove the library from the platform release
list, switch consumers to the registry version and transfer npm ownership.
Then remove the private flag here and choose a version above the latest
published package. Never publish the same package from two repositories.

On a clean branch, `make bump-patch`, `make bump-minor` or `make bump-major`
creates a version commit and matching vX.Y.Z tag. Review the tag and CI.
For an independently owned library, the maintainer runs `make publish`
from the clean tagged checkout. CI never publishes.
