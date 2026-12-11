#!/usr/bin/env node
// این اسکریپت index.html (فایل نهایی و آماده‌اجرا) را از app.js و page-ui.js می‌سازد
// تا دو فایل منبع و فایل HTML همیشه با هم همگام بمانند.
// اجرا: node build.js
"use strict";
const fs = require("fs");
const path = require("path");

const root = __dirname;
const template = fs.readFileSync(path.join(root, "src", "template.html"), "utf8");
const appJs = fs.readFileSync(path.join(root, "app.js"), "utf8").replace(/^export\s+/gm, "");
const pageUiJs = fs.readFileSync(path.join(root, "page-ui.js"), "utf8");
const defaultSource = fs.readFileSync(path.join(root, "default-source.js"), "utf8");

let output = template
  .replace("/*__APP_JS__*/", () => appJs)
  .replace("/*__DEFAULT_SOURCE__*/", () => defaultSource)
  .replace("/*__PAGE_UI_JS__*/", () => pageUiJs);

fs.writeFileSync(path.join(root, "index.html"), output);
console.log(`index.html ساخته شد (${(output.length / 1024).toFixed(1)} کیلوبایت).`);
