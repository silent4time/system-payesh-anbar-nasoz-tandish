// اجرا: node --experimental-detect-module --test test/inventory-zero.test.js
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  applyInventoryLoad,
  buildOutputs,
  effectiveSourceQty,
  inventoryFromSheets,
  readTable,
  readWorkbook,
  resolveInventoryLoad,
  unzip,
  workbookBlob,
} from "../app.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function cells(values) {
  return values.map((value) => ({ value }));
}

const sourceRows = [
  cells(["کد دسته بندی", "شناسه مواد", "شرح کالا", "کلید واژه", "موجودی"]),
  cells(["1207", "ID000001", "شرح اول", "کلید-الف", 10]),
  cells(["1451", "ID000002", "شرح دوم", "کلید-ب", 25]),
  cells(["1451", "id000002", "شرح تکراری", "کلید-تکرار", 3]),
  cells(["1581", "ID000003", "شرح سوم", "کلید-ج", 0]),
  cells(["1603", "ID000004", "شرح چهارم & ویژه", "کلید-د", 7]),
];

const inventoryRows = [
  cells(["کد دسته بندی", "شناسه مواد", "شرح کالا", "موجودی"]),
  cells(["1207", "ID000001", "شرح اول", 8]),
  cells(["1581", "ID000003", "شرح سوم", 0]),
  cells(["9999", "ID000099", "فقط در موجودی", 4]),
];

async function sheetBytes(name, rows) {
  const blob = await workbookBlob(name, rows);
  return new Uint8Array(await blob.arrayBuffer());
}

async function loadPair() {
  const sourceBytes = await sheetBytes("منبع", sourceRows);
  const inventoryBytes = await sheetBytes("موجودی", inventoryRows);
  const sourceTable = readTable(await readWorkbook(sourceBytes));
  const inventory = inventoryFromSheets(await readWorkbook(inventoryBytes));
  return { sourceBytes, inventoryBytes, sourceTable, inventory };
}

async function updatedSource(packed) {
  const outer = await unzip(packed.bytes);
  const name = [...outer.keys()].find((key) => key.endsWith("منبع_بروزشده.xlsx"));
  assert.ok(name, "خروجی منبع بروزشده داخل پوشه نیست");
  const inner = await unzip(outer.get(name));
  const xml = new TextDecoder().decode(inner.get("xl/worksheets/sheet1.xml"));
  const table = readTable(await readWorkbook(outer.get(name)));
  return { xml, table };
}

function qtyOf(table, id, name) {
  const row = table.rows.find((item) => String(item[table.map.id]).toUpperCase() === id && item[table.map.item] === name);
  assert.ok(row, `${id} / ${name} در منبع بروزشده نیست`);
  return row[table.map.qty];
}

test("effectiveSourceQty صفر می‌کند ولی ردیف و مقدار قبلی منبع را عوض نمی‌کند", () => {
  const row = ["1451", "id000002", "شرح دوم", "کلید-ب", 25];
  const map = { id: 1, qty: 4 };
  const inventory = { byId: new Map([["ID000001", 8], ["ID000003", 0]]) };
  assert.equal(effectiveSourceQty(row, map, inventory, true), 0);
  assert.equal(effectiveSourceQty(row, map, inventory, false), 25);
  assert.equal(row[4], 25);
  assert.equal(effectiveSourceQty(["1207", "ID000001", "شرح اول", "کلید-الف", 10], map, inventory, true), 8);
  assert.equal(effectiveSourceQty(["1581", "ID000003", "شرح سوم", "کلید-ج", 4], map, inventory, true), 0);
});

