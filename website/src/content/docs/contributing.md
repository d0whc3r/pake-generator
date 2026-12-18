---
title: Contribute a change
description: Test the CLI, verify a macOS build and understand which changes trigger app releases.
---

Start with the smallest change that reproduces the behavior you want to improve. The [architecture guide](https://github.com/d0whc3r/pake-generator/blob/main/docs/ARCHITECTURE.md) maps the registry, CLI, Pake patch and build process.

[Run checks](#run-the-checks) / [Release scope](#check-the-release-scope) / [Verification](#describe-what-you-verified) / [Documentation](#preview-the-documentation)

## Run the checks

After `pnpm install`, run the same checks as CI from the repository root. Tests and type checks can run without the macOS build toolchain.

```sh
pnpm lint
pnpm format:check
pnpm type-check
pnpm test
pnpm build
```

The final command bundles the CLI in `dist-cli/`. To verify an app change, [build a macOS preview](../start/#preview-the-bundle) and exercise the affected feature. For example, try opening a call, cancelling screen sharing and starting a second request.

## Check the release scope

On `main`, CI uses the commit message to choose a version increment and the changed files to select affected apps. A `fix` gives a patch release, a `feat` gives a minor release and a breaking change gives a major release.

| Changed files                                                                       | Apps considered for release                        |
| ----------------------------------------------------------------------------------- | -------------------------------------------------- |
| `apps/<id>.json`                                                                    | The app with that ID                               |
| `apps/inject/`, `patches/`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` | Every app, even if only some use a changed snippet |
| Documentation, CLI source or tests alone                                            | None                                               |

Keep unrelated edits in separate commits. Leave `appVersion` unchanged in pull requests so the release workflow can calculate it. To preview release detection without publishing, run `pnpm pake release-detect --dry`.

## Describe what you verified

Include the app IDs, the steps you exercised and what changed. Distinguish an automated test from a check in a running app. A successful build alone cannot verify a sign-in flow or a live call.

See the [contribution guide](https://github.com/d0whc3r/pake-generator/blob/main/CONTRIBUTING.md) and [release workflow](https://github.com/d0whc3r/pake-generator/blob/main/docs/RELEASES.md) for the full maintainer procedure.

## Preview the documentation

From the repository root, run `pnpm --dir website install --frozen-lockfile` and `pnpm --dir website dev`. Edit the Markdown files in `website/src/content/docs/`. Run `pnpm --dir website build` to check the static site and rebuild the search index before publishing.
