import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = path.join(root, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const errors = [];

function assertFile(file) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`Missing file: ${file}`);
}

for (const file of [
  "popup.html",
  "sidepanel.html",
  "src/background.js",
  "src/content.js",
  "src/pageProbe.js",
  "src/signatures.js",
  "src/analyzer.js",
  "src/ui.js",
  "src/popup.js",
  "src/sidepanel.js",
  "src/styles.css"
]) {
  assertFile(file);
}

for (const file of Object.values(manifest.icons ?? {})) {
  assertFile(file);
}

if (manifest.manifest_version !== 3) errors.push("manifest_version must be 3");
if (!manifest.permissions?.includes("webRequest")) errors.push("webRequest permission missing");
if (manifest.permissions?.includes("webRequestBlocking")) errors.push("webRequestBlocking must not be used");
if (!manifest.host_permissions?.includes("<all_urls>")) errors.push("<all_urls> host permission missing");

const jsFiles = [
  "src/signatures.js",
  "src/analyzer.js",
  "src/ui.js",
  "src/background.js",
  "src/content.js",
  "src/pageProbe.js",
  "src/popup.js",
  "src/sidepanel.js"
];

for (const file of jsFiles) {
  const code = fs.readFileSync(path.join(root, file), "utf8");
  if (/https?:\/\/[^"']+\.js/.test(code)) errors.push(`Remote script reference in ${file}`);
  if (/\beval\s*\(/.test(code)) errors.push(`eval found in ${file}`);
  try {
    new vm.Script(code, { filename: file });
  } catch (error) {
    errors.push(`${file}: ${error.message}`);
  }
}

try {
  const context = vm.createContext({});
  for (const file of ["src/signatures.js", "src/analyzer.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  }

  for (const signature of context.WebalyzerSignatures.signatures) {
    for (const rule of signature.rules || []) {
      try {
        new RegExp(rule.pattern || ".+", "i");
      } catch (error) {
        errors.push(`${signature.name}: invalid regex "${rule.pattern}": ${error.message}`);
      }
    }
  }

  function detected(headers, url = "https://example.com/") {
    const snapshot = {
      tab: { url },
      frames: [{ top: true, frameId: 0, url, resources: [] }],
      network: {
        requests: [{ requestId: "1", url, type: "main_frame", statusCode: 200, responseHeaders: headers }],
        mainDocument: { url, statusCode: 200, responseHeaders: headers }
      }
    };
    return context.WebalyzerAnalyzer.analyze(snapshot).technologies.map((tech) => tech.name);
  }

  if (detected([{ name: "server-timing", value: "cache;desc=HIT" }]).includes("Vercel")) {
    errors.push("Vercel regression: generic Server-Timing header must not detect Vercel");
  }

  if (!detected([{ name: "x-vercel-id", value: "mad1::abc" }]).includes("Vercel")) {
    errors.push("Vercel regression: x-vercel-id must detect Vercel");
  }

  const analyticsOnly = detected([], "https://example.com/_vercel/insights/script.js");
  if (!analyticsOnly.includes("Vercel Analytics") || analyticsOnly.includes("Vercel")) {
    errors.push("Vercel regression: analytics endpoint must detect Vercel Analytics only");
  }

  const wappalyzerLikeSnapshot = {
    tab: { url: "https://aimos.pro/" },
    frames: [{
      top: true,
      frameId: 0,
      url: "https://aimos.pro/",
      scripts: [{ src: "https://aimos.pro/_next/static/chunks/app.js", type: "module" }],
      links: [{ rel: "preload", as: "image", href: "https://aimos.pro/hero.webp", fetchPriority: "high" }],
      resources: [{ url: "https://aimos.pro/_next/static/chunks/app.js", initiatorType: "script", nextHopProtocol: "h3" }],
      domTokens: ["__next", "text-muted-foreground", "bg-background", "rounded-md", "lucide"],
      dataAttributes: ["data-slot=button", "data-radix-popper-content-wrapper="],
      bundleSignals: [
        { name: "React", version: "18.3.1", marker: "react-dom", url: "https://aimos.pro/_next/static/chunks/app.js" },
        { name: "Next.js", version: "15.4.8", marker: "next/dist", url: "https://aimos.pro/_next/static/chunks/app.js" },
        { name: "Supabase", version: "2.48.1", marker: "@supabase/supabase-js", url: "https://aimos.pro/_next/static/chunks/app.js" },
        { name: "Radix UI", marker: "@radix-ui", url: "https://aimos.pro/_next/static/chunks/app.js" },
        { name: "shadcn/ui", marker: "class-variance-authority", url: "https://aimos.pro/_next/static/chunks/app.js" },
        { name: "Tailwind CSS", marker: "tailwind-merge", url: "https://aimos.pro/_next/static/chunks/app.js" },
        { name: "Lucide", marker: "lucide-react", url: "https://aimos.pro/_next/static/chunks/app.js" },
        { name: "Framer Motion", marker: "motion-dom AnimatePresence useMotionValue", url: "https://aimos.pro/_next/static/chunks/app.js" },
        { name: "Priority Hints", marker: "fetchPriority", url: "https://aimos.pro/_next/static/chunks/app.js" }
      ]
    }],
    pageProbes: [{ top: true, frameId: 0, url: "https://aimos.pro/", detectedGlobals: ["__NEXT_DATA__", "webpackChunk_N_E"] }],
    network: {
      requests: [{
        requestId: "1",
        url: "https://aimos.pro/",
        type: "main_frame",
        method: "GET",
        statusCode: 200,
        responseHeaders: [{ name: "server", value: "Vercel" }, { name: "x-vercel-id", value: "mad1::abc" }]
      }],
      mainDocument: {
        url: "https://aimos.pro/",
        statusCode: 200,
        responseHeaders: [{ name: "server", value: "Vercel" }, { name: "x-vercel-id", value: "mad1::abc" }]
      }
    }
  };
  const wappalyzerLikeNames = context.WebalyzerAnalyzer.analyze(wappalyzerLikeSnapshot).technologies.map((tech) => tech.name);
  for (const expected of ["React", "Next.js", "Supabase", "PostgreSQL", "Vercel", "Radix UI", "Tailwind CSS", "shadcn/ui", "Lucide", "Framer Motion", "Priority Hints"]) {
    if (!wappalyzerLikeNames.includes(expected)) errors.push(`Wappalyzer parity regression: missing ${expected}`);
  }

  const framerMotionOnly = context.WebalyzerAnalyzer.analyze({
    tab: { url: "https://example.com/" },
    frames: [{
      top: true,
      frameId: 0,
      url: "https://example.com/",
      domTokens: ["data-framer-motion", "framer-motion"],
      bundleSignals: [{ name: "Framer Motion", marker: "motion-dom AnimatePresence useMotionValue", url: "https://example.com/app.js" }]
    }],
    network: { requests: [], mainDocument: { responseHeaders: [] } }
  }).technologies.map((tech) => tech.name);
  if (framerMotionOnly.includes("Framer")) {
    errors.push("Framer regression: Framer Motion markers must not detect Framer CMS");
  }
  if (!framerMotionOnly.includes("Framer Motion")) {
    errors.push("Framer regression: Framer Motion marker missing");
  }

  const framerCms = context.WebalyzerAnalyzer.analyze({
    tab: { url: "https://example.com/" },
    frames: [{
      top: true,
      frameId: 0,
      url: "https://example.com/",
      links: [{ rel: "preload", href: "https://framerusercontent.com/sites/site.js" }],
      dataAttributes: ["data-framer-name=Hero", "data-framer-page-optimized-at=2026-01-01"]
    }],
    network: { requests: [], mainDocument: { responseHeaders: [] } }
  }).technologies.map((tech) => tech.name);
  if (!framerCms.includes("Framer")) {
    errors.push("Framer regression: real Framer site-builder markers must detect Framer CMS");
  }
} catch (error) {
  errors.push(`Regression validation failed: ${error.message}`);
}

if (errors.length) {
  console.error("Validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("webalyzer extension validation passed.");
