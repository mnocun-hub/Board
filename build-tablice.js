/**
 * Generuje osobną tablicę retro dla każdego zespołu z retro-zespolu.template.html.
 * Każdy plik ląduje w tablice/ i jest publikowany jako osobny artefakt (osobny link).
 *
 *   node build-tablice.js            → tablice/retro-blue.html itd.
 *   node build-tablice.js <katalog>  → to samo w podanym katalogu
 */
const fs = require("fs");
const path = require("path");

const TEAMS = [
  ["blue", "Blue"],
  ["grey", "Grey"],
  ["amber", "Amber"],
  ["yellow", "Yellow"],
  ["cyan", "Cyan"],
  ["orange", "Orange"],
  ["commercial", "Commercial"],
  ["red", "RED"],
];

const src = path.join(__dirname, "retro-zespolu.template.html");
const outDir = process.argv[2] || path.join(__dirname, "tablice");
const template = fs.readFileSync(src, "utf8");

fs.mkdirSync(outDir, {recursive: true});
for (const [id, label] of TEAMS) {
  const html = template.split("__TEAM_LABEL__").join(label).split("__TEAM__").join(id);
  if (html.includes("__TEAM")) throw new Error("Nie podstawiono wszystkich znaczników dla: " + id);
  const file = path.join(outDir, `retro-${id}.html`);
  fs.writeFileSync(file, html);
  console.log(file);
}
