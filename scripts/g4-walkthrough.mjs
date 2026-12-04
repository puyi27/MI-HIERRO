import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const BASE = process.env.G4_BASE_URL ?? "http://localhost:3000";
const OUT = path.resolve("artifacts/g4");

const VIEWPORTS = [
  { name: "mobile-390x844", width: 390, height: 844, device: "g4-mobile" },
  { name: "desktop-1440x900", width: 1440, height: 900, device: "g4-desktop" },
];

async function ensurePressed(page, testId, attempts = 40) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if ((await page.getByTestId(testId).getAttribute("aria-pressed")) === "true") return;
    await page.getByTestId(testId).click();
    await page.waitForTimeout(250);
  }
  throw new Error(`no se pudo seleccionar ${testId}`);
}

async function advance(page, buttonTestId, targetTestId, attempts = 40) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if ((await page.getByTestId(targetTestId).count()) > 0) return;
    await page.getByTestId(buttonTestId).click();
    await page.waitForTimeout(250);
  }
  throw new Error(`no se avanzó hasta ${targetTestId}`);
}

await fs.mkdir(OUT, { recursive: true });

const report = {};
let failures = 0;

for (const viewport of VIEWPORTS) {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    extraHTTPHeaders: { "x-device-id": viewport.device },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const forgeResponses = [];

  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  page.on("requestfailed", (request) => {
    if (request.url().includes("/api/forge")) {
      failedRequests.push(`${request.method()} ${request.url()} :: ${request.failure()?.errorText ?? "unknown"}`);
    }
  });
  page.on("response", (response) => {
    if (response.url().includes("/api/forge")) {
      forgeResponses.push({
        url: response.url(),
        status: response.status(),
        type: response.headers()["content-type"] ?? "",
      });
    }
  });

  const row = {
    viewport: `${viewport.width}x${viewport.height}`,
    consoleErrors,
    pageErrors,
    failedRequests,
    controlCounts: {},
    forgeStatus: null,
    ritual: null,
    proposals: 0,
    previewTypes: [],
    refine: null,
    story: null,
    horizontalOverflow: null,
    previewPngMagic: null,
  };

  try {
    await page.goto(`${BASE}/forjar?perfil=yeguada`, { waitUntil: "networkidle", timeout: 180_000 });
    await page.getByTestId("v3-profile-YEGUADA_PRE").waitFor({ timeout: 120_000 });

    row.controlCounts.profiles = await page.locator('[data-testid^="v3-profile-"]').count();
    row.controlCounts.useCases = await page.getByRole("button", { name: /Forja física|Joyería y sello|Marroquinería|Bordado capote o polo|Digital/ }).count();

    await ensurePressed(page, "v3-profile-YEGUADA_PRE");
    await page.getByRole("button", { name: "Joyería y sello" }).click();
    await advance(page, "v3-next-1", "v3-initials-input");

    await page.getByTestId("v3-initials-input").fill("jmr");
    row.initialsNormalized = await page.getByTestId("v3-initials-input").inputValue();
    await advance(page, "v3-next-2", "v3-school-HERALDICO");

    await ensurePressed(page, "v3-school-HERALDICO");
    row.controlCounts.schools = await page.locator('[data-testid^="v3-school-"]').count();

    await page.locator('[data-testid="v3-master-adjust"] > summary').click();
    await page.getByTestId("v3-architecture-MAESTRO_AUTO").waitFor({ timeout: 15_000 });
    row.controlCounts.architectures = await page.locator('[data-testid^="v3-architecture-"]').count();
    row.controlCounts.finials = await page.locator('[data-testid^="v3-finial-"]').count();
    row.controlCounts.strokes = await page.locator('[data-testid^="v3-stroke-"]').count();

    await ensurePressed(page, "v3-architecture-INICIAL_PROTAGONISTA");
    await page.locator('[data-testid="v3-finial-CORONA"] button').click();
    await page.locator('[data-testid="v3-stroke-ROBUSTO"] button').click();
    await page.getByTestId("v3-note-input").fill("Remate de cruz y lectura amplia desde la carretera");
    row.controlCounts.noteLength = (await page.getByTestId("v3-note-input").inputValue()).length;

    await page.screenshot({ path: path.join(OUT, `${viewport.name}-wizard.png`), fullPage: true });

    const [forgeResponse] = await Promise.all([
      page.waitForResponse(
        (response) => response.url().includes("/api/forge/sessions") && response.request().method() === "POST",
        { timeout: 60_000 },
      ),
      page.getByTestId("v3-forge-button").click(),
    ]);
    row.forgeStatus = forgeResponse.status();

    const dialog = page.getByRole("dialog", { name: "La Fragua" });
    await dialog.waitFor({ state: "visible", timeout: 30_000 });
    row.ritual = {
      stage: await dialog.getByRole("status").innerText(),
      bars: await dialog.locator("span.h-16").count(),
      embers: await dialog.locator("canvas").count(),
      reducedMotionHonored: await page.evaluate(
        () => window.matchMedia("(prefers-reduced-motion: reduce)").matches === false,
      ),
    };
    await page.screenshot({ path: path.join(OUT, `${viewport.name}-ritual.png`) });

    await page.getByTestId("v3-main-preview").waitFor({ timeout: 180_000 });
    await dialog.waitFor({ state: "hidden", timeout: 30_000 });

    row.proposals = await page.locator('[data-testid^="v3-proposal-"]').count();
    await page.waitForFunction(
      () =>
        Array.from(document.images)
          .filter((image) => image.src.includes("/api/forge/preview/"))
          .every((image) => image.complete && image.naturalWidth > 0),
      { timeout: 60_000 },
    );
    row.previewTypes = [...new Set(forgeResponses.filter((item) => item.url.includes("/api/forge/preview/")).map((item) => item.type))];

    const sources = await page
      .locator('img[src*="/api/forge/preview/"]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("src") ?? ""));
    row.previewSources = sources.length;
    row.svgInsideViewer = await page
      .getByTestId("v3-main-preview")
      .evaluate((node) => node.parentElement?.querySelectorAll("svg").length ?? 0);

    const selectedSrc = await page.getByTestId("v3-main-preview").getAttribute("src");
    row.previewPngMagic = await page.evaluate(async (src) => {
      const response = await fetch(src, { cache: "no-store" });
      const buffer = new Uint8Array(await response.arrayBuffer());
      const magic = Array.from(buffer.slice(0, 8))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
      return { type: response.headers.get("content-type"), magic };
    }, selectedSrc);

    const beforeRefine = selectedSrc;
    await page.getByTestId("v3-refine-CLEANER").click();
    await page.waitForFunction(
      (previous) => {
        const image = document.querySelector('[data-testid="v3-main-preview"]');
        return image instanceof HTMLImageElement && image.getAttribute("src") !== previous;
      },
      beforeRefine,
      { timeout: 120_000 },
    );
    row.refine = {
      after: await page.getByTestId("v3-main-preview").getAttribute("src"),
      remainingLabel: await page.locator("text=0 gratis").first().innerText(),
      disabledAfter: await page.getByTestId("v3-refine-THICKER").isDisabled(),
    };

    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 120_000 }),
      page.getByTestId("v3-story-download").click(),
    ]);
    const storyPath = path.join(OUT, `${viewport.name}-story.png`);
    await download.saveAs(storyPath);
    const storyMeta = await sharp(storyPath).metadata();
    row.story = { width: storyMeta.width, height: storyMeta.height, bytes: (await fs.stat(storyPath)).size };

    row.horizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    row.legalVisible = await page.getByText(/RD 787\/2023/).first().isVisible();

    await page.screenshot({ path: path.join(OUT, `${viewport.name}.png`), fullPage: true });
  } catch (error) {
    row.error = String(error);
  } finally {
    await browser.close();
  }

  const counts = row.controlCounts;
  const ok =
    !row.error &&
    consoleErrors.length === 0 &&
    pageErrors.length === 0 &&
    failedRequests.length === 0 &&
    counts.profiles === 4 &&
    counts.useCases === 5 &&
    counts.schools === 4 &&
    counts.architectures === 5 &&
    counts.finials === 6 &&
    counts.strokes === 3 &&
    row.initialsNormalized === "JMR" &&
    row.forgeStatus === 200 &&
    row.ritual?.bars === 5 &&
    row.ritual?.embers === 1 &&
    row.proposals === 5 &&
    row.previewTypes.length === 1 &&
    row.previewTypes[0] === "image/png" &&
    row.previewPngMagic?.magic === "89504e470d0a1a0a" &&
    row.svgInsideViewer === 0 &&
    row.refine?.disabledAfter === true &&
    row.refine?.after?.includes("-u1") === true &&
    row.story?.width === 1080 &&
    row.story?.height === 1920 &&
    row.horizontalOverflow === false &&
    row.legalVisible === true;

  row.passed = ok;
  if (!ok) failures += 1;
  report[viewport.name] = row;
}

await fs.writeFile(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
console.log(failures === 0 ? "G4_PASS" : `G4_FAIL=${failures}`);
process.exit(failures === 0 ? 0 : 1);
