#!/usr/bin/env node
/* ============================================================================
   shot-cdp.mjs —— 用 CDP 精确设置视口后截图

   为什么不用 shot.ps1：headless Chrome 对 --window-size 有最小宽度（实测 390 会被拉到 512），
   窄屏截图会被裁切、造成"假溢出"。这里用 Emulation.setDeviceMetricsOverride 精确设视口，
   并额外输出 scrollWidth，用来判断是否真的有横向溢出。

   用法：
     node tools/verify/shot-cdp.mjs <page> <outDir> <width> <height> [label=#/hash ...]

   例：
     node tools/verify/shot-cdp.mjs eras/gaslight-1891/index.html _shots 390 844 board= reading=#/case/1
   ========================================================================== */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const CANDIDATES = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);

const [pageArg, outArg, widthArg, heightArg, ...stateArgs] = process.argv.slice(2);
if (!pageArg || !outArg || !widthArg || !heightArg) {
  console.error('用法: node shot-cdp.mjs <page> <outDir> <width> <height> [label=#/hash ...]');
  process.exit(2);
}
const width = Number(widthArg);
const height = Number(heightArg);
const page = resolve(pageArg);
if (!existsSync(page)) { console.error('页面不存在: ' + page); process.exit(2); }
const outDir = resolve(outArg);
mkdirSync(outDir, { recursive: true });

const browser = CANDIDATES.find((p) => existsSync(p));
if (!browser) { console.error('找不到 Chrome/Edge，可设置 CHROME 环境变量'); process.exit(2); }

const states = stateArgs.length ? stateArgs : ['board='];
const baseUrl = 'file:///' + page.replace(/\\/g, '/');

const child = spawn(browser, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--remote-debugging-port=0', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });

let stderr = '';
child.stderr.on('data', (buf) => { stderr += buf.toString(); });
const wsUrl = await (async () => {
  for (let i = 0; i < 100; i++) {
    const m = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderr);
    if (m) return m[1];
    await sleep(100);
  }
  return null;
})();
if (!wsUrl) { console.error('浏览器未提供 DevTools 地址\n' + stderr); child.kill(); process.exit(1); }

const ws = new WebSocket(wsUrl);
await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });

let nextId = 1;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { ok, fail } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) fail(new Error(JSON.stringify(msg.error)));
    else ok(msg.result);
  }
};
const send = (method, params = {}, sessionId) => new Promise((ok, fail) => {
  const id = nextId++;
  pending.set(id, { ok, fail });
  const payload = { id, method, params };
  if (sessionId) payload.sessionId = sessionId;
  ws.send(JSON.stringify(payload));
});

let sessionId = null;

try {
  // 浏览器级 WS 不能直接发 Page.*：先建页面 target，再 attach（flatten 模式）
  const created = await send('Target.createTarget', { url: 'about:blank' });
  const attached = await send('Target.attachToTarget', { targetId: created.targetId, flatten: true });
  sessionId = attached.sessionId;

  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 2, mobile: width < 620,
  }, sessionId);

  let index = 0;
  for (const spec of states) {
    const eq = spec.indexOf('=');
    const label = (eq < 0 ? spec : spec.slice(0, eq)) || 'state';
    const hash = eq < 0 ? '' : spec.slice(eq + 1);
    const url = baseUrl + hash;
    index += 1;

    await send('Page.navigate', { url }, sessionId);
    await sleep(1800); // 字体 + 入场动画
    await sleep(500);

    const probe = await send('Runtime.evaluate', {
      expression: 'JSON.stringify({innerWidth:window.innerWidth, scrollWidth:document.documentElement.scrollWidth, bodyScroll:document.body.scrollWidth})',
      returnByValue: true,
    }, sessionId);
    const metrics = JSON.parse(probe.result.value);
    const overflow = metrics.scrollWidth > metrics.innerWidth + 1;
    console.log('  [' + label + '] viewport=' + metrics.innerWidth + ' scrollWidth=' + metrics.scrollWidth + (overflow ? '  [XX] 横向溢出' : '  [OK] 无横向溢出'));

    const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true }, sessionId);
    const file = resolve(outDir, String(index).padStart(2, '0') + '-' + label + '-' + width + '.png');
    writeFileSync(file, Buffer.from(shot.data, 'base64'));
    console.log('  [OK] ' + file);
  }
} finally {
  try { await send('Browser.close'); } catch (e) { /* ignore */ }
  ws.close();
  child.kill();
}
