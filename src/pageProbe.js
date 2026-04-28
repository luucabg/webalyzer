(function () {
  "use strict";

  if (globalThis.__WEBALYZER_PAGE_PROBE_DONE__ && Date.now() - globalThis.__WEBALYZER_PAGE_PROBE_DONE__ < 1500) {
    return;
  }
  globalThis.__WEBALYZER_PAGE_PROBE_DONE__ = Date.now();

  function truncate(value, max) {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    return text.length <= max ? text : `${text.slice(0, max - 1)}...`;
  }

  function safeUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl, location.href);
      const keys = [...new Set([...parsed.searchParams.keys()])].slice(0, 12);
      return `${parsed.protocol}//${parsed.host}${parsed.pathname}${keys.length ? `?{${keys.join(",")}}` : ""}`;
    } catch (_error) {
      return truncate(rawUrl, 320);
    }
  }

  function hasPath(path) {
    try {
      let cursor = globalThis;
      for (const part of path.split(".")) {
        if (!(part in Object(cursor))) return false;
        cursor = cursor[part];
      }
      return true;
    } catch (_error) {
      return false;
    }
  }

  function valueAt(path) {
    try {
      let cursor = globalThis;
      for (const part of path.split(".")) cursor = cursor?.[part];
      return cursor;
    } catch (_error) {
      return undefined;
    }
  }

  function parseJsonScript(id) {
    try {
      const node = document.getElementById(id);
      if (!node?.textContent) return null;
      return JSON.parse(node.textContent);
    } catch (_error) {
      return null;
    }
  }

  const knownGlobals = [
    "React",
    "ReactDOM",
    "ReactRouter",
    "__REACT_DEVTOOLS_GLOBAL_HOOK__",
    "Vue",
    "__VUE__",
    "__VUE_DEVTOOLS_GLOBAL_HOOK__",
    "angular",
    "ng",
    "Svelte",
    "preact",
    "Alpine",
    "jQuery",
    "$",
    "_",
    "axios",
    "gsap",
    "ScrollTrigger",
    "Lenis",
    "Motion",
    "motion",
    "framerMotion",
    "THREE",
    "d3",
    "Chart",
    "bootstrap",
    "Shopify",
    "ShopifyAnalytics",
    "wp",
    "wpApiSettings",
    "_wpemojiSettings",
    "Drupal",
    "drupalSettings",
    "Joomla",
    "Wix",
    "Webflow",
    "Squarespace",
    "Static",
    "__NEXT_DATA__",
    "next",
    "webpackChunk_N_E",
    "__NUXT__",
    "__NUXT_DATA__",
    "__NUXT_JSONP__",
    "__remixContext",
    "__remixManifest",
    "__remixRouteModules",
    "Astro",
    "qwik",
    "dataLayer",
    "gtag",
    "ga",
    "GoogleAnalyticsObject",
    "analytics",
    "_paq",
    "plausible",
    "posthog",
    "mixpanel",
    "amplitude",
    "hj",
    "_hjSettings",
    "clarity",
    "FS",
    "heap",
    "fbq",
    "_fbq",
    "ttq",
    "_linkedin_data_partner_ids",
    "OneTrust",
    "Optanon",
    "OnetrustActiveGroups",
    "Cookiebot",
    "CookieConsent",
    "Didomi",
    "Sentry",
    "__SENTRY__",
    "DD_RUM",
    "DD_LOGS",
    "newrelic",
    "NREUM",
    "LogRocket",
    "Stripe",
    "paypal",
    "AdyenCheckout",
    "Intercom",
    "intercomSettings",
    "zE",
    "$zopim",
    "HubSpotConversations",
    "hbspt",
    "_hsq",
    "$crisp",
    "CRISP_WEBSITE_ID",
    "YT",
    "YTConfig",
    "Vimeo",
    "Wistia",
    "_wq",
    "mux",
    "google",
    "google.maps",
    "mapboxgl",
    "Typekit",
    "FontAwesome",
    "lucide",
    "lucideReact",
    "algoliasearch",
    "instantsearch",
    "optimizely",
    "_vwo",
    "VWO",
    "LDClient",
    "firebase",
    "supabase",
    "createClient",
    "Apollo",
    "__APOLLO_CLIENT__",
    "Relay",
    "workbox",
    "__WB_MANIFEST__"
  ];

  const detectedGlobals = knownGlobals.filter(hasPath);
  const globalNames = [];
  try {
    for (const key of Object.getOwnPropertyNames(globalThis)) {
      if (/^(webpackJsonp|webpackChunk|parcelRequire|__NEXT|__NUXT|__remix|__astro|__svelte|__qwik|Shopify|Wix|Webflow|dataLayer|gtag|fbq|hj|clarity|Sentry|DD_|NREUM|Intercom|Stripe|paypal|google|mapbox|algolia|optimizely|_vwo|OneTrust|Cookiebot|Didomi)/i.test(key)) {
        globalNames.push(key);
      }
    }
  } catch (_error) {
    // Ignore.
  }

  const frameworkMarkers = [];
  if (document.getElementById("__next") || document.getElementById("__NEXT_DATA__")) frameworkMarkers.push("__NEXT_DATA__");
  if (document.getElementById("__nuxt") || document.querySelector("[data-nuxt],#__NUXT_DATA__")) frameworkMarkers.push("__NUXT__");
  if (document.querySelector("astro-island,[data-astro-cid]")) frameworkMarkers.push("astro-island");
  if (document.querySelector("[ng-version],[_nghost-],[_ngcontent-]")) frameworkMarkers.push("ng-version");
  if (document.querySelector("[data-svelte],[data-sveltekit-hydrate]")) frameworkMarkers.push("data-svelte");
  if (document.querySelector("[q\\:container],[q\\:base],[q\\:version]")) frameworkMarkers.push("q:container");
  if (document.querySelector("[data-reactroot]")) frameworkMarkers.push("data-reactroot");

  const safeDetails = [];
  const versionPaths = [
    ["React version", "React.version"],
    ["ReactDOM version", "ReactDOM.version"],
    ["Vue version", "Vue.version"],
    ["jQuery version", "jQuery.fn.jquery"],
    ["Alpine version", "Alpine.version"],
    ["GSAP version", "gsap.version"],
    ["Lenis version", "Lenis.version"],
    ["Three.js revision", "THREE.REVISION"],
    ["D3 version", "d3.version"],
    ["Chart.js version", "Chart.version"],
    ["Mapbox version", "mapboxgl.version"],
    ["Sentry version", "Sentry.SDK_VERSION"],
    ["Bootstrap version", "bootstrap.Tooltip.VERSION"]
  ];

  for (const [name, path] of versionPaths) {
    const value = valueAt(path);
    if (typeof value === "string" || typeof value === "number") {
      safeDetails.push({ name, value: truncate(value, 80) });
    }
  }

  const nextData = parseJsonScript("__NEXT_DATA__");
  if (nextData) {
    if (nextData.buildId) safeDetails.push({ name: "Next.js buildId", value: truncate(nextData.buildId, 80) });
    if (nextData.page) safeDetails.push({ name: "Next.js page", value: truncate(nextData.page, 120) });
    if (nextData.runtimeConfig) safeDetails.push({ name: "Next.js runtimeConfig keys", value: Object.keys(nextData.runtimeConfig).slice(0, 40).join(",") });
    if (nextData.assetPrefix) safeDetails.push({ name: "Next.js assetPrefix", value: safeUrl(nextData.assetPrefix) });
  }

  const nuxtData = valueAt("__NUXT__") || parseJsonScript("__NUXT_DATA__");
  if (nuxtData && typeof nuxtData === "object") {
    safeDetails.push({ name: "Nuxt keys", value: Object.keys(nuxtData).slice(0, 40).join(",") });
  }

  const shopify = valueAt("Shopify");
  if (shopify && typeof shopify === "object") {
    const safeKeys = ["shop", "locale", "currency", "country", "theme"];
    for (const key of safeKeys) {
      if (shopify[key] !== undefined) safeDetails.push({ name: `Shopify ${key}`, value: truncate(JSON.stringify(shopify[key]), 140) });
    }
  }

  const payload = {
    url: safeUrl(location.href),
    top: window.top === window.self,
    detectedGlobals: [...new Set(detectedGlobals)].slice(0, 220),
    globalNames: [...new Set(globalNames)].slice(0, 220),
    frameworkMarkers: [...new Set(frameworkMarkers)].slice(0, 80),
    safeDetails: safeDetails.slice(0, 100),
    probedAt: new Date().toISOString()
  };

  try {
    window.postMessage({ source: "webalyzer-page-probe", payload }, "*");
  } catch (_error) {
    // Ignore.
  }
})();
