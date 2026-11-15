/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import {
  detectLinuxDistro,
  findSystemChromiumPaths,
  getDistroRemediationCommand,
  getEnvChromiumPath,
  resolveDataDirs,
} from '../lib/linux.ts';
import { getBrowser, getBrowserInfo, closeBrowser } from '../lib/browser.ts';

async function runDoctor() {
  console.log('=================================================');
  console.log('HTML2PDF Studio - System Compatibility Doctor');
  console.log('=================================================');

  const distro = detectLinuxDistro();
  const { outputDir, uploadsDir } = resolveDataDirs();
  const envChromium = getEnvChromiumPath();
  const systemPaths = findSystemChromiumPaths();

  console.log(`Node.js:          ${process.version}`);
  console.log(`Platform / Arch:  ${distro.platform} / ${distro.arch}`);
  console.log(`Distro:           ${distro.distroName} (family: ${distro.family})`);
  console.log(`Container / SELinux: container=${distro.isContainer}, selinuxEnforcing=${distro.selinuxEnforcing}`);
  console.log(`Env Chromium:     ${envChromium || '(none)'}`);
  console.log(`System Chromium:  ${systemPaths.length > 0 ? systemPaths.join(', ') : '(none detected)'}`);

  for (const dir of [outputDir, uploadsDir]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.accessSync(dir, fs.constants.W_OK);
    console.log(`Writable Dir:     ${dir} (OK)`);
  }

  try {
    await getBrowser();
    const info = getBrowserInfo();
    console.log(`Chromium Launch:  SUCCESS (${info.executable})`);
    await closeBrowser();
    console.log('=================================================');
    console.log('All checks passed! System is ready.');
    process.exit(0);
  } catch (err: any) {
    console.error(`Chromium Launch:  FAILED`);
    console.error(err?.message || err);
    console.error('\nRecommended fix for your system:');
    console.error(`  ${getDistroRemediationCommand(distro.family)}`);
    process.exit(1);
  }
}

runDoctor();
