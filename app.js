// هر ردیف: [کد, شرح, واحد, نرخ اسلب, نرخ بیلت, نرخ بلوم, توضیح, نوع("domestic"|"foreign")
// نوع، دورهٔ پیش‌فرض نیاز (تنظیمات.requirementDays) را تعیین می‌کند؛ نه یک عدد ثابت.
// توجه: دو قلم زیر بر اساس شرح «بلومی»/«بیلت و بلوم» به ستون بلوم منتقل یا تسهیم شدند؛
// لطفاً نرخ‌ها را با واحد فنی تایید کنید (قابل ویرایش از تنظیمات مصرف هر تاندیش).
const CATALOG = [
  ["1207", "بتن 95 درصد آلومینا 0-6 ماله کشی", "Kg", null, 250, null, "طبق محاسبات مصرف 3 سال گذشته", "domestic"],
  ["1451", "بتن 80 گان", "Kg", null, 100, null, "100 کیلو به ازای هر تاندیش", "domestic"],
  ["1581", "شرود", "No", 1.3, null, null, "هر 3 تاندیش 4 شرود", "foreign"],
  ["1603", "سنگ درپوش بیلت D006", "No", null, 1, null, "هر تاندیش بیلت یک عدد", "domestic"],
  ["1605", "NSB", "No", 2, null, null, "هر تاندیش با نازل ثابت 2 عدد", "domestic"],
  ["1628", "توربو استاپ", "No", null, 1, null, "هر تاندیش بیلت یک عدد", "domestic"],
  ["1637", "صفحه محافظ دیواره بلومی", "No", null, null, 1, "هر تاندیش بلوم یک عدد", "domestic"],
  ["1638", "صفحه محافظ دیواره بیلتی", "No", null, 1, null, "هر تاندیش بیلت یک عدد", "domestic"],
  ["1640", "اسپینل کف / 760*700", "No", null, 0.012, 0.012, "برای 7 تاندیش بیلت و بلوم در سال", "domestic"],
  ["1643", "اسپینل کف / 660*660", "No", 0.005, 0.03, null, "میانگین سالانه اسلب و بیلت", "domestic"],
  ["1647", "اسپینل کف / 900*900", "No", null, null, null, "", "domestic"],
  ["1656", "جرم روکش 1200 دقیقه تاندیش بلوم و بیلت", "Kg", null, 1515, 1515, "1515 کیلوگرم برای هر تاندیش بلوم و بیلت", "domestic"],
  ["1661", "جرم 85 درصد آلومینا ریختنی درپوش تاندیش بیلت", "Kg", null, 200, null, "", "domestic"],
  ["1662", "بتن 86 درصد آلومینا مونولیتیک تاندیش", "Kg", null, 3000, null, "طبق محاسبات مصرف 3 سال گذشته", "domestic"],
  ["1668", "بتن اسپینل نوسازی بیلت", "Kg", null, 50, null, "میانگین 50 عدد برای هر تاندیش", "domestic"],
  ["1672", "استوپر", "No", 2, null, null, "هر تاندیش 2 عدد", "foreign"],
  ["1674", "نازل بیرونی سیستم تیوب چنجر تاندیش اسلب", "No", 4, null, null, "هر تاندیش 4 عدد", "foreign"],
  ["1676", "نازل داخلی سیستم تیوب چنجر تاندیش اسلب", "No", 2, null, null, "هر تاندیش 2 عدد", "foreign"],
  ["1678", "استارتر تیوب", "No", 2, null, null, "هر تاندیش 2 عدد", "domestic"],
  ["1710", "نازل 16.5", "No", null, 6, 6, "میانگین هر تاندیش بیلت و بلوم", "foreign"],
  ["1712", "نازل 17", "No", null, 6, 6, "میانگین هر تاندیش بیلت و بلوم", "foreign"],
  ["1714", "نازل 17.5", "No", null, 6, 6, "میانگین هر تاندیش بیلت و بلوم", "foreign"],
  ["1716", "نازل 18", "Kg", null, 6, 6, "میانگین هر تاندیش بیلت و بلوم", "foreign"],
  ["1717", "نازل 18.5", "Kg", null, 6, 6, "میانگین هر تاندیش بیلت و بلوم", "foreign"],
  ["1718", "نازل 19", "No", null, 6, 6, "میانگین هر تاندیش بیلت و بلوم", "foreign"],
  ["1730", "قیف پره دار 25 سانت", "No", null, 3, null, "میانگین هر تاندیش بیلت", "domestic"],
  ["1731", "قیف پره دار 30 سانت", "No", null, 3, null, "", "domestic"],
  ["1732", "قیف پره دار 35 سانت", "No", null, 3, null, "", "domestic"],
  ["1746", "بلنک پلیت اسلب", "No", 0.2, null, null, "میانگین مصرف ماهیانه 20 عدد", "domestic"],
];

