---
title: Build your first app
description: Preview a macOS app built from the registry, then choose whether to install it.
---

Build Slack in a local folder and open it before replacing anything in Applications. If you only want a ready-made app, pick a ZIP from the [latest releases table](https://github.com/d0whc3r/pake-generator#latest-releases).

## Set up the project

Building a macOS app takes a Mac with Xcode Command Line Tools, Rust, Node.js 26.13 or later and pnpm 12. Start in a terminal with a fresh checkout, or skip the first two commands if you already have the repository open.

```sh
git clone https://github.com/d0whc3r/pake-generator.git
cd pake-generator
pnpm install
pnpm pake list
```

Look for `slack` in the **ID** column. **VERSION** comes from the app's configuration. A dash in **BUILD** means the project has no recorded local build for that app yet.

## Preview the bundle

```sh
pnpm pake build slack
open dist/slack/Slack.app
```

The first build downloads the Pake template and compiles Rust dependencies. Later builds can reuse much of that work. Open the app and check the flows you use most, such as signing in and opening a call window.

## Install when ready

:::caution[Check the app name]
Installation replaces any existing `/Applications/Slack.app`, including a copy installed from another source. Quit the preview and keep a backup of any version you want to retain.
:::

```sh
pnpm pake install slack
```

The installer reuses the bundle you just built. Open Slack from Applications to use the installed copy.

Next, [register your own website](../registry/) or [look up a command](../cli/).
