const isFirefox = chrome.runtime.getURL("").startsWith("moz-extension:");
const extensionApi = isFirefox ? browser : chrome;
