// One-shot Electron UI driver for manual verification / screenshots.
// Usage: node scripts/verify.mjs "shot:01" "click:#btn" "wait:600" "shot:02"
// Commands: shot:<name>  click:<selector>  clickText:<text>  type:<text>  press:<key>
//           fill:<selector>|<value>  wait:<ms>  eval:<jsExpr>  url  console
import { _electron as electron } from "playwright-core";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");
const SHOT_DIR = process.env.SCREENSHOT_DIR || path.join(APP_DIR, "scripts", "shots");
fs.mkdirSync(SHOT_DIR, { recursive: true });

const electronBin = path.join(APP_DIR, "node_modules", "electron", "dist", "electron.exe");

async function main() {
  const app = await electron.launch({
    executablePath: electronBin,
    args: [APP_DIR],
    timeout: 30000,
  });

  await new Promise((r) => setTimeout(r, 1500));
  let page = app.windows().find((w) => !w.url().startsWith("devtools://")) ?? (await app.firstWindow());
  console.log("launched. windows:", app.windows().map((w) => w.url()));

  const commands = process.argv.slice(2);
  for (const raw of commands) {
    const idx = raw.indexOf(":");
    const cmd = idx === -1 ? raw : raw.slice(0, idx);
    const arg = idx === -1 ? "" : raw.slice(idx + 1);

    try {
      if (cmd === "shot") {
        const f = path.join(SHOT_DIR, `${arg || "shot-" + Date.now()}.png`);
        await page.screenshot({ path: f, fullPage: true });
        console.log("screenshot:", f);
      } else if (cmd === "click") {
        const r = await page.evaluate((sel) => {
          const el = document.querySelector(sel);
          if (!el) return "NOT_FOUND";
          el.click();
          return "OK";
        }, arg);
        console.log("click", arg, "->", r);
      } else if (cmd === "clickText") {
        const r = await page.evaluate((text) => {
          const els = [...document.querySelectorAll("button, a, [role='button'], .nav-item, .btn, .manual-nav-item")];
          const el = els.find((e) => e.textContent?.trim() === text) ?? els.find((e) => e.textContent?.includes(text));
          if (!el) return "NOT_FOUND";
          el.click();
          return "OK: " + el.tagName;
        }, arg);
        console.log("clickText", arg, "->", r);
      } else if (cmd === "fill") {
        const [sel, ...rest] = arg.split("|");
        const value = rest.join("|");
        const r = await page.evaluate(({ sel, value }) => {
          const el = document.querySelector(sel);
          if (!el) return "NOT_FOUND";
          el.value = value;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
          return "OK";
        }, { sel, value });
        console.log("fill", sel, "->", r);
      } else if (cmd === "type") {
        await page.keyboard.type(arg, { delay: 20 });
        console.log("typed:", arg);
      } else if (cmd === "press") {
        await page.keyboard.press(arg);
        console.log("pressed:", arg);
      } else if (cmd === "wait") {
        await new Promise((r) => setTimeout(r, Number(arg) || 500));
        console.log("waited", arg, "ms");
      } else if (cmd === "waitFor") {
        const [sel, mode] = arg.split("|");
        const timeoutMs = 8000;
        const start = Date.now();
        let ok = false;
        while (Date.now() - start < timeoutMs) {
          const found = await page.evaluate((sel) => !!document.querySelector(sel), sel);
          if (mode === "gone" ? !found : found) { ok = true; break; }
          await new Promise((r) => setTimeout(r, 150));
        }
        console.log("waitFor", arg, "->", ok ? "OK" : "TIMEOUT");
      } else if (cmd === "eval") {
        const result = await page.evaluate(arg);
        console.log("eval ->", JSON.stringify(result));
      } else if (cmd === "url") {
        console.log("url:", page.url());
      } else if (cmd === "windows") {
        console.log("windows:", app.windows().map((w) => w.url()));
      } else if (cmd === "console") {
        page.on("console", (msg) => console.log("[page]", msg.type(), msg.text()));
        page.on("pageerror", (err) => console.log("[pageerror]", err.message));
        console.log("console listener attached");
      } else {
        console.log("unknown command:", raw);
      }
    } catch (e) {
      console.log("ERROR on", raw, ":", e.message);
    }
  }

  await app.close();
}

main().catch((e) => {
  console.error("FATAL:", e);
  process.exit(1);
});
