/**
 * Renderuje planszę retro kwartału i roku do PNG — osobno dla każdego zespołu.
 * Cyan pracuje w Kanbanie, pozostałe zespoły w sprintach, więc liczby i pytania
 * o wzorce różnią się w zależności od wariantu.
 *
 *   node build-plansze.js              → wszystkie zespoły do plansze/
 *   node build-plansze.js cyan blue    → tylko wskazane zespoły
 */
const fs = require("fs");
const path = require("path");
const {chromium} = require("playwright");

const TEAMS = [
  {id: "blue",       label: "Blue",       accent: "#2f6fd6", variant: "sprint"},
  {id: "grey",       label: "Grey",       accent: "#64707e", variant: "sprint"},
  {id: "amber",      label: "Amber",      accent: "#c8820a", variant: "sprint"},
  {id: "yellow",     label: "Yellow",     accent: "#bd9a00", variant: "sprint"},
  {id: "cyan",       label: "Cyan",       accent: "#0f8f9e", variant: "kanban"},
  {id: "orange",     label: "Orange",     accent: "#d2591f", variant: "sprint"},
  {id: "commercial", label: "Commercial", accent: "#2f7d55", variant: "sprint"},
  {id: "red",        label: "RED",        accent: "#bd3a28", variant: "sprint"},
];

const outDir = path.join(__dirname, "plansze");
const template = fs.readFileSync(path.join(outDir, "retro-kwartal-rok.template.html"), "utf8");
const only = process.argv.slice(2);
const picked = only.length ? TEAMS.filter(t => only.includes(t.id)) : TEAMS;
if (!picked.length) throw new Error("Nie znaleziono zespołu: " + only.join(", "));

(async () => {
  const browser = await chromium.launch();
  for (const t of picked) {
    const html = template
      .split("__TEAM_LABEL__").join(t.label)
      .split("__TEAM__").join(t.id)
      .split("__ACCENT__").join(t.accent)
      .split("__VARIANT__").join(t.variant);
    if (html.includes("__")) throw new Error("Nie podstawiono wszystkich znaczników: " + t.id);

    const htmlFile = path.join(outDir, `.render-${t.id}.html`);
    fs.writeFileSync(htmlFile, html);

    const page = await browser.newPage({viewport: {width: 2080, height: 1200}, deviceScaleFactor: 2});
    const problems = [];
    page.on("pageerror", e => problems.push(String(e.message)));
    page.on("requestfailed", r => problems.push("nie wczytano: " + r.url().slice(0, 60)));
    await page.goto("file://" + htmlFile, {waitUntil: "networkidle"});
    await page.waitForTimeout(800);
    const fontsReady = await page.evaluate(() => document.fonts.check('800 40px Outfit'));
    const png = path.join(outDir, `retro-kwartal-rok-${t.id}.png`);
    await page.screenshot({path: png, fullPage: true});
    await page.close();
    fs.unlinkSync(htmlFile);

    const {width, height} = require("child_process").execSync(
      `python3 -c "from PIL import Image; im=Image.open('${png}'); print(im.size[0], im.size[1])"`
    ).toString().trim().split(" ").reduce((a, v, i) => (i ? {...a, height: +v} : {width: +v}), {});
    console.log(`${png}  ${width}x${height}  ${t.variant}${fontsReady ? "" : "  UWAGA: fonty nie wczytane"}${problems.length ? "  PROBLEMY: " + problems.join("; ") : ""}`);
  }
  await browser.close();
})();
