const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const read = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const window = { MEOWARCH_I18N: { t: (key) => key } };
vm.runInNewContext(read("js/render.js"), { window });
const { releaseSummary } = window.MEOWARCH_RENDER;
const iso = { fileName: "rootfs.img.zst", sha256: "a".repeat(64) };
const boot = { fileName: "boot.img", sha256: "b".repeat(64) };

function renderedChecksum(artifacts) {
  const html = releaseSummary({ flavor: "meowarchmobile", artifacts });
  return html.match(/<div class="c-hash">([^<]+)<\/div>/)?.[1];
}

test("prefers a complete rootfs over a complete boot image", () => {
  assert.equal(renderedChecksum({ iso, bootImg: boot }), iso.sha256 + "  " + iso.fileName);
});

test("uses both fields from boot when rootfs is missing its SHA", () => {
  assert.equal(renderedChecksum({ iso: { fileName: iso.fileName }, bootImg: boot }),
    boot.sha256 + "  " + boot.fileName);
});

test("uses both fields from boot when rootfs is missing its filename", () => {
  assert.equal(renderedChecksum({ iso: { sha256: iso.sha256 }, bootImg: boot }),
    boot.sha256 + "  " + boot.fileName);
});

test("keeps a complete rootfs when boot is incomplete", () => {
  assert.equal(renderedChecksum({ iso, bootImg: { fileName: boot.fileName } }),
    iso.sha256 + "  " + iso.fileName);
});

test("shows no checksum when only split metadata is available", () => {
  assert.equal(renderedChecksum({ iso: { fileName: iso.fileName }, bootImg: { sha256: boot.sha256 } }),
    undefined);
});

test("shows a command example, not a static release digest, on the download page", () => {
  const section = read("download.html").match(/<section[^>]+aria-labelledby="verify-title"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  assert.doesNotMatch(section, /\b[0-9a-f]{64}\b/i);
  assert.match(section, /Example command:.*sha256sum/);
  assert.match(read("js/i18n.js"), /示例命令：.*sha256sum/);
});
