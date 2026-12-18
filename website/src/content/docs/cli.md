---
title: CLI reference
description: Look up Pake Generator commands by their effects on the registry, local builds and installed apps.
---

Run `pnpm pake` from the repository root. For help on one command, use `pnpm pake help add` or substitute its name. Commands that accept multiple IDs take one comma-separated argument, such as `slack,discord`.

## Register and inspect

| Command                                            | Effect                                                                   |
| -------------------------------------------------- | ------------------------------------------------------------------------ |
| `pnpm pake list`                                   | Show app IDs, configured versions, last recorded builds, names and URLs. |
| `pnpm pake add https://example.com --name Example` | Create `apps/example.json`. See [configuration options](../registry/).   |
| `pnpm pake bump example minor`                     | Write a new version to the JSON file. The bundle stays unchanged.        |

For `bump`, use `patch` (the default), `minor`, `major` or a version such as `2.0.0`. The update commands accept the same values through `--release`.

## Build and install

| Command                                         | Effect                                                                        |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `pnpm pake build slack,discord`                 | Recreate each app's folder in `dist/` and build fresh bundles.                |
| `pnpm pake install slack`                       | Reuse a matching build or build one, then replace the app in `/Applications`. |
| `pnpm pake update slack --release minor`        | Bump the configured version and install the new version.                      |
| `pnpm pake update-all`                          | Apply an update to every registered app.                                      |
| `pnpm pake remake slack --no-upgrade --no-bump` | Rebuild Slack with the current Pake CLI and version.                          |

:::caution[Check the scope]
Omitting IDs from `build`, `install` or `remake` selects **every app**. By default, `remake` also upgrades the project's Pake CLI dependency and bumps each selected app's version. Add `--install` to install the results.
:::

Use `--debug` with a build command for verbose output. When testing an edit at the same version, run `build` before `install` to [refresh the cached bundle](../troubleshooting/#my-changes-are-missing).

## Remove an app

Choose how much to remove. The following examples are alternatives.

| Command                                | What it removes                                                 |
| -------------------------------------- | --------------------------------------------------------------- |
| `pnpm pake uninstall example`          | The installed bundle in `/Applications`.                        |
| `pnpm pake remove example`             | The registry file, local build directory and build record.      |
| `pnpm pake remove example --uninstall` | Both the installed bundle and the project's files for that app. |
