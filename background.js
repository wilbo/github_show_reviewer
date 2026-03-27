// Listen for extension installation or update
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    // Open options page when extension is newly installed
    chrome.runtime.openOptionsPage();
  }
  registerEnterpriseContentScripts();
});

// Register on browser startup
chrome.runtime.onStartup.addListener(() => {
  registerEnterpriseContentScripts();
});

// Re-register when enterprise settings change
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.enterpriseInstances) {
    registerEnterpriseContentScripts();
  }
});

// Dynamically register content scripts for enterprise GitHub domains
async function registerEnterpriseContentScripts() {
  // Unregister any previously registered enterprise scripts
  try {
    await chrome.scripting.unregisterContentScripts({
      ids: ["github-show-reviewer-enterprise"],
    });
  } catch (e) {
    // Script may not exist yet
  }

  const result = await chrome.storage.sync.get(["enterpriseInstances"]);
  const instances = result.enterpriseInstances || [];

  if (instances.length === 0) return;

  const matches = instances.map((i) => `https://${i.domain}/*/*`);

  try {
    await chrome.scripting.registerContentScripts([
      {
        id: "github-show-reviewer-enterprise",
        matches: matches,
        js: ["content.js"],
        css: ["style.css"],
        runAt: "document_idle",
      },
    ]);
    console.log(
      "[GitHub Show Reviewer] Registered enterprise content scripts for:",
      matches,
    );
  } catch (error) {
    console.error(
      "[GitHub Show Reviewer] Failed to register enterprise content scripts:",
      error,
    );
  }
}
