import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pages = [
  { path: "/", heading: "Luis Chahua" },
  { path: "/story/", heading: "My story" },
  { path: "/work/", heading: "Work" },
  { path: "/things/", heading: "Things" },
];

test("the homepage leads to the story, research and downloadable CV", async ({
  page,
  request,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");

  await expect(page).toHaveTitle("Luis Chahua | Mathematics & AI");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Luis Chahua",
  );
  await expect(page.locator(".publication")).toHaveCount(0);

  await page.getByRole("link", { name: "Read my story", exact: true }).click();
  await expect(page).toHaveURL(/\/story\/$/);
  await expect(page).toHaveTitle("My story | Luis Chahua");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My story");
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "My story" }),
  ).toHaveAttribute("aria-current", "page");
  await page
    .getByRole("link", { name: "Tuza\u2019s conjecture", exact: true })
    .click();
  await expect(page).toHaveURL(/\/work\/#research$/);
  await expect(
    page.getByRole("heading", { name: "Working on open questions." }),
  ).toBeInViewport();

  expect(
    await page
      .locator(".paper-link")
      .evaluateAll((links) => links.map((link) => link.href)),
  ).toEqual([
    "https://www.dmgt.uz.zgora.pl/publish/pdf.php?doi=2650",
    "https://www.sciencedirect.com/science/article/pii/S0166218X25003622",
    "https://sol.sbc.org.br/index.php/etc/article/view/20671/20498",
  ]);

  const cvLink = page.getByRole("link", { name: "Download CV" });
  const response = await request.get(await cvLink.getAttribute("href"));
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("application/pdf");
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  const downloadStarted = page.waitForEvent("download");
  await cvLink.click();
  const download = await downloadStarted;
  expect(download.suggestedFilename()).toBe("Luis-Chahua-CV.pdf");
  expect(await download.failure()).toBeNull();
  expect(errors).toEqual([]);
});

test("biography links open UTEC and the Wikipedia explanation without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const { name, url } of [
    { name: "UTEC", url: "https://utec.edu.pe/" },
    {
      name: "Tuza\u2019s conjecture",
      url: "https://en.wikipedia.org/wiki/Tuza%27s_conjecture",
    },
  ]) {
    await context.route(url, (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<title>Biography destination</title>",
      }),
    );
    await page.goto(baseURL);
    await page
      .getByRole("main")
      .getByRole("link", { name, exact: true })
      .click();
    await expect(page).toHaveURL(url);
  }
  await context.close();
});

test("the graph demonstrates a maximum packing and a minimum cover", async ({
  page,
}) => {
  await page.goto("/work/");
  const packing = page.getByRole("button", {
    name: "Pack triangles",
    exact: true,
  });
  const cover = page.getByRole("button", {
    name: "Cover triangles",
    exact: true,
  });
  const selectedEdges = () =>
    page
      .locator(".graph-edge.is-selected")
      .evaluateAll((edges) => edges.map((edge) => edge.dataset.edge));
  const triangles = [
    ["ab", "ac", "bc"],
    ["ab", "ad", "bd"],
    ["ac", "ad", "cd"],
    ["bc", "bd", "cd"],
  ];

  await expect(packing).toHaveAttribute("aria-pressed", "true");
  const packedEdges = await selectedEdges();
  expect(
    triangles.filter((triangle) =>
      triangle.every((edge) => packedEdges.includes(edge)),
    ),
  ).toHaveLength(1);
  expect(
    triangles.every((triangle, i) =>
      triangles
        .slice(i + 1)
        .every((other) => triangle.some((edge) => other.includes(edge))),
    ),
  ).toBe(true);

  await cover.focus();
  await page.keyboard.press("Enter");
  const coveringEdges = await selectedEdges();
  expect(coveringEdges).toHaveLength(2);
  expect(
    triangles.every((triangle) =>
      coveringEdges.some((edge) => triangle.includes(edge)),
    ),
  ).toBe(true);
  expect(
    ["ab", "ac", "ad", "bc", "bd", "cd"].every(
      (edge) => !triangles.every((triangle) => triangle.includes(edge)),
    ),
  ).toBe(true);
  await expect(cover).toHaveAttribute("aria-pressed", "true");
  await expect(packing).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("status")).toContainText(
    "Minimum cover: 2 edges.",
  );
  await expect(page.getByRole("img")).toHaveAccessibleName(
    "Triangle edge cover in the complete graph K4",
  );
  await expect(page.getByRole("img")).toHaveAccessibleDescription(
    /highlighted edges AB and CD together meet all four triangles/,
  );

  await packing.click();
  expect(await selectedEdges()).toEqual(packedEdges);
  await expect(page.getByRole("status")).toContainText(
    "Maximum packing: 1 triangle.",
  );
});

