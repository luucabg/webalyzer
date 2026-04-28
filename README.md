# webalyzer

webalyzer is a Chrome extension for looking at what a site is built with.

It is not meant to be magic. It reads the public signals a browser can already see: HTML, scripts, headers, request metadata, storage keys, public JavaScript bundle markers, service workers and security headers. Each detection keeps evidence next to it, so you can tell why something appeared.

## Screenshots

![webalyzer popup](webalyzer1.png)

![webalyzer side panel](webalyzer2.png)

![webalyzer signal explorer](webalyzer3.png)

## What it checks

- Frameworks and libraries: React, Next.js, Vue, Svelte, Framer Motion, GSAP, Lenis, Radix UI, shadcn/ui, Tailwind CSS and more.
- Platforms and infrastructure: Vercel, Cloudflare, Netlify, Supabase, Firebase, nginx, Apache and HTTP/3.
- Analytics, ads and monitoring: Google Analytics, GTM, PostHog, Sentry, Datadog, Hotjar and similar tools.
- Page surface: meta tags, scripts, links, iframes, forms, media, fonts, custom elements and DOM markers.
- Network surface: request URLs, status codes, response headers, request types, protocols and third-party hosts.
- Browser surface: visible cookie names, local/session storage keys, IndexedDB database names and service worker scopes.
- Security posture: CSP, HSTS, Referrer-Policy, Permissions-Policy, COOP, COEP and related headers.

Some entries are direct detections. Some are marked as inferred when they come from a stack relationship, for example PostgreSQL inferred from Supabase.

## Privacy

webalyzer does not send data to a server. The analysis happens in the browser and recent results are stored locally by the extension.

Sensitive values are redacted or skipped:

- Cookie values are not stored.
- Local/session storage values are not stored.
- Form field values are not read.
- Authorization and token-like header values are redacted.
- Full JavaScript bundle contents are not stored.

Privacy policy:

- `PRIVACY.md`
- GitHub Pages copy: `docs/privacy-policy/index.html`

After GitHub Pages is enabled, the Chrome Web Store privacy URL can be:

```text
https://luucabg.github.io/webalyzer/privacy-policy/
```

If Pages is not enabled yet, use the public repository file URL:

```text
https://github.com/luucabg/webalyzer/blob/main/PRIVACY.md
```

## Install locally

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select this folder.
5. Open a site and click the webalyzer icon.

Reload the inspected site after installing the extension. That gives webalyzer a clean network trace.

## Build checks

```powershell
node scripts/validate-extension.mjs
powershell -ExecutionPolicy Bypass -File scripts/package.ps1
```

The packaged extension is written to `dist/webalyzer.zip`.

## Notes

Detection is evidence-based, but the web is messy. Minified bundles, blocked scripts, cross-origin restrictions and lazy-loaded code can hide technologies. webalyzer tries to show confidence and evidence instead of pretending every result is certain.
