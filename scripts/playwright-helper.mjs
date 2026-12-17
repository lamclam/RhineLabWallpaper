import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const defaultBrowserArgs = [
  "--use-angle=d3d11",
  "--enable-gpu",
  "--ignore-gpu-blocklist",
];

/** Load Playwright from PLAYWRIGHT_MODULE, node_modules, or local .tools fallback. */
export async function loadPlaywright() {
  if (process.env.PLAYWRIGHT_MODULE) {
    const mod = await import(
      pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href
    );
    return mod.chromium ? mod : mod.default;
  }
  try {
    const mod = await import("playwright");
    return mod.chromium ? mod : mod.default;
  } catch {
    for (const candidate of [
      ".tools/playwright/node_modules/playwright/index.js",
      "../../.tools/playwright/node_modules/playwright/index.js",
    ]) {
      if (existsSync(resolve(candidate))) {
        const mod = await import(pathToFileURL(resolve(candidate)).href);
        return mod.chromium ? mod : mod.default;
      }
    }
    throw new Error(
      "Playwright module not found. Set PLAYWRIGHT_MODULE or install playwright.",
    );
  }
}

/** Launch headless Chromium using REVIEW_CHANNEL or Chrome -> Edge fallback. */
export async function launchBrowser(chromium, args = defaultBrowserArgs) {
  const options = { headless: true, ...(args?.length ? { args } : {}) };
  if (process.env.REVIEW_CHANNEL) {
    return chromium.launch({ channel: process.env.REVIEW_CHANNEL, ...options });
  }
  try {
    return await chromium.launch({ channel: "chrome", ...options });
  } catch {
    return chromium.launch({ channel: "msedge", ...options });
  }
}
