(function () {
  "use strict";

  const signatureSource = globalThis.WebalyzerSignatures || { signatures: [], categories: [] };
  const MAX_EVIDENCE = 16;
  const MAX_SIGNAL_VALUE = 220;

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function toText(value) {
    if (value === null || value === undefined) return "";
    return String(value);
  }

  function compact(value, maxLength = MAX_SIGNAL_VALUE) {
    const text = toText(value).replace(/\s+/g, " ").trim();
    if (text.length <= maxLength) return text;
    return `${text.slice(0, maxLength - 1)}...`;
  }

  function lower(value) {
    return toText(value).toLowerCase();
  }

  function hostOf(url) {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch (_error) {
      return "";
    }
  }

  function pathOf(url) {
    try {
      const parsed = new URL(url);
      return `${parsed.pathname}${parsed.search ? "?{keys}" : ""}`;
    } catch (_error) {
      return "";
    }
  }

  function pushSignal(ctx, type, value, source, meta) {
    const text = compact(value);
    if (!text) return;
    if (!ctx.signals[type]) ctx.signals[type] = [];
    const key = `${type}\u0000${text}\u0000${source || ""}`;
    if (ctx.seen.has(key)) return;
    ctx.seen.add(key);
    ctx.signals[type].push({
      type,
      value: text,
      source: source || type,
      meta: meta || {}
    });
  }

  function addUrlSignals(ctx, url, source, extra) {
    const text = compact(url, 420);
    if (!text) return;
    pushSignal(ctx, "url", text, source, extra);
    const host = hostOf(text);
    if (host) pushSignal(ctx, "host", host, source, extra);
    const path = pathOf(text);
    if (path) pushSignal(ctx, "path", path, source, extra);
  }

  function addHeaderSignals(ctx, headers, source, extra) {
    for (const header of asArray(headers)) {
      const name = lower(header.name);
      if (!name) continue;
      const value = compact(header.value || header.values || "", 520);
      pushSignal(ctx, "headerName", name, source, { ...extra, name });
      pushSignal(ctx, "header", `${name}: ${value}`, source, { ...extra, name, value });
    }
  }

  function addFrameSignals(ctx, frame) {
    const frameSource = frame.top ? "top frame" : `frame ${frame.frameId ?? "unknown"}`;
    addUrlSignals(ctx, frame.url || frame.frameUrl, frameSource, { frameId: frame.frameId });

    for (const item of asArray(frame.meta)) {
      const name = item.name || item.property || item.httpEquiv || "meta";
      pushSignal(ctx, "meta", `${name}: ${item.content || ""}`, `meta ${name}`, item);
    }

    for (const item of asArray(frame.scripts)) {
      if (item.src) addUrlSignals(ctx, item.src, "script", item);
      if (item.id) pushSignal(ctx, "dom", item.id, "script id", item);
      if (item.type) pushSignal(ctx, "dom", `script:${item.type}`, "script type", item);
      if (item.fetchPriority) pushSignal(ctx, "priority", `script fetchpriority=${item.fetchPriority}`, "script", item);
    }

    for (const item of asArray(frame.links)) {
      if (item.href) addUrlSignals(ctx, item.href, `link ${item.rel || ""}`.trim(), item);
      pushSignal(ctx, "link", `rel:${item.rel || ""} href:${item.href || ""}`, "link", item);
      if (item.fetchPriority) pushSignal(ctx, "priority", `link fetchpriority=${item.fetchPriority} rel:${item.rel || ""}`, "link", item);
      if (/\b(preload|modulepreload|preconnect|dns-prefetch)\b/i.test(item.rel || "")) {
        pushSignal(ctx, "priority", `rel:${item.rel || ""} as:${item.as || ""} href:${item.href || ""}`, "link", item);
      }
    }

    for (const item of asArray(frame.stylesheets)) {
      if (item.href) addUrlSignals(ctx, item.href, "stylesheet", item);
      pushSignal(ctx, "stylesheet", `${item.href || "inline"} rules:${item.ruleCount ?? ""} media:${item.media || ""}`, "stylesheet", item);
    }

    for (const item of asArray(frame.fonts)) {
      pushSignal(ctx, "font", `${item.family || ""} ${item.weight || ""} ${item.style || ""} ${item.status || ""}`, "font", item);
    }

    for (const item of asArray(frame.iframes)) {
      if (item.src) addUrlSignals(ctx, item.src, "iframe", item);
      if (item.name) pushSignal(ctx, "dom", item.name, "iframe name", item);
    }

    for (const item of asArray(frame.forms)) {
      if (item.action) addUrlSignals(ctx, item.action, "form action", item);
      pushSignal(ctx, "form", `${item.method || "get"} ${item.action || ""} ${asArray(item.inputTypes).join(",")}`, "form", item);
    }

    for (const item of asArray(frame.media)) {
      if (item.url) addUrlSignals(ctx, item.url, `media ${item.tag || ""}`.trim(), item);
      pushSignal(ctx, "media", `${item.tag || "media"} ${item.type || ""} ${item.url || ""}`, "media", item);
      if (item.fetchPriority) pushSignal(ctx, "priority", `media fetchpriority=${item.fetchPriority} ${item.url || ""}`, "media", item);
    }

    for (const item of asArray(frame.bundleSignals)) {
      pushSignal(ctx, "bundle", `${item.name || ""} ${item.version || ""} ${item.marker || ""} ${item.url || ""}`, "public JS bundle", item);
      if (item.url) addUrlSignals(ctx, item.url, "bundle scan", item);
    }

    for (const resource of asArray(frame.resources)) {
      addUrlSignals(ctx, resource.url || resource.name, `resource ${resource.initiatorType || ""}`.trim(), resource);
      if (resource.nextHopProtocol) pushSignal(ctx, "protocol", resource.nextHopProtocol, "resource timing", resource);
      if (resource.initiatorType) pushSignal(ctx, "resourceType", resource.initiatorType, "resource timing", resource);
    }

    for (const name of asArray(frame.cookies)) pushSignal(ctx, "cookie", name, "visible cookie");
    for (const key of asArray(frame.localStorageKeys)) pushSignal(ctx, "storage", key, "localStorage key");
    for (const key of asArray(frame.sessionStorageKeys)) pushSignal(ctx, "storage", key, "sessionStorage key");
    for (const key of asArray(frame.indexedDbNames)) pushSignal(ctx, "storage", key, "IndexedDB database");
    for (const item of asArray(frame.serviceWorkers)) pushSignal(ctx, "serviceWorker", item.scope || item.scriptURL || item, "service worker", item);
    for (const token of asArray(frame.domTokens)) pushSignal(ctx, "dom", token, "DOM token");
    for (const token of asArray(frame.dataAttributes)) pushSignal(ctx, "dom", token, "data attribute");
    for (const token of asArray(frame.customElements)) pushSignal(ctx, "dom", token, "custom element");
    for (const token of asArray(frame.rootAttributes)) pushSignal(ctx, "dom", token, "root attribute");
    for (const token of asArray(frame.inlineScriptSignals)) pushSignal(ctx, "inline", token, "inline script marker");
    for (const text of asArray(frame.comments)) pushSignal(ctx, "comment", text, "HTML comment");
    if (frame.doctype) pushSignal(ctx, "doctype", frame.doctype, "document");
  }

  function addProbeSignals(ctx, probe) {
    const source = probe.top ? "page globals" : `frame globals ${probe.frameId ?? ""}`.trim();
    addUrlSignals(ctx, probe.url, source, { frameId: probe.frameId });
    for (const name of asArray(probe.globalNames)) pushSignal(ctx, "global", name, source);
    for (const name of asArray(probe.detectedGlobals)) pushSignal(ctx, "global", name, source);
    for (const marker of asArray(probe.frameworkMarkers)) pushSignal(ctx, "global", marker, source);
    for (const item of asArray(probe.safeDetails)) {
      pushSignal(ctx, "global", `${item.name}: ${item.value}`, source, item);
    }
  }

  function addNetworkSignals(ctx, network) {
    for (const request of asArray(network?.requests)) {
      const source = `network ${request.type || "request"}`;
      addUrlSignals(ctx, request.url, source, request);
      if (request.method) pushSignal(ctx, "method", request.method, source, request);
      if (request.statusCode) pushSignal(ctx, "status", String(request.statusCode), source, request);
      addHeaderSignals(ctx, request.requestHeaders, `request headers ${request.type || ""}`.trim(), request);
      addHeaderSignals(ctx, request.responseHeaders, `response headers ${request.type || ""}`.trim(), request);
    }

    if (network?.mainDocument) {
      addUrlSignals(ctx, network.mainDocument.url, "main document", network.mainDocument);
      addHeaderSignals(ctx, network.mainDocument.responseHeaders, "main response headers", network.mainDocument);
      addHeaderSignals(ctx, network.mainDocument.requestHeaders, "main request headers", network.mainDocument);
    }
  }

  function buildContext(snapshot) {
    const ctx = {
      signals: Object.create(null),
      seen: new Set(),
      snapshot
    };

    addUrlSignals(ctx, snapshot?.tab?.url, "active tab", { tab: true });
    addUrlSignals(ctx, snapshot?.url, "active tab", { tab: true });

    for (const frame of asArray(snapshot?.frames)) addFrameSignals(ctx, frame);
    for (const probe of asArray(snapshot?.pageProbes)) addProbeSignals(ctx, probe);
    addNetworkSignals(ctx, snapshot?.network || {});

    return ctx;
  }

  function compileRegex(pattern) {
    try {
      return new RegExp(pattern, "i");
    } catch (_error) {
      return null;
    }
  }

  function matchRule(rule, ctx) {
    const type = rule.type || "url";
    const regex = compileRegex(rule.pattern || ".+");
    if (!regex) return [];

    const signals = asArray(ctx.signals[type]);
    const matches = [];
    for (const signal of signals) {
      if (rule.name && lower(signal.meta?.name) !== lower(rule.name)) continue;
      const target = type === "header" ? `${signal.meta?.name || ""}: ${signal.meta?.value || signal.value}` : signal.value;
      if (!regex.test(target)) continue;
      matches.push({
        label: rule.label || type,
        source: signal.source,
        value: compact(signal.value),
        score: rule.score || 20
      });
      if (matches.length >= 6) break;
    }
    return matches;
  }

  function combineConfidence(current, score) {
    const strength = Math.max(0, Math.min(100, Number(score) || 0)) / 100;
    return current + (100 - current) * strength * 0.92;
  }

  function normalizeTechName(name) {
    return lower(name).replace(/\.js$/i, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  function candidateNames(name) {
    const base = normalizeTechName(name);
    const aliases = {
      "next": ["next", "nextjs", "next js"],
      "vue": ["vue", "vuejs", "vue js"],
      "three": ["three", "threejs", "three js"],
      "chart": ["chart", "chartjs", "chart js"],
      "d3": ["d3"],
      "react router": ["react router", "react-router"],
      "framer motion": ["framer motion", "framer-motion", "motion"],
      "tailwind css": ["tailwind", "tailwindcss", "tailwind css"],
      "font awesome": ["font awesome", "fontawesome"],
      "google analytics": ["google analytics", "gtag", "ga"],
      "google tag manager": ["google tag manager", "gtm"],
      "http 3": ["http 3", "h3"],
      "gsap": ["gsap"],
      "lenis": ["lenis"],
      "lucide": ["lucide"]
    };
    return [base, ...(aliases[base] || [])];
  }

  function versionFromText(techName, text) {
    const haystack = toText(text);
    if (!haystack) return "";
    const names = candidateNames(techName);
    const escapedNames = names
      .filter(Boolean)
      .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[-_.\\s]?"));
    const version = "(\\d+\\.\\d+(?:\\.\\d+)?(?:[-+._a-z0-9]*)?)";
    const patterns = [
      new RegExp(`(?:${escapedNames.join("|")})[@/._-]v?${version}`, "i"),
      new RegExp(`(?:${escapedNames.join("|")}).{0,24}?(?:version|revision|v)[:=\\s-]+${version}`, "i"),
      new RegExp(`(?:${escapedNames.join("|")}).{0,12}?${version}`, "i"),
      /(?:[?&](?:v|ver|version)=)(\d+\.\d+(?:\.\d+)?(?:[-+._a-z0-9]*)?)/i,
      /\/(\d+\.\d+(?:\.\d+)?(?:[-+._a-z0-9]*)?)\//i
    ];

    for (const pattern of patterns) {
      const match = haystack.match(pattern);
      if (match?.[1]) {
        const version = match[1].replace(/[),;]+$/, "");
        return isPlausibleVersion(techName, version) ? version : "";
      }
    }
    return "";
  }

  function isPlausibleVersion(techName, version) {
    const major = Number(String(version || "").split(".")[0]);
    if (!Number.isFinite(major)) return false;
    const name = normalizeTechName(techName);
    if (name === "react" && major < 15) return false;
    if (name === "next" && major < 9) return false;
    if (name === "supabase" && major < 1) return false;
    if (name === "framer motion" && major < 1) return false;
    return true;
  }

  function inferVersion(signature, evidence, ctx) {
    for (const item of evidence) {
      const found = versionFromText(signature.name, `${item.label} ${item.value}`);
      if (found) return found;
    }

    for (const signal of asArray(ctx.signals.global)) {
      const found = versionFromText(signature.name, signal.value);
      if (found) return found;
    }

    for (const signal of asArray(ctx.signals.url)) {
      const found = versionFromText(signature.name, signal.value);
      if (found) return found;
    }

    if (signature.name === "HTTP/3") {
      const protocol = asArray(ctx.signals.protocol).find((signal) => /^h3/i.test(signal.value));
      if (protocol) return protocol.value;
    }

    return "";
  }

  function makeInferredTechnology(base, category, confidence, evidence, extra) {
    return {
      name: base.name,
      category,
      categories: extra?.categories || [category],
      website: base.website,
      description: base.description,
      version: extra?.version || "",
      confidence,
      confidenceLabel: confidence >= 76 ? "High" : confidence >= 51 ? "Medium" : "Low",
      evidence: asArray(evidence).slice(0, MAX_EVIDENCE),
      inferred: true
    };
  }

  function technologyByName(results, name) {
    return results.find((tech) => tech.name.toLowerCase() === name.toLowerCase());
  }

  function hasTechnology(results, name) {
    return Boolean(technologyByName(results, name));
  }

  function applyInferences(results) {
    const inferred = [];

    const next = technologyByName(results, "Next.js");
    if (next && !hasTechnology(results, "React")) {
      inferred.push(makeInferredTechnology(
        {
          name: "React",
          website: "https://react.dev",
          description: "JavaScript UI library inferred from Next.js."
        },
        "Framework",
        Math.min(92, Math.max(82, next.confidence - 6)),
        [{ label: "Stack inference", source: "Next.js", value: "Next.js is a React framework", score: 80 }]
      ));
    }

    const supabase = technologyByName(results, "Supabase");
    if (supabase && !hasTechnology(results, "PostgreSQL")) {
      inferred.push(makeInferredTechnology(
        {
          name: "PostgreSQL",
          website: "https://www.postgresql.org",
          description: "Database inferred from Supabase platform usage."
        },
        "Database",
        Math.min(84, Math.max(62, supabase.confidence - 12)),
        [{ label: "Platform inference", source: "Supabase", value: "Supabase projects use PostgreSQL", score: 62 }]
      ));
    }

    const shadcn = technologyByName(results, "shadcn/ui");
    if (shadcn && !hasTechnology(results, "Radix UI")) {
      inferred.push(makeInferredTechnology(
        {
          name: "Radix UI",
          website: "https://www.radix-ui.com",
          description: "Accessible primitives often used by shadcn/ui components."
        },
        "UI framework",
        Math.min(78, Math.max(55, shadcn.confidence - 14)),
        [{ label: "Stack inference", source: "shadcn/ui", value: "shadcn/ui commonly uses Radix UI primitives", score: 55 }]
      ));
    }

    return [...results, ...inferred].sort((a, b) => {
      if (b.confidence !== a.confidence) return b.confidence - a.confidence;
      if (b.evidence.length !== a.evidence.length) return b.evidence.length - a.evidence.length;
      return a.name.localeCompare(b.name);
    });
  }

  function analyzeTechnologies(ctx) {
    const results = [];

    for (const signature of signatureSource.signatures || []) {
      let confidence = 0;
      const evidence = [];
      const evidenceKeys = new Set();

      for (const rule of asArray(signature.rules)) {
        const matches = matchRule(rule, ctx);
        if (!matches.length) continue;
        confidence = combineConfidence(confidence, rule.score || 20);
        for (const match of matches) {
          const key = `${match.label}\u0000${match.source}\u0000${match.value}`;
          if (evidenceKeys.has(key)) continue;
          evidenceKeys.add(key);
          evidence.push(match);
          if (evidence.length >= MAX_EVIDENCE) break;
        }
      }

      const score = Math.round(confidence);
      if (score < 25 || !evidence.length) continue;
      const version = inferVersion(signature, evidence, ctx);

      results.push({
        name: signature.name,
        category: signature.category,
        categories: signature.categories || [signature.category],
        website: signature.website,
        description: signature.description,
        version,
        confidence: Math.min(100, score),
        confidenceLabel: score >= 76 ? "High" : score >= 51 ? "Medium" : "Low",
        evidence
      });
    }

    const sorted = results.sort((a, b) => {
      if (b.confidence !== a.confidence) return b.confidence - a.confidence;
      if (b.evidence.length !== a.evidence.length) return b.evidence.length - a.evidence.length;
      return a.name.localeCompare(b.name);
    });
    return applyInferences(sorted);
  }

  function countBy(items, getKey) {
    const map = new Map();
    for (const item of items) {
      const key = getKey(item);
      if (!key) continue;
      map.set(key, (map.get(key) || 0) + 1);
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }

  function sameSiteish(a, b) {
    if (!a || !b) return false;
    return a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
  }

  function mainHeaders(snapshot) {
    const main = snapshot?.network?.mainDocument;
    if (main?.responseHeaders?.length) return main.responseHeaders;
    const doc = asArray(snapshot?.network?.requests).find((request) => request.type === "main_frame" && request.responseHeaders?.length);
    if (doc?.responseHeaders?.length) return doc.responseHeaders;
    return asArray(snapshot?.network?.requests).flatMap((request) => asArray(request.responseHeaders));
  }

  function headerValue(headers, name) {
    const match = asArray(headers).find((header) => lower(header.name) === lower(name));
    return match?.value || "";
  }

  function securityPosture(snapshot) {
    const headers = mainHeaders(snapshot);
    const names = new Set(headers.map((header) => lower(header.name)));
    const checks = [
      { key: "content-security-policy", label: "CSP" },
      { key: "strict-transport-security", label: "HSTS" },
      { key: "x-frame-options", label: "X-Frame-Options" },
      { key: "x-content-type-options", label: "X-Content-Type-Options" },
      { key: "referrer-policy", label: "Referrer-Policy" },
      { key: "permissions-policy", label: "Permissions-Policy" },
      { key: "cross-origin-opener-policy", label: "COOP" },
      { key: "cross-origin-embedder-policy", label: "COEP" },
      { key: "cross-origin-resource-policy", label: "CORP" }
    ];
    const present = [];
    const missing = [];
    for (const check of checks) {
      if (names.has(check.key)) present.push(check.label);
      else missing.push(check.label);
    }
    return {
      present,
      missing,
      score: Math.round((present.length / checks.length) * 100),
      csp: headerValue(headers, "content-security-policy") || headerValue(headers, "content-security-policy-report-only"),
      hsts: headerValue(headers, "strict-transport-security")
    };
  }

  function endpointInventory(snapshot) {
    const requests = asArray(snapshot?.network?.requests);
    const endpoints = [];
    const seen = new Set();
    const patterns = [
      ["GraphQL", /\/graphql($|\/|\?)/i],
      ["tRPC", /\/trpc($|\/|\?)/i],
      ["REST/API", /\/(api|rest|v[0-9])\//i],
      ["JSON", /\.json($|\?)/i],
      ["WebSocket", /^wss?:\/\//i],
      ["Sourcemap", /\.map($|\?)/i],
      ["WASM", /\.wasm($|\?)/i]
    ];

    for (const request of requests) {
      const url = request.url || "";
      for (const [kind, pattern] of patterns) {
        if (!pattern.test(url)) continue;
        const key = `${kind}\u0000${url}`;
        if (seen.has(key)) continue;
        seen.add(key);
        endpoints.push({
          kind,
          url,
          statusCode: request.statusCode || null,
          type: request.type || "",
          method: request.method || "GET"
        });
      }
    }

    return endpoints.slice(0, 120);
  }

  function buildInsights(snapshot, ctx, technologies) {
    const requests = asArray(snapshot?.network?.requests);
    const pageHost = hostOf(snapshot?.tab?.url || snapshot?.url || "");
    const hostCounts = countBy(requests, (request) => hostOf(request.url));
    const thirdPartyHosts = hostCounts.filter((item) => !sameSiteish(item.name, pageHost));
    const requestTypes = countBy(requests, (request) => request.type || "unknown");
    const statusGroups = {
      ok: requests.filter((request) => request.statusCode >= 200 && request.statusCode < 300).length,
      redirects: requests.filter((request) => request.statusCode >= 300 && request.statusCode < 400).length,
      clientErrors: requests.filter((request) => request.statusCode >= 400 && request.statusCode < 500).length,
      serverErrors: requests.filter((request) => request.statusCode >= 500).length,
      failed: requests.filter((request) => request.error).length
    };

    const frames = asArray(snapshot?.frames);
    const resources = frames.flatMap((frame) => asArray(frame.resources));
    const scripts = frames.flatMap((frame) => asArray(frame.scripts));
    const links = frames.flatMap((frame) => asArray(frame.links));
    const stylesheets = frames.flatMap((frame) => asArray(frame.stylesheets));
    const fonts = frames.flatMap((frame) => asArray(frame.fonts));
    const media = frames.flatMap((frame) => asArray(frame.media));
    const forms = frames.flatMap((frame) => asArray(frame.forms));
    const iframes = frames.flatMap((frame) => asArray(frame.iframes));
    const meta = frames.flatMap((frame) => asArray(frame.meta));
    const globals = asArray(snapshot?.pageProbes).flatMap((probe) => [
      ...asArray(probe.globalNames),
      ...asArray(probe.detectedGlobals),
      ...asArray(probe.frameworkMarkers)
    ]);
    const domStats = frames.reduce((totals, frame) => {
      const stats = frame.domStats || {};
      for (const key of ["elements", "scripts", "stylesheets", "links", "images", "forms", "iframes", "customElements"]) {
        totals[key] = (totals[key] || 0) + Number(stats[key] || 0);
      }
      return totals;
    }, {});
    const resourceTypes = countBy(resources, (resource) => resource.initiatorType || "unknown");
    const protocols = countBy(resources, (resource) => resource.nextHopProtocol || "");
    const main = snapshot?.network?.mainDocument || {};
    const security = securityPosture(snapshot);
    const endpoints = endpointInventory(snapshot);
    const categoryItems = technologies.flatMap((tech) => asArray(tech.categories).length ? tech.categories : [tech.category]);
    const categories = countBy(categoryItems, (category) => category);
    const cookieNames = [...new Set(frames.flatMap((frame) => asArray(frame.cookies)))].sort();
    const storageKeys = [...new Set(frames.flatMap((frame) => [
      ...asArray(frame.localStorageKeys),
      ...asArray(frame.sessionStorageKeys),
      ...asArray(frame.indexedDbNames)
    ]))].sort();
    const serviceWorkers = frames.flatMap((frame) => asArray(frame.serviceWorkers));
    const manifestLinks = frames.flatMap((frame) => asArray(frame.links).filter((link) => /\bmanifest\b/i.test(link.rel || "")));
    const errorRequests = requests
      .filter((request) => request.error || request.statusCode >= 400)
      .slice(-60)
      .map((request) => ({
        url: request.url,
        statusCode: request.statusCode || null,
        error: request.error || "",
        type: request.type || ""
      }));

    const trackerPatterns = /(google-analytics|googletagmanager|doubleclick|facebook|hotjar|clarity|segment|mixpanel|amplitude|posthog|fullstory|heap|tiktok|linkedin|sentry|datadog|newrelic)/i;
    const trackerHosts = thirdPartyHosts.filter((item) => trackerPatterns.test(item.name));

    return {
      pageHost,
      totals: {
        technologies: technologies.length,
        categories: categories.length,
        frames: frames.length,
        requests: requests.length,
        thirdPartyHosts: thirdPartyHosts.length,
        responseHeaders: asArray(main.responseHeaders).length,
        resourceTimingEntries: resources.length,
        scripts: scripts.length,
        links: links.length,
        stylesheets: stylesheets.length,
        fonts: fonts.length,
        media: media.length,
        forms: forms.length,
        iframes: iframes.length,
        meta: meta.length,
        globals: new Set(globals).size,
        domElements: domStats.elements || 0,
        cookieNames: cookieNames.length,
        storageKeys: storageKeys.length,
        serviceWorkers: serviceWorkers.length
      },
      categories,
      hostCounts: hostCounts.slice(0, 80),
      thirdPartyHosts: thirdPartyHosts.slice(0, 80),
      trackerHosts: trackerHosts.slice(0, 40),
      requestTypes,
      resourceTypes,
      protocols,
      domStats,
      statusGroups,
      security,
      mainDocument: {
        url: main.url || snapshot?.tab?.url || "",
        statusCode: main.statusCode || null,
        ip: main.ip || "",
        fromCache: Boolean(main.fromCache),
        responseHeaders: asArray(main.responseHeaders)
      },
      endpoints,
      pwa: {
        manifestLinks,
        serviceWorkers
      },
      cookieNames: cookieNames.slice(0, 120),
      storageKeys: storageKeys.slice(0, 160),
      errors: errorRequests,
      signalCounts: Object.fromEntries(Object.entries(ctx.signals).map(([key, value]) => [key, value.length]))
    };
  }

  function sanitizeSnapshotForExport(snapshot, analysis) {
    return {
      exportedAt: new Date().toISOString(),
      snapshot,
      analysis
    };
  }

  function analyze(snapshot) {
    const safeSnapshot = snapshot || {};
    const ctx = buildContext(safeSnapshot);
    const technologies = analyzeTechnologies(ctx);
    const insights = buildInsights(safeSnapshot, ctx, technologies);

    return {
      version: signatureSource.version || "0.1.0",
      generatedAt: new Date().toISOString(),
      technologies,
      insights,
      categories: insights.categories,
      signatureCount: asArray(signatureSource.signatures).length
    };
  }

  globalThis.WebalyzerAnalyzer = {
    analyze,
    buildContext,
    sanitizeSnapshotForExport
  };
})();
