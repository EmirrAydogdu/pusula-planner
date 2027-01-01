import { expect, test, type Page } from "@playwright/test";
import { formatInTimeZone } from "date-fns-tz";
const userId = "00000000-0000-4000-8000-000000000001";
const user = {
  id: userId,
  aud: "authenticated",
  role: "authenticated",
  email: "test@example.com",
  email_confirmed_at: new Date().toISOString(),
  phone: "",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: { full_name: "Test Kullanıcı" },
  identities: [],
  created_at: new Date().toISOString(),
};

async function mockBackend(page: Page) {
  const state: Record<string, Record<string, unknown>[]> = {
    profiles: [
      {
        id: userId,
        fullName: "Test Kullanıcı",
        timeZone: "Europe/Istanbul",
        weekStartsOn: 1,
      },
    ],
    categories: [],
    goals: [],
    tasks: [],
  };
  const session = {
    access_token: "test-access-token",
    refresh_token: "test-refresh-token",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user,
  };
  await page.context().addCookies([
    {
      name: "sb-127-auth-token",
      value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`,
      domain: "127.0.0.1",
      path: "/",
    },
  ]);
  await page.route("http://127.0.0.1:55329/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
      "Content-Type": "application/json",
    };
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 200, headers, body: "" });
      return;
    }
    if (url.pathname.includes("/auth/v1/user")) {
      await route.fulfill({ json: user, headers });
      return;
    }
    if (url.pathname.includes("/auth/v1/token")) {
      await route.fulfill({ json: session, headers });
      return;
    }
    const table = url.pathname.split("/").pop()!;
    if (state[table]) {
      if (request.method() === "POST") {
        const body = request.postDataJSON();
        const values = Array.isArray(body) ? body : [body];
        for (const row of values) {
          const index = state[table].findIndex((item) => item.id === row.id);
          const saved = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            ...row,
          };
          if (index >= 0)
            state[table][index] = { ...state[table][index], ...row };
          else state[table].push(saved);
        }
      }
      if (request.method() === "PATCH") {
        const id = url.searchParams.get("id")?.replace("eq.", "");
        state[table] = state[table].map((row) =>
          row.id === id ? { ...row, ...request.postDataJSON() } : row,
        );
      }
      if (request.method() === "DELETE") {
        const id = url.searchParams.get("id")?.replace("eq.", "");
        state[table] = state[table].filter((row) => row.id !== id);
      }
      const body = request.headers()["accept"]?.includes("vnd.pgrst.object")
        ? state[table][0]
        : state[table];
      await route.fulfill({ headers, json: body });
      return;
    }
    await route.fulfill({ headers, json: [] });
  });
  return state;
}
async function navigate(page: Page, label: string, mobile: boolean) {
  if (mobile)
    await page.getByRole("button", { name: "Menüyü aç", exact: true }).click();
  const link = page
    .getByRole("navigation")
    .getByRole("link", { name: label, exact: true });
  const href = await link.getAttribute("href");
  await link.click();
  await expect(page).toHaveURL(
    new URL(href!, "http://127.0.0.1:3127").toString(),
  );
}
test("category, numeric goal, task CRUD and calendar views", async ({
  page,
  isMobile,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const state = await mockBackend(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Merhaba, Test" }),
  ).toBeVisible();
  await expect(page.getByText("İlk hedefinle başla")).toBeVisible();
  await navigate(page, "Kategoriler", isMobile);
  await page
    .getByRole("button", { name: "Yeni kategori", exact: true })
    .click();
  await page.getByLabel("Kategori adı *", { exact: true }).fill("Finans");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Finans", exact: true }),
  ).toBeVisible();
  await navigate(page, "Hedefler", isMobile);
  await page.getByRole("button", { name: "Yeni hedef", exact: true }).click();
  await page
    .getByLabel("Başlık *", { exact: true })
    .fill("100.000 TL biriktir");
  await page
    .getByLabel("Kategori", { exact: true })
    .selectOption({ label: "Finans" });
  await page.getByLabel("Hedef türü", { exact: true }).selectOption("numeric");
  await page.getByLabel("Hedef değer", { exact: true }).fill("100000");
  await page.getByLabel("Mevcut değer", { exact: true }).fill("25000");
  await page.getByLabel("Ölçü birimi", { exact: true }).fill("TL");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("%25", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "100.000 TL biriktir" }).click();
  await page.getByRole("button", { name: "Görev ekle", exact: true }).click();
  await page
    .getByLabel("Başlık *", { exact: true })
    .fill("Aylık bütçeyi hazırla");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Aylık bütçeyi hazırla: tamamla/ }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Aylık bütçeyi hazırla: tamamla/ })
    .click();
  await expect(
    page.getByRole("button", { name: /Aylık bütçeyi hazırla: yeniden aç/ }),
  ).toBeVisible();
  await navigate(page, "Genel Bakış", isMobile);
  await expect(
    page.getByRole("heading", { name: "Merhaba, Test" }),
  ).toBeVisible();
  await expect(page.getByText("%25", { exact: true }).first()).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("dashboard.png"),
    fullPage: true,
  });
  await navigate(page, "Takvim", isMobile);
  for (const view of ["Hafta", "Gün", "Ajanda", "Ay"]) {
    await page.getByRole("button", { name: view, exact: true }).click();
  }
  await expect(
    page.getByRole("heading", { name: "Tarihsiz görevler", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link")
    .filter({ hasText: "Aylık bütçeyi hazırla" })
    .first()
    .click();
  await page.getByRole("button", { name: "Düzenle", exact: true }).click();
  await page.getByLabel("Başlık *", { exact: true }).fill("Bütçe kontrolü");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Bütçe kontrolü", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Düzenle", exact: true }).click();
  await page.getByRole("button", { name: "Sil", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "Vazgeç", exact: true }).click();
  expect(state.tasks).toHaveLength(1);
  await page.getByRole("button", { name: "Düzenle", exact: true }).click();
  await page.getByRole("button", { name: "Sil", exact: true }).click();
  await page.getByRole("button", { name: "Kaydı sil", exact: true }).click();
  await expect(
    page.getByText("Görev bulunamadı", { exact: true }),
  ).toBeVisible();
  expect(state.tasks).toHaveLength(0);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});
test("calendar creation, date editing, and dragging persist", async ({
  page,
  isMobile,
}) => {
  const state = await mockBackend(page);
  await page.goto("/calendar");
  const month = formatInTimeZone(new Date(), "Europe/Istanbul", "yyyy-MM");
  const sourceDate = `${month}-10`,
    targetDate = `${month}-12`;
  await page
    .locator(`td[data-date="${sourceDate}"]`)
    .click({ position: { x: 25, y: 60 } });
  await page
    .getByLabel("Başlık *", { exact: true })
    .fill("Takvimden eklenen görev");
  await expect(
    page.getByLabel("Başlangıç (isteğe bağlı)", { exact: true }),
  ).toHaveValue(sourceDate);
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  const event = page
    .locator(".fc-event")
    .filter({ hasText: "Takvimden eklenen görev" })
    .first();
  await expect(event).toBeVisible();
  expect(state.tasks[0].startsAt).toBe(`${sourceDate}T00:00:00.000Z`);
  if (!isMobile) {
    const source = await event.boundingBox(),
      target = await page
        .locator(`td[data-date="${targetDate}"]`)
        .boundingBox();
    if (!source || !target) throw new Error("Calendar cells not visible");
    await page.mouse.move(
      source.x + source.width / 2,
      source.y + source.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(target.x + target.width / 2, target.y + 60, {
      steps: 25,
    });
    await page.mouse.up();
    await expect
      .poll(() => state.tasks[0].startsAt)
      .toBe(`${targetDate}T00:00:00.000Z`);
  }
  await event.click();
  await page.getByLabel("Tüm gün", { exact: true }).uncheck();
  const selectedDay = isMobile ? sourceDate : targetDate;
  await expect(
    page.getByLabel("Başlangıç (isteğe bağlı)", { exact: true }),
  ).toHaveValue(`${selectedDay}T09:00`);
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.tasks[0].startsAt).toBe(`${selectedDay}T06:00:00.000Z`);
  expect(state.tasks[0].allDay).toBe(false);
  await expect(event).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("calendar.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
});
test("failed save keeps dialog data and shows error", async ({ page }) => {
  await mockBackend(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Yeni görev", exact: true }).click();
  await page
    .getByLabel("Başlık *", { exact: true })
    .fill("Kaybolmaması gereken görev");
  await page.route("**/rest/v1/tasks*", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({
          status: 403,
          json: { code: "42501", message: "Denied" },
        })
      : route.fallback(),
  );
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByLabel("Başlık *", { exact: true })).toHaveValue(
    "Kaybolmaması gereken görev",
  );
  await expect(
    page.getByText(
      "Bu işlem için oturumunuzu ve veritabanı erişim politikalarını kontrol edin.",
      { exact: true },
    ),
  ).toBeVisible();
});

test("parent task opens a detail screen and children stay contextual", async ({
  page,
  isMobile,
}) => {
  const state = await mockBackend(page);
  await page.goto("/tasks");
  await page.getByRole("button", { name: "Yeni görev", exact: true }).click();
  await expect(
    page.getByLabel("Üst görev (isteğe bağlı)", { exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Başlık *", { exact: true }).fill("Seyahati planla");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  expect(state.tasks[0].parentTaskId).toBeNull();
  await page.getByRole("link").filter({ hasText: "Seyahati planla" }).click();
  await expect(
    page.getByRole("heading", { name: "Alt görevler", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Alt görev ekle", exact: true })
    .click();
  await page.getByLabel("Başlık *", { exact: true }).fill("Biletleri al");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  expect(state.tasks[1].parentTaskId).toBe(state.tasks[0].id);
  await expect(
    page.getByRole("link").filter({ hasText: "Biletleri al" }),
  ).toBeVisible();
  await navigate(page, "Görevler", isMobile);
  await expect(page.getByText("0/1 alt görev", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link").filter({ hasText: "Biletleri al" }),
  ).toHaveCount(0);
  await page.getByLabel("Alt görevleri göster", { exact: true }).check();
  await expect(
    page.getByText("Alt görev · Seyahati planla", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  await page.screenshot({
    path: test.info().outputPath("task-cards.png"),
    fullPage: true,
  });
});
