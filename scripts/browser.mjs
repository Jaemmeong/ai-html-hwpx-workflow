// Playwright 크로미움 실행기: BROWSER_PATH → 설치된 Chrome/Edge → ms-playwright 캐시 순으로 탐색 (macOS · Windows · Linux)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

function installedBrowsers() {
  if (process.platform === 'darwin') return [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ];
  if (process.platform === 'win32') {
    const roots = [process.env['PROGRAMFILES'], process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
    return roots.flatMap(r => [
      path.join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(r, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ]);
  }
  return ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
}

function playwrightCache() {
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH
    || (process.platform === 'darwin' ? path.join(os.homedir(), 'Library/Caches/ms-playwright')
      : process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
      : path.join(os.homedir(), '.cache/ms-playwright'));
  if (!fs.existsSync(cache)) return [];
  const exes = [];
  for (const sub of ['chrome-mac-arm64', 'chrome-mac', 'chrome-mac-x64'])
    for (const app of ['Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'Chromium.app/Contents/MacOS/Chromium'])
      exes.push(path.join(sub, app));
  exes.push('chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-linux64/chrome', 'chrome-linux/chrome');
  return fs.readdirSync(cache).filter(d => d.startsWith('chromium-')).sort().reverse()
    .flatMap(d => exes.map(e => path.join(cache, d, e)));
}

export async function launchBrowser() {
  if (process.env.BROWSER_PATH) return chromium.launch({ executablePath: process.env.BROWSER_PATH });
  for (const p of [...installedBrowsers(), ...playwrightCache()]) if (fs.existsSync(p)) return chromium.launch({ executablePath: p });
  return chromium.launch();
}
