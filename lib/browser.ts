/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { chromium, Browser, BrowserContext, Page } from 'playwright';
import {
  detectLinuxDistro,
  findSystemChromiumPaths,
  getChromiumLaunchArgs,
  getDistroRemediationCommand,
  getEnvChromiumPath,
  getLinuxResourceTelemetry,
  purgeShmScratch,
  flushShmBufferPool,
  probeLinuxNativePdfCli,
  LinuxDistroInfo,
} from './linux.ts';

let browserInstance: Browser | null = null;
let isLaunching = false;
let launchPromise: Promise<Browser> | null = null;
let activeExecutablePath: string = 'playwright-bundled';
let activeDistroInfo: LinuxDistroInfo | null = null;

interface WarmContextSlot {
  context: BrowserContext;
  createdAt: number;
}

const TARGET_WARM_POOL_SIZE = 2;
const MAX_WARM_AGE_MS = 10 * 60 * 1000;
let warmContextPool: WarmContextSlot[] = [];
let isRefillingPool = false;
let poolHits = 0;
let poolMisses = 0;
let totalRendersServed = 0;
let lastRenderDurationMs = 0;
let lastRecycledAt: string | null = null;

export function getBrowserInfo() {
  if (!activeDistroInfo) {
    activeDistroInfo = detectLinuxDistro();
  }
  return {
    connected: Boolean(browserInstance && browserInstance.isConnected()),
    executable: activeExecutablePath,
    distro: activeDistroInfo,
    systemChromiumCandidates: findSystemChromiumPaths(),
    pool: getBrowserPoolMetrics(),
  };
}

export function getBrowserPoolMetrics() {
  return {
    connected: Boolean(browserInstance && browserInstance.isConnected()),
    executable: activeExecutablePath,
    targetPoolSize: TARGET_WARM_POOL_SIZE,
    warmContextsCount: warmContextPool.length,
    poolHits,
    poolMisses,
    totalRendersServed,
    lastRenderDurationMs,
    lastRecycledAt,
  };
}

async function createStandardContext(browser: Browser, options: {
  viewport?: { width: number; height: number };
  deviceScaleFactor?: number;
} = {}): Promise<BrowserContext> {
  return browser.newContext({
    viewport: options.viewport || { width: 1280, height: 960 },
    deviceScaleFactor: options.deviceScaleFactor || 2,
    ignoreHTTPSErrors: true,
    bypassCSP: true,
  });
}

async function refillWarmContextPool(): Promise<void> {
  if (isRefillingPool || !browserInstance || !browserInstance.isConnected()) return;
  const telemetry = getLinuxResourceTelemetry();
  if (
    telemetry.memoryPressure === 'critical' ||
    (telemetry.cgroup?.cgroupMemoryPercent !== null && telemetry.cgroup.cgroupMemoryPercent >= 90)
  ) {
    return;
  }
  isRefillingPool = true;
  try {
    const now = Date.now();
    // Prune stale contexts
    const fresh: WarmContextSlot[] = [];
    for (const slot of warmContextPool) {
      if (now - slot.createdAt < MAX_WARM_AGE_MS) {
        fresh.push(slot);
      } else {
        await slot.context.close().catch(() => {});
      }
    }
    warmContextPool = fresh;

    while (warmContextPool.length < TARGET_WARM_POOL_SIZE && browserInstance && browserInstance.isConnected()) {
      const ctx = await createStandardContext(browserInstance);
      warmContextPool.push({ context: ctx, createdAt: Date.now() });
    }
  } catch {
    // ignore refill errors during shutdown/recycle
  } finally {
    isRefillingPool = false;
  }
}

export async function drainWarmContextPool(): Promise<number> {
  const count = warmContextPool.length;
  const toClose = warmContextPool;
  warmContextPool = [];
  await Promise.all(toClose.map((s) => s.context.close().catch(() => {})));
  return count;
}

export async function recycleBrowserPool(fullBrowserRestart = false): Promise<{
  drainedContexts: number;
  shmPurged: Awaited<ReturnType<typeof purgeShmScratch>>;
  shmPoolFlushed: Awaited<ReturnType<typeof flushShmBufferPool>>;
  restartedBrowser: boolean;
}> {
  const drainedContexts = await drainWarmContextPool();
  const shmPurged = await purgeShmScratch();
  const shmPoolFlushed = await flushShmBufferPool();
  let restartedBrowser = false;
  if (fullBrowserRestart && browserInstance) {
    try {
      await browserInstance.close();
    } catch {
      // ignore
    }
    browserInstance = null;
    restartedBrowser = true;
  }
  lastRecycledAt = new Date().toISOString();
  probeLinuxNativePdfCli(false).catch(() => {});
  if (!fullBrowserRestart && browserInstance && browserInstance.isConnected()) {
    refillWarmContextPool().catch(() => {});
  }
  return { drainedContexts, shmPurged, shmPoolFlushed, restartedBrowser };
}

/**
 * Gets or initializes the shared Chromium singleton instance.
 * Supports Playwright bundled Chromium as well as system Chromium/Chrome
 * binaries on Fedora/RHEL and Debian/Ubuntu Linux distributions.
 */
