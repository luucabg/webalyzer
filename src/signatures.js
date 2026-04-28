(function () {
  "use strict";

  const categories = [
    "CMS",
    "Ecommerce",
    "Framework",
    "Meta framework",
    "Web framework",
    "Static site generator",
    "Routing",
    "JavaScript library",
    "UI framework",
    "Development tool",
    "Analytics",
    "Tag manager",
    "Advertising",
    "Consent",
    "CDN",
    "Hosting",
    "PaaS",
    "Web server",
    "Runtime",
    "Programming language",
    "Database",
    "Security",
    "PWA",
    "API",
    "Auth",
    "Payment",
    "Chat",
    "Video",
    "Maps",
    "Fonts",
    "Search",
    "A/B testing",
    "Monitoring",
    "Performance",
    "Assets",
    "Miscellaneous"
  ];

  const signatures = [
    {
      name: "WordPress",
      category: "CMS",
      website: "https://wordpress.org",
      description: "CMS and publishing platform.",
      rules: [
        { type: "url", pattern: "/wp-content/|/wp-includes/", score: 45, label: "WordPress asset path" },
        { type: "meta", pattern: "generator:.*wordpress", score: 85, label: "generator meta" },
        { type: "cookie", pattern: "^wordpress_|^wp-settings-|^wp-postpass", score: 55, label: "WordPress cookie" },
        { type: "global", pattern: "^wp$|^wpApiSettings$|^_wpemojiSettings$", score: 50, label: "WordPress global" },
        { type: "dom", pattern: "\\bwp-(admin|content|block|embed|json|emoji)\\b", score: 28, label: "WordPress DOM token" },
        { type: "header", name: "link", pattern: "/wp-json/|api\\.w\\.org", score: 55, label: "WP REST API link header" }
      ]
    },
    {
      name: "WooCommerce",
      category: "Ecommerce",
      website: "https://woocommerce.com",
      description: "WordPress ecommerce plugin.",
      rules: [
        { type: "url", pattern: "woocommerce|/wc-|/plugins/woocommerce/", score: 55, label: "WooCommerce asset" },
        { type: "cookie", pattern: "^woocommerce_|^wp_woocommerce_", score: 85, label: "WooCommerce cookie" },
        { type: "dom", pattern: "\\bwoocommerce\\b|\\bwc-block\\b|\\badd_to_cart\\b", score: 45, label: "WooCommerce DOM token" },
        { type: "global", pattern: "^wc_|^woocommerce_", score: 35, label: "WooCommerce global" }
      ]
    },
    {
      name: "Shopify",
      category: "Ecommerce",
      website: "https://www.shopify.com",
      description: "Hosted ecommerce platform.",
      rules: [
        { type: "url", pattern: "cdn\\.shopify\\.com|myshopify\\.com|shopifycdn\\.net", score: 75, label: "Shopify asset host" },
        { type: "global", pattern: "^Shopify$|^ShopifyAnalytics$", score: 75, label: "Shopify global" },
        { type: "cookie", pattern: "^_shopify_|^_shopify|^cart_sig$|^secure_customer_sig$", score: 65, label: "Shopify cookie" },
        { type: "meta", pattern: "shopify|myshopify", score: 45, label: "Shopify meta" },
        { type: "dom", pattern: "shopify-section|shopify-payment-button", score: 55, label: "Shopify DOM token" }
      ]
    },
    {
      name: "Adobe Commerce / Magento",
      category: "Ecommerce",
      website: "https://business.adobe.com/products/magento/magento-commerce.html",
      description: "Adobe Commerce and Magento storefront.",
      rules: [
        { type: "url", pattern: "/static/(version\\d+/)?frontend/|/mage/|Magento_", score: 50, label: "Magento asset path" },
        { type: "cookie", pattern: "^mage-|^frontend$|^form_key$", score: 55, label: "Magento cookie" },
        { type: "header", name: "x-magento-cache-debug", pattern: ".+", score: 90, label: "Magento header" },
        { type: "dom", pattern: "\\bpage-layout-|\\bdata-mage-init\\b|\\bmage-", score: 45, label: "Magento DOM token" },
        { type: "global", pattern: "^requirejs$|^mage$", score: 25, label: "Magento RequireJS marker" }
      ]
    },
    {
      name: "Drupal",
      category: "CMS",
      website: "https://www.drupal.org",
      description: "CMS and digital experience platform.",
      rules: [
        { type: "global", pattern: "^drupalSettings$|^Drupal$", score: 85, label: "Drupal global" },
        { type: "url", pattern: "/sites/default/files/|/core/misc/drupal|/core/assets/vendor/", score: 55, label: "Drupal asset path" },
        { type: "meta", pattern: "generator:.*drupal", score: 85, label: "generator meta" },
        { type: "dom", pattern: "\\bdrupal-|\\bjs-drupal", score: 42, label: "Drupal DOM token" },
        { type: "header", name: "x-drupal-cache", pattern: ".+", score: 90, label: "Drupal cache header" }
      ]
    },
    {
      name: "Joomla",
      category: "CMS",
      website: "https://www.joomla.org",
      description: "CMS platform.",
      rules: [
        { type: "meta", pattern: "generator:.*joomla", score: 85, label: "generator meta" },
        { type: "url", pattern: "/media/system/js/|/templates/.*joomla|/components/com_", score: 50, label: "Joomla asset path" },
        { type: "cookie", pattern: "^[a-f0-9]{32}$", score: 25, label: "Joomla-style session cookie" },
        { type: "dom", pattern: "\\bjoomla\\b|\\bcom-content\\b", score: 30, label: "Joomla DOM token" }
      ]
    },
    {
      name: "Wix",
      category: "CMS",
      website: "https://www.wix.com",
      description: "Hosted site builder.",
      rules: [
        { type: "url", pattern: "wixstatic\\.com|static\\.parastorage\\.com|wix-code-sdk", score: 80, label: "Wix asset host" },
        { type: "global", pattern: "^wixBiSession$|^Wix$|^wixPerformanceMeasurements$", score: 70, label: "Wix global" },
        { type: "dom", pattern: "\\bwix-|\\bSITE_CONTAINER\\b|\\bcomp-", score: 35, label: "Wix DOM token" }
      ]
    },
    {
      name: "Squarespace",
      category: "CMS",
      website: "https://www.squarespace.com",
      description: "Hosted site builder.",
      rules: [
        { type: "url", pattern: "static1\\.squarespace\\.com|squarespace\\.com/universal/scripts", score: 80, label: "Squarespace asset host" },
        { type: "global", pattern: "^Static$|^Squarespace$", score: 55, label: "Squarespace global" },
        { type: "dom", pattern: "sqs-|squarespace-", score: 45, label: "Squarespace DOM token" },
        { type: "meta", pattern: "squarespace", score: 45, label: "Squarespace meta" }
      ]
    },
    {
      name: "Webflow",
      category: "CMS",
      website: "https://webflow.com",
      description: "Visual site builder and hosting platform.",
      rules: [
        { type: "url", pattern: "webflow\\.js|assets\\.website-files\\.com|uploads-ssl\\.webflow\\.com", score: 80, label: "Webflow asset" },
        { type: "dom", pattern: "data-wf-|\\bw-webflow-badge\\b|\\bw-nav\\b", score: 65, label: "Webflow DOM token" },
        { type: "global", pattern: "^Webflow$", score: 70, label: "Webflow global" }
      ]
    },
    {
      name: "Framer",
      category: "CMS",
      website: "https://www.framer.com",
      description: "Visual website builder. Requires Framer hosting or site-builder markers, not just Framer Motion.",
      rules: [
        { type: "url", pattern: "framerusercontent\\.com|framer\\.com/m/|framer\\.website", score: 88, label: "Framer asset host" },
        { type: "dom", pattern: "data-framer-name=|data-framer-component-type=|data-framer-page-optimized-at=|data-framer-generated=|data-framer-cursor=", score: 82, label: "Framer site-builder DOM marker" },
        { type: "meta", pattern: "generator:.*framer|framer-site|framer\\.com", score: 70, label: "Framer meta" }
      ]
    },
    {
      name: "Ghost",
      category: "CMS",
      website: "https://ghost.org",
      description: "Publishing platform.",
      rules: [
        { type: "meta", pattern: "generator:.*ghost", score: 85, label: "generator meta" },
        { type: "url", pattern: "/ghost/api/|/public/cards\\.min\\.js|ghost\\.org", score: 55, label: "Ghost asset or API" },
        { type: "dom", pattern: "\\bkg-card\\b|\\bgh-", score: 40, label: "Ghost DOM token" }
      ]
    },
    {
      name: "Next.js",
      category: "Meta framework",
      categories: ["Framework", "Meta framework", "Web framework", "Static site generator", "Web server"],
      website: "https://nextjs.org",
      description: "React meta framework.",
      rules: [
        { type: "url", pattern: "/_next/static/|/_next/image|/_next/data/", score: 80, label: "Next.js asset path" },
        { type: "global", pattern: "^__NEXT_DATA__$|^webpackChunk_N_E$", score: 80, label: "Next.js global" },
        { type: "bundle", pattern: "Next\\.js|next\\/dist|__NEXT_DATA__|self\\.__next_f|webpackChunk_N_E", score: 88, label: "Next.js public bundle marker" },
        { type: "header", name: "x-powered-by", pattern: "Next\\.js", score: 90, label: "Next.js header" },
        { type: "dom", pattern: "__next|next-route-announcer", score: 55, label: "Next.js DOM marker" }
      ]
    },
    {
      name: "Nuxt",
      category: "Meta framework",
      website: "https://nuxt.com",
      description: "Vue meta framework.",
      rules: [
        { type: "url", pattern: "/_nuxt/|/nuxt\\.js", score: 80, label: "Nuxt asset path" },
        { type: "global", pattern: "^__NUXT__$|^__NUXT_DATA__$|^__NUXT_JSONP__$", score: 82, label: "Nuxt global" },
        { type: "dom", pattern: "__nuxt|data-nuxt", score: 60, label: "Nuxt DOM marker" }
      ]
    },
    {
      name: "Remix",
      category: "Meta framework",
      website: "https://remix.run",
      description: "React web framework.",
      rules: [
        { type: "global", pattern: "^__remixContext$|^__remixManifest$|^__remixRouteModules$", score: 86, label: "Remix global" },
        { type: "url", pattern: "/build/_assets/|/build/routes/", score: 45, label: "Remix build asset" },
        { type: "dom", pattern: "remix-", score: 30, label: "Remix DOM token" }
      ]
    },
    {
      name: "Astro",
      category: "Meta framework",
      website: "https://astro.build",
      description: "Content-focused web framework.",
      rules: [
        { type: "url", pattern: "/_astro/|astro\\.js", score: 80, label: "Astro asset path" },
        { type: "dom", pattern: "astro-island|data-astro-", score: 85, label: "Astro island marker" },
        { type: "global", pattern: "^Astro$|^__astro", score: 45, label: "Astro global" }
      ]
    },
    {
      name: "SvelteKit",
      category: "Meta framework",
      website: "https://kit.svelte.dev",
      description: "Svelte application framework.",
      rules: [
        { type: "url", pattern: "/_app/immutable/|/\\.?svelte-kit/", score: 80, label: "SvelteKit asset path" },
        { type: "dom", pattern: "data-sveltekit-|data-svelte-", score: 70, label: "SvelteKit DOM marker" },
        { type: "global", pattern: "^__svelte", score: 35, label: "Svelte global" }
      ]
    },
    {
      name: "Qwik",
      category: "Meta framework",
      website: "https://qwik.dev",
      description: "Resumable web framework.",
      rules: [
        { type: "url", pattern: "/q-[a-z0-9_-]+\\.js|qwik\\.loader", score: 60, label: "Qwik asset" },
        { type: "dom", pattern: "q\\:container|q\\:base|q\\:version|q-obj", score: 85, label: "Qwik DOM marker" },
        { type: "global", pattern: "^qwik|^__qwik", score: 55, label: "Qwik global" }
      ]
    },
    {
      name: "React",
      category: "Framework",
      website: "https://react.dev",
      description: "JavaScript UI library.",
      rules: [
        { type: "global", pattern: "^React$|^ReactDOM$|^__REACT_DEVTOOLS_GLOBAL_HOOK__$", score: 85, label: "React global" },
        { type: "url", pattern: "react(-dom)?(\\.production\\.min)?\\.js|react-dom|jsx-runtime", score: 60, label: "React asset" },
        { type: "bundle", pattern: "React|react-dom|jsx-runtime|minified React error|ReactCurrentDispatcher", score: 90, label: "React public bundle marker" },
        { type: "inline", pattern: "React hydration|hydrateRoot|ReactDOM\\.hydrate", score: 55, label: "React inline marker" },
        { type: "dom", pattern: "data-reactroot|data-reactid|__reactFiber|__reactProps", score: 80, label: "React DOM marker" },
        { type: "comment", pattern: "react", score: 25, label: "React comment marker" }
      ]
    },
    {
      name: "React Router",
      category: "Routing",
      website: "https://reactrouter.com",
      description: "Routing library for React applications.",
      rules: [
        { type: "url", pattern: "react-router|@remix-run/router|/react-router/", score: 82, label: "React Router asset" },
        { type: "global", pattern: "^ReactRouter$|^__reactRouter", score: 78, label: "React Router global" },
        { type: "inline", pattern: "react-router|createBrowserRouter|RouterProvider", score: 45, label: "React Router inline marker" },
        { type: "dom", pattern: "data-router|react-router", score: 35, label: "React Router DOM hint" }
      ]
    },
    {
      name: "Vue.js",
      category: "Framework",
      website: "https://vuejs.org",
      description: "JavaScript UI framework.",
      rules: [
        { type: "global", pattern: "^Vue$|^__VUE__|^__VUE_DEVTOOLS_GLOBAL_HOOK__$", score: 85, label: "Vue global" },
        { type: "url", pattern: "vue(\\.runtime)?(\\.global)?(\\.prod)?\\.js|vue-router|pinia", score: 65, label: "Vue asset" },
        { type: "dom", pattern: "data-v-|v-cloak|v-app", score: 55, label: "Vue DOM marker" }
      ]
    },
    {
      name: "Angular",
      category: "Framework",
      website: "https://angular.dev",
      description: "JavaScript application framework.",
      rules: [
        { type: "global", pattern: "^angular$|^ng$", score: 80, label: "Angular global" },
        { type: "dom", pattern: "ng-version|ng-app|ng-controller|_nghost-|_ngcontent-", score: 82, label: "Angular DOM marker" },
        { type: "url", pattern: "angular(\\.min)?\\.js|zone\\.js|main\\.[a-z0-9]+\\.js", score: 35, label: "Angular asset hint" }
      ]
    },
    {
      name: "Svelte",
      category: "Framework",
      website: "https://svelte.dev",
      description: "Compiled UI framework.",
      rules: [
        { type: "dom", pattern: "svelte-[a-z0-9]+|data-svelte-", score: 85, label: "Svelte DOM marker" },
        { type: "url", pattern: "svelte", score: 35, label: "Svelte asset hint" },
        { type: "global", pattern: "^Svelte", score: 35, label: "Svelte global" }
      ]
    },
    {
      name: "Preact",
      category: "Framework",
      website: "https://preactjs.com",
      description: "Small React-compatible UI library.",
      rules: [
        { type: "url", pattern: "preact(\\.module)?\\.js|preact@", score: 72, label: "Preact asset" },
        { type: "global", pattern: "^preact$|^Preact$", score: 70, label: "Preact global" },
        { type: "dom", pattern: "__preactattr_|__preact", score: 65, label: "Preact DOM marker" }
      ]
    },
    {
      name: "Alpine.js",
      category: "Framework",
      website: "https://alpinejs.dev",
      description: "Lightweight declarative JavaScript framework.",
      rules: [
        { type: "global", pattern: "^Alpine$", score: 85, label: "Alpine global" },
        { type: "url", pattern: "alpinejs|alpine\\.min\\.js", score: 70, label: "Alpine asset" },
        { type: "dom", pattern: "\\bx-data\\b|\\bx-init\\b|\\bx-show\\b|\\bx-bind\\b", score: 75, label: "Alpine attribute" }
      ]
    },
    {
      name: "jQuery",
      category: "JavaScript library",
      website: "https://jquery.com",
      description: "DOM utility library.",
      rules: [
        { type: "global", pattern: "^jQuery$|^\\$$", score: 75, label: "jQuery global" },
        { type: "url", pattern: "jquery(-[0-9.]+)?(\\.min)?\\.js", score: 85, label: "jQuery asset" },
        { type: "cookie", pattern: "^jquery", score: 25, label: "jQuery cookie hint" }
      ]
    },
    {
      name: "Lodash",
      category: "JavaScript library",
      website: "https://lodash.com",
      description: "JavaScript utility library.",
      rules: [
        { type: "global", pattern: "^_$", score: 45, label: "underscore-style global" },
        { type: "url", pattern: "lodash(\\.min)?\\.js|lodash@", score: 80, label: "Lodash asset" }
      ]
    },
    {
      name: "Axios",
      category: "JavaScript library",
      website: "https://axios-http.com",
      description: "HTTP client library.",
      rules: [
        { type: "global", pattern: "^axios$", score: 80, label: "Axios global" },
        { type: "url", pattern: "axios(\\.min)?\\.js|axios@", score: 80, label: "Axios asset" }
      ]
    },
    {
      name: "GSAP",
      category: "JavaScript library",
      website: "https://gsap.com",
      description: "Animation library.",
      rules: [
        { type: "global", pattern: "^gsap$|^ScrollTrigger$", score: 85, label: "GSAP global" },
        { type: "url", pattern: "gsap(\\.min)?\\.js|ScrollTrigger(\\.min)?\\.js", score: 85, label: "GSAP asset" }
      ]
    },
    {
      name: "Lenis",
      category: "JavaScript library",
      website: "https://lenis.darkroom.engineering",
      description: "Smooth scroll library.",
      rules: [
        { type: "url", pattern: "lenis|@studio-freight/lenis", score: 84, label: "Lenis asset" },
        { type: "global", pattern: "^Lenis$", score: 86, label: "Lenis global" },
        { type: "inline", pattern: "new Lenis|lenis\\.raf|data-lenis", score: 62, label: "Lenis inline marker" },
        { type: "dom", pattern: "lenis|data-lenis", score: 42, label: "Lenis DOM hint" }
      ]
    },
    {
      name: "Framer Motion",
      category: "JavaScript library",
      website: "https://www.framer.com/motion/",
      description: "Animation library for React.",
      rules: [
        { type: "url", pattern: "framer-motion|motion\\.dev|motion\\.react|@motionone", score: 82, label: "Framer Motion asset" },
        { type: "global", pattern: "^Motion$|^motion$|^framerMotion$", score: 70, label: "Motion global" },
        { type: "bundle", pattern: "Framer Motion|framer-motion|motion-dom|motion-utils|AnimatePresence|MotionConfig|LazyMotion|useMotionValue|motionValue|isValidMotionProp|domAnimation|domMax|layoutId|ProjectionNode|visualElement|data-framer-appear-id|framerAppearId", score: 90, label: "Framer Motion public bundle marker" },
        { type: "inline", pattern: "framer-motion|AnimatePresence|MotionConfig|LazyMotion|useMotionValue|motionValue|motion\\.", score: 72, label: "Framer Motion inline marker" },
        { type: "dom", pattern: "data-framer-motion|framer-motion|data-framer-appear-id|framerAppearId", score: 66, label: "Framer Motion DOM hint" }
      ]
    },
    {
      name: "React Hook Form",
      category: "JavaScript library",
      website: "https://react-hook-form.com",
      description: "Form state management library for React.",
      rules: [
        { type: "url", pattern: "react-hook-form", score: 82, label: "React Hook Form asset" },
        { type: "bundle", pattern: "React Hook Form|react-hook-form|useFormContext|Controller\\.displayName", score: 88, label: "React Hook Form public bundle marker" },
        { type: "inline", pattern: "react-hook-form|useFormContext|Controller\\.displayName", score: 68, label: "React Hook Form inline marker" }
      ]
    },
    {
      name: "Zod",
      category: "JavaScript library",
      website: "https://zod.dev",
      description: "TypeScript-first schema validation library.",
      rules: [
        { type: "url", pattern: "\\bzod\\b|zod\\.dev", score: 65, label: "Zod asset" },
        { type: "bundle", pattern: "\\bZod(Object|String|Number|Error)?\\b|zodError|invalid_type", score: 82, label: "Zod public bundle marker" },
        { type: "inline", pattern: "\\bZod(Object|String|Number|Error)?\\b|zodError|invalid_type", score: 62, label: "Zod inline marker" }
      ]
    },
    {
      name: "TanStack Query",
      category: "JavaScript library",
      website: "https://tanstack.com/query",
      description: "Async state and server-state library.",
      rules: [
        { type: "url", pattern: "@tanstack/react-query|react-query", score: 78, label: "TanStack Query asset" },
        { type: "bundle", pattern: "TanStack Query|@tanstack\\/react-query|QueryClient|useQueryClient", score: 84, label: "TanStack Query public bundle marker" },
        { type: "inline", pattern: "@tanstack\\/react-query|QueryClient|useQueryClient", score: 62, label: "TanStack Query inline marker" }
      ]
    },
    {
      name: "Zustand",
      category: "JavaScript library",
      website: "https://zustand-demo.pmnd.rs",
      description: "Small state management library.",
      rules: [
        { type: "url", pattern: "zustand", score: 76, label: "Zustand asset" },
        { type: "bundle", pattern: "zustand\\/|createStoreImpl|useStoreWithEqualityFn", score: 78, label: "Zustand public bundle marker" }
      ]
    },
    {
      name: "Three.js",
      category: "JavaScript library",
      website: "https://threejs.org",
      description: "3D rendering library.",
      rules: [
        { type: "global", pattern: "^THREE$", score: 85, label: "Three.js global" },
        { type: "url", pattern: "three(\\.module)?(\\.min)?\\.js|threejs|three@", score: 75, label: "Three.js asset" },
        { type: "dom", pattern: "\\bwebgl\\b|\\bthree\\b", score: 20, label: "3D DOM hint" }
      ]
    },
    {
      name: "D3.js",
      category: "JavaScript library",
      website: "https://d3js.org",
      description: "Data visualization library.",
      rules: [
        { type: "global", pattern: "^d3$", score: 85, label: "D3 global" },
        { type: "url", pattern: "d3(\\.v\\d+)?(\\.min)?\\.js|d3js\\.org", score: 85, label: "D3 asset" }
      ]
    },
    {
      name: "Chart.js",
      category: "JavaScript library",
      website: "https://www.chartjs.org",
      description: "Charting library.",
      rules: [
        { type: "global", pattern: "^Chart$", score: 80, label: "Chart.js global" },
        { type: "url", pattern: "chart(\\.umd)?(\\.min)?\\.js|chartjs", score: 70, label: "Chart.js asset" }
      ]
    },
    {
      name: "Bootstrap",
      category: "UI framework",
      website: "https://getbootstrap.com",
      description: "CSS and JavaScript UI framework.",
      rules: [
        { type: "url", pattern: "bootstrap(\\.bundle)?(\\.min)?\\.(css|js)", score: 85, label: "Bootstrap asset" },
        { type: "dom", pattern: "\\bcontainer-fluid\\b|\\bnavbar-expand\\b|\\bbtn-primary\\b|\\bmodal-dialog\\b", score: 45, label: "Bootstrap class" },
        { type: "global", pattern: "^bootstrap$", score: 70, label: "Bootstrap global" }
      ]
    },
    {
      name: "Tailwind CSS",
      category: "UI framework",
      website: "https://tailwindcss.com",
      description: "Utility-first CSS framework.",
      rules: [
        { type: "url", pattern: "tailwind(\\.min)?\\.css|cdn\\.tailwindcss\\.com", score: 85, label: "Tailwind asset" },
        { type: "bundle", pattern: "Tailwind CSS|tailwindcss|tailwind-merge|twMerge|bg-background|text-muted-foreground|ring-offset-background|focus-visible:ring", score: 76, label: "Tailwind public bundle marker" },
        { type: "inline", pattern: "Tailwind CSS|tailwindcss|tailwind-merge|twMerge|bg-background|text-muted-foreground", score: 60, label: "Tailwind inline marker" },
        { type: "dom", pattern: "\\bsm:|\\bmd:|\\blg:|\\bdark:|\\btext-(slate|zinc|neutral|gray|muted|foreground)|\\bbg-(slate|zinc|neutral|gray|background|foreground)|\\bgrid-cols-|\\brounded-(sm|md|lg|xl|full)|\\bring-offset-|\\bfocus-visible:", score: 38, label: "Tailwind utility pattern" }
      ]
    },
    {
      name: "Material UI",
      category: "UI framework",
      website: "https://mui.com",
      description: "React component library.",
      rules: [
        { type: "dom", pattern: "\\bMui[A-Z]|\\bmui-", score: 75, label: "MUI class" },
        { type: "url", pattern: "@mui|material-ui|mui\\.com", score: 70, label: "MUI asset" }
      ]
    },
    {
      name: "Ant Design",
      category: "UI framework",
      website: "https://ant.design",
      description: "React component library.",
      rules: [
        { type: "dom", pattern: "\\bant-(btn|layout|modal|select|table)\\b", score: 80, label: "Ant Design class" },
        { type: "url", pattern: "antd(\\.min)?\\.(css|js)|ant-design", score: 70, label: "Ant Design asset" }
      ]
    },
    {
      name: "Chakra UI",
      category: "UI framework",
      website: "https://chakra-ui.com",
      description: "React component library.",
      rules: [
        { type: "dom", pattern: "\\bchakra-|data-theme", score: 65, label: "Chakra DOM token" },
        { type: "url", pattern: "chakra-ui|@chakra-ui", score: 70, label: "Chakra asset" }
      ]
    },
    {
      name: "Radix UI",
      category: "UI framework",
      website: "https://www.radix-ui.com",
      description: "Accessible UI primitives.",
      rules: [
        { type: "dom", pattern: "data-radix-|radix-|data-state=|data-side=|data-align=|data-orientation=", score: 58, label: "Radix DOM token" },
        { type: "url", pattern: "@radix-ui|radix-ui", score: 70, label: "Radix asset" },
        { type: "bundle", pattern: "Radix UI|@radix-ui|radix-ui|data-radix|radix-ui\\/react", score: 84, label: "Radix public bundle marker" },
        { type: "inline", pattern: "Radix UI|@radix-ui|data-radix|radix-ui", score: 60, label: "Radix inline marker" }
      ]
    },
    {
      name: "shadcn/ui",
      category: "UI framework",
      website: "https://ui.shadcn.com",
      description: "Copy-paste component system built with Tailwind CSS and Radix UI primitives.",
      rules: [
        { type: "dom", pattern: "data-slot=|\\bdata-slot\\b", score: 78, label: "shadcn data-slot marker" },
        { type: "bundle", pattern: "shadcn\\/ui|class-variance-authority|tailwind-merge|data-slot|cva\\(", score: 86, label: "shadcn public bundle marker" },
        { type: "inline", pattern: "shadcn\\/ui|class-variance-authority|tailwind-merge|data-slot|cva\\(", score: 70, label: "shadcn inline marker" },
        { type: "url", pattern: "class-variance-authority|tailwind-merge|shadcn", score: 72, label: "shadcn dependency asset" }
      ]
    },
    {
      name: "Google Analytics",
      category: "Analytics",
      website: "https://analytics.google.com",
      description: "Web analytics service.",
      rules: [
        { type: "url", pattern: "google-analytics\\.com/(analytics|ga|g/collect)|googletagmanager\\.com/gtag/js", score: 82, label: "GA script or collect endpoint" },
        { type: "global", pattern: "^gtag$|^ga$|^GoogleAnalyticsObject$", score: 65, label: "GA global" },
        { type: "cookie", pattern: "^_ga$|^_gid$|^_gat", score: 55, label: "GA cookie" }
      ]
    },
    {
      name: "Google Tag Manager",
      category: "Tag manager",
      website: "https://tagmanager.google.com",
      description: "Tag management service.",
      rules: [
        { type: "url", pattern: "googletagmanager\\.com/gtm\\.js|/ns\\.html", score: 85, label: "GTM asset" },
        { type: "global", pattern: "^dataLayer$", score: 55, label: "dataLayer global" },
        { type: "cookie", pattern: "^_gcl_", score: 50, label: "GTM/Ads cookie" }
      ]
    },
    {
      name: "Segment",
      category: "Analytics",
      website: "https://segment.com",
      description: "Customer data platform.",
      rules: [
        { type: "url", pattern: "cdn\\.segment\\.com/analytics\\.js|api\\.segment\\.io|segment\\.com", score: 82, label: "Segment asset/API" },
        { type: "global", pattern: "^analytics$", score: 40, label: "Segment-style global" },
        { type: "cookie", pattern: "^ajs_", score: 65, label: "Segment cookie" }
      ]
    },
    {
      name: "Matomo",
      category: "Analytics",
      website: "https://matomo.org",
      description: "Analytics platform.",
      rules: [
        { type: "url", pattern: "matomo\\.js|piwik\\.js|matomo\\.php|piwik\\.php", score: 85, label: "Matomo asset/API" },
        { type: "global", pattern: "^_paq$|^Matomo$", score: 80, label: "Matomo global" },
        { type: "cookie", pattern: "^_pk_", score: 70, label: "Matomo cookie" }
      ]
    },
    {
      name: "Plausible",
      category: "Analytics",
      website: "https://plausible.io",
      description: "Privacy-focused analytics.",
      rules: [
        { type: "url", pattern: "plausible\\.io/js/|plausible\\.io/api/event|plausible\\.js", score: 88, label: "Plausible asset/API" },
        { type: "global", pattern: "^plausible$", score: 82, label: "Plausible global" }
      ]
    },
    {
      name: "PostHog",
      category: "Analytics",
      website: "https://posthog.com",
      description: "Product analytics platform.",
      rules: [
        { type: "url", pattern: "posthog\\.com|posthog-js|/decide/|/capture/", score: 82, label: "PostHog asset/API" },
        { type: "global", pattern: "^posthog$", score: 85, label: "PostHog global" },
        { type: "cookie", pattern: "^ph_", score: 55, label: "PostHog cookie" }
      ]
    },
    {
      name: "Mixpanel",
      category: "Analytics",
      website: "https://mixpanel.com",
      description: "Product analytics platform.",
      rules: [
        { type: "url", pattern: "cdn\\.mxpnl\\.com|api\\.mixpanel\\.com|mixpanel", score: 85, label: "Mixpanel asset/API" },
        { type: "global", pattern: "^mixpanel$", score: 85, label: "Mixpanel global" },
        { type: "cookie", pattern: "^mp_", score: 50, label: "Mixpanel cookie" }
      ]
    },
    {
      name: "Amplitude",
      category: "Analytics",
      website: "https://amplitude.com",
      description: "Product analytics platform.",
      rules: [
        { type: "url", pattern: "amplitude\\.com|amplitude\\.js|api2\\.amplitude", score: 85, label: "Amplitude asset/API" },
        { type: "global", pattern: "^amplitude$", score: 85, label: "Amplitude global" },
        { type: "cookie", pattern: "^amplitude_", score: 55, label: "Amplitude cookie" }
      ]
    },
    {
      name: "Hotjar",
      category: "Analytics",
      website: "https://www.hotjar.com",
      description: "Behavior analytics platform.",
      rules: [
        { type: "url", pattern: "static\\.hotjar\\.com|script\\.hotjar\\.com|hotjar\\.com", score: 85, label: "Hotjar asset" },
        { type: "global", pattern: "^hj$|^_hjSettings$", score: 80, label: "Hotjar global" },
        { type: "cookie", pattern: "^_hj", score: 70, label: "Hotjar cookie" }
      ]
    },
    {
      name: "Microsoft Clarity",
      category: "Analytics",
      website: "https://clarity.microsoft.com",
      description: "Behavior analytics service.",
      rules: [
        { type: "url", pattern: "clarity\\.ms|clarity\\.microsoft\\.com", score: 86, label: "Clarity asset/API" },
        { type: "global", pattern: "^clarity$", score: 84, label: "Clarity global" },
        { type: "cookie", pattern: "^_clck$|^_clsk$", score: 65, label: "Clarity cookie" }
      ]
    },
    {
      name: "FullStory",
      category: "Analytics",
      website: "https://www.fullstory.com",
      description: "Session replay analytics.",
      rules: [
        { type: "url", pattern: "fullstory\\.com|edge\\.fullstory\\.com", score: 85, label: "FullStory asset" },
        { type: "global", pattern: "^FS$", score: 85, label: "FullStory global" },
        { type: "cookie", pattern: "^fs_uid$", score: 65, label: "FullStory cookie" }
      ]
    },
    {
      name: "Heap",
      category: "Analytics",
      website: "https://heap.io",
      description: "Product analytics platform.",
      rules: [
        { type: "url", pattern: "heapanalytics\\.com|heap\\.io", score: 85, label: "Heap asset/API" },
        { type: "global", pattern: "^heap$", score: 85, label: "Heap global" },
        { type: "cookie", pattern: "^_hp2_", score: 65, label: "Heap cookie" }
      ]
    },
    {
      name: "Meta Pixel",
      category: "Advertising",
      website: "https://www.facebook.com/business/tools/meta-pixel",
      description: "Meta advertising and conversion tracking.",
      rules: [
        { type: "url", pattern: "connect\\.facebook\\.net/.*/fbevents\\.js|facebook\\.com/tr", score: 86, label: "Meta Pixel asset/API" },
        { type: "global", pattern: "^fbq$|^_fbq$", score: 82, label: "Meta Pixel global" },
        { type: "cookie", pattern: "^_fbp$|^_fbc$", score: 65, label: "Meta Pixel cookie" }
      ]
    },
    {
      name: "Google Ads",
      category: "Advertising",
      website: "https://ads.google.com",
      description: "Google advertising and conversion tracking.",
      rules: [
        { type: "url", pattern: "googleadservices\\.com|doubleclick\\.net|googlesyndication\\.com|adsbygoogle", score: 75, label: "Google Ads host" },
        { type: "global", pattern: "^adsbygoogle$", score: 75, label: "Ads global" },
        { type: "cookie", pattern: "^IDE$|^ANID$|^NID$", score: 25, label: "Google ads cookie hint" }
      ]
    },
    {
      name: "TikTok Pixel",
      category: "Advertising",
      website: "https://ads.tiktok.com",
      description: "TikTok advertising pixel.",
      rules: [
        { type: "url", pattern: "analytics\\.tiktok\\.com|business-api\\.tiktok\\.com", score: 86, label: "TikTok Pixel asset/API" },
        { type: "global", pattern: "^ttq$", score: 85, label: "TikTok Pixel global" },
        { type: "cookie", pattern: "^_ttp$", score: 60, label: "TikTok cookie" }
      ]
    },
    {
      name: "LinkedIn Insight Tag",
      category: "Advertising",
      website: "https://business.linkedin.com/marketing-solutions/insight-tag",
      description: "LinkedIn conversion tracking.",
      rules: [
        { type: "url", pattern: "snap\\.licdn\\.com/li\\.lms-analytics|px\\.ads\\.linkedin\\.com", score: 86, label: "LinkedIn Insight asset/API" },
        { type: "global", pattern: "^_linkedin_data_partner_ids$", score: 75, label: "LinkedIn global" },
        { type: "cookie", pattern: "^li_sugr$|^bcookie$", score: 35, label: "LinkedIn cookie hint" }
      ]
    },
    {
      name: "OneTrust",
      category: "Consent",
      website: "https://www.onetrust.com",
      description: "Consent management platform.",
      rules: [
        { type: "url", pattern: "cdn\\.cookielaw\\.org|onetrust\\.com|otSDKStub\\.js", score: 88, label: "OneTrust asset" },
        { type: "global", pattern: "^OneTrust$|^Optanon$|^OnetrustActiveGroups$", score: 84, label: "OneTrust global" },
        { type: "cookie", pattern: "^OptanonConsent$|^OptanonAlertBoxClosed$", score: 78, label: "OneTrust cookie" }
      ]
    },
    {
      name: "Cookiebot",
      category: "Consent",
      website: "https://www.cookiebot.com",
      description: "Consent management platform.",
      rules: [
        { type: "url", pattern: "consent\\.cookiebot\\.com|cookiebot\\.com/uc\\.js", score: 88, label: "Cookiebot asset" },
        { type: "global", pattern: "^Cookiebot$|^CookieConsent$", score: 84, label: "Cookiebot global" },
        { type: "cookie", pattern: "^CookieConsent$", score: 78, label: "Cookiebot cookie" }
      ]
    },
    {
      name: "Didomi",
      category: "Consent",
      website: "https://www.didomi.io",
      description: "Consent management platform.",
      rules: [
        { type: "url", pattern: "sdk\\.privacy-center\\.org|didomi\\.io|didomi", score: 86, label: "Didomi asset" },
        { type: "global", pattern: "^Didomi$|^didomi", score: 82, label: "Didomi global" },
        { type: "cookie", pattern: "^didomi_", score: 74, label: "Didomi cookie" }
      ]
    },
    {
      name: "Cloudflare",
      category: "CDN",
      website: "https://www.cloudflare.com",
      description: "CDN, DNS and security platform.",
      rules: [
        { type: "header", name: "server", pattern: "cloudflare", score: 85, label: "Cloudflare server header" },
        { type: "headerName", pattern: "^cf-|^report-to$", score: 50, label: "Cloudflare header" },
        { type: "url", pattern: "cdnjs\\.cloudflare\\.com|cloudflareinsights\\.com|cloudflare\\.com/cdn-cgi/", score: 60, label: "Cloudflare asset" },
        { type: "cookie", pattern: "^__cf|^cf_clearance$", score: 65, label: "Cloudflare cookie" }
      ]
    },
    {
      name: "Akamai",
      category: "CDN",
      website: "https://www.akamai.com",
      description: "CDN and edge platform.",
      rules: [
        { type: "headerName", pattern: "^akamai-|^x-akamai|^x-cache-key$", score: 72, label: "Akamai header" },
        { type: "header", name: "server", pattern: "Akamai|AkamaiGHost", score: 85, label: "Akamai server header" },
        { type: "url", pattern: "akamaihd\\.net|akamaized\\.net|edgesuite\\.net|edgekey\\.net", score: 75, label: "Akamai host" }
      ]
    },
    {
      name: "Fastly",
      category: "CDN",
      website: "https://www.fastly.com",
      description: "CDN and edge cloud platform.",
      rules: [
        { type: "header", name: "server", pattern: "fastly", score: 85, label: "Fastly server header" },
        { type: "headerName", pattern: "^x-served-by$|^x-cache$|^x-timer$|^fastly-", score: 55, label: "Fastly header" },
        { type: "url", pattern: "fastly\\.net|fastlylb\\.net", score: 65, label: "Fastly host" }
      ]
    },
    {
      name: "CloudFront",
      category: "CDN",
      website: "https://aws.amazon.com/cloudfront",
      description: "AWS CDN.",
      rules: [
        { type: "headerName", pattern: "^x-amz-cf-|^x-amz-cf-pop$", score: 78, label: "CloudFront header" },
        { type: "header", name: "via", pattern: "cloudfront", score: 85, label: "CloudFront Via header" },
        { type: "url", pattern: "cloudfront\\.net", score: 75, label: "CloudFront host" }
      ]
    },
    {
      name: "Vercel",
      category: "Hosting",
      categories: ["Hosting", "PaaS"],
      website: "https://vercel.com",
      description: "Frontend cloud hosting platform. Requires Vercel-specific host or response headers.",
      rules: [
        { type: "headerName", pattern: "^x-vercel-|^x-now-", score: 88, label: "Vercel-specific header" },
        { type: "header", name: "server", pattern: "\\bVercel\\b", score: 92, label: "Vercel server header" },
        { type: "header", name: "x-vercel-id", pattern: ".+", score: 96, label: "Vercel request id" },
        { type: "header", name: "x-vercel-cache", pattern: ".+", score: 90, label: "Vercel cache header" },
        { type: "url", pattern: "https?://[^/]+\\.vercel\\.app(?:/|$)", score: 82, label: "vercel.app host" }
      ]
    },
    {
      name: "Vercel Analytics",
      category: "Analytics",
      website: "https://vercel.com/analytics",
      description: "Vercel web analytics product. Does not necessarily mean the site is hosted on Vercel.",
      rules: [
        { type: "url", pattern: "vercel-insights\\.com|/_vercel/insights|/_vercel/speed-insights", score: 88, label: "Vercel analytics endpoint" }
      ]
    },
    {
      name: "Netlify",
      category: "Hosting",
      website: "https://www.netlify.com",
      description: "Frontend hosting platform.",
      rules: [
        { type: "headerName", pattern: "^x-nf-|^x-netlify", score: 82, label: "Netlify header" },
        { type: "url", pattern: "netlify\\.app|netlify\\.com|/.netlify/", score: 75, label: "Netlify host or function path" },
        { type: "header", name: "server", pattern: "Netlify", score: 85, label: "Netlify server header" }
      ]
    },
    {
      name: "Firebase",
      category: "Hosting",
      website: "https://firebase.google.com",
      description: "Google app platform.",
      rules: [
        { type: "url", pattern: "firebaseapp\\.com|firebaseio\\.com|firebase\\.googleapis\\.com|www\\.gstatic\\.com/firebasejs", score: 78, label: "Firebase host or SDK" },
        { type: "header", name: "x-served-by", pattern: "firebase", score: 80, label: "Firebase header" },
        { type: "global", pattern: "^firebase$", score: 78, label: "Firebase global" }
      ]
    },
    {
      name: "GitHub Pages",
      category: "Hosting",
      website: "https://pages.github.com",
      description: "Static site hosting.",
      rules: [
        { type: "url", pattern: "github\\.io", score: 82, label: "github.io host" },
        { type: "header", name: "server", pattern: "GitHub\\.com", score: 84, label: "GitHub server header" },
        { type: "headerName", pattern: "^x-github-request-id$", score: 82, label: "GitHub request header" }
      ]
    },
    {
      name: "Heroku",
      category: "Hosting",
      website: "https://www.heroku.com",
      description: "Application hosting platform.",
      rules: [
        { type: "url", pattern: "herokuapp\\.com", score: 78, label: "Heroku host" },
        { type: "headerName", pattern: "^x-request-id$|^x-runtime$", score: 32, label: "Heroku/Rails-style header" },
        { type: "header", name: "server", pattern: "Cowboy", score: 65, label: "Heroku Cowboy server" }
      ]
    },
    {
      name: "Render",
      category: "Hosting",
      website: "https://render.com",
      description: "Application hosting platform.",
      rules: [
        { type: "url", pattern: "onrender\\.com", score: 82, label: "Render host" },
        { type: "headerName", pattern: "^rndr-id$", score: 85, label: "Render header" }
      ]
    },
    {
      name: "Fly.io",
      category: "Hosting",
      website: "https://fly.io",
      description: "Application hosting platform.",
      rules: [
        { type: "url", pattern: "fly\\.dev", score: 78, label: "Fly host" },
        { type: "headerName", pattern: "^fly-request-id$|^fly-cache-status$", score: 84, label: "Fly header" },
        { type: "header", name: "server", pattern: "Fly", score: 72, label: "Fly server header" }
      ]
    },
    {
      name: "nginx",
      category: "Web server",
      website: "https://nginx.org",
      description: "HTTP server and reverse proxy.",
      rules: [
        { type: "header", name: "server", pattern: "nginx", score: 88, label: "Server header" }
      ]
    },
    {
      name: "Apache HTTP Server",
      category: "Web server",
      website: "https://httpd.apache.org",
      description: "HTTP server.",
      rules: [
        { type: "header", name: "server", pattern: "Apache", score: 88, label: "Server header" }
      ]
    },
    {
      name: "Microsoft IIS",
      category: "Web server",
      website: "https://www.iis.net",
      description: "Microsoft web server.",
      rules: [
        { type: "header", name: "server", pattern: "Microsoft-IIS", score: 90, label: "Server header" },
        { type: "headerName", pattern: "^x-aspnet-version$|^x-powered-by$", score: 20, label: "ASP.NET header hint" }
      ]
    },
    {
      name: "OpenResty",
      category: "Web server",
      website: "https://openresty.org",
      description: "nginx distribution with Lua support.",
      rules: [
        { type: "header", name: "server", pattern: "openresty", score: 90, label: "Server header" }
      ]
    },
    {
      name: "LiteSpeed",
      category: "Web server",
      website: "https://www.litespeedtech.com",
      description: "HTTP server and cache platform.",
      rules: [
        { type: "header", name: "server", pattern: "LiteSpeed", score: 90, label: "Server header" },
        { type: "headerName", pattern: "^x-litespeed-", score: 80, label: "LiteSpeed header" }
      ]
    },
    {
      name: "Express",
      category: "Runtime",
      website: "https://expressjs.com",
      description: "Node.js web framework.",
      rules: [
        { type: "header", name: "x-powered-by", pattern: "Express", score: 90, label: "X-Powered-By header" },
        { type: "cookie", pattern: "^connect\\.sid$", score: 62, label: "Express session cookie" }
      ]
    },
    {
      name: "Node.js",
      category: "Runtime",
      website: "https://nodejs.org",
      description: "JavaScript runtime.",
      rules: [
        { type: "header", name: "x-powered-by", pattern: "Node|Express|Koa|NestJS|Fastify", score: 60, label: "Node runtime header" },
        { type: "header", name: "server", pattern: "Node|node", score: 50, label: "Node server header" }
      ]
    },
    {
      name: "PHP",
      category: "Programming language",
      website: "https://www.php.net",
      description: "Server-side scripting language.",
      rules: [
        { type: "header", name: "x-powered-by", pattern: "PHP", score: 90, label: "X-Powered-By header" },
        { type: "cookie", pattern: "^PHPSESSID$", score: 65, label: "PHP session cookie" },
        { type: "url", pattern: "\\.php($|/)", score: 35, label: "PHP URL path" }
      ]
    },
    {
      name: "ASP.NET",
      category: "Programming language",
      website: "https://dotnet.microsoft.com/apps/aspnet",
      description: ".NET web framework.",
      rules: [
        { type: "headerName", pattern: "^x-aspnet-version$|^x-aspnetmvc-version$", score: 88, label: "ASP.NET header" },
        { type: "header", name: "x-powered-by", pattern: "ASP\\.NET", score: 90, label: "X-Powered-By header" },
        { type: "cookie", pattern: "^ASP\\.NET_SessionId$|^\\.AspNet", score: 78, label: "ASP.NET cookie" }
      ]
    },
    {
      name: "Laravel",
      category: "Runtime",
      website: "https://laravel.com",
      description: "PHP web framework.",
      rules: [
        { type: "cookie", pattern: "^laravel_session$|^XSRF-TOKEN$", score: 75, label: "Laravel cookie" },
        { type: "headerName", pattern: "^x-ratelimit-limit$|^x-ratelimit-remaining$", score: 22, label: "Laravel API header hint" }
      ]
    },
    {
      name: "Django",
      category: "Runtime",
      website: "https://www.djangoproject.com",
      description: "Python web framework.",
      rules: [
        { type: "cookie", pattern: "^csrftoken$|^sessionid$", score: 55, label: "Django cookie hint" },
        { type: "headerName", pattern: "^x-frame-options$", score: 10, label: "Django default security header hint" }
      ]
    },
    {
      name: "Ruby on Rails",
      category: "Runtime",
      website: "https://rubyonrails.org",
      description: "Ruby web framework.",
      rules: [
        { type: "headerName", pattern: "^x-runtime$|^x-request-id$", score: 28, label: "Rails-style header" },
        { type: "meta", pattern: "csrf-token|csrf-param", score: 40, label: "Rails CSRF meta" },
        { type: "cookie", pattern: "_session$|^_.*_session$", score: 38, label: "Rails session cookie hint" }
      ]
    },
    {
      name: "Content Security Policy",
      category: "Security",
      website: "https://developer.mozilla.org/docs/Web/HTTP/CSP",
      description: "Browser content security policy.",
      rules: [
        { type: "headerName", pattern: "^content-security-policy$|^content-security-policy-report-only$", score: 95, label: "CSP header" },
        { type: "meta", pattern: "content-security-policy", score: 70, label: "CSP meta" }
      ]
    },
    {
      name: "HSTS",
      category: "Security",
      website: "https://developer.mozilla.org/docs/Web/HTTP/Headers/Strict-Transport-Security",
      description: "HTTP Strict Transport Security.",
      rules: [
        { type: "headerName", pattern: "^strict-transport-security$", score: 95, label: "HSTS header" }
      ]
    },
    {
      name: "Permissions Policy",
      category: "Security",
      website: "https://developer.mozilla.org/docs/Web/HTTP/Headers/Permissions-Policy",
      description: "Browser feature permission policy.",
      rules: [
        { type: "headerName", pattern: "^permissions-policy$|^feature-policy$", score: 90, label: "Permissions policy header" }
      ]
    },
    {
      name: "Progressive Web App",
      category: "PWA",
      website: "https://web.dev/progressive-web-apps/",
      description: "Installable web app signals.",
      rules: [
        { type: "link", pattern: "rel:manifest", score: 65, label: "Web app manifest link" },
        { type: "serviceWorker", pattern: ".+", score: 70, label: "Service worker registration" },
        { type: "url", pattern: "service-worker\\.js|sw\\.js|workbox-", score: 55, label: "Service worker asset" }
      ]
    },
    {
      name: "Workbox",
      category: "PWA",
      website: "https://developer.chrome.com/docs/workbox",
      description: "Service worker toolkit.",
      rules: [
        { type: "url", pattern: "workbox-|workbox\\.googleapis\\.com", score: 86, label: "Workbox asset" },
        { type: "global", pattern: "^workbox$|^__WB_MANIFEST$", score: 80, label: "Workbox global" }
      ]
    },
    {
      name: "GraphQL",
      category: "API",
      website: "https://graphql.org",
      description: "Graph API query language.",
      rules: [
        { type: "url", pattern: "/graphql($|/)|/graphql\\?", score: 80, label: "GraphQL endpoint" },
        { type: "header", name: "content-type", pattern: "application/graphql|application/graphql-response\\+json", score: 88, label: "GraphQL content type" },
        { type: "global", pattern: "Apollo|Relay", score: 35, label: "GraphQL client global" }
      ]
    },
    {
      name: "Apollo",
      category: "API",
      website: "https://www.apollographql.com",
      description: "GraphQL client and server tooling.",
      rules: [
        { type: "global", pattern: "^Apollo|^__APOLLO_CLIENT__", score: 80, label: "Apollo global" },
        { type: "url", pattern: "apollo-client|@apollo|apollo-server", score: 75, label: "Apollo asset" },
        { type: "storage", pattern: "apollo", score: 35, label: "Apollo storage key" }
      ]
    },
    {
      name: "tRPC",
      category: "API",
      website: "https://trpc.io",
      description: "TypeScript RPC framework.",
      rules: [
        { type: "url", pattern: "/trpc($|/)|trpc", score: 82, label: "tRPC endpoint or asset" },
        { type: "header", name: "content-type", pattern: "application/jsonl", score: 55, label: "streaming JSON content type" }
      ]
    },
    {
      name: "WebSocket",
      category: "API",
      website: "https://developer.mozilla.org/docs/Web/API/WebSockets_API",
      description: "Full-duplex browser network protocol.",
      rules: [
        { type: "url", pattern: "^wss?://", score: 90, label: "WebSocket request" },
        { type: "header", name: "upgrade", pattern: "websocket", score: 90, label: "WebSocket upgrade header" }
      ]
    },
    {
      name: "Supabase",
      category: "Development tool",
      categories: ["Development tool", "API"],
      website: "https://supabase.com",
      description: "Backend-as-a-service platform.",
      rules: [
        { type: "url", pattern: "supabase\\.co|supabase\\.in|supabase-js|/rest/v1/|/auth/v1/|/storage/v1/|/realtime/v1/", score: 78, label: "Supabase host/API" },
        { type: "bundle", pattern: "Supabase|supabase\\.co|supabase\\.in|@supabase\\/supabase-js|supabase-js|createClient\\([^)]*supabase", score: 90, label: "Supabase public bundle marker" },
        { type: "inline", pattern: "Supabase|supabase\\.co|@supabase\\/supabase-js|createClient\\([^)]*supabase", score: 70, label: "Supabase inline marker" },
        { type: "storage", pattern: "supabase|sb-", score: 55, label: "Supabase storage key" },
        { type: "global", pattern: "^supabase$", score: 80, label: "Supabase global" }
      ]
    },
    {
      name: "PostgreSQL",
      category: "Database",
      website: "https://www.postgresql.org",
      description: "Relational database commonly exposed through backend platform signals.",
      rules: [
        { type: "url", pattern: "postgresql|postgres", score: 42, label: "PostgreSQL URL hint" },
        { type: "bundle", pattern: "PostgreSQL|postgresql|postgres", score: 42, label: "PostgreSQL bundle hint" }
      ]
    },
    {
      name: "Auth0",
      category: "Auth",
      website: "https://auth0.com",
      description: "Identity platform.",
      rules: [
        { type: "url", pattern: "auth0\\.com|cdn\\.auth0\\.com|auth0-spa-js", score: 84, label: "Auth0 host/SDK" },
        { type: "storage", pattern: "auth0", score: 65, label: "Auth0 storage key" },
        { type: "cookie", pattern: "auth0", score: 55, label: "Auth0 cookie" }
      ]
    },
    {
      name: "Clerk",
      category: "Auth",
      website: "https://clerk.com",
      description: "User management platform.",
      rules: [
        { type: "url", pattern: "clerk\\.com|clerk\\.accounts|clerk-js", score: 85, label: "Clerk host/SDK" },
        { type: "global", pattern: "^Clerk$", score: 85, label: "Clerk global" },
        { type: "cookie", pattern: "__clerk|clerk", score: 65, label: "Clerk cookie" }
      ]
    },
    {
      name: "Okta",
      category: "Auth",
      website: "https://www.okta.com",
      description: "Identity platform.",
      rules: [
        { type: "url", pattern: "okta\\.com|okta-auth-js|okta-signin-widget", score: 84, label: "Okta host/SDK" },
        { type: "cookie", pattern: "okta|sid", score: 35, label: "Okta cookie hint" },
        { type: "storage", pattern: "okta", score: 65, label: "Okta storage key" }
      ]
    },
    {
      name: "Stripe",
      category: "Payment",
      website: "https://stripe.com",
      description: "Payment processing platform.",
      rules: [
        { type: "url", pattern: "js\\.stripe\\.com|checkout\\.stripe\\.com|stripe\\.com", score: 86, label: "Stripe asset/API" },
        { type: "global", pattern: "^Stripe$", score: 85, label: "Stripe global" },
        { type: "dom", pattern: "stripe|card-element", score: 45, label: "Stripe DOM hint" }
      ]
    },
    {
      name: "PayPal",
      category: "Payment",
      website: "https://www.paypal.com",
      description: "Payment platform.",
      rules: [
        { type: "url", pattern: "paypal\\.com/sdk/js|paypalobjects\\.com|paypal\\.com/checkoutnow", score: 86, label: "PayPal asset/API" },
        { type: "global", pattern: "^paypal$", score: 85, label: "PayPal global" },
        { type: "dom", pattern: "paypal-button|paypal-", score: 50, label: "PayPal DOM hint" }
      ]
    },
    {
      name: "Adyen",
      category: "Payment",
      website: "https://www.adyen.com",
      description: "Payment platform.",
      rules: [
        { type: "url", pattern: "adyen\\.com|checkoutshopper|adyen\\.js", score: 86, label: "Adyen asset/API" },
        { type: "global", pattern: "^AdyenCheckout$", score: 85, label: "Adyen global" }
      ]
    },
    {
      name: "Intercom",
      category: "Chat",
      website: "https://www.intercom.com",
      description: "Customer messaging platform.",
      rules: [
        { type: "url", pattern: "widget\\.intercom\\.io|js\\.intercomcdn\\.com|intercomassets\\.com", score: 86, label: "Intercom asset" },
        { type: "global", pattern: "^Intercom$|^intercomSettings$", score: 84, label: "Intercom global" },
        { type: "cookie", pattern: "^intercom-", score: 72, label: "Intercom cookie" }
      ]
    },
    {
      name: "Zendesk",
      category: "Chat",
      website: "https://www.zendesk.com",
      description: "Support and messaging platform.",
      rules: [
        { type: "url", pattern: "zdassets\\.com|zendesk\\.com|zopim\\.com|ekr\\.zdassets", score: 84, label: "Zendesk asset" },
        { type: "global", pattern: "^zE$|^\\$zopim$", score: 80, label: "Zendesk global" },
        { type: "cookie", pattern: "^__zlcmid$", score: 72, label: "Zendesk cookie" }
      ]
    },
    {
      name: "HubSpot",
      category: "Chat",
      website: "https://www.hubspot.com",
      description: "CRM, marketing and chat platform.",
      rules: [
        { type: "url", pattern: "js\\.hs-scripts\\.com|js\\.hsforms\\.net|hubspot\\.com|hsforms", score: 84, label: "HubSpot asset/API" },
        { type: "global", pattern: "^HubSpotConversations$|^hbspt$|^_hsq$", score: 80, label: "HubSpot global" },
        { type: "cookie", pattern: "^hubspotutk$|^__hstc$|^__hssc$|^__hssrc$", score: 76, label: "HubSpot cookie" }
      ]
    },
    {
      name: "Crisp",
      category: "Chat",
      website: "https://crisp.chat",
      description: "Customer messaging platform.",
      rules: [
        { type: "url", pattern: "client\\.crisp\\.chat|crisp\\.chat", score: 86, label: "Crisp asset" },
        { type: "global", pattern: "^\\$crisp$|^CRISP_WEBSITE_ID$", score: 84, label: "Crisp global" }
      ]
    },
    {
      name: "YouTube",
      category: "Video",
      website: "https://www.youtube.com",
      description: "Video embeds and player.",
      rules: [
        { type: "url", pattern: "youtube\\.com/embed|youtube\\.com/iframe_api|youtu\\.be|ytimg\\.com", score: 75, label: "YouTube asset/embed" },
        { type: "global", pattern: "^YT$|^YTConfig$", score: 75, label: "YouTube global" },
        { type: "dom", pattern: "youtube-player|ytp-", score: 35, label: "YouTube DOM hint" }
      ]
    },
    {
      name: "Vimeo",
      category: "Video",
      website: "https://vimeo.com",
      description: "Video embeds and player.",
      rules: [
        { type: "url", pattern: "player\\.vimeo\\.com|vimeo\\.com/api/player", score: 84, label: "Vimeo asset/embed" },
        { type: "global", pattern: "^Vimeo$", score: 75, label: "Vimeo global" }
      ]
    },
    {
      name: "Wistia",
      category: "Video",
      website: "https://wistia.com",
      description: "Video hosting and player.",
      rules: [
        { type: "url", pattern: "fast\\.wistia\\.com|wistia\\.com/embed", score: 86, label: "Wistia asset/embed" },
        { type: "global", pattern: "^Wistia$|^_wq$", score: 80, label: "Wistia global" }
      ]
    },
    {
      name: "Mux",
      category: "Video",
      website: "https://www.mux.com",
      description: "Video hosting and streaming platform.",
      rules: [
        { type: "url", pattern: "mux\\.com|mux\\.js|stream\\.mux\\.com", score: 85, label: "Mux asset/stream" },
        { type: "global", pattern: "^mux$", score: 70, label: "Mux global" }
      ]
    },
    {
      name: "Google Maps",
      category: "Maps",
      website: "https://maps.google.com",
      description: "Map embeds and JavaScript API.",
      rules: [
        { type: "url", pattern: "maps\\.googleapis\\.com|maps\\.gstatic\\.com|google\\.com/maps/embed", score: 86, label: "Google Maps asset/API" },
        { type: "global", pattern: "^google\\.maps$", score: 70, label: "Google Maps global" },
        { type: "dom", pattern: "gm-style|google-map", score: 70, label: "Google Maps DOM marker" }
      ]
    },
    {
      name: "Mapbox",
      category: "Maps",
      website: "https://www.mapbox.com",
      description: "Map rendering platform.",
      rules: [
        { type: "url", pattern: "api\\.mapbox\\.com|mapbox-gl|mapbox\\.com", score: 86, label: "Mapbox asset/API" },
        { type: "global", pattern: "^mapboxgl$", score: 85, label: "Mapbox global" },
        { type: "dom", pattern: "mapboxgl-", score: 75, label: "Mapbox DOM marker" }
      ]
    },
    {
      name: "Google Fonts",
      category: "Fonts",
      website: "https://fonts.google.com",
      description: "Hosted font service.",
      rules: [
        { type: "url", pattern: "fonts\\.googleapis\\.com|fonts\\.gstatic\\.com", score: 90, label: "Google Fonts host" }
      ]
    },
    {
      name: "Adobe Fonts",
      category: "Fonts",
      website: "https://fonts.adobe.com",
      description: "Hosted font service.",
      rules: [
        { type: "url", pattern: "use\\.typekit\\.net|p\\.typekit\\.net|adobe\\.com/typekit", score: 90, label: "Adobe Fonts host" },
        { type: "global", pattern: "^Typekit$", score: 80, label: "Typekit global" }
      ]
    },
    {
      name: "Font Awesome",
      category: "Fonts",
      website: "https://fontawesome.com",
      description: "Icon font and SVG toolkit.",
      rules: [
        { type: "url", pattern: "fontawesome|font-awesome|kit\\.fontawesome\\.com", score: 85, label: "Font Awesome asset" },
        { type: "dom", pattern: "\\bfa[srbld]?\\b|\\bfa-[a-z0-9-]+\\b", score: 45, label: "Font Awesome class" },
        { type: "global", pattern: "^FontAwesome$", score: 75, label: "Font Awesome global" }
      ]
    },
    {
      name: "Lucide",
      category: "Fonts",
      website: "https://lucide.dev",
      description: "Icon library.",
      rules: [
        { type: "url", pattern: "lucide-react|lucide\\.js|lucide\\.dev|@lucide", score: 84, label: "Lucide asset" },
        { type: "global", pattern: "^lucide$|^lucideReact$", score: 78, label: "Lucide global" },
        { type: "bundle", pattern: "Lucide|lucide-react|createLucideIcon|data-lucide", score: 88, label: "Lucide public bundle marker" },
        { type: "dom", pattern: "\\blucide\\b|data-lucide", score: 68, label: "Lucide DOM marker" },
        { type: "inline", pattern: "lucide-react|createLucideIcon", score: 50, label: "Lucide inline marker" }
      ]
    },
    {
      name: "Algolia",
      category: "Search",
      website: "https://www.algolia.com",
      description: "Search API and UI platform.",
      rules: [
        { type: "url", pattern: "algolia\\.net|algolia\\.com|algoliasearch", score: 86, label: "Algolia host/SDK" },
        { type: "global", pattern: "^algoliasearch$|^instantsearch$", score: 82, label: "Algolia global" },
        { type: "dom", pattern: "\\bais-|\\baa-", score: 45, label: "Algolia class" }
      ]
    },
    {
      name: "Optimizely",
      category: "A/B testing",
      website: "https://www.optimizely.com",
      description: "Experimentation platform.",
      rules: [
        { type: "url", pattern: "optimizely\\.com|cdn\\.optimizely\\.com", score: 86, label: "Optimizely asset" },
        { type: "global", pattern: "^optimizely$", score: 84, label: "Optimizely global" },
        { type: "cookie", pattern: "^optimizely", score: 72, label: "Optimizely cookie" }
      ]
    },
    {
      name: "VWO",
      category: "A/B testing",
      website: "https://vwo.com",
      description: "Experimentation platform.",
      rules: [
        { type: "url", pattern: "visualwebsiteoptimizer\\.com|vwo\\.com|dev\\.visualwebsiteoptimizer", score: 86, label: "VWO asset" },
        { type: "global", pattern: "^_vwo|^VWO", score: 82, label: "VWO global" },
        { type: "cookie", pattern: "^_vwo", score: 72, label: "VWO cookie" }
      ]
    },
    {
      name: "LaunchDarkly",
      category: "A/B testing",
      website: "https://launchdarkly.com",
      description: "Feature flag platform.",
      rules: [
        { type: "url", pattern: "launchdarkly\\.com|clientstream\\.launchdarkly|events\\.launchdarkly", score: 86, label: "LaunchDarkly asset/API" },
        { type: "global", pattern: "^LDClient$|^launchdarkly", score: 80, label: "LaunchDarkly global" },
        { type: "storage", pattern: "launchdarkly|ld:", score: 58, label: "LaunchDarkly storage key" }
      ]
    },
    {
      name: "Sentry",
      category: "Monitoring",
      website: "https://sentry.io",
      description: "Error monitoring platform.",
      rules: [
        { type: "url", pattern: "sentry\\.io|browser\\.sentry-cdn\\.com|sentry\\.browser", score: 84, label: "Sentry asset/API" },
        { type: "global", pattern: "^Sentry$|^__SENTRY__", score: 85, label: "Sentry global" },
        { type: "headerName", pattern: "^sentry-trace$|^baggage$", score: 30, label: "Sentry trace header hint" }
      ]
    },
    {
      name: "Datadog RUM",
      category: "Monitoring",
      website: "https://www.datadoghq.com",
      description: "Real user monitoring and telemetry.",
      rules: [
        { type: "url", pattern: "datadoghq-browser-agent|browser-intake-datadoghq|datadoghq\\.com", score: 84, label: "Datadog RUM asset/API" },
        { type: "global", pattern: "^DD_RUM$|^DD_LOGS$", score: 85, label: "Datadog global" },
        { type: "cookie", pattern: "^_dd_", score: 65, label: "Datadog cookie" }
      ]
    },
    {
      name: "New Relic",
      category: "Monitoring",
      website: "https://newrelic.com",
      description: "Application monitoring platform.",
      rules: [
        { type: "url", pattern: "newrelic\\.com|nr-data\\.net|bam\\.nr-data\\.net", score: 84, label: "New Relic asset/API" },
        { type: "global", pattern: "^newrelic$|^NREUM$", score: 85, label: "New Relic global" },
        { type: "headerName", pattern: "^newrelic$|^traceparent$", score: 26, label: "New Relic trace hint" }
      ]
    },
    {
      name: "LogRocket",
      category: "Monitoring",
      website: "https://logrocket.com",
      description: "Session replay and monitoring platform.",
      rules: [
        { type: "url", pattern: "logrocket\\.com|cdn\\.lr-ingest", score: 86, label: "LogRocket asset/API" },
        { type: "global", pattern: "^LogRocket$", score: 85, label: "LogRocket global" },
        { type: "cookie", pattern: "^lr_", score: 55, label: "LogRocket cookie" }
      ]
    },
    {
      name: "Cloudinary",
      category: "Assets",
      website: "https://cloudinary.com",
      description: "Image and media delivery platform.",
      rules: [
        { type: "url", pattern: "res\\.cloudinary\\.com|cloudinary\\.com", score: 88, label: "Cloudinary asset host" }
      ]
    },
    {
      name: "imgix",
      category: "Assets",
      website: "https://www.imgix.com",
      description: "Image CDN and optimization platform.",
      rules: [
        { type: "url", pattern: "imgix\\.net|ixlib=|imgix\\.com", score: 84, label: "imgix asset host" }
      ]
    },
    {
      name: "WebAssembly",
      category: "Assets",
      website: "https://webassembly.org",
      description: "Binary browser runtime format.",
      rules: [
        { type: "url", pattern: "\\.wasm($|\\?)", score: 92, label: "WASM asset" },
        { type: "header", name: "content-type", pattern: "application/wasm", score: 95, label: "WASM content type" }
      ]
    },
    {
      name: "Priority Hints",
      category: "Performance",
      website: "https://developer.mozilla.org/docs/Web/API/HTMLImageElement/fetchPriority",
      description: "Browser resource priority hints such as fetchpriority and preload.",
      rules: [
        { type: "priority", pattern: "fetchpriority=|rel:(preload|modulepreload|preconnect|dns-prefetch)", score: 86, label: "Priority hint" },
        { type: "dom", pattern: "fetchpriority=", score: 70, label: "fetchpriority DOM attribute" },
        { type: "bundle", pattern: "Priority Hints|fetchPriority|fetchpriority", score: 76, label: "Priority hint bundle marker" },
        { type: "inline", pattern: "Priority Hints|fetchPriority|fetchpriority", score: 60, label: "Priority hint inline marker" }
      ]
    },
    {
      name: "HTTP/3",
      category: "Miscellaneous",
      website: "https://developer.mozilla.org/docs/Glossary/HTTP_3",
      description: "HTTP over QUIC transport.",
      rules: [
        { type: "protocol", pattern: "^h3", score: 90, label: "Resource timing protocol" },
        { type: "header", name: "alt-svc", pattern: "h3", score: 84, label: "Alt-Svc advertises HTTP/3" },
        { type: "header", name: "server-timing", pattern: "quic|h3", score: 55, label: "QUIC server timing hint" }
      ]
    }
  ];

  globalThis.WebalyzerSignatures = {
    version: "0.1.0",
    categories,
    signatures
  };
})();
