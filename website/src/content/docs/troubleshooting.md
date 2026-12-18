---
title: Troubleshooting
description: Diagnose a stale build, a sign-in popup that disappears or a screen picker that never opens.
---

First check which copy you opened. A preview in `dist/` and an installed app in `/Applications` can have the same name and different behavior.

## My changes are missing

The installer checks the version recorded in `dist/state.json` and whether the bundle still exists. Editing a script or changing a window setting can leave that version unchanged. Force a fresh build and inspect the preview.

```sh
pnpm pake build slack --debug
open dist/slack/Slack.app
```

If the preview is correct, quit it and [install the new copy](../start/#install-when-ready). When the build fails, check the first reported error and the [required tools](../start/#set-up-the-project). A missing injected file must exist in `apps/inject/` under the exact name listed in the app's JSON.

## Sign-in leaves the app

Check that `safeDomain` includes the sign-in provider you intend to use. Then follow the popup through the return to your site. If it must send data back to the original page, try `newWindow: true`. If it only redirects through an intermediate page, compare the [Notion example](../registry/#attach-a-script).

## Screen sharing stalls

The [screen sharing script](https://github.com/d0whc3r/pake-generator/blob/main/apps/inject/screen-share.js) runs on supported Slack, Discord and Telegram pages when WebKit exposes `getDisplayMedia`.

- If **Choose screen** appears, click it to retry with a fresh user gesture. The script retries once.
- If the request stays pending for five seconds, **Cancel** lets you abandon it. The native picker may still be open. The script stops tracks returned after cancellation.
- If you deny access in the native picker, the app receives that decision. Start another share when you are ready.

For a reproducible report, record the app ID, macOS version, whether you saw a picker, and whether cancelling restored control. Keep private conversations and screen contents out of the report.
