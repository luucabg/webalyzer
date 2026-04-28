/* global WebalyzerAnalyzer, WebalyzerUI */
(function () {
  "use strict";

  const app = document.getElementById("app");
  let currentTab = null;
  let currentSnapshot = null;
  let currentAnalysis = null;

  function safeAnalysis(snapshot, analysis) {
    return analysis || WebalyzerAnalyzer.analyze(snapshot);
  }

  function renderError(message) {
    app.innerHTML = `
      <section class="popup-error">
        <div class="brand-row">
          <div class="brand-mark">W</div>
          <div><strong>webalyzer</strong><span>error</span></div>
        </div>
        ${WebalyzerUI.empty("Cannot scan this page", message)}
      </section>
    `;
  }

  function render(snapshot, analysis) {
    const tabUrl = snapshot?.tab?.url || currentTab?.url || "";
    const host = WebalyzerUI.hostFromUrl(tabUrl) || "current page";
    const topTechs = analysis.technologies.slice(0, 22);
    const totals = analysis.insights.totals;
    const security = analysis.insights.security;
    const headers = analysis.insights.mainDocument.responseHeaders;
    const networkReady = totals.requests > 0;

    app.innerHTML = `
      <header class="popup-header">
        <div class="brand-row">
          <div class="brand-mark">W</div>
          <div>
            <strong>webalyzer</strong>
            <span title="${WebalyzerUI.escapeHtml(tabUrl)}">${WebalyzerUI.escapeHtml(host)}</span>
          </div>
        </div>
        <div class="icon-actions">
          <button class="icon-button" id="rescan" title="Rescan" type="button">${WebalyzerUI.icon("refresh", "Rescan")}</button>
          <button class="icon-button" id="openPanel" title="Open side panel" type="button">${WebalyzerUI.icon("panel", "Open side panel")}</button>
          <button class="icon-button" id="exportJson" title="Export JSON" type="button">${WebalyzerUI.icon("export", "Export JSON")}</button>
        </div>
      </header>

      <section class="popup-hero">
        <div>
          <span class="eyebrow">Stack snapshot</span>
          <strong>${WebalyzerUI.escapeHtml(host)}</strong>
          <code>${WebalyzerUI.escapeHtml(WebalyzerUI.shortUrl(tabUrl, 74))}</code>
        </div>
        <div class="popup-logo-stack">
          ${topTechs.slice(0, 9).map((tech) => WebalyzerUI.techLogo(tech)).join("")}
        </div>
      </section>

      <section class="stats-grid compact">
        ${WebalyzerUI.stat("tech", totals.technologies, `${analysis.signatureCount} signatures`)}
        ${WebalyzerUI.stat("requests", totals.requests, `${totals.thirdPartyHosts} third-party`)}
        ${WebalyzerUI.stat("headers", totals.responseHeaders, "main doc")}
        ${WebalyzerUI.stat("security", `${security.score}%`, `${security.present.length} present`)}
      </section>

      ${networkReady ? "" : `<div class="notice">Network fills after reload or rescan on this tab.</div>`}

      <section class="popup-section popup-tech-panel">
        <div class="section-heading">
          <h2>Detected technologies</h2>
          <span>${WebalyzerUI.escapeHtml(WebalyzerUI.timeLabel(snapshot.updatedAt))}</span>
        </div>
        ${topTechs.length ? WebalyzerUI.groupedTechnologies(topTechs, { compact: true, confidence: true }) : WebalyzerUI.empty("No technologies yet", "Reload page or rescan. Restricted Chrome pages cannot be inspected.")}
      </section>

      <section class="popup-section split">
        <div>
          <div class="section-heading tight">
            <h2>Security</h2>
          </div>
          <div class="mini-list">
            <div><span>Present</span><code>${WebalyzerUI.escapeHtml(security.present.slice(0, 5).join(", ") || "none")}</code></div>
            <div><span>Missing</span><code>${WebalyzerUI.escapeHtml(security.missing.slice(0, 5).join(", ") || "none")}</code></div>
          </div>
        </div>
        <div>
          <div class="section-heading tight">
            <h2>Network</h2>
          </div>
          <div class="mini-list">
            ${analysis.insights.hostCounts.slice(0, 4).map((item) => `<div><span>${WebalyzerUI.escapeHtml(item.name)}</span><strong>${WebalyzerUI.escapeHtml(item.count)}</strong></div>`).join("") || `<p class="muted">No hosts captured.</p>`}
          </div>
        </div>
      </section>

      <details class="headers-preview">
        <summary>Main response headers</summary>
        <div class="kv-list">${WebalyzerUI.headerRows(headers, 18)}</div>
      </details>
    `;

    document.getElementById("rescan").addEventListener("click", () => load(true));
    document.getElementById("exportJson").addEventListener("click", () => {
      const filename = `webalyzer-${host || "page"}-${Date.now()}.json`;
      WebalyzerUI.downloadJson(filename, WebalyzerUI.exportPayload(currentSnapshot, currentAnalysis));
    });
    document.getElementById("openPanel").addEventListener("click", async () => {
      try {
        await chrome.sidePanel.open({ tabId: currentTab.id });
      } catch (_error) {
        await chrome.runtime.sendMessage({ type: "webalyzer:openSidePanel", tabId: currentTab.id });
      }
      window.close();
    });
  }

  async function load(forceScan) {
    const button = document.getElementById("rescan");
    WebalyzerUI.setBusy(button, true);
    try {
      currentTab = await WebalyzerUI.activeTab();
      if (!currentTab?.id) {
        renderError("No active tab found.");
        return;
      }
      const response = await WebalyzerUI.getSnapshot(currentTab.id, forceScan);
      if (!response?.ok) {
        renderError(response?.error || "Scan failed.");
        return;
      }
      currentSnapshot = response.snapshot;
      currentAnalysis = safeAnalysis(currentSnapshot, response.analysis);
      render(currentSnapshot, currentAnalysis);
    } catch (error) {
      renderError(error?.message || String(error));
    } finally {
      WebalyzerUI.setBusy(button, false);
    }
  }

  load(false).then(() => {
    setTimeout(() => load(false), 700);
  });
})();