test("آپلود نامعتبر و بازیابی بدون پرچم چیزی را صفر نمی‌کنند", async () => {
  const { inventoryBytes, inventory } = await loadPair();
  const previous = inventory;
  const bad = new Uint8Array([1, 2, 3, 4]);

  const failedUpload = await resolveInventoryLoad({ inventory: previous, zeroAbsent: false }, bad, { type: "upload" });
  assert.equal(failedUpload.accepted, false);
  assert.equal(failedUpload.inventory, previous);
  assert.equal(failedUpload.zeroAbsent, false);
  assert.match(failedUpload.error.message, /قابل خواندن/);

  const empty = await sheetBytes("خالی", [cells(["کد دسته بندی", "شناسه مواد", "شرح کالا", "موجودی"])]);
  const emptyUpload = await resolveInventoryLoad({ inventory: previous, zeroAbsent: true }, empty, { type: "upload" });
  assert.equal(emptyUpload.accepted, false);
  assert.equal(emptyUpload.error.message, "ردیف کالا پیدا نشد");
  assert.equal(emptyUpload.inventory, previous);
  assert.equal(emptyUpload.zeroAbsent, true);

  const uploaded = await resolveInventoryLoad({ inventory: null, zeroAbsent: false }, inventoryBytes, { type: "upload" });
  assert.equal(uploaded.accepted, true);
  assert.equal(uploaded.zeroAbsent, true);
  assert.equal(uploaded.inventory.byId.has("ID000002"), false);
  assert.equal(uploaded.inventory.byId.get("ID000001"), 8);

  const oldSave = { name: "inv-old.xlsx", data: "abc" };
  assert.equal(oldSave.zeroAbsent === true, false);
  const restoredOld = await resolveInventoryLoad(
    { inventory: previous, zeroAbsent: true },
    inventoryBytes,
    { type: "restore", zeroAbsent: oldSave.zeroAbsent === true },
  );
  assert.equal(restoredOld.accepted, true);
  assert.equal(restoredOld.zeroAbsent, false);
  assert.equal(restoredOld.inventory.byId.has("ID000002"), false);

  const restoredNew = applyInventoryLoad(restoredOld, restoredOld.inventory, { type: "restore", zeroAbsent: true });
  assert.equal(restoredNew.zeroAbsent, true);

  const restoredBad = await resolveInventoryLoad(
    { inventory: previous, zeroAbsent: false },
    bad,
    { type: "restore", zeroAbsent: true },
  );
  assert.equal(restoredBad.accepted, false);
  assert.equal(restoredBad.inventory, previous);
  assert.equal(restoredBad.zeroAbsent, false);
});

test("منبع بروزشده برای آپلود جدید صفر عددی می‌نویسد و بدون پرچم مقدار قبلی را نگه می‌دارد", async () => {
  const { sourceTable, inventory } = await loadPair();
  const before = JSON.stringify(sourceTable.rows);
  const linesBefore = JSON.stringify(inventory.lines);

  const packed = await buildOutputs({
    inventory,
    sourceTable,
    slab: 100,
    billet: 70,
    bloom: 0,
    days: 30,
    when: new Date("2026-12-15T12:00:00Z"),
    rates: {},
    requirementDays: { domestic: 40, foreign: 180 },
    zeroAbsent: true,
  });
  assert.equal(JSON.stringify(sourceTable.rows), before);
  assert.equal(JSON.stringify(inventory.lines), linesBefore);
  assert.equal(packed.matched, 2);
  assert.equal(packed.changed, 4);

  const { xml, table } = await updatedSource(packed);
  assert.equal(table.rows.length, sourceTable.rows.length);
  assert.equal(table.rows.some((row) => String(row[table.map.id]).toUpperCase() === "ID000099"), false);

  assert.equal(qtyOf(table, "ID000001", "شرح اول"), 8);
  assert.equal(typeof qtyOf(table, "ID000001", "شرح اول"), "number");
  const missing = qtyOf(table, "ID000002", "شرح دوم");
  const duplicate = qtyOf(table, "ID000002", "شرح تکراری");
  const explicitZero = qtyOf(table, "ID000003", "شرح سوم");
  const otherMissing = qtyOf(table, "ID000004", "شرح چهارم & ویژه");
  for (const qty of [missing, duplicate, explicitZero, otherMissing]) {
    assert.equal(qty, 0);
    assert.equal(typeof qty, "number");
  }
  const ampersand = table.rows.find((row) => row[table.map.id] === "ID000004");
  assert.equal(ampersand[table.map.category], "1603");
  assert.equal(ampersand[table.map.item], "شرح چهارم & ویژه");
  assert.equal(ampersand[3], "کلید-د");
  const duplicateRow = table.rows.find((row) => row[table.map.item] === "شرح تکراری");
  assert.equal(duplicateRow[3], "کلید-تکرار");
  assert.equal(duplicateRow[table.map.category], "1451");

  assert.match(xml, /<c r="E2" s="3"><v>8<\/v><\/c>/);
  assert.match(xml, /<c r="E3" s="3"><v>0<\/v><\/c>/);
  assert.match(xml, /<c r="E4" s="3"><v>0<\/v><\/c>/);
  assert.match(xml, /<c r="E5" s="2"><v>0<\/v><\/c>/);
  assert.match(xml, /<c r="E6" s="3"><v>0<\/v><\/c>/);
  assert.match(xml, /شرح چهارم &amp; ویژه/);

  const kept = await buildOutputs({
    inventory,
    sourceTable,
    slab: 100,
    billet: 70,
    bloom: 0,
    days: 30,
    when: new Date("2026-12-15T12:00:00Z"),
    rates: {},
    requirementDays: { domestic: 40, foreign: 180 },
    zeroAbsent: false,
  });
  assert.equal(kept.matched, 2);
  assert.equal(kept.changed, 1);
  const old = await updatedSource(kept);
  assert.equal(qtyOf(old.table, "ID000001", "شرح اول"), 8);
  assert.equal(qtyOf(old.table, "ID000002", "شرح دوم"), 25);
  assert.equal(typeof qtyOf(old.table, "ID000002", "شرح دوم"), "number");
  assert.equal(qtyOf(old.table, "ID000002", "شرح تکراری"), 3);
  assert.equal(qtyOf(old.table, "ID000004", "شرح چهارم & ویژه"), 7);
  assert.match(old.xml, /<c r="E3" s="2"><v>25<\/v><\/c>/);
  assert.equal(JSON.stringify(sourceTable.rows), before);
});