// پیش‌فرض دوره مواد مورد نیاز به تفکیک نوع کالا (روز)؛ از تنظیمات کاربر قابل تغییر و ذخیره است.
// این اعداد همان رفتار فعلی نرم‌افزار (40 روز داخلی / 180 روز یعنی 6 ماه خارجی) را حفظ می‌کنند.
const DEFAULT_REQUIREMENT_DAYS = { domestic: 40, foreign: 180 };
function requirementDaysFor(item, requirementDays) {
  const map = requirementDays || DEFAULT_REQUIREMENT_DAYS;
  const value = map[item[7]];
  return Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : DEFAULT_REQUIREMENT_DAYS[item[7]] || 0;
}

function norm(value) {
  return String(value || "")
    .replace(/\u200c/g, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function xmlText(value) {
  return String(value ?? "")
    .replace(/&/g, "\u0026amp;")
    .replace(/</g, "\u0026lt;")
    .replace(/>/g, "\u0026gt;");
}

async function inflate(data) {
  if (typeof DecompressionStream !== "undefined") {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const { inflateRawSync } = await import("node:zlib");
  return inflateRawSync(data);
}

async function deflate(data) {
  if (typeof CompressionStream !== "undefined") {
    const stream = new Blob([data]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const { deflateRawSync } = await import("node:zlib");
  return deflateRawSync(data);
}

export async function unzip(buffer) {
  const u8 = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i -= 1) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("فایل اکسل قابل خواندن نیست");
  const count = dv.getUint16(eocd + 10, true);
  let cursor = dv.getUint32(eocd + 16, true);
  const files = new Map();
  for (let n = 0; n < count; n += 1) {
    const method = dv.getUint16(cursor + 10, true);
    const compSize = dv.getUint32(cursor + 20, true);
    const nameLen = dv.getUint16(cursor + 28, true);
    const extraLen = dv.getUint16(cursor + 30, true);
    const commentLen = dv.getUint16(cursor + 32, true);
    const local = dv.getUint32(cursor + 42, true);
    const name = new TextDecoder().decode(u8.subarray(cursor + 46, cursor + 46 + nameLen));
    const nameLenLocal = dv.getUint16(local + 26, true);
    const extraLocal = dv.getUint16(local + 28, true);
    const start = local + 30 + nameLenLocal + extraLocal;
    const slice = u8.subarray(start, start + compSize);
    const bytes = method === 0 ? slice : await inflate(slice);
    files.set(name, bytes);
    cursor += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

function u16(n) {
  return Uint8Array.of(n & 255, (n >> 8) & 255);
}
function u32(n) {
  return Uint8Array.of(n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255);
}

function crc32(data) {
  let c = ~0;
  for (let i = 0; i < data.length; i += 1) {
    c ^= data[i];
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return ~c >>> 0;
}

export async function zipFiles(entries) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of entries) {
    const raw = typeof content === "string" ? new TextEncoder().encode(content) : content;
    const compressed = await deflate(raw);
    const nameBytes = new TextEncoder().encode(name);
    const crc = crc32(raw);
    const local = [
      u32(0x04034b50),
      u16(20),
      u16(0x800),
      u16(8),
      u16(0),
      u16(0x21),
      u32(crc),
      u32(compressed.length),
      u32(raw.length),
      u16(nameBytes.length),
      u16(0),
      nameBytes,
      compressed,
    ];
    const localBytes = concat(local);
    parts.push(localBytes);
    central.push(
      concat([
        u32(0x02014b50),
        u16(20),
        u16(20),
        u16(0x800),
        u16(8),
        u16(0),
        u16(0x21),
        u32(crc),
        u32(compressed.length),
        u32(raw.length),
        u16(nameBytes.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
        nameBytes,
      ]),
    );
    offset += localBytes.length;
  }
  const centralBytes = concat(central);
  const end = concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(entries.length),
    u16(entries.length),
    u32(centralBytes.length),
    u32(offset),
    u16(0),
  ]);
  return concat([...parts, centralBytes, end]);
}

function concat(chunks) {
  const size = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(size);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

function decodeXml(bytes) {
  return new TextDecoder().decode(bytes);
}

function sharedStrings(xml) {
  const values = [];
  const pattern = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let match;
  while ((match = pattern.exec(xml))) {
    const texts = [...match[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((part) => unescapeXml(part[1]));
    values.push(texts.join(""));
  }
  return values;
}

// رمزگشایی موجودیت‌های XML در یک گذر (بدون رمزگشایی دوباره): lt, gt, quot, apos, amp و موجودیت‌های عددی.
// الگو با \u0026 نوشته شده تا در هیچ ابزار ویرایشی به خود نویسه تبدیل نشود.
const XML_ENTITY = new RegExp("\u0026(#x[0-9a-fA-F]+|#[0-9]+|lt|gt|quot|apos|amp);", "g");
const XML_NAMED = { lt: "<", gt: ">", quot: '"', apos: "'", amp: "\u0026" };
function unescapeXml(value) {
  return String(value ?? "").replace(XML_ENTITY, (whole, body) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (Number.isInteger(code) && code >= 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)) return String.fromCodePoint(code);
      return whole;
    }
    return XML_NAMED[body];
  });
}

// ارقام فارسی (۰-۹) و عربی-هندی (٠-٩) را به ارقام لاتین تبدیل می‌کند.
export function normalizeDigits(value) {
  return String(value ?? "")
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
}
// عدد را از متن می‌خواند (ارقام فارسی، جداکنندهٔ هزارگان «,» «،» «٬» و ممیز «٫»)؛ اگر عدد نبود NaN برمی‌گرداند.
export function parseNumber(value) {
  if (typeof value === "number") return value;
  const text = normalizeDigits(value).replace(/[,\u060c\u066c\s]/g, "").replace(/\u066b/g, ".");
  if (text === "") return NaN;
  return Number(text);
}

function xmlAttr(tag, name) {
  const match = new RegExp(`(?:^|[\\s<])${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(tag);
  return match ? (match[1] ?? match[2]) : undefined;
}

function colIndex(ref) {
  const letters = String(ref).replace(/[0-9]/g, "");
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function rowNumber(ref) {
  return Number(String(ref).replace(/[A-Z]/gi, ""));
}

export function parseSheet(xml, strings) {
  const rows = [];
  const pattern = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let match;
  while ((match = pattern.exec(xml))) {
    const cells = [];
    const cellPattern = /<c\b([^>]*?)\/>|<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    let cell;
    while ((cell = cellPattern.exec(match[1]))) {
      const attrs = cell[1] || cell[2] || "";
      const body = cell[3] || "";
      const ref = /r="([^"]+)"/.exec(attrs)?.[1] || "";
      const type = /t="([^"]+)"/.exec(attrs)?.[1] || "";
      let value = "";
      if (type === "s") {
        const index = Number(/<v>([\s\S]*?)<\/v>/.exec(body)?.[1] || 0);
        value = strings[index] || "";
      } else if (type === "inlineStr") {
        value = unescapeXml(/<t\b[^>]*>([\s\S]*?)<\/t>/.exec(body)?.[1] || "");
      } else if (type === "str" || type === "e") {
        value = unescapeXml(/<v>([\s\S]*?)<\/v>/.exec(body)?.[1] || "");
      } else {
        // سلول عددی (بدون t یا t="n") به‌صورت عدد برگردانده می‌شود تا نوع آن در خروجی حفظ شود.
        const raw = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1] || "";
        const numeric = type === "" || type === "n" ? Number(raw) : NaN;
        const unsafeInteger = /^-?\d+$/.test(raw.trim()) && !Number.isSafeInteger(numeric);
        value = raw.trim() !== "" && Number.isFinite(numeric) && !unsafeInteger ? numeric : raw;
      }
      const index = ref ? colIndex(ref) : cells.length;
      cells[index] = value;
      cells.row = ref ? rowNumber(ref) : rows.length + 1;
    }
    if (cells.some((item) => item != null && item !== "")) rows.push(cells);
  }
  return rows;
}

export async function readWorkbook(buffer) {
  const files = await unzip(buffer);
  const strings = files.has("xl/sharedStrings.xml") ? sharedStrings(decodeXml(files.get("xl/sharedStrings.xml"))) : [];
  const workbook = decodeXml(files.get("xl/workbook.xml"));
  const rels = decodeXml(files.get("xl/_rels/workbook.xml.rels"));
  // برچسب‌ها جدا خوانده می‌شوند تا ترتیب خصیصه‌ها (Id/Target و name/r:id) اهمیتی نداشته باشد.
  const sheets = [...workbook.matchAll(/<sheet\b[^>]*>/g)]
    .map((item) => ({ name: unescapeXml(xmlAttr(item[0], "name") ?? ""), id: xmlAttr(item[0], "r:id") }))
    .filter((item) => item.id);
  const relTargets = new Map();
  for (const item of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = xmlAttr(item[0], "Id");
    const target = xmlAttr(item[0], "Target");
    if (id != null && target != null) relTargets.set(id, target);
  }
  const out = [];
  for (const sheet of sheets) {
    const target = relTargets.get(sheet.id);
    if (!target) continue;
    const path = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\.\//, "")}`;
    const key = files.has(path) ? path : `xl/${target}`;
    if (!files.has(key)) continue;
    out.push({ name: sheet.name, rows: parseSheet(decodeXml(files.get(key)), strings) });
  }
  return out;
}

function cellText(value) {
  return value == null ? "" : String(value).trim();
}

function splitLabel(label) {
  const text = cellText(label).replace(/\s+/g, " ");
  const paired = text.match(/^([0-9A-Za-z]{6,})\s*[-–—]\s*(.*)$/);
  if (paired) return { id: paired[1].toUpperCase(), description: paired[2].trim() };
  const alone = text.match(/^([0-9A-Za-z]{6,})$/);
  if (alone) return { id: alone[1].toUpperCase(), description: "" };
  return { id: "", description: text };
}

function categoryCode(value) {
  const text = cellText(value);
  if (!text || /total|جمع/i.test(text)) return "";
  const match = text.match(/^(\d{3,5})$/);
  return match ? match[1] : "";
}

function findHeader(rows) {
  for (let r = 0; r < Math.min(rows.length, 20); r += 1) {
    const map = {};
    rows[r].forEach((value, col) => {
      const header = norm(value);
      if (!header) return;
      if (header.includes("شناسه") || header === "id") map.id = col;
      else if (header.includes("دسته") || header.includes("چهاررقم")) map.category = col;
      else if (header === "کد") map.category ??= col;
      else if (header.includes("کد و شرح") || (header.includes("شرح") && map.item == null)) map.item = col;
      else if (header.includes("موجود")) map.qty = col;
    });
    if (map.qty != null && (map.id != null || map.item != null)) return { row: r, map, headers: Array.from({ length: rows[r].length }, (_, i) => cellText(rows[r][i])) };
  }
  return null;
}

export function inventoryFromSheets(sheets) {
  let best = null;
  for (const sheet of sheets) {
    const found = findHeader(sheet.rows);
    if (!found) continue;
    const lines = [];
    let carry = "";
    let hadTotal = false;
    for (let r = found.row + 1; r < sheet.rows.length; r += 1) {
      const row = sheet.rows[r];
      const categoryText = found.map.category != null ? cellText(row[found.map.category]) : "";
      if (/total|جمع/i.test(categoryText)) {
        hadTotal = true;
        continue;
      }
      const code = categoryCode(categoryText);
      if (code) carry = code;
      let id = "";
      let description = "";
      if (found.map.id != null) {
        id = cellText(row[found.map.id]).toUpperCase();
        const raw = found.map.item != null ? cellText(row[found.map.item]) : "";
        const split = splitLabel(raw);
        if (!id) id = split.id;
        description = split.id ? split.description : raw;
      } else if (found.map.item != null) {
        const split = splitLabel(row[found.map.item]);
        id = split.id;
        description = split.description;
      }
      if (!id) continue;
      const qty = parseNumber(row[found.map.qty]) || 0;
      lines.push({ category: carry, id, description, qty });
    }
    let score = lines.length;
    if (norm(sheet.name).includes("ریز")) score += 100000;
    if (hadTotal) score -= 50000;
    if (!best || score > best.score) best = { name: sheet.name, lines, score };
  }
  const lines = best?.lines || [];
  const byId = new Map();
  const byCategory = new Map();
  for (const line of lines) {
    byId.set(line.id, (byId.get(line.id) || 0) + line.qty);
    if (line.category) byCategory.set(line.category, (byCategory.get(line.category) || 0) + line.qty);
  }
  return { sheetName: best?.name || "", lines, byId, byCategory, sheet1: sheet1Items(sheets) };
}

function sheet1Items(sheets) {
  const sheet = sheets.find((item) => item.name === "Sheet1") || sheets[0];
  if (!sheet) return [];
  const items = [];
  let code = "";
  for (const row of sheet.rows) {
    const marker = cellText(row[0]);
    const description = cellText(row[1]).replace(/\s+/g, " ").trim();
    if (/کد/.test(marker) && /دسته|شرح/.test(marker)) continue;
    if (/total|grand|جمع/i.test(marker)) {
      code = "";
      continue;
    }
    const match = marker.match(/^(\d{3,5})$/);
    if (match) code = match[1];
    if (!code || !description) continue;
    const qty = parseNumber(row[3]);
    items.push({ code, description, qty: Number.isFinite(qty) ? qty : 0 });
  }
  return items;
}

// مقدار مؤثر موجودی یک ردیف منبع.
// شناسهٔ حاضر در فایل موجودی همان مقدار فایل را می‌گیرد.
// اگر zeroAbsent روشن باشد و شناسه در فایل موجودی نباشد، مقدار صفر است (ردیف حذف نمی‌شود).
// در غیر این صورت مقدار خود منبع می‌ماند؛ بازیابی خودکار آخرین فایل از همین حالت استفاده می‌کند.
export function effectiveSourceQty(row, map, inventory, zeroAbsent) {
  const id = cellText(row?.[map?.id]).toUpperCase();
  if (id && inventory?.byId?.has(id)) return inventory.byId.get(id);
  if (zeroAbsent && id) return 0;
  return parseNumber(row?.[map?.qty]) || 0;
}

// نتیجهٔ بارگذاری موجودی. فایل نامعتبر وضعیت قبلی را برمی‌گرداند و چیزی را صفر نمی‌کند.
// آپلود صریح، صفر کردن قلم‌های غایب را روشن می‌کند. بازیابی خودکار فقط اگر همان پرچم ذخیره شده باشد.
export function applyInventoryLoad(state, loaded, mode) {
  const current = {
    inventory: state?.inventory ?? null,
    zeroAbsent: state?.zeroAbsent === true,
    accepted: false,
  };
  if (!loaded?.lines?.length) return current;
  if (mode?.type === "upload") return { inventory: loaded, zeroAbsent: true, accepted: true };
  if (mode?.type === "restore") return { inventory: loaded, zeroAbsent: mode.zeroAbsent === true, accepted: true };
  return current;
}

export async function resolveInventoryLoad(state, bytes, mode) {
  const current = {
    inventory: state?.inventory ?? null,
    zeroAbsent: state?.zeroAbsent === true,
    accepted: false,
  };
  let loaded;
  try {
    loaded = inventoryFromSheets(await readWorkbook(bytes));
  } catch (error) {
    return { ...current, error };
  }
  if (!loaded?.lines?.length) return { ...current, error: new Error("ردیف کالا پیدا نشد") };
  return applyInventoryLoad(current, loaded, mode);
}

export function readTable(sheets) {
  let best = null;
  for (const sheet of sheets) {
    const found = findHeader(sheet.rows);
    if (found?.map.id == null || found.map.qty == null) continue;
    const rows = [];
    for (let r = found.row + 1; r < sheet.rows.length; r += 1) {
      const id = cellText(sheet.rows[r][found.map.id]).toUpperCase();
      if (!id) continue;
      rows.push(Array.from({ length: sheet.rows[r].length }, (_, i) => (sheet.rows[r][i] == null ? "" : sheet.rows[r][i])));
    }
    if (!best || rows.length > best.rows.length) {
      best = { name: sheet.name, headers: found.headers, map: found.map, rows };
    }
  }
  return best;
}

function jalali(date) {
  const gy = date.getFullYear();
  const gm = date.getMonth() + 1;
  const gd = date.getDate();
  const months = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  const gy2 = gy <= 1600 ? gy - 621 : gy - 1600;
  const leap = gm > 2 ? gy2 + 1 : gy2;
  let days = 365 * gy2 + Math.floor((leap + 3) / 4) - Math.floor((leap + 99) / 100) + Math.floor((leap + 399) / 400) - 80 + gd + months[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const month = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const day = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  const pad = (n) => String(n).padStart(2, "0");
  return `${jy}-${pad(month)}-${pad(day)}`;
}

function colName(index) {
  let n = index + 1;
  let name = "";
  while (n) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

function cellXml(ref, value, style) {
  const styleAttr = style ? ` s="${style}"` : "";
  if (typeof value === "number" && Number.isFinite(value)) return `<c r="${ref}"${styleAttr}><v>${value}</v></c>`;
  if (value && typeof value === "object" && value.formula) {
    const cached = typeof value.result === "number" && Number.isFinite(value.result) ? `<v>${value.result}</v>` : "";
    return `<c r="${ref}"${styleAttr}><f>${xmlText(value.formula)}</f>${cached}</c>`;
  }
  if (value == null || value === "") return `<c r="${ref}"${styleAttr}/>`;
  return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${xmlText(value)}</t></is></c>`;
}

function sheetXml(rows, options = {}) {
  const merges = options.merges || [];
  const validations = options.validations || [];
  const cols = options.cols || [];
  const heights = options.heights || {};
  const colXml = cols.length
    ? `<cols>${cols.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("")}</cols>`
    : "";
  const body = rows
    .map((row, r) => {
      const cells = row.map((cell, c) => cellXml(`${colName(c)}${r + 1}`, cell?.value ?? "", cell?.style)).join("");
      const height = heights[r + 1] ?? options.rowHeight;
      const heightAttr = height ? ` ht="${height}" customHeight="1"` : "";
      return `<row r="${r + 1}"${heightAttr}>${cells}</row>`;
    })
    .join("");
  const mergeXml = merges.length
    ? `<mergeCells count="${merges.length}">${merges.map((ref) => `<mergeCell ref="${ref}"/>`).join("")}</mergeCells>`
    : "";
  const validationXml = validations.length
    ? `<dataValidations count="${validations.length}">${validations
        .map(
          (ref) =>
            `<dataValidation type="list" allowBlank="1" sqref="${ref}"><formula1>"بله,خیر"</formula1></dataValidation>`,
        )
        .join("")}</dataValidations>`
    : "";
  const conditionalXml = (options.conditional || [])
    .map(
      (block) =>
        `<conditionalFormatting sqref="${block.sqref}">${block.rules
          .map(
            (rule) =>
              `<cfRule type="expression" dxfId="${rule.dxf}" priority="${rule.priority}"><formula>${xmlText(rule.formula)}</formula></cfRule>`,
          )
          .join("")}</conditionalFormatting>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>${colXml}<sheetData>${body}</sheetData>${mergeXml}${conditionalXml}${validationXml}</worksheet>`;
}

const CENTER = `<alignment horizontal="center" vertical="center" wrapText="1"/>`;
const CENTER_TIGHT = `<alignment horizontal="center" vertical="center"/>`;
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="[$-409]#,##0"/><numFmt numFmtId="165" formatCode="[$-409]#,##0"/></numFmts>
<fonts count="6">
<font><sz val="11"/><name val="Tahoma"/></font>
<font><b/><sz val="16"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><b/><sz val="16"/><color rgb="FF000000"/><name val="Calibri"/></font>
<font><sz val="11"/><name val="Arial"/></font>
<font><b/><sz val="16"/><name val="Tahoma"/></font>
<font><b/><sz val="11"/><name val="Tahoma"/></font>
</fonts>
<fills count="14">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF1F4E79"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFBDD7EE"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE8E8E8"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFB8E7A1"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFC000"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF4B93DB"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFC8E4FA"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFAEAEAE"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFF5353"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFC6EFCE"/></patternFill></fill>
</fills>
<borders count="15">
<border><left/><right/><top/><bottom/></border>
<border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom></border>
<border><left style="medium"><color rgb="FF000000"/></left><right style="medium"><color rgb="FF000000"/></right><top style="medium"><color rgb="FF000000"/></top><bottom style="medium"><color rgb="FF000000"/></bottom></border>
<border><left style="medium"><color rgb="FF000000"/></left><right style="medium"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom></border>
<border><left style="medium"><color rgb="FF000000"/></left><right/><top style="medium"><color rgb="FF000000"/></top><bottom style="medium"><color rgb="FF000000"/></bottom></border>
<border><left/><right/><top style="medium"><color rgb="FF000000"/></top><bottom style="medium"><color rgb="FF000000"/></bottom></border>
<border><left/><right style="medium"><color rgb="FF000000"/></right><top style="medium"><color rgb="FF000000"/></top><bottom style="medium"><color rgb="FF000000"/></bottom></border>
<border><left style="medium"><color rgb="FF000000"/></left><right style="medium"><color rgb="FF000000"/></right><top/><bottom/></border>
<border><left style="medium"><color rgb="FF000000"/></left><right style="medium"><color rgb="FF000000"/></right><top/><bottom style="medium"><color rgb="FF000000"/></bottom></border>
<border><left style="medium"><color rgb="FF000000"/></left><right/><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom></border>
<border><left/><right/><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom></border>
<border><left/><right style="medium"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom></border>
<border><left style="medium"><color rgb="FF000000"/></left><right/><top style="thin"><color rgb="FF000000"/></top><bottom style="medium"><color rgb="FF000000"/></bottom></border>
<border><left/><right/><top style="thin"><color rgb="FF000000"/></top><bottom style="medium"><color rgb="FF000000"/></bottom></border>
<border><left/><right style="medium"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="medium"><color rgb="FF000000"/></bottom></border>
</borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="36">
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="2" fillId="3" borderId="0" applyFont="1" applyFill="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="2" fillId="4" borderId="0" applyFont="1" applyFill="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="3" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="3" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="6" borderId="2" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="0" borderId="2" applyFont="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="7" borderId="2" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="8" borderId="2" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="9" borderId="2" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="10" borderId="2" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="11" borderId="2" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="12" borderId="2" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="7" borderId="3" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="8" borderId="3" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="164" fontId="0" fillId="9" borderId="3" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="10" borderId="3" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="164" fontId="0" fillId="11" borderId="3" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="164" fontId="0" fillId="12" borderId="3" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="4" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="166" fontId="0" fillId="11" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="165" fontId="0" fillId="13" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="3" applyBorder="1" applyAlignment="1">${CENTER_TIGHT}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="6" borderId="4" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="6" borderId="5" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="6" borderId="6" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="5" fillId="0" borderId="2" applyFont="1" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="7" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="8" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="9" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="10" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="11" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="12" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="13" applyBorder="1" applyAlignment="1">${CENTER}</xf>
<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="14" applyBorder="1" applyAlignment="1">${CENTER}</xf>
</cellXfs>
<dxfs count="2">
<dxf><font><b/><sz val="16"/><color rgb="FF006100"/><name val="Tahoma"/></font><fill><patternFill patternType="solid"><fgColor rgb="FFC6EFCE"/></patternFill></fill></dxf>
<dxf><font><b/><sz val="16"/><color rgb="FF9C0006"/><name val="Tahoma"/></font><fill><patternFill patternType="solid"><fgColor rgb="FFFFC7CE"/></patternFill></fill></dxf>
</dxfs>
</styleSheet>`;

export async function workbookBlob(sheetName, rows, options) {
  const safe = sheetName.replace(/[\\/?*[\]:]/g, " ");
  const files = [
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xmlText(safe)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", STYLES],
    ["xl/worksheets/sheet1.xml", sheetXml(rows, options)],
  ];
  const bytes = await zipFiles(files);
  return new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

function plain(value) {
  return { value: value ?? "" };
}
function num(value, style) {
  return { value: Number(value) || 0, style };
}

const RATE_SIDES = { slab: 3, billet: 4, bloom: 5 };
// نرخ مؤثر یک قلم برای اسلب/بیلت/بلوم: اگر کاربر مقداری وارد کرده باشد همان (خالی یعنی صفر)، وگرنه پیش‌فرض کاتالوگ.
export function effectiveRate(item, rates, side) {
  const custom = rates?.[item[0]];
  const raw = custom?.[side];
  if (raw == null) return Number(item[RATE_SIDES[side]]) || 0;
  const n = parseNumber(raw);
  return Number.isFinite(n) ? n : 0;
}
function finiteCount(value) {
  const n = parseNumber(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}
// محاسبهٔ مشترک «موجودی/نیاز/حد تحمل» برای صفحه و خروجی اکسل تا هیچ اختلافی بین آن‌ها نباشد.
// موجودی همان‌طور که نمایش داده می‌شود به بالا گرد می‌شود و نیاز و حد تحمل از همین عدد گردشده محاسبه می‌شوند.
export function needFigures(item, { slab, billet, bloom, days, rates, requirementDays }, rawStock) {
  const span = days || 30;
  const slabRate = effectiveRate(item, rates, "slab");
  const billetRate = effectiveRate(item, rates, "billet");
  const bloomRate = effectiveRate(item, rates, "bloom");
  const stock = Math.ceil(Number(rawStock) || 0);
  const reqDays = requirementDaysFor(item, requirementDays);
  const daily = (slabRate * finiteCount(slab) + billetRate * finiteCount(billet) + bloomRate * finiteCount(bloom)) / span;
  const rawNeed = daily * reqDays - stock;
  return {
    slabRate,
    billetRate,
    bloomRate,
    reqDays,
    span,
    daily,
    stock,
    rawNeed,
    need: Math.ceil(rawNeed),
    tolerance: daily ? Math.ceil(stock / daily) : null,
  };
}

export async function buildOutputs({ inventory, sourceTable, slab, billet, bloom, days, when, rates, requirementDays, zeroAbsent = false }) {
  const contractors = [];
  const seen = new Map();
  for (const line of inventory.lines) {
    if (line.id.length < 8 || line.id.slice(4, 8) !== "0000") continue;
    const prev = seen.get(line.id);
    if (!prev) seen.set(line.id, { ...line });
    else prev.qty += line.qty;
  }
  for (const line of [...seen.values()].sort((a, b) => a.id.localeCompare(b.id))) contractors.push(line);

  const contractorRows = [
    [plain("کد"), plain("شرح"), plain("ID"), plain("موجودی")].map((cell) => ({ ...cell, style: 4 })),
    ...contractors.map((line) => [
      { value: line.category, style: 5 },
      { value: line.description ? ` - ${line.description}` : "", style: 5 },
      { value: line.id, style: 5 },
      { value: line.qty, style: 5 },
    ]),
  ];

  let matched = 0;
  let changed = 0;
  const sourceRows = [sourceTable.headers.map((header) => ({ value: header, style: 1 }))];
  for (const row of sourceTable.rows) {
    const id = cellText(row[sourceTable.map.id]).toUpperCase();
    const nextRow = row.map((value) => ({ value: value ?? "", style: 2 }));
    const inFile = Boolean(id) && inventory.byId.has(id);
    // قلم غایب از موجودی جدید صفر می‌شود؛ بقیهٔ ستون‌های همان ردیف دست نمی‌خورند.
    if (inFile || (zeroAbsent && id)) {
      if (inFile) matched += 1;
      const next = effectiveSourceQty(row, sourceTable.map, inventory, zeroAbsent);
      const previous = parseNumber(row[sourceTable.map.qty]) || 0;
      nextRow[sourceTable.map.qty] = { value: next, style: previous === next ? 2 : 3 };
      if (previous !== next) changed += 1;
    }
    sourceRows.push(nextRow);
  }

  const stamp = jalali(when);
  const stockByCode = new Map();
  for (const line of inventory.sheet1 || []) {
    const tokens = String(line.description || "").toUpperCase().match(/[0-9A-Z]{8,}/g) || [];
    if (tokens.some((token) => token.slice(4, 8) === "0000")) continue;
    stockByCode.set(line.code, (stockByCode.get(line.code) || 0) + line.qty);
  }
  const critical = [
    [
      { value: "" },
      { value: `لیست اقلام بحرانی نسوز تاندیش ( ${stamp.replaceAll("-", "/")} )`, style: 24 },
      { value: "", style: 25 },
      { value: "", style: 25 },
      { value: "", style: 25 },
      { value: "", style: 26 },
    ],
    ["ردیف", "کد چهاررقمی", "کد و شرح کالا", "موجودي", "واحد", "نیاز", "حد تحمل(روز)"].map((header, index) => ({
      value: header,
      style: [7, 8, 9, 10, 11, 12, 13][index],
    })),
  ];
  let excelRow = 2;
  const slabCount = finiteCount(slab);
  const billetCount = finiteCount(billet);
  const bloomCount = finiteCount(bloom);
  CATALOG.forEach((item) => {
    const figures = needFigures(item, { slab: slabCount, billet: billetCount, bloom: bloomCount, days, rates, requirementDays }, stockByCode.get(item[0]) || 0);
    const { slabRate, billetRate, bloomRate, reqDays, stock } = figures;
    const dailyExpr = `(${slabRate}*${slabCount}+${billetRate}*${billetCount}+${bloomRate}*${bloomCount})/${figures.span}`;
    if (figures.rawNeed <= 0) return;
    excelRow += 1;
    const need = figures.need;
    const tolerance = figures.tolerance ?? "";
    critical.push([
      { value: { formula: "ROW()-2", result: excelRow - 2 }, style: 23 },
      { value: item[0], style: 14 },
      { value: item[1], style: 15 },
      { value: stock, style: 16 },
      { value: item[2], style: 17 },
      { value: { formula: `ROUNDUP(${dailyExpr}*${reqDays}-D${excelRow},0)`, result: need }, style: 18 },
      {
        value: { formula: `IF(${dailyExpr}=0,"",ROUNDUP(D${excelRow}/(${dailyExpr}),0))`, result: tolerance },
        style: 19,
      },
    ]);
  });
  critical.push([]);
  const firstNote = critical.length + 1;
  const sentence = `این آمار جهت ریخته گری بیلت تعداد ${billetCount} تاندیش، بلوم تعداد ${bloomCount} تاندیش و اسلب حدود ${slabCount} تاندیش در نظر گرفته شده است`;
  critical.push([
    { value: "" },
    { value: "توضیحات", style: 27 },
    { value: "", style: 30 },
    { value: "", style: 31 },
    { value: "", style: 31 },
    { value: "", style: 32 },
  ]);
  critical.push([
    { value: "" },
    { value: "", style: 28 },
    { value: "", style: 30 },
    { value: "", style: 31 },
    { value: "", style: 31 },
    { value: "", style: 32 },
  ]);
  critical.push([
    { value: "" },
    { value: "", style: 29 },
    { value: sentence, style: 33 },
    { value: "", style: 34 },
    { value: "", style: 34 },
    { value: "", style: 35 },
  ]);
  const criticalHeights = { 1: 19.5, 2: 40.5 };
  for (let row = 3; row <= critical.length; row += 1) criticalHeights[row] = row >= firstNote ? 34.5 : 19.5;
  const sourceWidths = [18.86, 27.14, 75.43, 21.43, 25, 30, 33, 17.71, 13, 15, 13.14];
  const sourceCols = sourceRows[0].map((_, index) => sourceWidths[index] || 18);
  const criticalOptions = {
    merges: ["B1:F1", `B${firstNote}:B${firstNote + 2}`, `C${firstNote}:F${firstNote}`, `C${firstNote + 1}:F${firstNote + 1}`, `C${firstNote + 2}:F${firstNote + 2}`],
    cols: [10, 13.86, 70.43, 11.43, 10.43, 14.43, 11.14],
    heights: criticalHeights,
    rowHeight: 19.5,
  };

  const folder = await zipFiles([
    [`${stamp}/منبع_بروزشده.xlsx`, new Uint8Array(await (await workbookBlob("ریز اطلاعات", sourceRows, { cols: sourceCols, heights: { 1: 35.25 }, rowHeight: 57.75 })).arrayBuffer())],
    [`${stamp}/موجودی_پیمانکار.xlsx`, new Uint8Array(await (await workbookBlob("موجودی پیمانکار", contractorRows, { cols: [9, 69, 18.4, 9], rowHeight: 21 })).arrayBuffer())],
    [`${stamp}/اقلام_بحرانی.xlsx`, new Uint8Array(await (await workbookBlob("اقلام بحرانی", critical, criticalOptions)).arrayBuffer())],
  ]);
  return { folder, stamp, matched, changed, contractorCount: contractors.length, bytes: folder };
}

export { jalali, CATALOG, DEFAULT_REQUIREMENT_DAYS, requirementDaysFor };
