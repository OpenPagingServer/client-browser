(async function captureOpenPagingSession() {
  async function waitForConfiguredOrigin() {
    const current = await extensionApi.storage.local.get(["origin"]);
    if (current.origin) return current.origin;
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        extensionApi.storage.onChanged.removeListener(listener);
        resolve("");
      }, 15000);
      function listener(changes, areaName) {
        if (areaName !== "local" || !changes.origin?.newValue) return;
        clearTimeout(timeout);
        extensionApi.storage.onChanged.removeListener(listener);
        resolve(changes.origin.newValue);
      }
      extensionApi.storage.onChanged.addListener(listener);
    });
  }

  const origin = await waitForConfiguredOrigin();
  if (!origin || location.origin !== origin) return;

  let extensionDisabled = false;
  function syncReceiverState() {
    window.postMessage({
      source: "ops-extension-content",
      type: "SET_RECEIVER_ENABLED",
      enabled: !extensionDisabled
    }, location.origin);
  }
  async function refreshDisabledState() {
    const state = await extensionApi.runtime.sendMessage({ type: "GET_STATE" }).catch(() => null);
    extensionDisabled = state?.extensionDisabled === true;
    syncReceiverState();
  }
  await refreshDisabledState();
  extensionApi.storage.onChanged.addListener((_changes, areaName) => {
    if (areaName === "local" || areaName === "managed") refreshDisabledState();
  });

  await extensionApi.runtime.sendMessage({ type: "ENABLE_PAGE_BRIDGE" }).catch(() => {});
  syncReceiverState();

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.data?.source !== "ops-browser-extension") return;
    if (event.data.type === "OPEN_EXTENSION_POPUP") extensionApi.runtime.sendMessage({ type: "OPEN_EXTENSION_POPUP" }).catch(() => {});
    if (event.data.type === "WEB_SESSION" && !extensionDisabled && event.data.session?.token) {
      extensionApi.runtime.sendMessage({ type: "WEB_SESSION", session: event.data.session }).catch(() => {});
    }
    if (event.data.type === "WEB_LOGOUT" && !extensionDisabled) {
      extensionApi.runtime.sendMessage({ type: "WEB_LOGOUT" }).catch(() => {});
    }
  });
})();