test("صفحه بازیابی را آپلود جدید حساب نمی‌کند و index.html ساخته شده است", () => {
  const ui = readFileSync(path.join(root, "page-ui.js"), "utf8");
  const boot = ui.slice(ui.indexOf("async function boot"), ui.lastIndexOf("boot();"));
  assert.doesNotMatch(boot, /rememberStock\s*\(/);
  assert.match(boot, /type:\s*"restore"/);
  assert.match(boot, /lastFiles\.inventory\.zeroAbsent === true/);
  const upload = ui.slice(ui.indexOf('getElementById("inv")'), ui.indexOf('getElementById("src")'));
  const acceptAt = upload.indexOf("!next.accepted");
  const rememberAt = upload.indexOf("rememberStock(");
  assert.ok(acceptAt > 0 && rememberAt > acceptAt);
  assert.match(upload, /type:\s*"upload"/);
  assert.match(upload, /zeroAbsent:\s*next\.zeroAbsent/);

  const html = readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /async function resolveInventoryLoad/);
  assert.match(html, /function effectiveSourceQty/);
  assert.match(html, /zeroAbsentSourceItems/);
  assert.doesNotMatch(html, /export function effectiveSourceQty/);
  const builtBoot = html.slice(html.indexOf("async function boot"), html.lastIndexOf("boot();"));
  assert.doesNotMatch(builtBoot, /rememberStock\s*\(/);

  const readme = readFileSync(path.join(root, "README.md"), "utf8");
  const notes = readFileSync(path.join(root, "whats_new.md"), "utf8");
  assert.match(readme, /version-1\.1\.1/);
  assert.match(readme, /system-payesh-anbar-nasoz-tandish-v1\.1\.1\.zip/);
  assert.match(notes, /system-payesh-anbar-nasoz-tandish-v1\.1\.1\.zip/);
  assert.match(notes, /صفر/);
});

const chromeBin = ["/usr/local/bin/google-chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((item) => existsSync(item));

function launchChrome(userDataDir) {
  return new Promise((resolve, reject) => {
    const proc = spawn(chromeBin, [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      `--user-data-dir=${userDataDir}`,
      "--remote-debugging-port=0",
      "--no-first-run",
      "--no-default-browser-check",
      "about:blank",
    ], { stdio: ["ignore", "pipe", "pipe"] });
    let buf = "";
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      reject(new Error(`devtools باز نشد: ${buf}`));
    }, 15000);
    const onData = (chunk) => {
      buf += chunk.toString();
      const match = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (!match) return;
      clearTimeout(timer);
      proc.stdout.off("data", onData);
      proc.stderr.off("data", onData);
      resolve({ proc, wsUrl: match[1] });
    };
    proc.stdout.on("data", onData);
    proc.stderr.on("data", onData);
    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`chrome بسته شد (${code}): ${buf}`));
    });
  });
}

