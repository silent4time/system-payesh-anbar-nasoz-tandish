let inventory = null;
let sourceTable = null;
let tab = "critical";
let page = 1;
let pageSize = 20;
let toastTimer = 0;
let incomingRows = [];
let incomingTitle = "ورودی کالا";
let incomingNote = "اولین موجودی که آپلود شود در حافظه می‌ماند. از فایل بعدی، افزایش‌ها اینجا می‌آید.";
let pendingRemember = false;
const MEMORY_KEY = "refractory-stock-memory";
let rateTab = "billet";
const excluded = new Set();
const qtyOverride = {};
const rates = {};
const msg = document.getElementById("msg");

function numInput(id) {
  const n = Number(document.getElementById(id).value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}
function esc(value) {
  return String(value ?? "")
    .replace(/\u0026/g, "\u0026amp;")
    .replace(/</g, "\u0026lt;")
    .replace(/>/g, "\u0026gt;");
}
function money(value) {
  const rounded = Math.ceil(Number(value) || 0);
  const sign = rounded < 0 ? "-" : "";
  return sign + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function ensureRates() {
  for (const item of CATALOG) {
    if (!rates[item[0]]) {
      rates[item[0]] = { slab: item[3] == null ? "" : String(item[3]), billet: item[4] == null ? "" : String(item[4]) };
    }
  }
}
function sideRate(item, side) {
  const raw = rates[item[0]]?.[side];
  if (raw == null || raw === "") return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}
function isContractorText(description) {
  return (String(description || "").toUpperCase().match(/[0-9A-Z]{8,}/g) || []).some((token) => token.slice(4, 8) === "0000");
}
function detailLines() {
  const codes = new Set(CATALOG.map((item) => item[0]));
  return (inventory.sheet1 || []).flatMap((item, index) => {
    if (!codes.has(item.code) || isContractorText(item.description)) return [];
    const key = `${item.code}:${index}`;
    const typed = qtyOverride[key];
    const qty = typed == null || typed === "" ? item.qty : Number(typed);
    return [{ key, code: item.code, description: item.description, qty: Number.isFinite(qty) ? qty : 0 }];
  });
}
function groups() {
  ensureRates();
  const slab = numInput("slab");
  const billet = numInput("billet");
  const days = 30;
  return CATALOG.map((item, index) => {
    const lines = detailLines().filter((line) => line.code === item[0]);
    const stock = lines.reduce((sum, line) => (excluded.has(line.key) ? sum : sum + line.qty), 0);
    const daily = (sideRate(item, "slab") * slab + sideRate(item, "billet") * billet) / days;
    const need = daily * item[6] - stock;
    return {
      index: index + 1,
      item,
      lines,
      stock,
      need,
      tolerance: daily ? stock / daily : null,
    };
  });
}
function acceptedInventory() {
  return {
    ...inventory,
    sheet1: detailLines()
      .filter((line) => !excluded.has(line.key))
      .map((line) => ({ code: line.code, description: line.description, qty: line.qty })),
  };
}
function pageOf(list) {
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  if (page > pages) page = pages;
  if (page < 1) page = 1;
  const start = (page - 1) * pageSize;
  return { items: list.slice(start, start + pageSize), pages, page, total: list.length };
}
function pagerHtml(info) {
  const options = [10, 20, 30, 50, 60]
    .map((size) => `<option value="${size}"${size === pageSize ? " selected" : ""}>${size}</option>`)
    .join("");
  return `<div class="pager"><label class="muted">تعداد در صفحه <select id="page-size">${options}</select></label><button type="button" class="ghost" id="page-prev" ${info.page <= 1 ? "disabled" : ""}>قبلی</button><span>${info.page} / ${info.pages}</span><button type="button" class="ghost" id="page-next" ${info.page >= info.pages ? "disabled" : ""}>بعدی</button></div>`;
}
function fileMeta(name, count, unit) {
  return `${name} - ${count} ${unit}`;
}
function queryText() {
  return (document.getElementById("query")?.value || "").trim().toLowerCase();
}
function visibleGroups() {
  const needle = queryText();
  return groups().filter((group) => {
    if (!needle) return true;
    if (`${group.item[0]} ${group.item[1]}`.toLowerCase().includes(needle)) return true;
    return group.lines.some((line) => line.description.toLowerCase().includes(needle));
  });
}
function needMarkup(group) {
  const shown = Math.ceil(group.need);
  const enough = shown <= 0;
  return {
    enough,
    html: `<span class="need"><b>${money(Math.abs(shown))}</b><i>${enough ? "↑" : "↓"}</i></span>`,
  };
}
function paintSummary(code) {
  const group = groups().find((item) => item.item[0] === code);
  if (!group) return;
  const stock = document.querySelector(`[data-stock="${code}"]`);
  const need = document.querySelector(`[data-need="${code}"]`);
  const tol = document.querySelector(`[data-tol="${code}"]`);
  if (stock) stock.textContent = money(group.stock);
  if (need) {
    const view = needMarkup(group);
    need.style.background = view.enough ? "#c6efce" : "#ffc7ce";
    need.style.color = view.enough ? "#006100" : "#9c0006";
    need.innerHTML = view.html;
  }
  if (tol) {
    tol.textContent = group.tolerance == null ? "" : money(group.tolerance);
    tol.style.background = "#ff5353";
  }
}
function criticalHtml() {
  const head = ["تیک", "ردیف", "کد چهاررقمی", "کد و شرح کالا", "موجودي", "واحد", "نیاز", "حد تحمل(روز)"];
  const colors = ["#f3efe6", "#ffffff", "#ffc000", "#4b93db", "#c8e4fa", "#aeaeae", "#ffff00", "#ff5353"];
  const view = pageOf(visibleGroups());
  const rows = view.items
    .map((group) => {
      const view = needMarkup(group);
      const summary = `<tr>
        <td style="background:#f3efe6"></td>
        <td>${group.index}</td>
        <td style="background:#ffc000">${group.item[0]}</td>
        <td style="background:#4b93db">${esc(group.item[1])}</td>
        <td style="background:#c8e4fa" data-stock="${group.item[0]}">${money(group.stock)}</td>
        <td style="background:#aeaeae">${esc(group.item[2])}</td>
        <td data-need="${group.item[0]}" style="background:${view.enough ? "#c6efce" : "#ffc7ce"};color:${view.enough ? "#006100" : "#9c0006"}">${view.html}</td>
        <td data-tol="${group.item[0]}" style="background:#ff5353">${group.tolerance == null ? "" : money(group.tolerance)}</td>
      </tr>`;
      const lines = group.lines
        .map((line) => {
          const off = excluded.has(line.key);
          return `<tr class="${off ? "off" : ""}">
            <td><input type="checkbox" data-key="${line.key}" data-code="${line.code}" ${off ? "" : "checked"}/></td>
            <td></td><td>${line.code}</td><td>${esc(line.description)}</td>
            <td><input class="qty" data-key="${line.key}" data-code="${line.code}" value="${esc(qtyOverride[line.key] ?? String(line.qty))}"/></td>
            <td>${esc(group.item[2])}</td><td></td><td></td>
          </tr>`;
        })
        .join("");
      return summary + lines;
    })
    .join("");
  return `<table><thead><tr>${head.map((label, index) => `<th style="background:${colors[index]}">${label}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>${pagerHtml(view)}`;
}
function keywordIndex() {
  if (!sourceTable) return -1;
  return sourceTable.headers.findIndex((header) => cellText(header).includes("کلید"));
}
function keywordOf(row) {
  const index = keywordIndex();
  return index >= 0 ? cellText(row[index]) : "";
}
function loadMemory() {
  try {
    return JSON.parse(localStorage.getItem(MEMORY_KEY) || "null");
  } catch {
    return null;
  }
}
function currentStockRows() {
  if (!sourceTable || !inventory) return [];
  const map = sourceTable.map;
  const rows = [];
  for (const row of sourceTable.rows) {
    const id = cellText(row[map.id]).toUpperCase();
    if (!id) continue;
    const stored = Number(String(row[map.qty] ?? "").replace(/,/g, "")) || 0;
    const qty = inventory.byId.has(id) ? inventory.byId.get(id) : stored;
    rows.push({
      id,
      category: map.category != null ? cellText(row[map.category]) : "",
      name: map.item != null ? cellText(row[map.item]) : "",
      keyword: keywordOf(row),
      qty,
    });
  }
  return rows;
}
function rememberStock(when) {
  const rows = currentStockRows();
  if (!rows.length) return;
  const items = {};
  for (const row of rows) items[row.id] = { qty: row.qty, name: row.name, category: row.category, keyword: row.keyword };
  const fingerprint = Object.keys(items)
    .sort()
    .map((id) => `${id}:${items[id].qty}`)
    .join("|");
  const saved = loadMemory();
  if (saved?.fingerprint === fingerprint) {
    const keys = {};
    for (const row of rows) keys[row.id] = row.keyword || "";
    incomingRows = (saved.incoming || []).map((row) => ({ ...row, keyword: row.keyword || keys[row.id] || "" }));
    incomingTitle = saved.title || incomingTitle;
    incomingNote = saved.note || "";
    return;
  }
  const found = [];
  if (saved?.items) {
    for (const row of rows) {
      const prev = saved.items[row.id];
      const before = prev ? Number(prev.qty) || 0 : 0;
      if (!prev || row.qty > before) {
        if (row.qty <= before) continue;
        found.push({ ...row, before, after: row.qty, diff: row.qty - before });
      }
    }
  }
  const date = jalali(when || new Date());
  incomingRows = found;
  incomingTitle = `ورودی کالا تا تاریخ ${date}`;
  incomingNote = saved?.items
    ? found.length
      ? ""
      : "نسبت به موجودی ذخیره‌شده، ورودی جدیدی نیست."
    : "این موجودی به‌عنوان مبنا ذخیره شد. با آپلود موجودی بعدی، افزایش‌ها اینجا می‌آید.";
  try {
    localStorage.setItem(
      MEMORY_KEY,
      JSON.stringify({ date, items, incoming: incomingRows, title: incomingTitle, note: incomingNote, fingerprint }),
    );
  } catch {
    /* حافظه مرورگر پر است */
  }
}
(function restoreIncoming() {
  const saved = loadMemory();
  if (!saved) return;
  incomingRows = saved.incoming || [];
  incomingTitle = saved.title || incomingTitle;
  incomingNote = saved.note || (incomingRows.length ? "" : incomingNote);
})();
function incomingHtml() {
  const needle = queryText();
  const matched = incomingRows.filter(
    (row) => !needle || `${row.category} ${row.id} ${row.name} ${row.keyword || ""}`.toLowerCase().includes(needle),
  );
  const view = pageOf(matched);
  const body = view.items
    .map(
      (row, index) =>
        `<tr><td>${(view.page - 1) * pageSize + index + 1}</td><td>${esc(row.category)}</td><td>${esc(row.id)}</td><td>${esc(row.name)}</td><td>${esc(row.keyword || "")}</td><td>${money(row.before)}</td><td>${money(row.after)}</td><td style="background:#c6efce">${money(row.diff)}</td></tr>`,
    )
    .join("");
  const note = incomingNote ? `<p class="muted">${esc(incomingNote)}</p>` : "";
  return `<p style="font-weight:700;text-align:center">${esc(incomingTitle)}</p>${note}<table><thead><tr><th style="background:#1f6b45;color:#fff">ردیف</th><th style="background:#1f6b45;color:#fff">کد دسته بندی</th><th style="background:#1f6b45;color:#fff">شناسه مواد</th><th style="background:#1f6b45;color:#fff">شرح کالا</th><th style="background:#1f6b45;color:#fff">کلید واژه</th><th style="background:#1f6b45;color:#fff">موجودی قبل</th><th style="background:#1f6b45;color:#fff">موجودی جدید</th><th style="background:#1f6b45;color:#fff">مقدار ورودی</th></tr></thead><tbody>${body}</tbody></table>${pagerHtml(view)}`;
}
function contractorRows() {
  const merged = new Map();
  for (const line of inventory.lines) {
    if (line.id.length < 8 || line.id.slice(4, 8) !== "0000") continue;
    const prev = merged.get(line.id);
    if (!prev) merged.set(line.id, { ...line });
    else prev.qty += line.qty;
  }
  return [...merged.values()];
}
function contractorHtml() {
  const needle = queryText();
  const view = pageOf(
    contractorRows().filter((line) => !needle || `${line.category} ${line.description} ${line.id}`.toLowerCase().includes(needle)),
  );
  const rows = view.items
    .map((line) => `<tr><td>${esc(line.category)}</td><td>${esc(line.description ? ` - ${line.description}` : "")}</td><td>${esc(line.id)}</td><td>${money(line.qty)}</td></tr>`)
    .join("");
  return `<table><thead><tr><th style="background:#e8e8e8">کد</th><th style="background:#e8e8e8">شرح</th><th style="background:#e8e8e8">ID</th><th style="background:#e8e8e8">موجودی</th></tr></thead><tbody>${rows}</tbody></table>${pagerHtml(view)}`;
}
function sourceHtml() {
  if (!sourceTable) return `<p class="muted">منبع هنوز خوانده نشده.</p>`;
  const map = sourceTable.map;
  const needle = queryText();
  const matched = [];
  for (const row of sourceTable.rows) {
    const id = cellText(row[map.id]).toUpperCase();
    if (!id) continue;
    const previous = Number(String(row[map.qty] ?? "").replace(/,/g, "")) || 0;
    const next = inventory.byId.has(id) ? inventory.byId.get(id) : previous;
    const category = map.category != null ? cellText(row[map.category]) : "";
    const name = map.item != null ? cellText(row[map.item]) : "";
    const keyword = keywordOf(row);
    if (needle && `${category} ${id} ${name} ${keyword}`.toLowerCase().includes(needle) === false) continue;
    matched.push(`<tr><td style="background:#bdd7ee">${esc(category)}</td><td style="background:#bdd7ee">${esc(id)}</td><td style="background:#bdd7ee">${esc(name)}</td><td style="background:#bdd7ee">${esc(keyword)}</td><td style="background:${previous === next ? "#bdd7ee" : "#fff2cc"}">${esc(next)}</td></tr>`);
  }
  const view = pageOf(matched);
  return `<table><thead><tr><th style="background:#1f4e79;color:#fff">کد دسته بندی</th><th style="background:#1f4e79;color:#fff">شناسه مواد</th><th style="background:#1f4e79;color:#fff">شرح کالا</th><th style="background:#1f4e79;color:#fff">کلید واژه</th><th style="background:#1f4e79;color:#fff">موجودی</th></tr></thead><tbody>${view.items.join("")}</tbody></table>${pagerHtml(view)}`;
}
function bind() {
  document.querySelectorAll("#panel input[type=checkbox]").forEach((box) => {
    box.addEventListener("change", () => {
      if (box.checked) excluded.delete(box.dataset.key);
      else excluded.add(box.dataset.key);
      box.closest("tr").classList.toggle("off", !box.checked);
      paintSummary(box.dataset.code);
    });
  });
  document.querySelectorAll("#panel input.qty").forEach((input) => {
    input.addEventListener("input", () => {
      qtyOverride[input.dataset.key] = input.value.replace(/[^\d.-]/g, "");
      paintSummary(input.dataset.code);
    });
  });
  document.getElementById("page-size")?.addEventListener("change", (event) => {
    pageSize = Number(event.target.value) || 20;
    page = 1;
    render();
  });
  document.getElementById("page-prev")?.addEventListener("click", () => {
    page -= 1;
    render();
  });
  document.getElementById("page-next")?.addEventListener("click", () => {
    page += 1;
    render();
  });
}
function render() {
  if (!inventory) return;
  document.getElementById("workspace").hidden = false;
  const panel = document.getElementById("panel");
  panel.innerHTML = tab === "critical" ? criticalHtml() : tab === "contractor" ? contractorHtml() : tab === "incoming" ? incomingHtml() : sourceHtml();
  document.querySelectorAll("[data-tab]").forEach((button) => button.classList.toggle("on", button.dataset.tab === tab));
  bind();
}
function toast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
}
function showError(text) {
  const box = document.getElementById("msg");
  box.hidden = !text;
  box.textContent = text || "";
}
function download(bytes, name, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([bytes], { type }));
  link.download = name;
  link.click();
}
async function unzipEntry(bytes, suffix) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 0;
  while (pos + 30 < bytes.length) {
    if (view.getUint32(pos, true) !== 0x04034b50) break;
    const method = view.getUint16(pos + 8, true);
    const size = view.getUint32(pos + 18, true);
    const nameLen = view.getUint16(pos + 26, true);
    const extra = view.getUint16(pos + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(pos + 30, pos + 30 + nameLen));
    const start = pos + 30 + nameLen + extra;
    const data = bytes.subarray(start, start + size);
    if (name.endsWith(suffix)) return method === 8 ? inflate(data) : data;
    pos = start + size;
  }
  throw new Error("فایل داخل پوشه پیدا نشد");
}
async function loadSource(bytes, name) {
  const table = readTable(await readWorkbook(bytes));
  if (!table) throw new Error("در منبع، ستون شناسه و موجودی پیدا نشد");
  sourceTable = table;
  document.getElementById("src-label").textContent = fileMeta(name, table.rows.length, "شناسه");
}
function snapshotRows() {
  if (tab === "critical") {
    return {
      title: `لیست اقلام بحرانی نسوز تاندیش`,
      titleBar: [1, 5],
      headers: ["ردیف", "کد چهاررقمی", "کد و شرح کالا", "موجودي", "واحد", "نیاز", "حد تحمل(روز)"],
      fills: ["#ffffff", "#ffc000", "#4b93db", "#c8e4fa", "#aeaeae", "#ffff00", "#ff5353"],
      dataFills: ["#ffffff", "#ffc000", "#4b93db", "#c8e4fa", "#aeaeae", "#ffff00", "#ff5353"],
      weights: [8, 12, 46, 10, 9, 12, 10],
      note: `این آمار جهت ریخته گری بیلت تعداد ${numInput("billet")} تاندیش و اسلب حدود ${numInput("slab")} تاندیش در نظر گرفته شده است`,
      rows: groups()
        .filter((group) => group.need > 0)
        .map((group, index) => [
        String(index + 1),
        group.item[0],
        group.item[1],
        money(group.stock),
        group.item[2],
        money(group.need),
        group.tolerance == null ? "" : money(group.tolerance),
      ]),
    };
  }
  if (tab === "incoming") {
    return {
      title: incomingTitle,
      headers: ["ردیف", "کد دسته بندی", "شناسه مواد", "شرح کالا", "کلید واژه", "موجودی قبل", "موجودی جدید", "مقدار ورودی"],
      fills: ["#1f6b45", "#1f6b45", "#1f6b45", "#1f6b45", "#1f6b45", "#1f6b45", "#1f6b45", "#1f6b45"],
      headerInk: ["#fff", "#fff", "#fff", "#fff", "#fff", "#fff", "#fff", "#fff"],
      dataFills: ["#fff", "#fff", "#fff", "#fff", "#fff", "#fff", "#fff", "#c6efce"],
      weights: [8, 12, 16, 28, 18, 10, 10, 10],
      rows: incomingRows.map((row, index) => [String(index + 1), row.category, row.id, row.name, row.keyword || "", money(row.before), money(row.after), money(row.diff)]),
    };
  }
  if (tab === "contractor") {
    return {
      title: "موجودی پیمانکار",
      headers: ["کد", "شرح", "ID", "موجودی"],
      fills: ["#e8e8e8", "#e8e8e8", "#e8e8e8", "#e8e8e8"],
      dataFills: ["#ffffff", "#ffffff", "#ffffff", "#ffffff"],
      weights: [12, 52, 22, 14],
      rows: contractorRows().map((line) => [line.category, line.description ? ` - ${line.description}` : "", line.id, money(line.qty)]),
    };
  }
  const map = sourceTable.map;
  return {
    title: "منبع بروزشده",
    headers: ["کد دسته بندی", "شناسه مواد", "شرح کالا", "کلید واژه", "موجودی"],
    fills: ["#1f4e79", "#1f4e79", "#1f4e79", "#1f4e79", "#1f4e79"],
    headerInk: ["#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff"],
    dataFills: ["#d6e6f5", "#d6e6f5", "#d6e6f5", "#d6e6f5", "#d6e6f5"],
    weights: [14, 22, 32, 18, 14],
    rows: sourceTable.rows
      .map((row) => {
        const id = cellText(row[map.id]).toUpperCase();
        if (!id) return null;
        const next = inventory.byId.has(id) ? inventory.byId.get(id) : row[map.qty];
        return [map.category != null ? cellText(row[map.category]) : "", id, map.item != null ? cellText(row[map.item]) : "", keywordOf(row), String(next)];
      })
      .filter(Boolean),
  };
}
function drawSheet(spec, rows, last) {
  const W = 1754;
  const H = 1240;
  const margin = 36;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const weights = spec.weights;
  const total = weights.reduce((sum, item) => sum + item, 0);
  const inner = W - margin * 2;
  const widths = weights.map((weight) => (inner * weight) / total);
  const xs = [];
  let cursor = W - margin;
  for (const width of widths) {
    cursor -= width;
    xs.push(cursor);
  }
  let y = margin;
  ctx.fillStyle = "#111";
  ctx.font = "bold 22px Vazirmatn, Tahoma, sans-serif";
  if (spec.titleBar) {
    const left = xs[spec.titleBar[1]];
    const right = xs[spec.titleBar[0]] + widths[spec.titleBar[0]];
    ctx.fillStyle = "#b8e7a1";
    ctx.fillRect(left, y, right - left, 42);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#000";
    ctx.strokeRect(left, y, right - left, 42);
    ctx.fillStyle = "#111";
    ctx.fillText(spec.title, (left + right) / 2, y + 21);
    y += 42;
  } else {
    ctx.fillText(spec.title, W / 2, y + 16);
    y += 36;
  }
  const headH = 46;
  spec.headers.forEach((header, index) => {
    ctx.fillStyle = spec.fills[index];
    ctx.fillRect(xs[index], y, widths[index], headH);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#000";
    ctx.strokeRect(xs[index], y, widths[index], headH);
    ctx.fillStyle = spec.headerInk?.[index] || "#111";
    ctx.font = "bold 16px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText(header, xs[index] + widths[index] / 2, y + headH / 2);
  });
  y += headH;
  const rowH = 32;
  for (const row of rows) {
    row.forEach((text, index) => {
      ctx.fillStyle = spec.dataFills?.[index] || "#fff";
      ctx.fillRect(xs[index], y, widths[index], rowH);
      ctx.strokeStyle = "#000";
      ctx.strokeRect(xs[index], y, widths[index], rowH);
      ctx.fillStyle = "#111";
      ctx.font = "15px Vazirmatn, Tahoma, sans-serif";
      const label = String(text ?? "");
      ctx.fillText(label.length > 64 ? `${label.slice(0, 62)}…` : label, xs[index] + widths[index] / 2, y + rowH / 2);
    });
    y += rowH;
  }
  if (last && spec.note && spec.titleBar) {
    y += 18;
    const left = xs[spec.titleBar[1]];
    const labelX = xs[1];
    const right = xs[spec.titleBar[0]] + widths[spec.titleBar[0]];
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left, y, right - left, 92);
    ctx.beginPath();
    ctx.moveTo(labelX + widths[1], y);
    ctx.lineTo(labelX + widths[1], y + 92);
    ctx.stroke();
    ctx.fillStyle = "#111";
    ctx.font = "bold 16px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText("توضیحات", labelX + widths[1] / 2, y + 46);
    ctx.font = "15px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText(spec.note, (left + labelX + widths[1]) / 2, y + 46);
  }
  return canvas;
}
function sheetCanvases(spec) {
  const capacity = spec.note ? 24 : 28;
  const rows = spec.rows.length ? spec.rows : [];
  const chunks = [];
  for (let index = 0; index < Math.max(rows.length, 1); index += capacity) chunks.push(rows.slice(index, index + capacity));
  return chunks.map((chunk, index) => drawSheet(spec, chunk, index === chunks.length - 1));
}
function stackCanvases(canvases) {
  const width = canvases[0].width;
  const gap = 18;
  const height = canvases.reduce((sum, canvas) => sum + canvas.height, 0) + gap * (canvases.length - 1);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f3efe6";
  ctx.fillRect(0, 0, width, height);
  let y = 0;
  for (const page of canvases) {
    ctx.drawImage(page, 0, y);
    y += page.height + gap;
  }
  return canvas;
}
function jpegPdf(images) {
  const pageWidth = 841.89;
  const pageHeight = 595.28;
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (part) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id, body) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    push(body);
    push("\nendobj\n");
  };
  const kids = [];
  let next = 3;
  const pageIds = images.map(() => {
    const pageId = next;
    next += 3;
    kids.push(`${pageId} 0 R`);
    return pageId;
  });
  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${images.length} >>`);
  images.forEach((image, index) => {
    const pageId = pageIds[index];
    const imageId = pageId + 1;
    const contentId = pageId + 2;
    const content = `q\n${pageWidth} 0 0 ${pageHeight} 0 0 cm\n/Im Do\nQ\n`;
    object(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    offsets[imageId] = length;
    push(`${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.jpeg.length} >>\nstream\n`);
    push(image.jpeg);
    push("\nendstream\nendobj\n");
    object(contentId, `<< /Length ${content.length} >>\nstream\n${content}endstream`);
  });
  const size = next;
  const xref = length;
  let xrefBody = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (let id = 1; id < size; id += 1) xrefBody += `${String(offsets[id] || 0).padStart(10, "0")} 00000 n \n`;
  push(xrefBody);
  push(`trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(length);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}

