(function () {
  "use strict";

  if (globalThis.__WEBALYZER_CONTENT_ACTIVE__) {
    try {
      globalThis.__WEBALYZER_RUN_SCAN__?.();
    } catch (_error) {
      // Ignore duplicate injection scan failure.
    }
    return;
  }

  globalThis.__WEBALYZER_CONTENT_ACTIVE__ = true;

  const MAX_ITEMS = 420;
  const MAX_TOKEN_ITEMS = 900;

  function truncate(value, max = 220) {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    if (text.length <= max) return text;
    return `${text.slice(0, max - 1)}...`;
  }

  function safeUrl(rawUrl) {
    if (!rawUrl) return "";
    try {
      const parsed = new URL(rawUrl, location.href);
      const keys = [...new Set([...parsed.searchParams.keys()])].slice(0, 16);
      const query = keys.length ? `?{${keys.join(",")}}` : "";
      return `${parsed.protocol}//${parsed.host}${parsed.pathname}${query}`;
    } catch (_error) {
      return truncate(rawUrl, 420);
    }
  }

  function unique(values, limit = MAX_ITEMS) {
    return [...new Set(values.filter(Boolean).map((item) => truncate(item)))].slice(0, limit);
  }

  function attr(element, name) {
    return element.getAttribute(name) || "";
  }

  function collectMeta() {
    return [...document.querySelectorAll("meta")]
      .slice(0, MAX_ITEMS)
      .map((node) => ({
        name: truncate(attr(node, "name") || attr(node, "itemprop")),
        property: truncate(attr(node, "property")),
        httpEquiv: truncate(attr(node, "http-equiv")),
        content: truncate(attr(node, "content"), 360)
      }))
      .filter((item) => item.name || item.property || item.httpEquiv || item.content);
  }

  function collectScripts() {
    return [...document.scripts]
      .slice(0, MAX_ITEMS)
      .map((node) => ({
        src: safeUrl(node.src),
        type: truncate(node.type || "text/javascript"),
        id: truncate(node.id),
        async: Boolean(node.async),
        defer: Boolean(node.defer),
        module: node.type === "module",
        fetchPriority: truncate(attr(node, "fetchpriority") || node.fetchPriority || ""),
        integrity: Boolean(node.integrity),
        crossOrigin: truncate(node.crossOrigin)
      }));
  }

  function collectLinks() {
    return [...document.querySelectorAll("link[href]")]
      .slice(0, MAX_ITEMS)
      .map((node) => ({
        rel: truncate(attr(node, "rel")),
        href: safeUrl(attr(node, "href")),
        as: truncate(attr(node, "as")),
        type: truncate(attr(node, "type")),
        fetchPriority: truncate(attr(node, "fetchpriority") || node.fetchPriority || ""),
        integrity: Boolean(attr(node, "integrity")),
        crossOrigin: truncate(attr(node, "crossorigin"))
      }));
  }

  function collectStylesheets() {
    const sheets = [];
    try {
      for (const sheet of [...document.styleSheets].slice(0, MAX_ITEMS)) {
        const owner = sheet.ownerNode;
        let ruleCount = null;
        try {
          ruleCount = sheet.cssRules ? sheet.cssRules.length : null;
        } catch (_error) {
          ruleCount = "blocked";
        }
        sheets.push({
          href: safeUrl(sheet.href || owner?.href || ""),
          title: truncate(sheet.title || owner?.title || ""),
          media: truncate(sheet.media?.mediaText || owner?.media || ""),
          disabled: Boolean(sheet.disabled),
          ruleCount
        });
      }
    } catch (_error) {
      // Ignore.
    }
    return sheets;
  }

  function collectFonts() {
    try {
      if (!document.fonts) return [];
      return [...document.fonts].slice(0, 160).map((font) => ({
        family: truncate(font.family),
        style: truncate(font.style),
        weight: truncate(font.weight),
        stretch: truncate(font.stretch),
        status: truncate(font.status),
        loaded: font.status === "loaded"
      }));
    } catch (_error) {
      return [];
    }
  }

  function collectIframes() {
    return [...document.querySelectorAll("iframe[src], frame[src]")]
      .slice(0, 160)
      .map((node) => ({
        src: safeUrl(attr(node, "src")),
        name: truncate(attr(node, "name") || node.id),
        sandbox: truncate(attr(node, "sandbox")),
        allow: truncate(attr(node, "allow"), 300)
      }));
  }

  function collectForms() {
    return [...document.querySelectorAll("form")]
      .slice(0, 120)
      .map((node) => ({
        action: safeUrl(attr(node, "action") || location.href),
        method: truncate(attr(node, "method") || "get"),
        id: truncate(node.id),
        name: truncate(attr(node, "name")),
        autocomplete: truncate(attr(node, "autocomplete")),
        inputTypes: unique([...node.querySelectorAll("input, textarea, select, button")].map((input) => input.type || input.localName), 40)
      }));
  }

  function collectMedia() {
    const media = [];
    for (const node of [...document.querySelectorAll("img, picture source, video, audio, source, embed, object")].slice(0, MAX_ITEMS)) {
      const url = node.currentSrc || attr(node, "src") || attr(node, "data-src") || attr(node, "srcset") || attr(node, "data");
      media.push({
        tag: truncate(node.localName),
        url: safeUrl(String(url || "").split(/\s+/)[0]),
        type: truncate(attr(node, "type")),
        loading: truncate(attr(node, "loading")),
        fetchPriority: truncate(attr(node, "fetchpriority") || node.fetchPriority || ""),
        width: Number(node.naturalWidth || node.videoWidth || node.width || 0),
        height: Number(node.naturalHeight || node.videoHeight || node.height || 0),
        alt: truncate(attr(node, "alt"), 140)
      });
    }
    return media.filter((item) => item.url || item.type || item.alt);
  }

  function collectDomTokens() {
    const tokens = [];
    const dataAttributes = [];
    const customElements = [];
    const rootAttributes = [];
    const elements = [...document.querySelectorAll("*")].slice(0, 2600);

    for (const element of elements) {
      const tagName = element.localName || "";
      if (tagName.includes("-")) customElements.push(tagName);
      if (element.id) tokens.push(element.id);
      if (element.classList?.length) {
        for (const className of element.classList) tokens.push(className);
      }
      for (const attribute of [...element.attributes].slice(0, 24)) {
        if (attribute.name.startsWith("data-") || attribute.name.startsWith("ng-") || attribute.name.startsWith("x-") || attribute.name.includes(":")) {
          dataAttributes.push(`${attribute.name}${attribute.value ? `=${truncate(attribute.value, 80)}` : ""}`);
        }
      }
    }

    const root = document.documentElement;
    if (root) {
      for (const attribute of [...root.attributes]) {
        rootAttributes.push(`${attribute.name}${attribute.value ? `=${truncate(attribute.value, 120)}` : ""}`);
      }
    }

    return {
      domTokens: unique(tokens, MAX_TOKEN_ITEMS),
      dataAttributes: unique(dataAttributes, 420),
      customElements: unique(customElements, 220),
      rootAttributes: unique(rootAttributes, 120),
      domStats: {
        elements: elements.length,
        scripts: document.scripts.length,
        stylesheets: document.styleSheets.length,
        links: document.links.length,
        images: document.images.length,
        forms: document.forms.length,
        iframes: document.querySelectorAll("iframe, frame").length,
        customElements: unique(customElements, 1000).length
      }
    };
  }

  function collectCookies() {
    try {
      return unique(document.cookie.split(";").map((part) => part.trim().split("=")[0]), 160);
    } catch (_error) {
      return [];
    }
  }

  function collectStorage(storage) {
    try {
      const keys = [];
      for (let index = 0; index < storage.length; index += 1) {
        keys.push(storage.key(index));
      }
      return unique(keys, 240);
    } catch (_error) {
      return [];
    }
  }

  function collectNamedStorage(name) {
    try {
      return collectStorage(window[name]);
    } catch (_error) {
      return [];
    }
  }

  async function collectIndexedDbNames() {
    try {
      if (!indexedDB.databases) return [];
      const databases = await indexedDB.databases();
      return unique(databases.map((database) => database.name), 80);
    } catch (_error) {
      return [];
    }
  }

  async function collectServiceWorkers() {
    try {
      if (!navigator.serviceWorker?.getRegistrations) return [];
      const registrations = await navigator.serviceWorker.getRegistrations();
      return registrations.slice(0, 60).map((registration) => ({
        scope: safeUrl(registration.scope),
        scriptURL: safeUrl(registration.active?.scriptURL || registration.installing?.scriptURL || registration.waiting?.scriptURL || ""),
        state: registration.active?.state || registration.installing?.state || registration.waiting?.state || ""
      }));
    } catch (_error) {
      return [];
    }
  }

  function collectResources() {
    try {
      return performance.getEntriesByType("resource")
        .slice(-MAX_ITEMS)
        .map((entry) => ({
          url: safeUrl(entry.name),
          initiatorType: truncate(entry.initiatorType),
          nextHopProtocol: truncate(entry.nextHopProtocol),
          transferSize: Number(entry.transferSize || 0),
          encodedBodySize: Number(entry.encodedBodySize || 0),
          decodedBodySize: Number(entry.decodedBodySize || 0),
          duration: Math.round(Number(entry.duration || 0))
        }));
    } catch (_error) {
      return [];
    }
  }

  function collectComments() {
    const comments = [];
    try {
      const root = document.documentElement || document;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
      while (comments.length < 120) {
        const node = walker.nextNode();
        if (!node) break;
        const text = truncate(node.nodeValue || "", 180);
        if (/wordpress|wp-|next|nuxt|shopify|webflow|squarespace|wix|drupal|joomla|gatsby|react|vue|angular|svelte|astro|generated/i.test(text)) {
          comments.push(text);
        }
      }
    } catch (_error) {
      // Ignore.
    }
    return unique(comments, 120);
  }

  function collectInlineScriptSignals() {
    const signals = [];
    const markers = [
      ["__NEXT_DATA__", /__NEXT_DATA__/i],
      ["__NUXT__", /__NUXT__/i],
      ["Shopify", /Shopify|ShopifyAnalytics/i],
      ["dataLayer", /dataLayer|gtag\(/i],
      ["GTM", /GTM-[A-Z0-9]+|googletagmanager/i],
      ["React hydration", /hydrateRoot|ReactDOM\.hydrate/i],
      ["Vue hydration", /createSSRApp|data-server-rendered/i],
      ["React Router", /react-router|createBrowserRouter|RouterProvider/i],
      ["Lenis", /new Lenis|lenis\.raf|data-lenis|@studio-freight\/lenis/i],
      ["Framer Motion", /framer-motion|AnimatePresence|motion\./i],
      ["Lucide", /lucide-react|createLucideIcon|data-lucide/i],
      ["Supabase", /supabase\.co|@supabase\/supabase-js|createClient\([^)]*supabase/i],
      ["Radix UI", /@radix-ui|data-radix|radix-ui/i],
      ["shadcn/ui", /shadcn\/ui|class-variance-authority|tailwind-merge|data-slot|cva\(/i],
      ["Tailwind CSS", /tailwindcss|tailwind-merge|twMerge|text-muted-foreground|bg-background/i],
      ["Priority Hints", /fetchPriority|fetchpriority/i],
      ["Sentry", /Sentry\.init|sentry\.io/i],
      ["Stripe", /js\.stripe\.com|Stripe\(/i],
      ["Apollo", /ApolloClient|__APOLLO_STATE__/i],
      ["GraphQL", /graphql/i],
      ["Workbox", /__WB_MANIFEST|workbox/i]
    ];

    for (const script of [...document.scripts].slice(0, 320)) {
      if (script.src) continue;
      const text = script.textContent || "";
      if (!text) continue;
      for (const [name, pattern] of markers) {
        if (pattern.test(text)) signals.push(name);
      }
      if (signals.length > 160) break;
    }
    return unique(signals, 160);
  }

  async function fetchTextWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        cache: "force-cache",
        credentials: "omit",
        redirect: "follow",
        signal: controller.signal
      });
      const type = response.headers.get("content-type") || "";
      if (!response.ok || !/javascript|ecmascript|text\/plain|application\/octet-stream/i.test(type)) return "";
      return await response.text();
    } catch (_error) {
      return "";
    } finally {
      clearTimeout(timeout);
    }
  }

  async function collectBundleSignals(scripts) {
    const candidates = scripts
      .map((script) => script.src)
      .filter(Boolean)
      .filter((url) => {
        try {
          const parsed = new URL(url);
          return parsed.origin === location.origin && (/\.m?js($|\?)/i.test(parsed.pathname) || parsed.pathname.includes("/_next/static/"));
        } catch (_error) {
          return false;
        }
      })
      .slice(0, 32);

    const markers = [
      ["React", /react-dom|jsx-runtime|minified React error|ReactCurrentDispatcher/i],
      ["Next.js", /next\/dist|__NEXT_DATA__|self\.__next_f|webpackChunk_N_E|next-router/i],
      ["Supabase", /supabase\.co|supabase\.in|@supabase\/supabase-js|supabase-js|createClient\([^)]*supabase/i],
      ["Radix UI", /@radix-ui|radix-ui|data-radix|radix-ui\/react/i],
      ["shadcn/ui", /shadcn\/ui|class-variance-authority|tailwind-merge|data-slot|cva\(/i],
      ["Tailwind CSS", /tailwindcss|tailwind-merge|twMerge|bg-background|text-muted-foreground|ring-offset-background|focus-visible:ring/i],
      ["Lucide", /lucide-react|createLucideIcon|data-lucide/i],
      ["Priority Hints", /fetchPriority|fetchpriority/i],
      ["Vercel Analytics", /vercel-insights|_vercel\/insights|@vercel\/analytics|speed-insights/i],
      ["PostHog", /posthog-js|posthog\.capture|posthog\.init/i],
      ["Sentry", /@sentry|Sentry\.init|sentry\.io/i],
      ["Framer Motion", /framer-motion|motion-dom|motion-utils|AnimatePresence|MotionConfig|LazyMotion|useMotionValue|motionValue|isValidMotionProp|domAnimation|domMax|layoutId|ProjectionNode|visualElement|data-framer-appear-id|framerAppearId/i],
      ["React Hook Form", /react-hook-form|useFormContext|Controller\.displayName/i],
      ["Zod", /zodError|ZodObject|invalid_type/i],
      ["TanStack Query", /@tanstack\/react-query|QueryClient|useQueryClient/i],
      ["Zustand", /zustand\/|createStoreImpl|useStoreWithEqualityFn/i],
      ["Embla Carousel", /embla-carousel|useEmblaCarousel|EmblaCarousel/i],
      ["Swiper", /swiper\/|SwiperSlide|swiper-wrapper/i],
      ["Sonner", /sonner|toast\.custom|Toaster/i],
      ["Stripe", /js\.stripe\.com|Stripe\(/i]
    ];

    const signals = [];
    let totalRead = 0;
    function bundleVersion(name, text) {
      const patterns = {
        "React": /(?:react|react-dom)[@/"'=:\s-]+v?(\d+\.\d+\.\d+(?:[-+._a-z0-9]*)?)/i,
        "Next.js": /(?:next|Next\.js)[@/"'=:\s-]+v?(\d+\.\d+\.\d+(?:[-+._a-z0-9]*)?)/i,
        "Supabase": /(?:supabase-js|@supabase\/supabase-js)[@/"'=:\s-]+v?(\d+\.\d+\.\d+(?:[-+._a-z0-9]*)?)/i,
        "Radix UI": /(?:radix-ui|@radix-ui)[@/"'=:\s-]+v?(\d+\.\d+\.\d+(?:[-+._a-z0-9]*)?)/i,
        "Tailwind CSS": /(?:tailwindcss|tailwind-merge)[@/"'=:\s-]+v?(\d+\.\d+\.\d+(?:[-+._a-z0-9]*)?)/i,
        "Lucide": /(?:lucide-react|lucide)[@/"'=:\s-]+v?(\d+\.\d+\.\d+(?:[-+._a-z0-9]*)?)/i
      };
      const match = text.match(patterns[name] || /$a/);
      const version = truncate(match?.[1] || "", 80);
      const major = Number(version.split(".")[0]);
      if (name === "React" && major < 15) return "";
      if (name === "Next.js" && major < 9) return "";
      if (name === "Supabase" && major < 1) return "";
      if (name === "Framer Motion" && major < 1) return "";
      return version;
    }

    function sourceMapUrl(scriptUrl, text) {
      const match = text.match(/\/\/# sourceMappingURL=([^\s]+)/);
      if (!match?.[1]) return "";
      try {
        const parsed = new URL(match[1], scriptUrl);
        return parsed.origin === location.origin ? parsed.href : "";
      } catch (_error) {
        return "";
      }
    }

    function scanText(url, text, sourceType) {
      const sample = text.slice(0, 1400000);
      totalRead += sample.length;
      for (const [name, pattern] of markers) {
        if (!pattern.test(sample)) continue;
        signals.push({
          name,
          version: bundleVersion(name, sample),
          marker: pattern.source.slice(0, 90),
          url: safeUrl(url),
          sourceType
        });
      }
    }

    for (const url of candidates) {
      if (totalRead > 5200000 || signals.length > 180) break;
      const text = await fetchTextWithTimeout(url, 1400);
      if (!text) continue;
      scanText(url, text, "script");
      const mapUrl = sourceMapUrl(url, text) || `${url}.map`;
      try {
        const parsedMap = new URL(mapUrl);
        if (parsedMap.origin === location.origin && totalRead < 5200000) {
          const mapText = await fetchTextWithTimeout(parsedMap.href, 900);
          if (mapText) scanText(parsedMap.href, mapText, "sourcemap");
        }
      } catch (_error) {
        // Ignore invalid sourcemap URL.
      }
    }
    return signals;
  }

  function doctype() {
    const type = document.doctype;
    if (!type) return "";
    return truncate(`${type.name}${type.publicId ? ` ${type.publicId}` : ""}${type.systemId ? ` ${type.systemId}` : ""}`);
  }

  async function scan() {
    const dom = collectDomTokens();
    const scripts = collectScripts();
    const links = collectLinks();
    const media = collectMedia();
    const bundleSignals = await collectBundleSignals(scripts);
    const payload = {
      url: safeUrl(location.href),
      origin: safeUrl(location.origin),
      title: truncate(document.title, 220),
      top: window.top === window.self,
      readyState: document.readyState,
      contentType: document.contentType || "",
      characterSet: document.characterSet || "",
      lang: document.documentElement?.lang || "",
      doctype: doctype(),
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio || 1,
        colorScheme: window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light"
      },
      meta: collectMeta(),
      scripts,
      links,
      stylesheets: collectStylesheets(),
      fonts: collectFonts(),
      iframes: collectIframes(),
      forms: collectForms(),
      media,
      resources: collectResources(),
      bundleSignals,
      cookies: collectCookies(),
      localStorageKeys: collectNamedStorage("localStorage"),
      sessionStorageKeys: collectNamedStorage("sessionStorage"),
      indexedDbNames: await collectIndexedDbNames(),
      serviceWorkers: await collectServiceWorkers(),
      comments: collectComments(),
      inlineScriptSignals: collectInlineScriptSignals(),
      ...dom,
      scannedAt: new Date().toISOString()
    };

    try {
      chrome.runtime.sendMessage({ type: "webalyzer:contentScan", payload });
    } catch (_error) {
      // Extension context may be gone during navigation.
    }
    return payload;
  }

  function injectPageProbe() {
    try {
      const script = document.createElement("script");
      script.src = chrome.runtime.getURL("src/pageProbe.js");
      script.async = false;
      script.dataset.webalyzerProbe = "1";
      (document.documentElement || document.head || document.body).appendChild(script);
      script.remove();
    } catch (_error) {
      // Background MAIN-world injection is preferred and covers strict CSP cases.
    }
  }

  function debounce(fn, delay) {
    let timer = 0;
    return function debounced() {
      clearTimeout(timer);
      timer = setTimeout(fn, delay);
    };
  }

  const delayedScan = debounce(() => scan().catch(() => {}), 1200);

  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.source !== "webalyzer-page-probe") return;
    try {
      chrome.runtime.sendMessage({
        type: "webalyzer:pageProbe",
        payload: data.payload
      });
    } catch (_error) {
      // Ignore during navigation.
    }
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "webalyzer:scanNow") return false;
    scan()
      .then((payload) => sendResponse({ ok: true, payload }))
      .catch((error) => sendResponse({ ok: false, error: error?.message || String(error) }));
    injectPageProbe();
    return true;
  });

  globalThis.__WEBALYZER_RUN_SCAN__ = () => {
    scan().catch(() => {});
    injectPageProbe();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      scan().catch(() => {});
      injectPageProbe();
    }, { once: true });
  } else {
    scan().catch(() => {});
    injectPageProbe();
  }

  window.addEventListener("load", delayedScan, { once: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) delayedScan();
  });

  try {
    const observer = new MutationObserver(delayedScan);
    observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "id", "src", "href", "data-reactroot", "ng-version"] });
    setTimeout(() => observer.disconnect(), 30000);
  } catch (_error) {
    // Ignore.
  }
})();
