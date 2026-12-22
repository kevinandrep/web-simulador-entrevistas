import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const baseURL = process.env.PORTFOLIO_BASE_URL || "http://localhost:3000";
const output = resolve("public/portfolio");
await mkdir(output, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  const overflow = [];
  let aiRequests = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  await context.route(/generativelanguage|\/api\/practices/, (route) => {
    aiRequests++;
    return route.abort();
  });
  const toggle = () =>
    page
      .getByRole("button", { name: "Cambiar entre tema claro y oscuro" })
      .click();
  const capture = async (name) => {
    // Developer chrome is not part of the product shown in portfolio captures.
    await page.addStyleTag({
      content: "nextjs-portal { display: none !important; }",
    });
    return page.screenshot({
      path: resolve(output, name),
      animations: "disabled",
    });
  };
  const visit = async (path) => {
    await page.goto(new URL(path, baseURL).href, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    await page.evaluate(() => document.fonts.ready);
  };
  await visit("/");
  if ((await page.locator("html").getAttribute("data-theme")) !== "light")
    throw new Error("No se aplicó el tema claro inicial.");
  await capture("inicio-claro.png");
  await toggle();
  await page.reload({ waitUntil: "networkidle" });
  if ((await page.locator("html").getAttribute("data-theme")) !== "dark")
    throw new Error("No se conservó el tema oscuro al recargar.");
  await capture("inicio-oscuro.png");
  await visit("/example");
  await capture("ejemplo-oscuro.png");
  await toggle();
  await capture("ejemplo-claro.png");
  await page.locator(".feedback-content").screenshot({
    path: resolve(output, "feedback-claro.png"),
    animations: "disabled",
  });
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ["/", "/example", "/login", "/privacy"]) {
      await visit(path);
      for (const theme of ["light", "dark"]) {
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value;
          document.documentElement.style.colorScheme = value;
        }, theme);
        const size = await page.evaluate(() => ({
          content: document.documentElement.scrollWidth,
          viewport: innerWidth,
        }));
        if (size.content > size.viewport) {
          const elements = await page.evaluate(() =>
            [...document.querySelectorAll("body *")]
              .map((element) => ({
                element: element.tagName,
                classes: element.getAttribute("class"),
                right: Math.round(element.getBoundingClientRect().right),
              }))
              .filter((element) => element.right > innerWidth)
              .slice(0, 8),
          );
          overflow.push({ path, width, theme, ...size, elements });
        }
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await visit("/");
  if ((await page.locator("html").getAttribute("data-theme")) !== "dark")
    await toggle();
  await capture("inicio-movil-oscuro.png");
  await page.locator(".site-footer").scrollIntoViewIfNeeded();
  const credit = page.getByRole("link", { name: "Hecho por @kevinandrep" });
  if ((await credit.getAttribute("href")) !== "https://github.com/kevinandrep")
    throw new Error("No encontramos el crédito del autor.");
  await capture("footer-movil-oscuro.png");
  const report = { errors, overflow, aiRequests, screenshots: 7 };
  await mkdir(".cache", { recursive: true });
  await writeFile(
    ".cache/portfolio-capture-report.json",
    JSON.stringify(report, null, 2),
  );
  if (errors.length || overflow.length || aiRequests)
    throw new Error(
      "Las capturas detectaron incidencias. Revisa .cache/portfolio-capture-report.json.",
    );
  console.log(
    "Siete capturas reales guardadas en public/portfolio. Tema persistente, crédito y anchos móviles comprobados sin IA.",
  );
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message
      : "No se pudieron generar las capturas.",
  );
  if (
    error instanceof Error &&
    error.message.startsWith("Las capturas detectaron")
  ) {
    console.error(
      "El navegador funcionó y guardó las capturas. Revisa las incidencias del informe antes de publicarlas; no hace falta reinstalar Chromium.",
    );
  } else {
    console.error(
      "Inicia pnpm dev y, si falta el navegador, ejecuta pnpm exec playwright install chromium. Después repite pnpm portfolio:capture.",
    );
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
}