document.getElementById("inv").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  showError("");
  try {
    inventory = inventoryFromSheets(await readWorkbook(await file.arrayBuffer()));
    if (!inventory.lines.length) throw new Error("ردیف کالا پیدا نشد");
    excluded.clear();
    for (const key of Object.keys(qtyOverride)) delete qtyOverride[key];
    document.getElementById("inv-label").textContent = fileMeta(file.name, inventory.lines.length, "رکورد");
    tab = "critical";
    page = 1;
    if (sourceTable) rememberStock(new Date());
    else pendingRemember = true;
    render();
    document.getElementById("workspace").scrollIntoView({ behavior: "smooth", block: "start" });
    toast(incomingNote || `${incomingRows.length} قلم در ${incomingTitle}`);
  } catch (error) {
    showError(error.message || "خواندن موجودی ممکن نشد");
  }
});
document.getElementById("src").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    await loadSource(new Uint8Array(await file.arrayBuffer()), file.name);
    if (inventory && pendingRemember) {
      rememberStock(new Date());
      pendingRemember = false;
    }
    if (inventory) render();
  } catch (error) {
    showError(error.message || "خواندن منبع ممکن نشد");
  }
});
["slab", "billet"].forEach((id) => document.getElementById(id).addEventListener("input", () => inventory && render()));
document.querySelectorAll("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    tab = button.dataset.tab;
    page = 1;
    render();
  });
});
document.getElementById("xlsx").addEventListener("click", async () => {
  if (!inventory || !sourceTable) return;
  if (tab === "incoming") {
    const header = ["ردیف", "کد دسته بندی", "شناسه مواد", "شرح کالا", "کلید واژه", "موجودی قبل", "موجودی جدید", "مقدار ورودی"].map((label) => ({
      value: label,
      style: 4,
    }));
    const body = incomingRows.map((row, index) => [
      { value: index + 1, style: 5 },
      { value: row.category, style: 5 },
      { value: row.id, style: 5 },
      { value: row.name, style: 5 },
      { value: row.keyword || "", style: 5 },
      { value: row.before, style: 5 },
      { value: row.after, style: 5 },
      { value: row.diff, style: 5 },
    ]);
    const blob = await workbookBlob(incomingTitle, [header, ...body], { cols: [8, 16, 22, 42, 22, 14, 14, 14], rowHeight: 22 });
    download(new Uint8Array(await blob.arrayBuffer()), `${incomingTitle}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    toast("فایل اکسل دانلود شد.");
    return;
  }
  const suffix = tab === "critical" ? "اقلام_بحرانی.xlsx" : tab === "contractor" ? "موجودی_پیمانکار.xlsx" : "منبع_بروزشده.xlsx";
  const packed = await buildOutputs({
    inventory: acceptedInventory(),
    sourceTable,
    slab: numInput("slab"),
    billet: numInput("billet"),
    days: 30,
    when: new Date(),
    rates,
  });
  const file = await unzipEntry(packed.bytes, suffix);
  download(file, suffix, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  toast("فایل اکسل دانلود شد.");
});
async function visual(kind) {
  if (!inventory) return;
  const spec = snapshotRows();
  const canvases = sheetCanvases(spec);
  const images = [];
  for (const canvas of canvases) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    images.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height });
  }
  const name = tab === "critical" ? "اقلام-بحرانی" : tab === "contractor" ? "موجودی-پیمانکار" : tab === "incoming" ? incomingTitle : "منبع-بروزشده";
  if (kind === "jpg") {
    const blob = await new Promise((resolve) => stackCanvases(canvases).toBlob(resolve, "image/jpeg", 0.92));
    download(new Uint8Array(await blob.arrayBuffer()), `${name}.jpg`, "image/jpeg");
  } else download(jpegPdf(images), `${name}.pdf`, "application/pdf");
  toast(kind === "jpg" ? "عکس دانلود شد." : "PDF دانلود شد.");
}
document.getElementById("pdf").addEventListener("click", () => visual("pdf"));
document.getElementById("jpg").addEventListener("click", () => visual("jpg"));
function renderRates() {
  ensureRates();
  const box = document.getElementById("rate-list");
  if (!box) return;
  box.innerHTML = CATALOG.filter((item) => (rateTab === "billet" ? item[4] != null : item[3] != null))
    .map(
      (item) => `<label class="rate"><b>${item[0]}</b><span>${esc(item[1])}</span><input data-code="${item[0]}" data-side="${rateTab}" value="${esc(rates[item[0]][rateTab])}"/></label>`,
    )
    .join("");
  box.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", () => {
      rates[input.dataset.code][input.dataset.side] = input.value.replace(/[^\d.]/g, "");
      if (inventory) render();
    });
  });
}
window.fillRates = function () {
  try {
    renderRates();
  } catch (error) {
    showError(error.message || "تنظیمات باز نشد");
  }
};
document.querySelectorAll("[data-rate]").forEach((button) => {
  button.addEventListener("click", () => {
    rateTab = button.dataset.rate;
    document.querySelectorAll("[data-rate]").forEach((item) => item.classList.toggle("on", item === button));
    renderRates();
  });
});
document.getElementById("query")?.addEventListener("input", () => {
  page = 1;
  if (inventory) render();
});
loadSource(b64Bytes(DEFAULT_SOURCE), "منبع اصلی نمونه").catch(() => {
  showError("منبع نمونه باز نشد. فایل منبع را خودت بگذار.");
});
