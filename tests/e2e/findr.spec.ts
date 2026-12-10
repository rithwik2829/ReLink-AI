import { expect, test } from "@playwright/test";

test.describe("ReLink AI End-to-End Recovery Journey", () => {
  test("completes Lost -> Found -> Match -> Private Verification -> Safe Handoff -> Staff Desk", async ({
    page,
    request,
  }) => {
    // Reset local demo store for deterministic E2E repeatability
    const resetRes = await request.post("/api/demo/reset");
    expect(resetRes.ok()).toBeTruthy();

    // 1. Visit Home / Recovery Hub & confirm Local Demo Mode + Demo badges
    await page.goto("/");
    await expect(page.getByText("Local Demo Mode")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Recover lost items/i })).toBeVisible();

    // 2. Report a Lost item
    await page.getByRole("link", { name: "Report Lost Item" }).click();
    await expect(page).toHaveURL(/\/report\/lost/);

    await page.getByLabel("Item Title *").fill("E2E Navy Patagonia Sling Bag");
    await page.getByLabel("Category *").selectOption("wallet_bag");
    await page
      .getByLabel("Public Description *")
      .fill("Left a navy blue Patagonia Atom sling bag with brass carabiner near Engineering Quad.");
    await page.getByLabel("Color").fill("Navy Blue");
    await page.getByLabel("Brand").fill("Patagonia");

    // Set occurredAt 2 hours ago
    const lostTime = new Date(Date.now() - 2 * 3_600_000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const lostIsoLocal = `${lostTime.getFullYear()}-${pad(lostTime.getMonth() + 1)}-${pad(
      lostTime.getDate()
    )}T${pad(lostTime.getHours())}:${pad(lostTime.getMinutes())}`;
    await page.getByLabel("Date & Time *").fill(lostIsoLocal);

    await page.getByRole("button", { name: "Submit Lost Report" }).click();
    await expect(page).toHaveURL(/\/items\//);
    await expect(page.getByRole("heading", { name: "E2E Navy Patagonia Sling Bag" })).toBeVisible();

    // 3. Switch to Demo Finder & Report a Found item with sealed secret
    await page.getByLabel("Active demo identity").selectOption("demo-user-sam");
    await page.getByRole("link", { name: "Report Found" }).first().click();
    await expect(page).toHaveURL(/\/report\/found/);

    await page.getByLabel("Item Title *").fill("Navy Blue Patagonia Sling Backpack");
    await page.getByLabel("Category *").selectOption("wallet_bag");
    await page
      .getByLabel("Public Description *")
      .fill("Found a navy Patagonia sling bag with brass carabiner at Science Library Café.");
    await page.getByLabel("Color").fill("Navy Blue");
    await page.getByLabel("Brand").fill("Patagonia");
    await page.getByLabel("Campus Zone").selectOption("zone-sci-library");

    const foundTime = new Date(Date.now() - 15 * 60_000);
    const foundIsoLocal = `${foundTime.getFullYear()}-${pad(foundTime.getMonth() + 1)}-${pad(
      foundTime.getDate()
    )}T${pad(foundTime.getHours())}:${pad(foundTime.getMinutes())}`;
    await page.getByLabel("Date & Time *").fill(foundIsoLocal);

    const secretText = "Blue titanium mechanical pencil and subway metro card inside zip sleeve";
    await page.getByLabel("Private detail only the owner would know").fill(secretText);

    await page.getByRole("button", { name: "Submit Found Report" }).click();
    await expect(page).toHaveURL(/\/items\//);
    await expect(
      page.getByRole("heading", { name: "Navy Blue Patagonia Sling Backpack" })
    ).toBeVisible();

    // Confirm secret text is NEVER leaked in the browser DOM
    await expect(page.locator("body")).not.toContainText("titanium mechanical pencil");
    await expect(page.getByText("Finder-Only Verification Detail Sealed")).toBeVisible();

    // 4. Open candidate match, verify breakdown, and pass ownership verification
    await page.getByRole("link", { name: "Open Match" }).first().click();
    await expect(page).toHaveURL(/\/matches\//);
    await expect(page.getByText("Transparent Match Breakdown")).toBeVisible();

    // Switch back to Owner / Claimant identity
    await page.getByLabel("Active demo identity").selectOption("demo-user-alex");
    await page.getByRole("button", { name: "Start Verification Challenge" }).click();

    const verificationInputs = page.locator('input[id^="verify-q-"], textarea[id^="verify-q-"]');
    await expect(verificationInputs.first()).toBeVisible({ timeout: 15_000 });
    // Ensure generated questions (deterministic or Gemini) never leak the secret
    await expect(page.locator("body")).not.toContainText("titanium mechanical pencil");

    const qCount = await verificationInputs.count();
    const responses = [
      "Blue titanium mechanical pencil and a subway metro card inside the zip sleeve",
      "Navy blue Patagonia sling bag with brass carabiner",
      "Engineering Quad two hours ago",
      "Confirmed navy blue nylon Patagonia sling backpack",
    ];
    for (let i = 0; i < qCount; i += 1) {
      await verificationInputs.nth(i).fill(responses[i] ?? responses[0]);
    }

    await page.getByRole("button", { name: "Submit Verification" }).click();

    // 5. Handoff should now unlock with a RLK- pickup code and daytime staffed desk
    await expect(page.getByText(/Ownership Verified \(\d+% confidence\)/)).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText(/RLK-[A-F0-9]{4}/).first()).toBeVisible();

    await page.getByRole("button", { name: "Mark Handed Over" }).click();
    await expect(page.getByText("Physical handoff recorded").first()).toBeVisible();

    // 6. Visit Staff Desk and verify metrics & queue render cleanly
    await page.getByRole("link", { name: "Staff Desk" }).first().click();
    await expect(page).toHaveURL(/\/staff/);
    await expect(page.getByRole("heading", { name: /Staff Desk/i })).toBeVisible();
    await expect(page.getByText("Match Rate")).toBeVisible();
  });

  test("registers signup details and updates active session summary", async ({
    page,
    request,
  }) => {
    await request.post("/api/demo/reset");
    await page.goto("/");

    await page.getByRole("link", { name: "Sign Up" }).click();
    await expect(page).toHaveURL(/\/signup/);
    await expect(page.getByRole("heading", { name: /Campus Sign Up/i })).toBeVisible();

    await page.getByLabel("Full Name *").fill("Maya Lin");
    await page.getByLabel("Campus Email *").fill("maya.lin@campus.edu");
    await page.getByLabel("Password *").fill("TerracottaGlass2026!");
    await page.getByRole("button", { name: "Faculty / Researcher" }).click();
    await page.getByLabel("Department / Program").fill("Industrial Design");
    await page.getByLabel("Campus ID (Last 4 Digits Only)").fill("4821");
    await page.getByLabel("Preferred Handoff Campus Desk *").selectOption("zone-sci-library");

    await page.getByRole("button", { name: "Create Local Demo Account" }).click();

    await expect(page.getByText("Maya Lin (Demo)")).toBeVisible();
    await expect(page.getByText("maya.lin@campus.edu")).toBeVisible();
    await expect(page.getByText("Industrial Design")).toBeVisible();
    await expect(page.getByText("•••• 4821")).toBeVisible();

    // Clean up registered demo signup session
    await page.getByRole("button", { name: "Sign Out of Custom Account" }).click();
    await expect(page.getByText("Alex Rivera (Demo)")).toBeVisible();
  });
});
