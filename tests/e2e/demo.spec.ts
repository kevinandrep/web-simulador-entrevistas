import { test, expect } from "playwright/test";
test("public example is complete and does not call Gemini", async ({
  page,
}) => {
  const calls: string[] = [];
  page.on("request", (request) => {
    if (/generativelanguage|\/api\/practices/.test(request.url()))
      calls.push(request.url());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Las buenas respuestas",
  );
  await page.getByRole("link", { name: "Explorar un ejemplo" }).click();
  await expect(
    page.getByRole("heading", { name: "Así se ve una práctica." }),
  ).toBeVisible();
  await expect(
    page.getByText("Este ejemplo está escrito previamente.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText("Evidencia insuficiente", { exact: true }),
  ).toBeVisible();
  expect(calls).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("privacy is accessible without logging in", async ({ page }) => {
  await page.goto("/privacy");
  await expect(
    page.getByRole("heading", { name: "Privacidad y límites" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "condiciones de Gemini" }),
  ).toHaveAttribute("href", "https://ai.google.dev/gemini-api/terms");
});
