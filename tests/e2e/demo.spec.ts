import { expect, test } from "@playwright/test";

async function completeOnboarding(page: import("@playwright/test").Page) {
  const start = page.getByRole("button", { name: "Start" });

  if (await start.isVisible()) {
    await start.click();
  }
}

test("happy path from travel need to confirmed journey hub", async ({
  page,
}) => {
  await page.goto("/");
  await completeOnboarding(page);
  await expect(
    page.getByRole("heading", {
      name: "Where are you going?",
    }),
  ).toBeVisible();

  await page.getByRole("button", { exact: true, name: "Find trains" }).click();
  await expect(
    page.getByRole("heading", { name: "Pick your train." }),
  ).toBeVisible();
  await expect(page.locator("article").first()).toContainText("Best match");

  await page.getByRole("button", { name: /^3A Available 24/ }).click();
  await expect(page.getByRole("heading", { name: "Checkout." })).toBeVisible();
  await expect(page.getByText("Total payable")).toBeVisible();

  await page.getByRole("button", { exact: true, name: "Pay" }).click();
  await expect(
    page.getByRole("heading", { name: "PNR 2845167302" }),
  ).toBeVisible();
});

test("payment timeout is reconciled before showing a confirmed ticket", async ({
  page,
}) => {
  await page.goto("/");
  await completeOnboarding(page);
  await page.getByRole("button", { exact: true, name: "Find trains" }).click();
  await page.getByRole("button", { name: /^3A Available 24/ }).click();
  await page.getByRole("button", { name: "Simulate bank timeout" }).click();

  await expect(page.getByText("Bank approved this payment.")).toBeVisible();
  await page.getByRole("button", { name: "Reconcile booking" }).click();
  await expect(
    page.getByRole("heading", { name: "PNR 2845167302" }),
  ).toBeVisible();
});

test("disruption leads to an understandable refund timeline", async ({
  page,
}) => {
  await page.goto("/");
  await completeOnboarding(page);
  await page.getByRole("button", { exact: true, name: "Find trains" }).click();
  await page.getByRole("button", { name: /^3A Available 24/ }).click();
  await page.getByRole("button", { exact: true, name: "Pay" }).click();
  await page.getByRole("button", { name: "Simulate 4h 10m delay" }).click();

  await expect(
    page.getByRole("heading", {
      name: "Your connection is no longer feasible",
    }),
  ).toBeVisible();
  await page
    .locator("[role='status']")
    .getByRole("button", { name: "Help" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Review refund route" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Submit TDR claim" }).click();
  await expect(
    page.getByRole("heading", { name: "Refund case RF-2048" }),
  ).toBeVisible();
  await expect(page.getByText("Sent to Northern Railway")).toBeVisible();
});

test("mobile layout exposes the same journey actions", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await completeOnboarding(page);
  await expect(page.getByTestId("onejourney-app")).toBeVisible();
  await page.getByRole("button", { exact: true, name: "Find trains" }).click();

  const layout = await page
    .locator("[data-testid='results-layout']")
    .evaluate((node) => {
      const box = node.getBoundingClientRect();
      const columns = getComputedStyle(node).gridTemplateColumns;
      return { width: box.width, columns };
    });

  expect(layout.width).toBeGreaterThan(300);
  expect(layout.columns.split(" ").length).toBe(1);
});

test("onboarding supports Indian language switching and rail-term help", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(
    page.getByRole("heading", {
      name: "तीन steps में train booking.",
    }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Start" }).click();
  await expect(
    page.getByRole("heading", {
      name: "कहां जाना है?",
    }),
  ).toBeVisible();

  await page.getByRole("button", { name: /Rail terms/ }).click();
  await expect(page.getByRole("heading", { name: "Rail terms" })).toBeVisible();
  await expect(page.getByRole("dialog").getByText("RAC")).toBeVisible();
});
