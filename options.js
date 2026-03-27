// オプション画面のロジック
// ステータスメッセージを表示
function showStatus(elementId, type, message) {
  const statusDiv = document.getElementById(elementId);
  statusDiv.className = `status ${type}`;
  statusDiv.textContent = message;
  statusDiv.style.display = "block";
}

// ページ読み込み時にエンタープライズ設定を復元
document.addEventListener("DOMContentLoaded", async () => {
  try {
    const result = await chrome.storage.sync.get(["enterpriseInstances"]);
    const instances = result.enterpriseInstances || [];
    if (instances.length > 0) {
      document.getElementById("enterprise-domain").value =
        instances[0].domain || "";
    }
  } catch (error) {
    console.error("Failed to load enterprise settings:", error);
  }
});

// 保存ボタンのクリックイベント (GitHub.com)
document.getElementById("save").addEventListener("click", async () => {
  const tokenInput = document.getElementById("token");
  const token = tokenInput.value.trim();

  // 入力チェック
  if (!token) {
    showStatus("status", "error", "Please enter a token.");
    return;
  }

  // トークンの形式チェック（旧:ghp_, 新:github_pat_）
  if (
    !token.startsWith("ghp_") &&
    !token.startsWith("github_pat_") &&
    token.length < 40
  ) {
    showStatus(
      "status",
      "error",
      "Invalid token format. Please enter a valid GitHub Personal Access Token.",
    );
    return;
  }

  try {
    // Chrome storageに保存
    await chrome.storage.sync.set({ githubToken: token });
    showStatus(
      "status",
      "success",
      "Token saved! Visit any GitHub Pull Request page to see reviewers.",
    );
  } catch (error) {
    console.error("Failed to save token:", error);
    showStatus("status", "error", "Failed to save token: " + error.message);
  }
});

// 保存ボタンのクリックイベント (Enterprise)
document
  .getElementById("save-enterprise")
  .addEventListener("click", async () => {
    const domain = document.getElementById("enterprise-domain").value.trim();
    const token = document.getElementById("enterprise-token").value.trim();

    if (!domain) {
      showStatus(
        "enterprise-status",
        "error",
        "Please enter an enterprise domain.",
      );
      return;
    }

    if (/[\s\/]/.test(domain)) {
      showStatus(
        "enterprise-status",
        "error",
        "Please enter a valid domain (e.g., github.company.com).",
      );
      return;
    }

    if (!token) {
      showStatus(
        "enterprise-status",
        "error",
        "Please enter a token for the enterprise instance.",
      );
      return;
    }

    try {
      // Request host permission for the enterprise domain
      const granted = await chrome.permissions.request({
        origins: [`https://${domain}/*`],
      });

      if (!granted) {
        showStatus(
          "enterprise-status",
          "error",
          "Permission denied. The extension needs access to the enterprise domain.",
        );
        return;
      }

      // Save enterprise instance
      await chrome.storage.sync.set({
        enterpriseInstances: [{ domain, token }],
      });
      showStatus(
        "enterprise-status",
        "success",
        `Enterprise settings saved for ${domain}!`,
      );
    } catch (error) {
      console.error("Failed to save enterprise settings:", error);
      showStatus(
        "enterprise-status",
        "error",
        "Failed to save: " + error.message,
      );
    }
  });

// 削除ボタン (Enterprise)
document
  .getElementById("remove-enterprise")
  .addEventListener("click", async () => {
    try {
      const result = await chrome.storage.sync.get(["enterpriseInstances"]);
      const instances = result.enterpriseInstances || [];

      for (const instance of instances) {
        try {
          await chrome.permissions.remove({
            origins: [`https://${instance.domain}/*`],
          });
        } catch (e) {
          // Ignore removal errors
        }
      }

      await chrome.storage.sync.remove("enterpriseInstances");
      document.getElementById("enterprise-domain").value = "";
      document.getElementById("enterprise-token").value = "";
      showStatus(
        "enterprise-status",
        "success",
        "Enterprise settings removed.",
      );
    } catch (error) {
      console.error("Failed to remove enterprise settings:", error);
      showStatus(
        "enterprise-status",
        "error",
        "Failed to remove: " + error.message,
      );
    }
  });
