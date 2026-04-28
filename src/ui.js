/* global WebalyzerAnalyzer */
(function () {
  "use strict";

  const iconPaths = {
    refresh: "M4 4v6h6M20 20v-6h-6M20 9a8 8 0 0 0-14.6-3M4 15a8 8 0 0 0 14.6 3",
    panel: "M4 5h16v14H4zM13 5v14",
    export: "M12 3v12M7 8l5-5 5 5M5 21h14",
    copy: "M8 8h12v12H8zM4 4h12v12",
    search: "M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3",
    shield: "M12 3l7 3v5c0 5-3.4 8.8-7 10-3.6-1.2-7-5-7-10V6z",
    network: "M12 5a3 3 0 1 0 0.1 0M5 19a3 3 0 1 0 0.1 0M19 19a3 3 0 1 0 0.1 0M10 7.5l-3.5 8M14 7.5l3.5 8M8 19h8",
    clear: "M5 5l14 14M19 5L5 19",
    dot: "M12 12h.01"
  };

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function icon(name, label) {
    const path = iconPaths[name] || iconPaths.dot;
    return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}"></path></svg><span class="sr-only">${escapeHtml(label || name)}</span>`;
  }

  function hostFromUrl(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch (_error) {
      return "";
    }
  }

  function shortUrl(url, max = 88) {
    const text = String(url || "");
    if (!text) return "";
    try {
      const parsed = new URL(text);
      const pretty = `${parsed.hostname}${parsed.pathname}${parsed.search}`;
      return pretty.length > max ? `${pretty.slice(0, max - 1)}...` : pretty;
    } catch (_error) {
      return text.length > max ? `${text.slice(0, max - 1)}...` : text;
    }
  }

  function timeLabel(iso) {
    if (!iso) return "not scanned";
    const delta = Date.now() - Date.parse(iso);
    if (!Number.isFinite(delta)) return iso;
    if (delta < 2000) return "now";
    if (delta < 60000) return `${Math.round(delta / 1000)}s ago`;
    if (delta < 3600000) return `${Math.round(delta / 60000)}m ago`;
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  async function activeTab() {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    return tabs[0] || null;
  }

  async function getSnapshot(tabId, forceScan) {
    return chrome.runtime.sendMessage({
      type: "webalyzer:getSnapshot",
      tabId,
      forceScan: Boolean(forceScan)
    });
  }

  function downloadJson(filename, payload) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  async function copyJson(payload) {
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
  }

  function exportPayload(snapshot, analysis) {
    return WebalyzerAnalyzer.sanitizeSnapshotForExport(snapshot, analysis);
  }

  function confidenceClass(confidence) {
    if (confidence >= 76) return "high";
    if (confidence >= 51) return "medium";
    return "low";
  }

  function evidenceMode(tech) {
    if (tech?.inferred) return "inferred";
    if (tech?.confidence >= 76) return "verified";
    if (tech?.confidence >= 51) return "probable";
    return "weak";
  }

  function evidenceLabel(tech) {
    const mode = evidenceMode(tech);
    if (mode === "inferred") return "inferido";
    if (mode === "verified") return "evidencia";
    if (mode === "probable") return "probable";
    return "debil";
  }

  function categoryClass(category) {
    const text = String(category || "Other").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return `cat-${text}`;
  }

  function logoKey(name) {
    const normalized = String(name || "").toLowerCase();
    const entries = [
      ["react router", "react-router"],
      ["react", "react"],
      ["next", "next"],
      ["vercel", "vercel"],
      ["cloudflare", "cloudflare"],
      ["tailwind", "tailwind"],
      ["gsap", "gsap"],
      ["lenis", "lenis"],
      ["framer motion", "framer-motion"],
      ["framer", "framer"],
      ["react hook form", "react-hook-form"],
      ["tanstack", "tanstack"],
      ["zod", "zod"],
      ["zustand", "zustand"],
      ["lucide", "lucide"],
      ["vue", "vue"],
      ["angular", "angular"],
      ["svelte", "svelte"],
      ["wordpress", "wordpress"],
      ["shopify", "shopify"],
      ["drupal", "drupal"],
      ["webflow", "webflow"],
      ["google analytics", "google-analytics"],
      ["google tag manager", "google-tag-manager"],
      ["stripe", "stripe"],
      ["paypal", "paypal"],
      ["supabase", "supabase"],
      ["postgres", "postgres"],
      ["postgresql", "postgres"],
      ["firebase", "firebase"],
      ["netlify", "netlify"],
      ["radix", "radix"],
      ["shadcn", "shadcn"],
      ["priority hints", "priority"],
      ["github", "github"],
      ["nginx", "nginx"],
      ["apache", "apache"],
      ["node", "node"],
      ["php", "php"],
      ["http/3", "http3"],
      ["webassembly", "wasm"]
    ];
    const match = entries.find(([needle]) => normalized.includes(needle));
    return match ? match[1] : "default";
  }

  function logoSvg(key) {
    const svgs = {
      react: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="2.4"></circle><ellipse cx="16" cy="16" rx="12" ry="4.8"></ellipse><ellipse cx="16" cy="16" rx="12" ry="4.8" transform="rotate(60 16 16)"></ellipse><ellipse cx="16" cy="16" rx="12" ry="4.8" transform="rotate(120 16 16)"></ellipse></svg>',
      "react-router": '<svg viewBox="0 0 32 32"><circle cx="8" cy="16" r="3"></circle><circle cx="24" cy="16" r="3"></circle><path d="M11 16h5l2-5 3 10 2-5"></path></svg>',
      next: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="13"></circle><path d="M10 22V10h3.2L22 22V10"></path><path d="M22 22l-5-7"></path></svg>',
      vercel: '<svg viewBox="0 0 32 32"><path d="M16 6l12 21H4z"></path></svg>',
      cloudflare: '<svg viewBox="0 0 32 32"><path d="M9 21h14a5 5 0 0 0-1.1-9.9A7 7 0 0 0 8.4 14 4 4 0 0 0 9 21z"></path><path d="M18 23h8"></path></svg>',
      tailwind: '<svg viewBox="0 0 32 32"><path d="M8 17c2.2-5.8 5.9-8.1 11-6.8 3.1.8 4.5 3.1 6.9 3.5-2.2 5.8-5.9 8.1-11 6.8-3.1-.8-4.5-3.1-6.9-3.5z"></path><path d="M5 22c2.2-5.8 5.9-8.1 11-6.8 3.1.8 4.5 3.1 6.9 3.5-2.2 5.8-5.9 8.1-11 6.8-3.1-.8-4.5-3.1-6.9-3.5z"></path></svg>',
      gsap: '<svg viewBox="0 0 32 32"><path d="M6 21c5-9 10-10 15-10h5c-4 2-6 4-7 8-2-2-5-2-8 2z"></path><path d="M9 23h12"></path></svg>',
      lenis: '<svg viewBox="0 0 32 32"><path d="M8 24V8h4v12h12v4z"></path><path d="M15 8h9v4h-9z"></path></svg>',
      "framer-motion": '<svg viewBox="0 0 32 32"><path d="M8 5h16v8H8zM8 13h16L8 29z"></path></svg>',
      framer: '<svg viewBox="0 0 32 32"><path d="M9 5h14v7H9zM9 12h14l-14 8zM9 20h14L9 29z"></path></svg>',
      "react-hook-form": '<svg viewBox="0 0 32 32"><path d="M8 8h16v16H8z"></path><path d="M11 16l3 3 7-7"></path></svg>',
      tanstack: '<svg viewBox="0 0 32 32"><path d="M7 9h18M10 16h12M13 23h6"></path><path d="M6 5h20v22H6z"></path></svg>',
      zod: '<svg viewBox="0 0 32 32"><path d="M7 8h18L11 24h15"></path><path d="M6 24h20"></path></svg>',
      zustand: '<svg viewBox="0 0 32 32"><path d="M8 21c3-9 13-9 16 0"></path><path d="M10 13c4-5 10-5 14 0"></path><path d="M7 25h18"></path></svg>',
      lucide: '<svg viewBox="0 0 32 32"><path d="M16 5a11 11 0 1 0 11 11"></path><path d="M16 9a7 7 0 1 0 7 7"></path><path d="M16 13a3 3 0 1 0 3 3"></path></svg>',
      vue: '<svg viewBox="0 0 32 32"><path d="M4 7h7l5 9 5-9h7L16 27z"></path><path d="M11 7l5 9 5-9"></path></svg>',
      angular: '<svg viewBox="0 0 32 32"><path d="M16 4l11 4-2 16-9 5-9-5L5 8z"></path><path d="M11 23l5-13 5 13M13 18h6"></path></svg>',
      svelte: '<svg viewBox="0 0 32 32"><path d="M20 7a7 7 0 0 0-9 3l-3 5a5 5 0 0 0 4 8 7 7 0 0 0 9-3l3-5a5 5 0 0 0-4-8z"></path><path d="M11 19c2 2 6 2 8-1M13 14c2-2 5-2 7 0"></path></svg>',
      wordpress: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12"></circle><path d="M8 11h5M19 11h5M10 11l5 13 3-8 3 8 3-13M13 11l5 13"></path></svg>',
      shopify: '<svg viewBox="0 0 32 32"><path d="M9 12h14l-1 15H10z"></path><path d="M13 12c0-4 2-7 5-7s4 3 4 7"></path><path d="M13 21c1.5 1 4 1.3 5 0 .9-1.2-.3-2-2.1-2.5-2-.6-3-1.5-2.2-3 .8-1.4 3.6-1.6 5.4-.4"></path></svg>',
      drupal: '<svg viewBox="0 0 32 32"><path d="M16 4c5 5 9 8 9 14a9 9 0 0 1-18 0c0-6 4-9 9-14z"></path><path d="M11 20c2 3 8 3 10 0"></path></svg>',
      webflow: '<svg viewBox="0 0 32 32"><path d="M3 12h6l2 8 3-8h5l-5 13H9l-2-7-2 7H0zM20 12h12l-9 13h-6z"></path></svg>',
      "google-analytics": '<svg viewBox="0 0 32 32"><path d="M8 22h4v5H8zM14 15h4v12h-4zM20 7h4v20h-4z"></path></svg>',
      "google-tag-manager": '<svg viewBox="0 0 32 32"><path d="M16 4l12 12-12 12L4 16z"></path><path d="M10 16h12M16 10v12"></path></svg>',
      stripe: '<svg viewBox="0 0 32 32"><path d="M21 10c-2-1-7-2-9 1-2 3 1 5 4 6s4 2 3 3c-1 2-5 1-8 0"></path></svg>',
      paypal: '<svg viewBox="0 0 32 32"><path d="M10 26l4-20h8c4 0 6 2 5 6s-4 6-9 6h-3l-2 8z"></path><path d="M13 29l3-16h8"></path></svg>',
      supabase: '<svg viewBox="0 0 32 32"><path d="M18 3L7 18h8l-1 11 11-15h-8z"></path></svg>',
      postgres: '<svg viewBox="0 0 32 32"><path d="M8 17c0-7 4-11 9-11s8 4 8 10c0 7-3 11-8 11-2 0-3-1-3-3v-4"></path><path d="M12 16h10M13 11c2-2 5-2 7 0M10 23c-2 0-4-2-4-5"></path></svg>',
      firebase: '<svg viewBox="0 0 32 32"><path d="M6 26L12 5l5 9 3-6 6 18z"></path><path d="M12 5l2 20"></path></svg>',
      netlify: '<svg viewBox="0 0 32 32"><path d="M16 4v24M4 16h24M9 9l14 14M23 9L9 23"></path></svg>',
      radix: '<svg viewBox="0 0 32 32"><path d="M15 5h10v10H15z"></path><path d="M15 17a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"></path><path d="M7 5h6v22H7z"></path></svg>',
      shadcn: '<svg viewBox="0 0 32 32"><path d="M8 24L24 8M11 27l16-16"></path><path d="M6 6h20v20H6z"></path></svg>',
      priority: '<svg viewBox="0 0 32 32"><path d="M7 24l6-16 5 9 3-5 4 12"></path><circle cx="13" cy="8" r="2"></circle><circle cx="18" cy="17" r="2"></circle></svg>',
      github: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11"></circle><path d="M12 25v-4c-4 1-5-2-5-2M20 25v-4c0-2-1-3-2-3 4-.4 7-2 7-7 0-1.5-.5-3-1.5-4 .2-1.2 0-2.5-.4-3.5 0 0-1.3-.4-4 1.5a14 14 0 0 0-6 0c-2.7-2-4-1.5-4-1.5-.4 1-.6 2.3-.4 3.5A6 6 0 0 0 7 11c0 5 3 6.6 7 7-1 .6-2 1.5-2 3"></path></svg>',
      nginx: '<svg viewBox="0 0 32 32"><path d="M16 4l11 6v12l-11 6-11-6V10z"></path><path d="M11 22V10l10 12V10"></path></svg>',
      apache: '<svg viewBox="0 0 32 32"><path d="M7 25C17 22 24 15 25 5c-8 3-14 10-18 20z"></path><path d="M12 20l5 5"></path></svg>',
      node: '<svg viewBox="0 0 32 32"><path d="M16 4l11 6v12l-11 6-11-6V10z"></path><path d="M11 21V11l10 10V11"></path></svg>',
      php: '<svg viewBox="0 0 32 32"><ellipse cx="16" cy="16" rx="13" ry="8"></ellipse><path d="M8 20l2-8h4c2 0 3 1 2.5 3s-2 3-4 3h-2M17 20l2-8M20 16h4M24 20l2-8"></path></svg>',
      http3: '<svg viewBox="0 0 32 32"><path d="M5 18c5-7 17-7 22 0"></path><path d="M9 22c4-4 10-4 14 0"></path><path d="M14 26h4"></path><path d="M7 10h18"></path></svg>',
      wasm: '<svg viewBox="0 0 32 32"><path d="M7 5h18v22H7z"></path><path d="M10 21l2-10 3 10 3-10 2 10M22 21v-6h3"></path></svg>',
      default: '<svg viewBox="0 0 32 32"><path d="M16 4l10 6v12l-10 6-10-6V10z"></path><path d="M16 10v12M10 13l6 3 6-3"></path></svg>'
    };
    return svgs[key] || svgs.default;
  }

  function techLogo(tech) {
    const name = typeof tech === "string" ? tech : tech?.name;
    const key = logoKey(name);
    return `<span class="tech-logo logo-${escapeHtml(key)}" title="${escapeHtml(name || "Technology")}">${logoSvg(key)}</span>`;
  }

  function displayCategory(category) {
    const map = {
      "CMS": "CMS",
      "Ecommerce": "Ecommerce",
      "Framework": "Framework JavaScript",
      "Meta framework": "Framework JavaScript",
      "Web framework": "Framework Web",
      "Static site generator": "Generador de sitios estaticos",
      "Routing": "Framework JavaScript",
      "JavaScript library": "Librerias JavaScript",
      "UI framework": "UI Frameworks",
      "Development tool": "Herramienta de desarrollo",
      "Analytics": "Analytics",
      "Tag manager": "Analytics",
      "Advertising": "Advertising",
      "Consent": "Consent",
      "CDN": "CDN",
      "Hosting": "PaaS",
      "PaaS": "PaaS",
      "Web server": "Servidor Web",
      "Runtime": "Backend",
      "Programming language": "Backend",
      "Database": "Base de Datos",
      "Security": "Security",
      "PWA": "PWA",
      "API": "API",
      "Auth": "Auth",
      "Payment": "Payment",
      "Chat": "Chat",
      "Video": "Video",
      "Maps": "Maps",
      "Fonts": "Tipografia",
      "Search": "Search",
      "A/B testing": "Experimentation",
      "Monitoring": "Monitoring",
      "Performance": "Rendimiento",
      "Assets": "Assets",
      "Miscellaneous": "Miscelanea"
    };
    return map[category] || category || "Other";
  }

  function displayCategories(tech) {
    const categories = Array.isArray(tech?.categories) && tech.categories.length ? tech.categories : [tech?.category];
    return [...new Set(categories.map(displayCategory))];
  }

  function groupTechnologies(technologies) {
    const map = new Map();
    for (const tech of technologies || []) {
      for (const name of displayCategories(tech)) {
        if (!map.has(name)) map.set(name, []);
        map.get(name).push(tech);
      }
    }
    const order = [
      "Framework JavaScript",
      "Herramienta de desarrollo",
      "Generador de sitios estaticos",
      "Framework Web",
      "Servidor Web",
      "Base de Datos",
      "PaaS",
      "CDN",
      "Librerias JavaScript",
      "UI Frameworks",
      "Tipografia",
      "Rendimiento",
      "Miscelanea",
      "CMS",
      "Ecommerce",
      "Analytics",
      "Security",
      "Hosting",
      "Infraestructura",
      "Backend",
      "API",
      "Auth",
      "Payment",
      "Monitoring",
      "Assets"
    ];
    return [...map.entries()]
      .map(([name, items]) => ({ name, items }))
      .sort((a, b) => {
        const ai = order.indexOf(a.name);
        const bi = order.indexOf(b.name);
        if (ai !== -1 || bi !== -1) return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
        return a.name.localeCompare(b.name);
      });
  }

  function technologyRow(tech, options) {
    const showConfidence = Boolean(options?.confidence);
    const compact = Boolean(options?.compact);
    const tag = tech.version ? `<span class="version-pill">${escapeHtml(tech.version)}</span>` : "";
    const inferred = tech.inferred ? `<span class="confidence-chip inferred">inferido</span>` : "";
    const mode = `<span class="mode-chip ${evidenceMode(tech)}">${evidenceLabel(tech)}</span>`;
    const name = tech.website
      ? `<a class="tech-name" href="${escapeHtml(tech.website)}" target="_blank" rel="noreferrer">${escapeHtml(tech.name)}</a>`
      : `<span class="tech-name">${escapeHtml(tech.name)}</span>`;
    return `
      <div class="tech-row ${compact ? "compact" : ""}">
        ${techLogo(tech)}
        <div class="tech-row-main">
          ${name}
          ${tag}
          ${inferred || mode}
          ${showConfidence ? `<span class="confidence-chip ${confidenceClass(tech.confidence)}">${escapeHtml(tech.confidence)}%</span>` : ""}
        </div>
      </div>
    `;
  }

  function groupedTechnologies(technologies, options) {
    const groups = groupTechnologies(technologies);
    if (!groups.length) return empty("No technologies yet", "Reload page or rescan. Restricted Chrome pages cannot be inspected.");
    return `
      <div class="tech-group-grid">
        ${groups.map((group) => `
          <section class="tech-group">
            <h3>${escapeHtml(group.name)}</h3>
            <div class="tech-row-list">
              ${group.items.map((tech) => technologyRow(tech, options)).join("")}
            </div>
          </section>
        `).join("")}
      </div>
    `;
  }

  function stat(label, value, detail) {
    return `
      <div class="stat">
        <span class="stat-value">${escapeHtml(value)}</span>
        <span class="stat-label">${escapeHtml(label)}</span>
        ${detail ? `<span class="stat-detail">${escapeHtml(detail)}</span>` : ""}
      </div>
    `;
  }

  function evidenceItems(tech, limit = 4) {
    return tech.evidence.slice(0, limit).map((item) => `
      <li>
        <span>${escapeHtml(item.label)}</span>
        <code>${escapeHtml(item.value)}</code>
      </li>
    `).join("");
  }

  function technologyCard(tech, options) {
    const detail = options?.detail ?? false;
    const evidenceLimit = detail ? 12 : 3;
    return `
      <article class="tech-card ${confidenceClass(tech.confidence)}" data-tech="${escapeHtml(tech.name)}">
        <div class="tech-top">
          <div class="tech-card-title">
            ${techLogo(tech)}
            <div>
              <h3>${escapeHtml(tech.name)}${tech.version ? ` <span class="inline-version">${escapeHtml(tech.version)}</span>` : ""}</h3>
            <p>${escapeHtml(tech.description || tech.category || "")}</p>
            </div>
          </div>
          <div class="score" title="${escapeHtml(tech.confidenceLabel)} confidence">${escapeHtml(tech.confidence)}</div>
        </div>
        <div class="tech-meta">
          <span class="category ${categoryClass(tech.category)}">${escapeHtml(tech.category)}</span>
          <span>${escapeHtml(tech.confidenceLabel)}</span>
          ${tech.website ? `<a href="${escapeHtml(tech.website)}" target="_blank" rel="noreferrer">site</a>` : ""}
        </div>
        <ul class="evidence-list">${evidenceItems(tech, evidenceLimit)}</ul>
      </article>
    `;
  }

  function categoryPills(categories, selected) {
    const merged = new Map();
    for (const item of categories || []) {
      const name = displayCategory(item.name);
      merged.set(name, (merged.get(name) || 0) + item.count);
    }
    const allCount = [...merged.values()].reduce((sum, count) => sum + count, 0);
    const entries = [{ name: "All", count: allCount }, ...[...merged.entries()].map(([name, count]) => ({ name, count }))];
    return entries.map((item) => `
      <button class="pill ${item.name === selected ? "active" : ""}" data-category="${escapeHtml(item.name)}" type="button">
        <span>${escapeHtml(item.name)}</span>
        <strong>${escapeHtml(item.count)}</strong>
      </button>
    `).join("");
  }

  function empty(title, text) {
    return `
      <section class="empty">
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(text)}</p>
      </section>
    `;
  }

  function headerRows(headers, limit = 80) {
    if (!headers?.length) return `<p class="muted">No response headers captured yet.</p>`;
    return headers.slice(0, limit).map((header) => `
      <div class="kv-row">
        <span>${escapeHtml(header.name)}</span>
        <code>${escapeHtml(header.value)}</code>
      </div>
    `).join("");
  }

  function statusClass(status) {
    if (!status) return "";
    if (status >= 500) return "bad";
    if (status >= 400) return "warn";
    if (status >= 300) return "redirect";
    if (status >= 200) return "ok";
    return "";
  }

  function networkRows(requests, limit = 180) {
    if (!requests?.length) return `<tr><td colspan="5" class="muted">Reload page with extension enabled to capture network.</td></tr>`;
    return requests.slice(-limit).reverse().map((request) => `
      <tr>
        <td><span class="status-code ${statusClass(request.statusCode)}">${escapeHtml(request.statusCode || request.error || "-")}</span></td>
        <td>${escapeHtml(request.method || "GET")}</td>
        <td>${escapeHtml(request.type || "other")}</td>
        <td><code>${escapeHtml(shortUrl(request.url, 120))}</code></td>
        <td>${request.fromCache ? "cache" : escapeHtml(request.ip || "")}</td>
      </tr>
    `).join("");
  }

  function listRows(items, limit = 80) {
    if (!items?.length) return `<p class="muted">None captured.</p>`;
    return items.slice(0, limit).map((item) => `
      <div class="list-row">
        <span>${escapeHtml(item.name || item.kind || item)}</span>
        ${item.count !== undefined ? `<strong>${escapeHtml(item.count)}</strong>` : ""}
        ${item.url ? `<code>${escapeHtml(shortUrl(item.url, 110))}</code>` : ""}
      </div>
    `).join("");
  }

  function setBusy(button, busy) {
    if (!button) return;
    button.disabled = busy;
    button.classList.toggle("busy", busy);
  }

  function toast(message) {
    const existing = document.querySelector(".toast");
    existing?.remove();
    const node = document.createElement("div");
    node.className = "toast";
    node.textContent = message;
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 1800);
  }

  globalThis.WebalyzerUI = {
    escapeHtml,
    icon,
    hostFromUrl,
    shortUrl,
    timeLabel,
    activeTab,
    getSnapshot,
    downloadJson,
    copyJson,
    exportPayload,
    confidenceClass,
    evidenceMode,
    categoryClass,
    techLogo,
    displayCategory,
    displayCategories,
    groupTechnologies,
    technologyRow,
    groupedTechnologies,
    stat,
    technologyCard,
    categoryPills,
    empty,
    headerRows,
    networkRows,
    listRows,
    setBusy,
    toast
  };
})();
