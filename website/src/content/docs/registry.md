---
title: Add a website
description: Turn a URL into a reusable Pake configuration and choose how the app handles windows, sign-in and device access.
---

Each website has one JSON file in `apps/`. Its filename gives the CLI an ID, its `name` gives Finder a bundle name, and its `identifier` gives macOS a bundle ID.

## Register a site

From the repository root, create a small example you can open without signing in.

```sh
pnpm pake add https://example.com --name "Example" --set width=1200 --set height=800
pnpm pake build example
open dist/example/Example.app
```

The first command creates `apps/example.json`. It starts at version `1.0.0` with the bundle ID `com.pake.example`. For a different filename or bundle ID, supply `--id` or `--identifier` when you register the site.

## Choose window and sign-in behavior

Edit the JSON file to refine the experience. The [registry on GitHub](https://github.com/d0whc3r/pake-generator/tree/main/apps) contains examples for each setting.

| Setting                | When to use it                                                                  |
| ---------------------- | ------------------------------------------------------------------------------- |
| `width`, `height`      | Give the site enough room for its initial layout.                               |
| `hideTitleBar`         | Let the site provide its own window header.                                     |
| `safeDomain`           | Keep a comma-separated list of trusted site and sign-in domains inside the app. |
| `newWindow`            | Use a separate window when a popup needs to communicate with its opener.        |
| `microphone`, `camera` | Request device access for features such as calls.                               |
| `enableDragDrop`       | Allow files to be dropped on the page.                                          |

For a sign-in flow that redirects through an intermediate window, see [Notion's configuration](https://github.com/d0whc3r/pake-generator/blob/main/apps/notion.json). For a call window that needs its opener, see [Slack's configuration](https://github.com/d0whc3r/pake-generator/blob/main/apps/slack.json).

## Attach a script

The `--set` option understands strings, numbers and booleans. Enter arrays directly in JSON. For instance, Notion uses these two settings together.

```json
{
  "newWindow": false,
  "inject": ["popup-to-redirect.js"]
}
```

Merge the settings into the existing file. The CLI resolves each filename inside [apps/inject/](https://github.com/d0whc3r/pake-generator/tree/main/apps/inject) and stops the build if a file is missing.

Run `pnpm pake build example` again after edits. Once the preview works, [install the app](../start/#install-when-ready) using its ID.
