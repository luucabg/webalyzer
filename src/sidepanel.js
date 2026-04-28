/* global WebalyzerAnalyzer, WebalyzerUI */
(function () {
  "use strict";

  const app = document.getElementById("app");
  const state = {
    tab: null,
    snapshot: null,
    analysis: null,
    category: "All",
    query: "",
    lastForce: 0
  };

  function safeAnalysis(snapshot, analysis) {
    return analysis || WebalyzerAnalyzer.analyze(snapshot);
  }

  function filteredTechnologies() {
    const query = state.query.trim().toLowerCase();
    return (state.analysis?.technologies || []).filter((tech) => {
      const categoryOk = state.category === "All" || WebalyzerUI.displayCategories(tech).includes(state.category);
      if (!categoryOk) return false;
      if (!query) return true;
      const haystack = [
        tech.name,
        tech.category,
        tech.description,
        ...tech.evidence.map((item) => `${item.label} ${item.value}`)
      ].join(" ").toLowerCase();
      return haystack.includes(query);
    });
  }

  function renderError(message) {
    app.innerHTML = `
      <header class="panel-header">
        <div class="brand-row">
          <div class="brand-mark">W</div>
          <div><strong>webalyzer</strong><span>side panel</span></div>
        </div>
      </header>
      ${WebalyzerUI.empty("Cannot scan this page", message)}
    `;
  }

  function renderSecurity(security) {
    return `
      <section class="surface">
        <div class="section-heading">
          <h2>Security headers</h2>
          <span>${WebalyzerUI.escapeHtml(security.score)}%</span>
        </div>
        <div class="tag-cloud">
          ${security.present.map((item) => `<span class="tag good">${WebalyzerUI.escapeHtml(item)}</span>`).join("")}
          ${security.missing.map((item) => `<span class="tag muted-tag">${WebalyzerUI.escapeHtml(item)}</span>`).join("")}
        </div>
      </section>
    `;
  }

  function renderStorage(insights) {
    return `
      <section class="surface">
        <div class="section-heading">
          <h2>Browser surface</h2>
          <span>${WebalyzerUI.escapeHtml(insights.cookieNames.length + insights.storageKeys.length)}</span>
        </div>
        <div class="mini-list roomy">
          <div><span>Visible cookie names</span><strong>${WebalyzerUI.escapeHtml(insights.cookieNames.length)}</strong></div>
          <div><span>Storage keys</span><strong>${WebalyzerUI.escapeHtml(insights.storageKeys.length)}</strong></div>
          <div><span>Service workers</span><strong>${WebalyzerUI.escapeHtml(insights.pwa.serviceWorkers.length)}</strong></div>
          <div><span>Manifest links</span><strong>${WebalyzerUI.escapeHtml(insights.pwa.manifestLinks.length)}</strong></div>
        </div>
        <details class="small-details">
          <summary>Names and keys</summary>
          <div class="tag-cloud">
            ${[...insights.cookieNames, ...insights.storageKeys].slice(0, 140).map((item) => `<span class="tag">${WebalyzerUI.escapeHtml(item)}</span>`).join("") || `<span class="muted">None captured.</span>`}
          </div>
        </details>
      </section>
    `;
  }

  function renderEndpoints(insights) {
    return `
      <section class="surface full">
        <div class="section-heading">
          <h2>API and asset endpoints</h2>
          <span>${WebalyzerUI.escapeHtml(insights.endpoints.length)}</span>
        </div>
        <div class="endpoint-list">
          ${insights.endpoints.length ? insights.endpoints.map((item) => `
            <div class="endpoint">
              <span>${WebalyzerUI.escapeHtml(item.kind)}</span>
              <code>${WebalyzerUI.escapeHtml(WebalyzerUI.shortUrl(item.url, 150))}</code>
              <strong>${WebalyzerUI.escapeHtml(item.statusCode || item.method || "")}</strong>
            </div>
          `).join("") : `<p class="muted">No API-style endpoints captured yet.</p>`}
        </div>
      </section>
    `;
  }

  function renderNetwork(insights, snapshot) {
    return `
      <section class="surface full">
        <div class="section-heading">
          <h2>Network stream</h2>
          <span>${WebalyzerUI.escapeHtml(snapshot.network?.requests?.length || 0)} requests</span>
        </div>
        <div class="network-grid">
          <div class="host-panel">
            <h3>Hosts</h3>
            ${WebalyzerUI.listRows(insights.hostCounts, 40)}
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Method</th>
                  <th>Type</th>
                  <th>URL</th>
                  <th>Edge</th>
                </tr>
              </thead>
              <tbody>${WebalyzerUI.networkRows(snapshot.network?.requests || [])}</tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderRawDetails() {
    return `
      <details class="surface full raw-details" id="rawDetails">
        <summary>Sanitized JSON export preview</summary>
        <pre id="rawJson"></pre>
      </details>
    `;
  }

  function frameItems(snapshot, field) {
    return (snapshot.frames || []).flatMap((frame) => {
      return (frame[field] || []).map((item) => ({
        ...(item && typeof item === "object" && !Array.isArray(item) ? item : { value: item }),
        frameLabel: frame.top ? "top" : `frame ${frame.frameId ?? ""}`.trim(),
        frameUrl: frame.url || ""
      }));
    });
  }

  function probeItems(snapshot, field) {
    return (snapshot.pageProbes || []).flatMap((probe) => {
      return (probe[field] || []).map((item) => ({
        value: item,
        frameLabel: probe.top ? "top" : `frame ${probe.frameId ?? ""}`.trim(),
        frameUrl: probe.url || ""
      }));
    });
  }

  function textMatches(value) {
    const query = state.query.trim().toLowerCase();
    if (!query) return true;
    return String(value || "").toLowerCase().includes(query);
  }

  function filterRows(items, stringify) {
    return items.filter((item) => textMatches(stringify(item)));
  }

  function detailsBlock(title, count, body, open) {
    return `
      <details class="signal-block" ${open ? "open" : ""}>
        <summary>
          <span>${WebalyzerUI.escapeHtml(title)}</span>
          <strong>${WebalyzerUI.escapeHtml(count)}</strong>
        </summary>
        <div class="signal-body">${body || `<p class="muted">None captured.</p>`}</div>
      </details>
    `;
  }

  function compactRows(items, render, emptyText) {
    if (!items.length) return `<p class="muted">${WebalyzerUI.escapeHtml(emptyText || "None captured.")}</p>`;
    return `<div class="signal-list">${items.map(render).join("")}</div>`;
  }

  function signalRow(label, value, meta) {
    return `
      <div class="signal-row">
        <span>${WebalyzerUI.escapeHtml(label)}</span>
        <code>${WebalyzerUI.escapeHtml(value || "")}</code>
        ${meta ? `<small>${WebalyzerUI.escapeHtml(meta)}</small>` : ""}
      </div>
    `;
  }

  function renderAllSignals(snapshot, analysis) {
    const frames = snapshot.frames || [];
    const pageFacts = frames.map((frame) => ({
      label: frame.top ? "top frame" : `frame ${frame.frameId ?? ""}`.trim(),
      value: frame.url,
      meta: [frame.contentType, frame.characterSet, frame.lang, frame.doctype].filter(Boolean).join(" | ")
    }));
    const scripts = filterRows(frameItems(snapshot, "scripts"), (item) => `${item.src} ${item.type} ${item.id}`);
    const links = filterRows(frameItems(snapshot, "links"), (item) => `${item.rel} ${item.href} ${item.as} ${item.type}`);
    const stylesheets = filterRows(frameItems(snapshot, "stylesheets"), (item) => `${item.href} ${item.media} ${item.title}`);
    const fonts = filterRows(frameItems(snapshot, "fonts"), (item) => `${item.family} ${item.weight} ${item.style} ${item.status}`);
    const meta = filterRows(frameItems(snapshot, "meta"), (item) => `${item.name} ${item.property} ${item.httpEquiv} ${item.content}`);
    const iframes = filterRows(frameItems(snapshot, "iframes"), (item) => `${item.src} ${item.name} ${item.sandbox} ${item.allow}`);
    const forms = filterRows(frameItems(snapshot, "forms"), (item) => `${item.method} ${item.action} ${item.id} ${item.name} ${item.inputTypes}`);
    const media = filterRows(frameItems(snapshot, "media"), (item) => `${item.tag} ${item.url} ${item.type} ${item.alt}`);
    const resources = filterRows(frameItems(snapshot, "resources"), (item) => `${item.url} ${item.initiatorType} ${item.nextHopProtocol}`);
    const bundleSignals = filterRows(frameItems(snapshot, "bundleSignals"), (item) => `${item.name} ${item.version} ${item.marker} ${item.url}`);
    const cookies = filterRows(frameItems(snapshot, "cookies").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const localStorage = filterRows(frameItems(snapshot, "localStorageKeys").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const sessionStorage = filterRows(frameItems(snapshot, "sessionStorageKeys").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const indexedDb = filterRows(frameItems(snapshot, "indexedDbNames").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const serviceWorkers = filterRows(frameItems(snapshot, "serviceWorkers"), (item) => `${item.scope} ${item.scriptURL} ${item.state}`);
    const globals = filterRows([
      ...probeItems(snapshot, "detectedGlobals"),
      ...probeItems(snapshot, "globalNames"),
      ...probeItems(snapshot, "frameworkMarkers")
    ], (item) => item.value);
    const safeDetails = filterRows((snapshot.pageProbes || []).flatMap((probe) => (probe.safeDetails || []).map((item) => ({ ...item, frameLabel: probe.top ? "top" : `frame ${probe.frameId ?? ""}` }))), (item) => `${item.name} ${item.value}`);
    const domTokens = filterRows(frameItems(snapshot, "domTokens").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const dataAttrs = filterRows(frameItems(snapshot, "dataAttributes").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const customElements = filterRows(frameItems(snapshot, "customElements").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const rootAttrs = filterRows(frameItems(snapshot, "rootAttributes").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const comments = filterRows(frameItems(snapshot, "comments").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const inlineSignals = filterRows(frameItems(snapshot, "inlineScriptSignals").map((item) => ({ ...item, value: item[0] || item.value || item })), (item) => item.value || item);
    const requests = filterRows(snapshot.network?.requests || [], (item) => `${item.method} ${item.type} ${item.statusCode} ${item.url} ${item.error}`);
    const headers = filterRows(analysis.insights.mainDocument.responseHeaders || [], (item) => `${item.name} ${item.value}`);
    const requestHeaders = filterRows((snapshot.network?.requests || []).flatMap((request) => (request.requestHeaders || []).map((header) => ({ ...header, request }))), (item) => `${item.name} ${item.value} ${item.request?.url}`);
    const responseHeaders = filterRows((snapshot.network?.requests || []).flatMap((request) => (request.responseHeaders || []).map((header) => ({ ...header, request }))), (item) => `${item.name} ${item.value} ${item.request?.url}`);

    return `
      <section class="surface full signal-explorer" id="signals">
        <div class="section-heading">
          <h2>All captured signals</h2>
          <span>${WebalyzerUI.escapeHtml(Object.values(analysis.insights.signalCounts || {}).reduce((sum, count) => sum + Number(count || 0), 0))}</span>
        </div>
        <div class="signal-grid">
          ${detailsBlock("Page and frames", pageFacts.length, compactRows(pageFacts, (item) => signalRow(item.label, item.value, item.meta)), true)}
          ${detailsBlock("Globals and framework markers", globals.length + safeDetails.length, compactRows([
            ...globals.map((item) => ({ label: item.frameLabel, value: item.value, meta: "global" })),
            ...safeDetails.map((item) => ({ label: item.name, value: item.value, meta: item.frameLabel }))
          ], (item) => signalRow(item.label, item.value, item.meta)), true)}
          ${detailsBlock("Scripts", scripts.length, compactRows(scripts, (item) => signalRow(item.type || "script", item.src || item.id || "inline", `${item.frameLabel}${item.module ? " | module" : ""}${item.defer ? " | defer" : ""}${item.async ? " | async" : ""}`)), true)}
          ${detailsBlock("Stylesheets", stylesheets.length, compactRows(stylesheets, (item) => signalRow(item.media || "all", item.href || "inline stylesheet", `${item.frameLabel} | rules:${item.ruleCount ?? ""}`)))}
          ${detailsBlock("Links", links.length, compactRows(links, (item) => signalRow(item.rel || "link", item.href, [item.as, item.type, item.frameLabel].filter(Boolean).join(" | "))))}
          ${detailsBlock("Meta tags", meta.length, compactRows(meta, (item) => signalRow(item.name || item.property || item.httpEquiv || "meta", item.content, item.frameLabel)))}
          ${detailsBlock("Fonts", fonts.length, compactRows(fonts, (item) => signalRow(item.family || "font", `${item.weight || ""} ${item.style || ""}`.trim(), `${item.status || ""} ${item.frameLabel || ""}`.trim())))}
          ${detailsBlock("Media", media.length, compactRows(media, (item) => signalRow(item.tag || "media", item.url || item.alt, [item.type, item.width && item.height ? `${item.width}x${item.height}` : "", item.frameLabel].filter(Boolean).join(" | "))))}
          ${detailsBlock("Iframes", iframes.length, compactRows(iframes, (item) => signalRow(item.name || "iframe", item.src, [item.sandbox ? "sandbox" : "", item.allow, item.frameLabel].filter(Boolean).join(" | "))))}
          ${detailsBlock("Forms", forms.length, compactRows(forms, (item) => signalRow((item.method || "get").toUpperCase(), item.action, [item.id || item.name, (item.inputTypes || []).join(",")].filter(Boolean).join(" | "))))}
          ${detailsBlock("Resources", resources.length, compactRows(resources, (item) => signalRow(item.initiatorType || "resource", item.url, [item.nextHopProtocol, item.transferSize ? `${item.transferSize} bytes` : "", item.duration ? `${item.duration}ms` : ""].filter(Boolean).join(" | "))))}
          ${detailsBlock("Public JS bundle markers", bundleSignals.length, compactRows(bundleSignals, (item) => signalRow(item.name || "bundle marker", item.url, [item.version, item.frameLabel].filter(Boolean).join(" | "))))}
          ${detailsBlock("Network requests", requests.length, compactRows(requests, (item) => signalRow(`${item.statusCode || item.error || "-"} ${item.method || ""}`, item.url, [item.type, item.ip, item.fromCache ? "cache" : ""].filter(Boolean).join(" | "))))}
          ${detailsBlock("Main response headers", headers.length, compactRows(headers, (item) => signalRow(item.name, item.value)))}
          ${detailsBlock("Request headers", requestHeaders.length, compactRows(requestHeaders, (item) => signalRow(item.name, item.value, WebalyzerUI.shortUrl(item.request?.url || "", 90))))}
          ${detailsBlock("Response headers", responseHeaders.length, compactRows(responseHeaders, (item) => signalRow(item.name, item.value, WebalyzerUI.shortUrl(item.request?.url || "", 90))))}
          ${detailsBlock("Cookies and storage keys", cookies.length + localStorage.length + sessionStorage.length + indexedDb.length, compactRows([
            ...cookies.map((item) => ({ label: "cookie", value: item.value || item })),
            ...localStorage.map((item) => ({ label: "localStorage", value: item.value || item })),
            ...sessionStorage.map((item) => ({ label: "sessionStorage", value: item.value || item })),
            ...indexedDb.map((item) => ({ label: "IndexedDB", value: item.value || item }))
          ], (item) => signalRow(item.label, item.value)))}
          ${detailsBlock("Service workers", serviceWorkers.length, compactRows(serviceWorkers, (item) => signalRow(item.state || "service worker", item.scope || item.scriptURL, item.scriptURL)))}
          ${detailsBlock("DOM tokens", domTokens.length + dataAttrs.length + customElements.length + rootAttrs.length, compactRows([
            ...customElements.map((item) => ({ label: "custom element", value: item.value || item })),
            ...rootAttrs.map((item) => ({ label: "root attr", value: item.value || item })),
            ...dataAttrs.map((item) => ({ label: "data attr", value: item.value || item })),
            ...domTokens.map((item) => ({ label: "class/id", value: item.value || item }))
          ], (item) => signalRow(item.label, item.value)))}
          ${detailsBlock("Inline markers and comments", inlineSignals.length + comments.length, compactRows([
            ...inlineSignals.map((item) => ({ label: "inline marker", value: item.value || item })),
            ...comments.map((item) => ({ label: "comment", value: item.value || item }))
          ], (item) => signalRow(item.label, item.value)))}
        </div>
      </section>
    `;
  }

  function render() {
    const snapshot = state.snapshot;
    const analysis = state.analysis;
    if (!snapshot || !analysis) return;

    const tabUrl = snapshot.tab?.url || state.tab?.url || "";
    const host = WebalyzerUI.hostFromUrl(tabUrl) || "current page";
    const insights = analysis.insights;
    const totals = insights.totals;
    const techs = filteredTechnologies();
    const topTechs = analysis.technologies.slice(0, 10);

    app.innerHTML = `
      <header class="panel-header">
        <div class="brand-row">
          <div class="brand-mark">W</div>
          <div>
            <strong>webalyzer</strong>
            <span title="${WebalyzerUI.escapeHtml(tabUrl)}">${WebalyzerUI.escapeHtml(host)} - ${WebalyzerUI.escapeHtml(WebalyzerUI.timeLabel(snapshot.updatedAt))}</span>
          </div>
        </div>
        <div class="toolbar">
          <label class="search-box">
            ${WebalyzerUI.icon("search", "Search")}
            <input id="search" type="search" placeholder="Search evidence" value="${WebalyzerUI.escapeHtml(state.query)}">
          </label>
          <button class="button" id="rescan" type="button">${WebalyzerUI.icon("refresh", "Rescan")}<span>Rescan</span></button>
          <button class="button" id="copyJson" type="button">${WebalyzerUI.icon("copy", "Copy JSON")}<span>Copy</span></button>
          <button class="button primary" id="exportJson" type="button">${WebalyzerUI.icon("export", "Export JSON")}<span>Export</span></button>
        </div>
      </header>

      <section class="hero-surface">
        <div class="hero-main">
          <span class="eyebrow">Active page</span>
          <h1>${WebalyzerUI.escapeHtml(host)}</h1>
          <code>${WebalyzerUI.escapeHtml(WebalyzerUI.shortUrl(tabUrl, 120))}</code>
        </div>
        <div class="hero-tech-stack" aria-label="Top detected technologies">
          ${topTechs.map((tech) => WebalyzerUI.techLogo(tech)).join("") || `<span class="muted">No detections yet</span>`}
        </div>
      </section>

      <section class="stats-grid overview-grid">
        ${WebalyzerUI.stat("technologies", totals.technologies, `${analysis.signatureCount} signatures`)}
        ${WebalyzerUI.stat("network", totals.requests, `${totals.thirdPartyHosts} third-party hosts`)}
        ${WebalyzerUI.stat("scripts", totals.scripts, `${totals.stylesheets} stylesheets`)}
        ${WebalyzerUI.stat("media", totals.media, `${totals.fonts} fonts`)}
        ${WebalyzerUI.stat("DOM", totals.domElements, `${totals.globals} globals`)}
        ${WebalyzerUI.stat("storage", totals.storageKeys, `${totals.cookieNames} cookie names`)}
      </section>

      <nav class="jump-bar" aria-label="Inspector sections">
        <a href="#technologies">Technologies</a>
        <a href="#network">Network</a>
        <a href="#signals">All signals</a>
        <a href="#rawDetails">JSON</a>
      </nav>

      <nav class="category-bar" aria-label="Technology categories">
        ${WebalyzerUI.categoryPills(analysis.categories, state.category)}
      </nav>

      <section class="panel-grid">
        <section class="surface tech-surface" id="technologies">
          <div class="section-heading">
            <h2>Technologies</h2>
            <span>${WebalyzerUI.escapeHtml(techs.length)} shown</span>
          </div>
          ${techs.length ? WebalyzerUI.groupedTechnologies(techs, { confidence: true }) : WebalyzerUI.empty("No matching technologies", "Clear search or choose another category.")}
          <details class="evidence-drawer">
            <summary>Evidence cards</summary>
            <div class="tech-list detail">
              ${techs.map((tech) => WebalyzerUI.technologyCard(tech, { detail: true })).join("")}
            </div>
          </details>
        </section>

        <aside class="side-stack">
          ${renderSecurity(insights.security)}
          ${renderStorage(insights)}
          <section class="surface">
            <div class="section-heading">
              <h2>Third parties</h2>
              <span>${WebalyzerUI.escapeHtml(insights.thirdPartyHosts.length)}</span>
            </div>
            ${WebalyzerUI.listRows(insights.thirdPartyHosts, 36)}
          </section>
          <section class="surface">
            <div class="section-heading">
              <h2>Status</h2>
              <span>${WebalyzerUI.escapeHtml(insights.statusGroups.failed)} failed</span>
            </div>
            <div class="mini-list roomy">
              <div><span>2xx</span><strong>${WebalyzerUI.escapeHtml(insights.statusGroups.ok)}</strong></div>
              <div><span>3xx</span><strong>${WebalyzerUI.escapeHtml(insights.statusGroups.redirects)}</strong></div>
              <div><span>4xx</span><strong>${WebalyzerUI.escapeHtml(insights.statusGroups.clientErrors)}</strong></div>
              <div><span>5xx</span><strong>${WebalyzerUI.escapeHtml(insights.statusGroups.serverErrors)}</strong></div>
            </div>
          </section>
        </aside>
      </section>

      <div id="network">${renderNetwork(insights, snapshot)}</div>
      ${renderEndpoints(insights)}
      ${renderAllSignals(snapshot, analysis)}

      <section class="surface full">
        <div class="section-heading">
          <h2>Main response headers</h2>
          <span>${WebalyzerUI.escapeHtml(insights.mainDocument.statusCode || "")}</span>
        </div>
        <div class="kv-list">${WebalyzerUI.headerRows(insights.mainDocument.responseHeaders)}</div>
      </section>

      ${renderRawDetails()}
    `;

    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll("[data-category]").forEach((button) => {
      button.addEventListener("click", () => {
        state.category = button.dataset.category || "All";
        render();
      });
    });

    const search = document.getElementById("search");
    search?.addEventListener("input", () => {
      state.query = search.value;
      render();
      setTimeout(() => document.getElementById("search")?.focus(), 0);
    });

    document.getElementById("rescan")?.addEventListener("click", () => load(true));
    document.getElementById("exportJson")?.addEventListener("click", () => {
      const host = WebalyzerUI.hostFromUrl(state.snapshot?.tab?.url || "") || "page";
      WebalyzerUI.downloadJson(`webalyzer-${host}-${Date.now()}.json`, WebalyzerUI.exportPayload(state.snapshot, state.analysis));
    });
    document.getElementById("copyJson")?.addEventListener("click", async () => {
      await WebalyzerUI.copyJson(WebalyzerUI.exportPayload(state.snapshot, state.analysis));
      WebalyzerUI.toast("Copied sanitized JSON");
    });
    document.getElementById("rawDetails")?.addEventListener("toggle", (event) => {
      if (!event.currentTarget.open) return;
      const raw = document.getElementById("rawJson");
      if (raw && !raw.textContent) {
        const text = JSON.stringify(WebalyzerUI.exportPayload(state.snapshot, state.analysis), null, 2);
        raw.textContent = text.length > 140000 ? `${text.slice(0, 140000)}\n...truncated preview. Use Export for full JSON.` : text;
      }
    });
  }

  async function load(forceScan) {
    const rescan = document.getElementById("rescan");
    WebalyzerUI.setBusy(rescan, true);
    try {
      state.tab = await WebalyzerUI.activeTab();
      if (!state.tab?.id) {
        renderError("No active tab found.");
        return;
      }
      const response = await WebalyzerUI.getSnapshot(state.tab.id, forceScan);
      if (!response?.ok) {
        renderError(response?.error || "Scan failed.");
        return;
      }
      state.snapshot = response.snapshot;
      state.analysis = safeAnalysis(response.snapshot, response.analysis);
      render();
    } catch (error) {
      renderError(error?.message || String(error));
    } finally {
      WebalyzerUI.setBusy(rescan, false);
    }
  }

  load(true);
  setInterval(() => {
    if (document.hidden) return;
    load(false);
  }, 2500);
})();
