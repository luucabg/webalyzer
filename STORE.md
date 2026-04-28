# Chrome Web Store Prep

## Suggested listing

Name: webalyzer

Short description:

Detect public technologies, headers, scripts and network signals on the current website.

Detailed description:

webalyzer helps developers inspect what a website publicly exposes. It combines DOM scanning, page-context framework markers, response headers, performance resources, visible cookies/storage keys and passive network observations. It groups results by technology category and shows exact evidence so detections can be audited.

## Permission justification

- `webRequest`: observes request and response metadata so webalyzer can detect servers, CDNs, security headers, analytics, APIs and framework assets.
- `<all_urls>`: required because the user can analyze any website and third-party assets may reveal the technology stack.
- `scripting`: runs an on-demand scan and a safe page-context probe for public JavaScript framework markers.
- `tabs` and `activeTab`: identify the currently active tab and trigger user-requested rescans.
- `storage`: keeps recent local snapshots while the popup or side panel is open.
- `sidePanel`: provides the detailed audit view.

## Review posture

- No remote code.
- No remote telemetry.
- No traffic modification.
- No `webRequestBlocking`.
- Sensitive header and cookie values are redacted.