export async function getBrowser(): Promise<Browser> {
  if (browserInstance && browserInstance.isConnected()) {
    return browserInstance;
  }

  if (isLaunching && launchPromise) {
    return launchPromise;
  }

  isLaunching = true;
  launchPromise = (async () => {
    try {
      await drainWarmContextPool();
      if (browserInstance) {
        try {
          await browserInstance.close();
        } catch {
          // ignore cleanup errors on dead instances
        }
        browserInstance = null;
      }

      const distro = detectLinuxDistro();
      activeDistroInfo = distro;
      const launchArgs = getChromiumLaunchArgs(distro);
      const envExecutable = getEnvChromiumPath();

      const candidates: Array<{ label: string; executablePath?: string }> = [];
      if (envExecutable) {
        candidates.push({ label: `env:${envExecutable}`, executablePath: envExecutable });
      }
      candidates.push({ label: 'playwright-bundled', executablePath: undefined });
      for (const sysPath of findSystemChromiumPaths()) {
        if (sysPath !== envExecutable) {
          candidates.push({ label: `system:${sysPath}`, executablePath: sysPath });
        }
      }

      const errors: string[] = [];
      for (const candidate of candidates) {
        try {
          console.log(
            `[Browser] Launching Chromium (${candidate.label}) on ${distro.distroName} (${distro.family}/${distro.arch})...`
          );
          const browser = await chromium.launch({
            headless: true,
            executablePath: candidate.executablePath,
            args: launchArgs,
          });

          browser.on('disconnected', () => {
            console.warn('[Browser] Chromium instance disconnected. Recycling on next request.');
            warmContextPool = [];
            browserInstance = null;
          });

          browserInstance = browser;
          activeExecutablePath = candidate.label;
          console.log(`[Browser] Chromium instance ready (${candidate.label}).`);
          // Lazily pre-warm context pool after launch
          setTimeout(() => {
            refillWarmContextPool().catch(() => {});
          }, 50);
          return browser;
        } catch (err: any) {
          const msg = err?.message || String(err);
          console.warn(`[Browser] Failed candidate "${candidate.label}": ${msg.split('\n')[0]}`);
          errors.push(`${candidate.label}: ${msg.split('\n')[0]}`);
        }
      }

      const fixCmd = getDistroRemediationCommand(distro.family);
      throw new Error(
        `Unable to launch Chromium on ${distro.distroName} (${distro.family}). ` +
          `Tried ${candidates.length} candidate(s): [${errors.join(' | ')}]. ` +
          `Run the following command to install required dependencies:\n${fixCmd}`
      );
    } finally {
      isLaunching = false;
      launchPromise = null;
    }
  })();

  return launchPromise;
}

/**
 * Creates or leases a pre-warmed isolated browser context and page optimized for PDF rendering.
 */
export async function createRenderPage(options: {
  viewport?: { width: number; height: number };
  deviceScaleFactor?: number;
  emulateMedia?: 'screen' | 'print';
} = {}): Promise<{ context: BrowserContext; page: Page; cleanup: () => Promise<void>; fromWarmPool: boolean }> {
  const startMs = Date.now();
  const browser = await getBrowser();

  // Check Linux resource governor before leasing
  const telemetry = getLinuxResourceTelemetry();
  if (telemetry.memoryPressure === 'critical' && warmContextPool.length > 0) {
    await drainWarmContextPool();
  }

  const usesDefaultGeometry = !options.viewport && !options.deviceScaleFactor;
  let context: BrowserContext | undefined;
  let fromWarmPool = false;

  if (usesDefaultGeometry && warmContextPool.length > 0) {
    const slot = warmContextPool.shift();
    if (slot) {
      context = slot.context;
      fromWarmPool = true;
      poolHits++;
    }
  }

  if (!context) {
    poolMisses++;
    context = await createStandardContext(browser, options);
  }

  const page = await context.newPage();

  if (options.emulateMedia) {
    await page.emulateMedia({ media: options.emulateMedia });
  }

  totalRendersServed++;

  const cleanup = async () => {
    lastRenderDurationMs = Math.max(1, Date.now() - startMs);
    try {
      await page.close().catch(() => {});
      await context.close().catch(() => {});
    } catch (err) {
      console.error('[Browser] Error during page cleanup:', err);
    } finally {
      refillWarmContextPool().catch(() => {});
    }
  };

  return { context, page, cleanup, fromWarmPool };
}

/**
 * Gracefully closes the Chromium instance when server terminates.
 */
export async function closeBrowser(): Promise<void> {
  await drainWarmContextPool();
  if (browserInstance) {
    console.log('[Browser] Closing Chromium instance...');
    try {
      await browserInstance.close();
    } catch (err) {
      console.error('[Browser] Error closing browser:', err);
    }
    browserInstance = null;
  }
}

// Register process exit listeners for graceful teardown
process.on('SIGINT', async () => {
  await closeBrowser();
});
process.on('SIGTERM', async () => {
  await closeBrowser();
});