test("every page loads directly and stays accessible on desktop and small screens", async ({
  page,
}) => {
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const { path, heading } of pages) {
      const response = await page.goto(path);
      expect(response.status(), `Direct route ${path}`).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        `Horizontal overflow on ${path} at ${width}px`,
      ).toBe(true);
      await expect(page.getByRole("navigation")).toBeVisible();
      await expect(
        page.getByRole("link", { name: "My story", exact: true }),
      ).toBeVisible();
      const targets = await page
        .locator('a[href^="#"]')
        .evaluateAll((links) =>
          links.map((link) =>
            Boolean(document.getElementById(link.hash.slice(1))),
          ),
        );
      expect(targets.every(Boolean), `Fragment links on ${path}`).toBe(true);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        results.violations,
        `Accessibility on ${path} at ${width}px`,
      ).toEqual([]);
    }
  }
});

test("content and links remain useful with JavaScript disabled", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(baseURL);
  await page.getByRole("link", { name: "Read my story", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My story");
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Work", exact: true })
    .click();
  await expect(page.locator(".publication")).toHaveCount(3);
  await expect(page.getByRole("link", { name: "Download CV" })).toBeVisible();
  await expect(
    page.getByRole("group", { name: "Explore the graph" }),
  ).toBeHidden();
  await expect(page.getByRole("img")).toHaveAccessibleName(
    "Triangle packing in the complete graph K4",
  );
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Things", exact: true })
    .click();
  const proofs = page.locator("#proofs");
  await proofs.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(proofs).toHaveAttribute("open", "");
  await expect(proofs.locator(".note-content")).toBeVisible();
  await page.getByRole("link", { name: "Back home" }).click();
  await expect(page).toHaveURL(baseURL + "/");
  await context.close();
});

test("booking links reach Calendly from every page without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const bookingURL = "https://calendly.com/luischahua/new-meeting";
  const context = await browser.newContext({ javaScriptEnabled: false });
  await context.route(bookingURL, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Calendly</title>",
    }),
  );
  const page = await context.newPage();

  for (const { path } of pages) {
    await page.goto(new URL(path, baseURL).href);
    await page
      .locator("footer")
      .getByRole("link", { name: "Book a call", exact: true })
      .click();
    await expect(page).toHaveURL(bookingURL);
  }

  for (const path of ["/", "/work/"]) {
    await page.goto(new URL(path, baseURL).href);
    await page
      .getByRole("main")
      .getByRole("link", { name: "Book a call", exact: true })
      .click();
    await expect(page).toHaveURL(bookingURL);
  }
  await context.close();
});

test("email contacts stay readable and non-clickable without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  for (const { path } of pages) {
    await page.goto(new URL(path, baseURL).href);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    for (const address of ["luischahua929@gmail", "luischahua@microsoft"]) {
      await expect(
        page.locator("footer").getByText(address, { exact: true }),
      ).toBeVisible();
      expect(
        await page
          .getByText(address, { exact: true })
          .evaluateAll((elements) =>
            elements.every((element) => element.closest("a") === null),
          ),
      ).toBe(true);
    }
  }
  await context.close();
});

test("the beach scenery loads locally and respects reduced motion", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  const scenery = page.locator(".coastline");
  await expect(scenery).toHaveAttribute("aria-hidden", "true");
  const background = await scenery.evaluate(
    (element) => getComputedStyle(element).backgroundImage,
  );
  const imageURL = background.match(/url\(["']?(.*?)["']?\)/)?.[1];
  expect(imageURL).toBeTruthy();
  expect(new URL(imageURL).origin).toBe(new URL(page.url()).origin);
  const response = await request.get(imageURL);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/svg+xml");
  expect(await response.text()).toContain("<svg");
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  await expect(scenery).toHaveCSS("animation-name", "none");
});
