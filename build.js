"use strict";

const fs = require("node:fs");
const path = require("node:path");

const root = __dirname;
const output = path.join(root, "dist");
fs.mkdirSync(output, { recursive: true });

for (const file of ["index.html", "styles.css", "app.js", "resumeAnalyzer.js", "matchwise-logo.png"]) {
  fs.copyFileSync(path.join(root, file), path.join(output, file));
}
