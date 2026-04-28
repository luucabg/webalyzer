/* global WebalyzerAnalyzer */
(function () {
  "use strict";

  importScripts("signatures.js", "analyzer.js");

  const MAX_REQUESTS_PER_TAB = 700;
  const MAX_HEADER_VALUE = 900;
  const MAX_REQUEST_TRACKERS = 2500;
  const stateByTab = new Map();
  const requestByKey = new Map();

  function now() {
    return new Date().toISOString();
  }

  function keyFor(tabId, requestId) {
    return `${tabId}:${requestId}`;
  }

  function emptyState(tabId) {
    return {
      version: "0.1.0",
      tabId,
      createdAt: now(),
      updatedAt: now(),
      tab: {},
      frames: [],
      pageProbes: [],
      network: {
        requests: [],
        mainDocument: null,
        totals: {
          completed: 0,
          failed: 0
        }
      },
      notes: []
    };
  }

  async function sessionGet(tabId) {
    try {
      if (!chrome.storage?.session) return null;
      const data = await chrome.storage.session.get(`tab:${tabId}`);
      return data[`tab:${tabId}`] || null;
    } catch (_error) {
      return null;
    }
  }

  async function sessionSet(tabId, state) {
    try {
      if (chrome.storage?.session) await chrome.storage.session.set({ [`tab:${tabId}`]: state });
    } catch (_error) {
      // Storage is best-effort. In-memory state still works while service worker is alive.
    }
  }

  async function sessionRemove(tabId) {
    try {
      if (chrome.storage?.session) await chrome.storage.session.remove(`tab:${tabId}`);
    } catch (_error) {
      // Ignore.
    }
  }

  async function getState(tabId) {
    if (stateByTab.has(tabId)) return stateByTab.get(tabId);
    const hydrated = await sessionGet(tabId);
    const state = hydrated || emptyState(tabId);
    stateByTab.set(tabId, state);
    return state;
  }

  function touch(state) {
    state.updatedAt = now();
  }

  function truncate(value, max = MAX_HEADER_VALUE) {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    if (text.length <= max) return text;
    return `${text.slice(0, max - 1)}...`;
  }

  function safeUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      const keys = [...new Set([...parsed.searchParams.keys()])].slice(0, 16);
      const query = keys.length ? `?{${keys.join(",")}}` : "";
      return `${parsed.protocol}//${parsed.host}${parsed.pathname}${query}`;
    } catch (_error) {
      return truncate(rawUrl, 420);
    }
  }

  function cookieNames(value) {
    return String(value || "")
      .split(";")
      .map((part) => part.trim().split("=")[0])
      .filter(Boolean)
      .slice(0, 60);
  }

  function sanitizeHeader(header) {
    const name = truncate(header?.name || "", 140);
    const lower = name.toLowerCase();
    const rawValue = String(header?.value ?? "");

    if (!name) return null;

    if (lower === "set-cookie") {
      const first = rawValue.split(";")[0] || "";
      const cookieName = first.split("=")[0] || "cookie";
      const attrNames = rawValue
        .split(";")
        .slice(1)
        .map((part) => part.trim().split("=")[0])
        .filter(Boolean)
        .slice(0, 10);
      return {
        name,
        value: `${cookieName}=<redacted>${attrNames.length ? `; attrs:${attrNames.join(",")}` : ""}`,
        sensitive: true
      };
    }

    if (lower === "cookie") {
      return {
        name,
        value: cookieNames(rawValue).length ? `names:${cookieNames(rawValue).join(",")}` : "<redacted>",
        sensitive: true
      };
    }

    if (/authorization|proxy-authorization|x-api-key|x-auth|x-csrf|x-xsrf|token|secret|session/i.test(lower)) {
      const scheme = rawValue.split(/\s+/)[0] || "value";
      return {
        name,
        value: `<redacted:${scheme}>`,
        sensitive: true
      };
    }

    return {
      name,
      value: truncate(rawValue),
      sensitive: false
    };
  }

  function sanitizeHeaders(headers) {
    return (headers || [])
      .map(sanitizeHeader)
      .filter(Boolean)
      .slice(0, 90);
  }

  function trimRequestTrackers() {
    if (requestByKey.size <= MAX_REQUEST_TRACKERS) return;
    const keys = [...requestByKey.keys()];
    for (const key of keys.slice(0, requestByKey.size - MAX_REQUEST_TRACKERS)) {
      requestByKey.delete(key);
    }
  }

  function baseRequest(details) {
    return {
      requestId: details.requestId,
      url: safeUrl(details.url),
      method: details.method || "GET",
      type: details.type || "other",
      frameId: details.frameId,
      parentFrameId: details.parentFrameId,
      initiator: safeUrl(details.initiator || details.originUrl || ""),
      documentUrl: safeUrl(details.documentUrl || ""),
      timeStamp: details.timeStamp || Date.now(),
      statusCode: details.statusCode || null,
      statusLine: details.statusLine || "",
      ip: details.ip || "",
      fromCache: Boolean(details.fromCache),
      requestHeaders: [],
      responseHeaders: [],
      error: ""
    };
  }

  function mergeRequest(existing, patch) {
    return {
      ...existing,
      ...patch,
      requestHeaders: patch.requestHeaders?.length ? patch.requestHeaders : existing.requestHeaders || [],
      responseHeaders: patch.responseHeaders?.length ? patch.responseHeaders : existing.responseHeaders || []
    };
  }

  async function upsertNetworkRequest(details, patch) {
    if (details.tabId < 0) return;
    const state = await getState(details.tabId);
    const key = keyFor(details.tabId, details.requestId);
    const existing = requestByKey.get(key) || baseRequest(details);
    const next = mergeRequest(existing, patch || {});
    requestByKey.set(key, next);
    trimRequestTrackers();

    const requests = state.network.requests;
    const index = requests.findIndex((item) => item.requestId === details.requestId);
    if (index >= 0) requests[index] = next;
    else requests.push(next);

    if (requests.length > MAX_REQUESTS_PER_TAB) {
      requests.splice(0, requests.length - MAX_REQUESTS_PER_TAB);
    }

    if (next.type === "main_frame") {
      state.network.mainDocument = next;
    }

    touch(state);
    await sessionSet(details.tabId, state);
    updateBadge(details.tabId, state).catch(() => {});
  }

  async function updateTabInfo(tabId) {
    try {
      const tab = await chrome.tabs.get(tabId);
      const state = await getState(tabId);
      state.tab = {
        id: tab.id,
        url: safeUrl(tab.url || ""),
        title: tab.title || "",
        favIconUrl: safeUrl(tab.favIconUrl || ""),
        status: tab.status || ""
      };
      touch(state);
      await sessionSet(tabId, state);
      return state.tab;
    } catch (_error) {
      return null;
    }
  }

  function mergeByFrame(items, incoming) {
    const index = items.findIndex((item) => item.frameId === incoming.frameId && item.url === incoming.url);
    if (index >= 0) items[index] = { ...items[index], ...incoming };
    else items.push(incoming);
    items.sort((a, b) => Number(Boolean(b.top)) - Number(Boolean(a.top)) || (a.frameId || 0) - (b.frameId || 0));
  }

  async function updateBadge(tabId, state) {
    if (!chrome.action?.setBadgeText) return;
    const analysis = WebalyzerAnalyzer.analyze(state);
    const count = analysis.technologies.length;
    await chrome.action.setBadgeBackgroundColor({ tabId, color: count ? "#2f7d68" : "#6f756f" });
    await chrome.action.setBadgeText({ tabId, text: count ? String(Math.min(count, 99)) : "" });
  }

  async function handleContentScan(message, sender) {
    const tabId = sender.tab?.id;
    if (tabId === undefined) return { ok: false };
    const state = await getState(tabId);
    const payload = message.payload || {};
    const frame = {
      ...payload,
      frameId: sender.frameId ?? payload.frameId ?? 0,
      top: sender.frameId === 0 || payload.top,
      url: safeUrl(payload.url || sender.url || ""),
      receivedAt: now()
    };
    mergeByFrame(state.frames, frame);
    touch(state);
    await updateTabInfo(tabId);
    await sessionSet(tabId, state);
    await updateBadge(tabId, state);
    return { ok: true };
  }

  async function handlePageProbe(message, sender) {
    const tabId = sender.tab?.id;
    if (tabId === undefined) return { ok: false };
    const state = await getState(tabId);
    const payload = message.payload || {};
    const probe = {
      ...payload,
      frameId: sender.frameId ?? payload.frameId ?? 0,
      top: sender.frameId === 0 || payload.top,
      url: safeUrl(payload.url || sender.url || ""),
      receivedAt: now()
    };
    mergeByFrame(state.pageProbes, probe);
    touch(state);
    await sessionSet(tabId, state);
    await updateBadge(tabId, state);
    return { ok: true };
  }

  async function injectContentScan(tabId) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId, allFrames: true },
        files: ["src/content.js"]
      });
    } catch (_error) {
      // Some pages are restricted. Existing content script may still have data.
    }

    try {
      await chrome.tabs.sendMessage(tabId, { type: "webalyzer:scanNow" });
    } catch (_error) {
      // No listener on restricted pages.
    }
  }

  async function injectMainWorldProbe(tabId) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId, allFrames: true },
        files: ["src/pageProbe.js"],
        world: "MAIN"
      });
    } catch (_error) {
      // MAIN world injection can fail on Chrome internal pages or restricted hosts.
    }
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function snapshot(tabId, options) {
    await updateTabInfo(tabId);
    if (options?.forceScan) {
      await injectContentScan(tabId);
      await injectMainWorldProbe(tabId);
      await wait(220);
    }
    const state = await getState(tabId);
    const analysis = WebalyzerAnalyzer.analyze(state);
    await updateBadge(tabId, state);
    return {
      ok: true,
      snapshot: state,
      analysis
    };
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const run = async () => {
      if (!message || typeof message !== "object") return { ok: false, error: "bad-message" };

      if (message.type === "webalyzer:contentScan") return handleContentScan(message, sender);
      if (message.type === "webalyzer:pageProbe") return handlePageProbe(message, sender);

      if (message.type === "webalyzer:getSnapshot") {
        const tabId = message.tabId ?? sender.tab?.id;
        if (tabId === undefined) return { ok: false, error: "no-tab" };
        return snapshot(tabId, { forceScan: Boolean(message.forceScan) });
      }

      if (message.type === "webalyzer:clearTab") {
        const tabId = message.tabId ?? sender.tab?.id;
        if (tabId === undefined) return { ok: false, error: "no-tab" };
        stateByTab.delete(tabId);
        for (const key of [...requestByKey.keys()]) {
          if (key.startsWith(`${tabId}:`)) requestByKey.delete(key);
        }
        await sessionRemove(tabId);
        try {
          await chrome.action.setBadgeText({ tabId, text: "" });
        } catch (_error) {
          // Ignore.
        }
        return { ok: true };
      }

      if (message.type === "webalyzer:openSidePanel") {
        const tabId = message.tabId ?? sender.tab?.id;
        if (tabId === undefined) return { ok: false, error: "no-tab" };
        await chrome.sidePanel.open({ tabId });
        return { ok: true };
      }

      return { ok: false, error: "unknown-message" };
    };

    run().then(sendResponse).catch((error) => {
      sendResponse({ ok: false, error: error?.message || String(error) });
    });
    return true;
  });

  function addWebRequestListener(event, listener, filter, extraInfoSpec) {
    try {
      if (extraInfoSpec) event.addListener(listener, filter, extraInfoSpec);
      else event.addListener(listener, filter);
    } catch (_error) {
      const fallback = (extraInfoSpec || []).filter((item) => item !== "extraHeaders");
      if (fallback.length && fallback.length !== (extraInfoSpec || []).length) {
        try {
          event.addListener(listener, filter, fallback);
        } catch (__error) {
          // Leave listener unavailable on unsupported browsers.
        }
      }
    }
  }

  addWebRequestListener(
    chrome.webRequest.onBeforeRequest,
    (details) => {
      upsertNetworkRequest(details, baseRequest(details)).catch(() => {});
    },
    { urls: ["<all_urls>"] }
  );

  addWebRequestListener(
    chrome.webRequest.onBeforeSendHeaders,
    (details) => {
      upsertNetworkRequest(details, {
        requestHeaders: sanitizeHeaders(details.requestHeaders)
      }).catch(() => {});
    },
    { urls: ["<all_urls>"] },
    ["requestHeaders", "extraHeaders"]
  );

  addWebRequestListener(
    chrome.webRequest.onHeadersReceived,
    (details) => {
      upsertNetworkRequest(details, {
        statusCode: details.statusCode || null,
        statusLine: details.statusLine || "",
        responseHeaders: sanitizeHeaders(details.responseHeaders)
      }).catch(() => {});
    },
    { urls: ["<all_urls>"] },
    ["responseHeaders", "extraHeaders"]
  );

  addWebRequestListener(
    chrome.webRequest.onCompleted,
    (details) => {
      upsertNetworkRequest(details, {
        statusCode: details.statusCode || null,
        statusLine: details.statusLine || "",
        ip: details.ip || "",
        fromCache: Boolean(details.fromCache),
        completedAt: now()
      }).then(async () => {
        if (details.tabId >= 0) {
          const state = await getState(details.tabId);
          state.network.totals.completed += 1;
          touch(state);
          await sessionSet(details.tabId, state);
        }
      }).catch(() => {});
    },
    { urls: ["<all_urls>"] }
  );

  addWebRequestListener(
    chrome.webRequest.onErrorOccurred,
    (details) => {
      upsertNetworkRequest(details, {
        error: details.error || "network-error",
        failedAt: now()
      }).then(async () => {
        if (details.tabId >= 0) {
          const state = await getState(details.tabId);
          state.network.totals.failed += 1;
          touch(state);
          await sessionSet(details.tabId, state);
        }
      }).catch(() => {});
    },
    { urls: ["<all_urls>"] }
  );

  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === "loading") {
      stateByTab.set(tabId, emptyState(tabId));
      sessionRemove(tabId).catch(() => {});
      try {
        chrome.action.setBadgeText({ tabId, text: "" });
      } catch (_error) {
        // Ignore.
      }
    }

    if (changeInfo.status === "complete") {
      updateTabInfo(tabId).catch(() => {});
      injectMainWorldProbe(tabId).catch(() => {});
    }
  });

  chrome.tabs.onRemoved.addListener((tabId) => {
    stateByTab.delete(tabId);
    sessionRemove(tabId).catch(() => {});
    for (const key of [...requestByKey.keys()]) {
      if (key.startsWith(`${tabId}:`)) requestByKey.delete(key);
    }
  });

  chrome.runtime.onInstalled.addListener(() => {
    try {
      const result = chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: false });
      result?.catch?.(() => {});
    } catch (_error) {
      // Ignore.
    }
  });
})();