function serve(dir) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const file = path.join(dir, decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname));
    if (!file.startsWith(dir)) {
      res.writeHead(403);
      res.end();
      return;
    }
    try {
      const body = readFileSync(file);
      const type = file.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream";
      res.writeHead(200, { "content-type": type });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("missing");
    }
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function cdpClient(ws) {
  let next = 1;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener("message", async (ev) => {
    let raw = ev.data;
    if (typeof raw !== "string") raw = typeof raw?.text === "function" ? await raw.text() : String(raw);
    const msg = JSON.parse(raw);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
      return;
    }
    if (msg.method) for (const listener of listeners) listener(msg);
  });
  return {
    send(method, params = {}, sessionId) {
      const id = next++;
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      ws.send(JSON.stringify(payload));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    },
    wait(method, sessionId) {
      return new Promise((resolve) => {
        const listener = (msg) => {
          if (msg.method !== method || (sessionId && msg.sessionId !== sessionId)) return;
          listeners.splice(listeners.indexOf(listener), 1);
          resolve(msg.params);
        };
        listeners.push(listener);
      });
    },
  };
}

test("مرورگر: بازیابی فایل قبلی صفر نمی‌کند و آپلود جدید صفر می‌کند", { timeout: 60000, skip: chromeBin ? false : "chrome نصب نیست" }, async () => {
  const { sourceBytes, inventoryBytes } = await loadPair();
  const dir = await mkdtemp(path.join(tmpdir(), "payesh-zero-"));
  const sourcePath = path.join(dir, "source-old.xlsx");
  const inventoryPath = path.join(dir, "inv-new.xlsx");
  const badPath = path.join(dir, "bad.xlsx");
  await writeFile(sourcePath, sourceBytes);
  await writeFile(inventoryPath, inventoryBytes);
  await writeFile(badPath, Buffer.from("this is not an excel file"));
  const memory = {
    date: "1404-09-24",
    items: { KEEPME: { qty: 1, name: "نگه", category: "1", keyword: "" } },
    incoming: [],
    title: "ورودی کالا تا تاریخ 1404-09-24",
    note: "SENTINEL-NO-UPLOAD",
    fingerprint: "KEEPME:1",
  };
  const savedFiles = {
    source: { name: "source-old.xlsx", data: Buffer.from(sourceBytes).toString("base64") },
    inventory: { name: "inv-old.xlsx", data: Buffer.from(inventoryBytes).toString("base64") },
  };
  const init = `if (!localStorage.getItem("refractory-stock-last-files")) localStorage.setItem("refractory-stock-last-files", ${JSON.stringify(JSON.stringify(savedFiles))});
if (!localStorage.getItem("refractory-stock-memory")) localStorage.setItem("refractory-stock-memory", ${JSON.stringify(JSON.stringify(memory))});`;
  const server = await serve(root);
  const port = server.address().port;
  const profile = await mkdtemp(path.join(tmpdir(), "payesh-chrome-"));
  let chrome;
  let ws;
  try {
    chrome = await launchChrome(profile);
    ws = new WebSocket(chrome.wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });
    const cdp = cdpClient(ws);
    const created = await cdp.send("Target.createTarget", { url: "about:blank" });
    const attached = await cdp.send("Target.attachToTarget", { targetId: created.targetId, flatten: true });
    const sessionId = attached.sessionId;
    const send = (method, params) => cdp.send(method, params, sessionId);
    await send("Page.enable");
    await send("Runtime.enable");
    await send("DOM.enable");
    await send("Page.addScriptToEvaluateOnNewDocument", { source: init });
    const loaded = cdp.wait("Page.loadEventFired", sessionId);
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/index.html` });
    await loaded;
    const evalJs = async (expression) => {
      const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || "evaluate failed");
      return result.result?.value;
    };
    const waitFor = async (expression) => {
      const start = Date.now();
      while (Date.now() - start < 8000) {
        if (await evalJs(expression)) return;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      throw new Error(`timeout: ${expression}\n${await evalJs("document.body ? document.body.innerText : ''")}`);
    };
    const rows = async () => {
      await evalJs(`document.querySelector('[data-tab="source"]').click()`);
      return evalJs(`([...document.querySelectorAll("#panel tbody tr")].map((tr) => [...tr.cells].map((td) => td.textContent)))`);
    };
    const row = (list, id, name) => list.find((item) => item[1] === id && item[2] === name);

    await waitFor(`document.getElementById("inv-label").textContent.includes("inv-old.xlsx") && document.getElementById("src-label").textContent.includes("source-old.xlsx")`);
    const restoredMemory = await evalJs(`localStorage.getItem("refractory-stock-memory")`);
    assert.equal(restoredMemory, JSON.stringify(memory));
    await evalJs(`document.querySelector('[data-tab="incoming"]').click()`);
    assert.match(await evalJs(`document.getElementById("panel").textContent`), /SENTINEL-NO-UPLOAD/);
    const restoredRows = await rows();
    assert.equal(restoredRows.length, 5);
    assert.equal(row(restoredRows, "ID000001", "شرح اول")[4], "8");
    assert.equal(row(restoredRows, "ID000002", "شرح دوم")[4], "25");
    assert.equal(row(restoredRows, "ID000002", "شرح تکراری")[4], "3");
    assert.equal(row(restoredRows, "ID000004", "شرح چهارم & ویژه")[4], "7");
    assert.equal(row(restoredRows, "ID000002", "شرح دوم")[3], "کلید-ب");

    const doc = await send("DOM.getDocument");
    const input = await send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: "#inv" });
    await send("DOM.setFileInputFiles", { nodeId: input.nodeId, files: [inventoryPath] });
    await waitFor(`document.getElementById("inv-label").textContent.includes("inv-new.xlsx")`);
    const uploaded = await rows();
    assert.equal(uploaded.length, 5);
    assert.equal(row(uploaded, "ID000001", "شرح اول")[4], "8");
    assert.equal(row(uploaded, "ID000002", "شرح دوم")[4], "0");
    assert.equal(row(uploaded, "ID000002", "شرح تکراری")[4], "0");
    assert.equal(row(uploaded, "ID000003", "شرح سوم")[4], "0");
    assert.equal(row(uploaded, "ID000004", "شرح چهارم & ویژه")[4], "0");
    assert.equal(row(uploaded, "ID000004", "شرح چهارم & ویژه")[2], "شرح چهارم & ویژه");
    assert.equal(row(uploaded, "ID000004", "شرح چهارم & ویژه")[3], "کلید-د");
    assert.equal(await evalJs(`JSON.parse(localStorage.getItem("refractory-stock-last-files")).inventory.zeroAbsent`), true);
    const memoryAfterUpload = await evalJs(`localStorage.getItem("refractory-stock-memory")`);
    assert.notEqual(memoryAfterUpload, JSON.stringify(memory));

    const badInput = await send("DOM.querySelector", { nodeId: (await send("DOM.getDocument")).root.nodeId, selector: "#inv" });
    await send("DOM.setFileInputFiles", { nodeId: badInput.nodeId, files: [badPath] });
    await waitFor(`!document.getElementById("msg").hidden && document.getElementById("msg").textContent.includes("قابل خواندن")`);
    assert.match(await evalJs(`document.getElementById("inv-label").textContent`), /inv-new\.xlsx/);
    const afterBad = await rows();
    assert.equal(row(afterBad, "ID000002", "شرح دوم")[4], "0");
    assert.equal(row(afterBad, "ID000001", "شرح اول")[4], "8");
    assert.equal(await evalJs(`localStorage.getItem("refractory-stock-memory")`), memoryAfterUpload);

    const reloaded = cdp.wait("Page.loadEventFired", sessionId);
    await send("Page.reload");
    await reloaded;
    await waitFor(`document.getElementById("inv-label").textContent.includes("inv-new.xlsx")`);
    assert.equal(await evalJs(`localStorage.getItem("refractory-stock-memory")`), memoryAfterUpload);
    const afterReload = await rows();
    assert.equal(row(afterReload, "ID000002", "شرح دوم")[4], "0");
    assert.equal(row(afterReload, "ID000004", "شرح چهارم & ویژه")[3], "کلید-د");

    await evalJs(`(() => { const saved = JSON.parse(localStorage.getItem("refractory-stock-last-files")); delete saved.inventory.zeroAbsent; localStorage.setItem("refractory-stock-last-files", JSON.stringify(saved)); })()`);
    const again = cdp.wait("Page.loadEventFired", sessionId);
    await send("Page.reload");
    await again;
    await waitFor(`document.getElementById("src-label").textContent.includes("source-old.xlsx")`);
    assert.equal(await evalJs(`localStorage.getItem("refractory-stock-memory")`), memoryAfterUpload);
    const withoutFlag = await rows();
    assert.equal(row(withoutFlag, "ID000001", "شرح اول")[4], "8");
    assert.equal(row(withoutFlag, "ID000002", "شرح دوم")[4], "25");
    assert.equal(row(withoutFlag, "ID000002", "شرح تکراری")[4], "3");
    assert.equal(row(withoutFlag, "ID000004", "شرح چهارم & ویژه")[4], "7");
  } finally {
    try { ws?.close(); } catch { /* بسته است */ }
    chrome?.proc.kill("SIGKILL");
    server.close();
    await rm(dir, { recursive: true, force: true });
    await rm(profile, { recursive: true, force: true });
  }
});
