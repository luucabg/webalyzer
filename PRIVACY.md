# Privacy Policy

Last updated: April 29, 2026

webalyzer is a Chrome extension that analyzes the currently active website to identify public web technologies and security/network signals.

## Single purpose

webalyzer helps users inspect the public technology stack of the page they are viewing. Results are shown in the extension popup and side panel with evidence such as script URLs, response headers, DOM markers and network metadata.

## Data handled by the extension

webalyzer processes the following data locally in the browser:

- Active tab URL and page title.
- Sanitized request URLs and network metadata such as method, type, status code, host and path.
- Response headers and request headers, with sensitive values redacted.
- Page content signals such as meta tags, script URLs, link URLs, stylesheet URLs, iframe URLs, form actions/methods, font family names, media URLs, class/id tokens, custom element names and public DOM markers.
- Public same-origin JavaScript bundle markers, such as detected library names and versions.
- Cookie names visible to page JavaScript, not cookie values.
- Local storage keys, session storage keys and IndexedDB database names, not stored values.
- Service worker scopes and web app manifest links.
- Public JavaScript global names and safe framework metadata.

In Chrome Web Store data category terms, this may include "Web history" because the active tab URL and related request metadata are used, and "Website content" because public page content is inspected.

## Data not collected

webalyzer does not collect:

- Form field values.
- Passwords.
- Cookie values.
- Local storage values.
- Session storage values.
- Full JavaScript bundle contents.
- Authorization tokens or API keys.
- Personal identification, health, financial, payment, authentication, location or personal communications data.

## Storage

Recent analysis results are stored locally in Chrome extension storage so the popup and side panel can display the current scan. Data stays on the user's device unless the user manually exports or copies the JSON report.

## Sharing and sale

webalyzer does not sell, transfer or share user data with third parties. It does not use remote analytics, remote telemetry or external servers.

## Remote code

webalyzer does not load remote extension code. All extension code is packaged with the extension.

## Permissions

- `activeTab`: used to analyze the website the user is currently viewing.
- `scripting`: used to inject the page analysis script into the active tab.
- `sidePanel`: used to display the larger inspection view.
- `storage`: used to store local extension state and recent analysis results.
- `tabs`: used to read the active tab URL and title for the inspected page.
- `webRequest`: used to observe request and response metadata for technology detection.
- Host permissions (`<all_urls>`): required because users can inspect any website, and third-party assets often reveal public technologies.

The extension does not block, redirect or modify web traffic.

## Contact

Questions and issues can be opened in the GitHub repository:

https://github.com/luucabg/webalyzer
