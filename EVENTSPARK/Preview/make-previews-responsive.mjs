import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));

const RESPONSIVE_CSS = `
html, body { width: 100%; height: 100%; overflow: hidden; background: #0f172a; }
#unity-container, #unity-container.unity-desktop, #unity-container.unity-mobile {
  position: absolute;
  inset: 0;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  transform: none;
}
#unity-canvas, #unity-canvas.unity-mobile {
  width: 100% !important;
  height: 100% !important;
  display: block;
}
#unity-footer { display: none; }
`;

const FIT_SNIPPET = `      var meta = document.createElement('meta');
      meta.name = 'viewport';
      meta.content = 'width=device-width, height=device-height, initial-scale=1.0, user-scalable=no, shrink-to-fit=yes';
      document.getElementsByTagName('head')[0].appendChild(meta);
      document.querySelector("#unity-container").className = "unity-embed";
      canvas.style.width = "100%";
      canvas.style.height = "100%";`;

async function patchGame(dir) {
  const htmlPath = join(dir, "index.html");
  const cssPath = join(dir, "TemplateData", "style.css");
  let html = await readFile(htmlPath, "utf8");
  let css = await readFile(cssPath, "utf8");

  const alreadyFitted = html.includes('className = "unity-embed"');
  if (!alreadyFitted) {
    const nextHtml = html.replace(
      /if \(\/iPhone\|iPad\|iPod\|Android\/i\.test\(navigator\.userAgent\)\) \{[\s\S]*?canvas\.style\.height = "600px";\s*\}/,
      FIT_SNIPPET
    );
    if (nextHtml === html) {
      throw new Error(`Could not make ${htmlPath} responsive`);
    }
    html = nextHtml;
  }

  if (!css.includes("html, body { width: 100%; height: 100%; overflow: hidden;")) {
    css = `${css.trim()}\n${RESPONSIVE_CSS}`;
  }

  await writeFile(htmlPath, html);
  await writeFile(cssPath, css);
}

const entries = await readdir(ROOT, { withFileTypes: true });
for (const entry of entries) {
  if (!entry.isDirectory() || !entry.name.startsWith("game_")) continue;
  await patchGame(join(ROOT, entry.name));
  console.log(`Responsive preview: ${entry.name}`);
}
