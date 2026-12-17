import { randomBytes } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test, expect } from "@playwright/test";
import { hash, makeProject, runNode, seed, setupScript } from "./cms-project.mjs";

let project;
const publish = (page) => page.getByRole("button", { name: "انتشار تغییرات" });
const editor = (page, name) => page.getByRole("button", { name, exact: true }).click();
const field = (page, name) => page.locator(`#field-${name}`);
const slides = JSON.parse(await readFile(new URL("../content/slides.json", import.meta.url), "utf8"));

test.beforeAll(async () => {
  project = await makeProject();
  await project.build();
  await project.start();
});

test.beforeEach(() => {
  project.withDatabase((db) => {
    db.exec("DELETE FROM sessions; DELETE FROM login_attempts");
    db.prepare("UPDATE content SET revision = 0, document = ?").run(JSON.stringify(seed));
  });
});

test.afterAll(async () => {
  await project?.dispose();
});

async function cookieFor(key = project.key, oldCookie, headers) {
  const response = await project.api("login", { key }, oldCookie, headers);
  expect(response.status).toBe(200);
  return response.headers.get("set-cookie");
}

async function openEditor(page) {
  await page.goto(`${project.origin}/admin`);
  await page.getByLabel("کلید ورود").fill(project.key);
  await page.getByRole("button", { name: "ورود به پنل" }).click();
  await expect(page.getByRole("heading", { name: "مدیریت محتوا", exact: true })).toBeVisible();
}

function expectPrivateResponse(response) {
  const headers = response.headers;
  expect(headers.get("cache-control")).toContain("no-store");
  expect(headers.get("x-content-type-options")).toBe("nosniff");
  expect(headers.get("referrer-policy")).toBe("same-origin");
  expect(headers.get("x-frame-options")).toBe("DENY");
  const policy = headers.get("content-security-policy");
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).toContain("form-action 'self'");
  expect(policy).toContain("base-uri 'none'");
  expect(policy).toContain("object-src 'none'");
}

async function checkClientFiles(directory, key) {
  const credentialHash = hash(key);
  const files = await readdir(directory, { recursive: true, withFileTypes: true });
  for (const file of files) {
    if (!file.isFile()) continue;
    expect(file.name).not.toMatch(/^(?:\.env(?:\..*)?|.*\.(?:sqlite3?|db)(?:-.*)?)$/i);
    const bytes = await readFile(join(file.parentPath, file.name));
    expect(bytes.includes(credentialHash) || bytes.includes(key), file.name).toBe(false);
  }
}

test("setup creates a hashed credential and preserves existing environment values", async () => {
  const workspace = join(project.directory, "setup");
  await mkdir(workspace);
  const source = join(workspace, ".env.local");
  await writeFile(source, "ANOTHER_SETTING=untouched");

  for (const origin of ["not a URL", "http://academy.example", "https://academy.example/admin"]) {
    expect((await runNode([setupScript, origin], workspace).done).code).toBe(1);
  }
  const result = await runNode([setupScript], workspace).done;
  expect(result.code).toBe(0);
  const key = result.output.match(/^[a-f0-9]{64}$/m)?.[0];
  expect(Boolean(key)).toBe(true);
  const config = await readFile(source, "utf8");
  expect(config === `ANOTHER_SETTING=untouched\nCMS_ORIGIN=http://localhost:3000\nCMS_ACCESS_KEY_HASH=${hash(key)}\n`).toBe(true);
  expect((await runNode([setupScript], workspace).done).code).toBe(1);
  expect(await readFile(source, "utf8")).toBe(config);
});

test("guest pages and mutations enforce authorization, request origin and body format", async () => {
  const guest = await fetch(`${project.origin}/admin`);
  expect(guest.status).toBe(200);
  expectPrivateResponse(guest);
  const html = await guest.text();
  expect(html).toContain('id="cms-key"');
  expect(html).toContain("noindex");
  expect(html).not.toContain('id="field-brand"');

  expect((await project.api("publish", { content: seed, revision: 0 })).status).toBe(401);
  const login = { key: project.key };
  expect((await project.api("login", login, null, { Origin: "" })).status).toBe(403);
  expect((await project.api("login", login, null, { Origin: "https://other.example" })).status).toBe(403);
  expect((await project.api("login", login, null, { "Content-Type": "text/plain" })).status).toBe(415);
  expect((await project.api("login", { key: "0".repeat(64) })).status).toBe(401);
  const response = await fetch(`${project.origin}/admin/api`, {
    method: "POST", headers: { Origin: project.origin, "Content-Type": "application/json" }, body: "{",
  });
  expect(response.status).toBe(400);
});

test("admin HTML, API responses and client assets keep credentials private", async () => {
  const login = await project.api("login", { key: project.key });
  expect(login.status).toBe(200);
  expectPrivateResponse(login);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const token = cookie.split("=")[1];
  const dashboard = await fetch(`${project.origin}/admin`, { headers: { Cookie: cookie } });
  expectPrivateResponse(dashboard);
  const html = await dashboard.text();
  expect(html).toContain('id="field-brand"');
  const bodies = [html, await login.text(), await fetch(project.origin).then((response) => response.text())];
  for (const value of [project.key, hash(project.key), token, hash(token)]) {
    expect(bodies.some((body) => body.includes(value))).toBe(false);
  }
  const session = project.withDatabase((db) => db.prepare("SELECT * FROM sessions").get());
  expect(session.token_hash === hash(token)).toBe(true);
  expect(JSON.stringify(session).includes(token)).toBe(false);
  await checkClientFiles(join(project.directory, ".next", "static"), project.key);
});

test("rejected requests preserve the published document and the signed-in session", async () => {
  const cookie = (await cookieFor()).split(";")[0];
  const content = structuredClone(seed);
  content.identity.brand = "پیش‌نویس منتشرنشده";
  const draft = { content, revision: 0 };
  for (const operation of ["publish", "logout"]) {
    const response = await project.api(operation, operation === "publish" ? draft : {}, cookie, {
      Origin: "https://other.example",
    });
    expect(response.status).toBe(403);
    expectPrivateResponse(response);
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(response.headers.has("access-control-allow-origin")).toBe(false);
  }
  const wrongType = await project.api("publish", draft, cookie, { "Content-Type": "text/plain" });
  expect(wrongType.status).toBe(415);
  const stored = project.withDatabase((db) => db.prepare("SELECT revision, document FROM content WHERE id = 1").get());
  expect(stored.revision).toBe(0);
  expect(JSON.parse(stored.document)).toEqual(seed);
  expect((await project.api("publish", draft, cookie)).status).toBe(200);
});

test("signing out invalidates other editor tabs before they can publish", async ({ page, context }) => {
  await openEditor(page);
  const second = await context.newPage();
  await second.goto(`${project.origin}/admin`);
  await field(second, "brand").fill("تغییر پس از خروج");
  await page.getByRole("button", { name: "خروج", exact: true }).click();
  await expect(page.getByLabel("کلید ورود")).toBeEnabled();
  await publish(second).click();
  await expect(second.getByText(/نشست پایان یافته است/)).toBeVisible();
  await expect(field(second, "brand")).toHaveValue("تغییر پس از خروج");
  expect(project.withDatabase((db) => db.prepare("SELECT revision FROM content WHERE id = 1").get().revision)).toBe(0);
});

test("publication keeps fixed links and media and renders formatted input as plain text", async ({ page }) => {
  const cookie = (await cookieFor()).split(";")[0];
  const content = structuredClone(seed);
  content.identity.brand = "مرکز <em>آموزش</em> و توسعه";
  content.navigation[0].hash = "#other";
  content.quickLinks[0].href = "/other";
  content.stories[0].image = "/media/other.webp";
  content.footer.internalNote = "یادداشت داخلی";
  const response = await project.api("publish", { content, revision: 0 }, cookie);
  expect(response.status).toBe(200);
  const { content: published } = await response.json();
  expect(published.navigation[0].hash).toBe(seed.navigation[0].hash);
  expect(published.quickLinks[0].href).toBe(seed.quickLinks[0].href);
  expect(published.stories[0].image).toBe(seed.stories[0].image);
  expect(published.footer).not.toHaveProperty("internalNote");
  await page.goto(project.origin);
  const brand = page.locator("header .brand strong");
  await expect(brand).toHaveText(content.identity.brand);
  await expect(brand.locator("em")).toHaveCount(0);
});

test("sessions survive a restart, rotate at login, expire, and are revoked at logout", async () => {
  const access = await cookieFor();
  expect(access).toMatch(/HttpOnly/i);
  expect(access).toMatch(/SameSite=strict/i);
  expect(access).toMatch(/Max-Age=28800/i);
  const initial = access.split(";")[0];
  await project.start();
  const dashboard = await fetch(`${project.origin}/admin`, { headers: { Cookie: initial } });
  expectPrivateResponse(dashboard);
  expect(await dashboard.text()).toContain('id="field-brand"');

  const rotated = (await cookieFor(project.key, initial)).split(";")[0];
  expect(rotated === initial).toBe(false);
  expect((await project.api("publish", { content: seed, revision: 0 }, initial)).status).toBe(401);
  const logout = await project.api("logout", {}, rotated);
  expect(logout.status).toBe(200);
  expect(logout.headers.get("set-cookie")).toMatch(/Max-Age=0/i);
  expect((await project.api("publish", { content: seed, revision: 0 }, rotated)).status).toBe(401);

  const expired = (await cookieFor()).split(";")[0];
  project.withDatabase((db) => db.prepare("UPDATE sessions SET expires = ?").run(1));
  expect((await project.api("publish", { content: seed, revision: 0 }, expired)).status).toBe(401);
});

test("disabled CMS and HTTPS session settings fail closed and key rotation revokes prior access", async () => {
  const previous = (await cookieFor()).split(";")[0];
  const newKey = randomBytes(32).toString("hex");
  const secureOrigin = "https://academy.example";
  try {
    await project.start({ CMS_ACCESS_KEY_HASH: "" });
    expect((await fetch(`${project.origin}/admin`)).status).toBe(404);
    expect((await project.api("login", { key: project.key })).status).toBe(404);

    await project.start({ CMS_ACCESS_KEY_HASH: hash(newKey) });
    expect((await project.api("publish", { content: seed, revision: 0 }, previous)).status).toBe(401);
    expect((await project.api("login", { key: project.key })).status).toBe(401);

    await project.start({ CMS_ORIGIN: secureOrigin, CMS_ACCESS_KEY_HASH: hash(newKey) });
    expect((await project.api("login", { key: newKey })).status).toBe(403);
    const cookie = await cookieFor(newKey, null, { Origin: secureOrigin });
    expect(cookie).toMatch(/^__Host-academy-cms=/);
    expect(cookie).toMatch(/; Secure\b/i);
    expect(cookie).toMatch(/; Path=\/;/i);
    expect(cookie).toMatch(/; HttpOnly\b/i);
    expect(cookie).toMatch(/; SameSite=strict\b/i);
    expect(cookie).not.toMatch(/; Domain=/i);
  } finally {
    await project.start();
  }
});

test("login is rate-limited and the limit resets on the next window", async () => {
  let denied;
  await expect.poll(async () => {
    const bucket = Math.floor(Date.now() / 60_000);
    project.withDatabase((db) => db.prepare("INSERT OR REPLACE INTO login_attempts VALUES (?, 12)").run(bucket));
    denied = await project.api("login", { key: project.key });
    return denied.status;
  }).toBe(429);
  expect(denied.headers.get("retry-after")).toBe("60");
  const previousBucket = Math.floor(Date.now() / 60_000) - 1;
  project.withDatabase((db) => {
    db.exec("DELETE FROM login_attempts");
    db.prepare("INSERT INTO login_attempts VALUES (?, 12)").run(previousBucket);
  });
  expect((await project.api("login", { key: project.key })).status).toBe(200);
});

test("invalid documents are rejected and racing publications keep one revision", async () => {
  const cookie = (await cookieFor()).split(";")[0];
  const invalidDocuments = [
    ["identity", (data) => { data.identity.brand = "   "; }],
    ["identity", (data) => { data.identity.brand = "ا".repeat(121); }],
    ["navigation", (data) => { data.navigation.pop(); }],
    ["services", (data) => { data.services = []; }],
    ["services", (data) => { data.services[1].id = data.services[0].id; }],
    ["services", (data) => { data.services[0].icon = "UnknownIcon"; }],
    ["services", (data) => { data.services[0].title = "\uD800"; }],
    ["photoReports", (data) => { data.photoReports[0].id = "incorrect"; }],
    ["notices", (data) => { data.notices = Array(31).fill(data.notices[0]); }],
    ["note", (data) => { data.note.date.iso = "2025-02-30"; }],
    ["stories", (data) => { data.stories[0].date = { label: "", iso: "2025-01-01" }; }],
    ["footer", (data) => { data.footer.email = "invalid-address"; }],
    ["footer", (data) => { data.footer.phone = "123/ext"; }],
  ];
  for (const [section, modify] of invalidDocuments) {
    const content = structuredClone(seed);
    modify(content);
    const response = await project.api("publish", { content, revision: 0 }, cookie);
    expect(response.status, section).toBe(422);
    expect((await response.json()).section).toBe(section);
  }
  expect((await project.api("publish", { content: seed, revision: -1 }, cookie)).status).toBe(400);
  expect((await project.api("publish", { content: "a".repeat(1024 * 1024), revision: 0 }, cookie)).status).toBe(400);

  const candidates = ["Concurrent brand A", "Concurrent brand B"].map((brand) => ({
    ...seed, identity: { ...seed.identity, brand: `  ${brand}  ` },
  }));
  const results = await Promise.all(candidates.map((content) => project.api("publish", { content, revision: 0 }, cookie)));
  expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
  const winner = await results.find(({ ok }) => ok).json();
  expect(winner.revision).toBe(1);
  expect(winner.content.identity.brand).toMatch(/^Concurrent brand [AB]$/);
  await project.start();
  expect(await fetch(project.origin).then((response) => response.text())).toContain(winner.content.identity.brand);
});

test("editor changes all groups, publishes, shows public interactions, and downloads the saved file", async ({ page, context }) => {
  const brand = "مرکز <آموزش> و توسعه";
  const reportTitle = "گزارش تازه برای آرشیو";
  const serviceTitle = "خدمت تازه برای مدیران";
  const noticeTitle = "اطلاعیه آزمایشی";
  const supportEmail = "cms-test@example.com";
  const heading = "آمار آزمایشی";
  const format = new Intl.NumberFormat("fa-IR");
  await openEditor(page);
  await expect(publish(page)).toBeDisabled();
  await field(page, "brand").fill(brand);
  await field(page, "announcement").fill("خبر تازه مرکز");
  await field(page, "metaDescription").fill("توضیح آزمایشی صفحه اصلی");
  await field(page, "statisticsTitle").fill(heading);
  await field(page, "archiveTitle").fill("آرشیو آزمایشی");
  await field(page, "archiveIntro").fill("گزیده خبرهای مرکز");

  await editor(page, "منوی اصلی");
  await field(page, "label").fill("شروع آزمایشی");
  await editor(page, "دسترسی سریع");
  await field(page, "label").fill("رسانه آزمایشی");
  await editor(page, "میز خدمت");
  await page.getByRole("button", { name: "افزودن مورد" }).click();
  await field(page, "title").fill(serviceTitle);
  await field(page, "detail").fill("توضیح خدمت تازه");
  await field(page, "icon").selectOption("CalendarDays");
  await page.getByRole("button", { name: "بالاتر" }).click();
  await page.getByRole("button", { name: "پایین‌تر" }).click();
  await expect(page.getByRole("button", { name: "پایین‌تر" })).toBeDisabled();

  await editor(page, "اخبار و رویدادهای شاخص");
  await field(page, "title").fill("خبر شاخص آزمایشی");
  await field(page, "date-iso").fill("2028-02-29");
  await field(page, "date-label").fill("تاریخ نمایشی آزمایشی");
  await editor(page, "اخبار و گزارش‌ها");
  for (const title of ["گزارش چهارم", reportTitle]) {
    await page.getByRole("button", { name: "افزودن خبر" }).click();
    await field(page, "title").fill(title);
    await field(page, "label").fill("برچسب آزمایشی");
    await field(page, "description").fill("متن گزارش تازه");
  }
  await field(page, "body").fill("ادامه متن گزارش برای صفحه داخلی");
  await field(page, "cover").selectOption("talent-awards.png");
  await field(page, "coverAlt").fill("پوشش تصویری مراسم");
  await editor(page, "پیش‌نمایش");
  await expect(page.getByRole("dialog").locator("article")).toContainText("ادامه متن گزارش برای صفحه داخلی");
  await page.keyboard.press("Escape");
  await editor(page, "اطلاعیه‌ها");
  for (const notice of seed.notices) {
    await expect(field(page, "title")).toHaveValue(notice.title);
    await page.getByRole("button", { name: "حذف مورد" }).click();
  }
  await expect(page.getByText("برای شروع یک مورد اضافه کنید.")).toBeVisible();
  await page.getByRole("button", { name: "افزودن مورد" }).click();
  await field(page, "title").fill(noticeTitle);
  await field(page, "description").fill("متن اطلاعیه تازه");
  await editor(page, "یادداشت مدیریت");
  await field(page, "title").fill("یادداشت آزمایشی");
  await editor(page, "مجموعه‌های مرکز");
  await field(page, "title").fill("مجموعه آزمایشی");
  await field(page, "action").fill("تماس برای مجموعه");
  await editor(page, "خدمات مدیریت");
  await field(page, "title").fill("دستیار آزمایشی");
  await field(page, "action").fill("آغاز درخواست آزمایشی");
  await editor(page, "درباره ما و تماس");
  await field(page, "email").fill(supportEmail);
  await field(page, "phone").fill("۰۲۱۲۲۰۵۰۰۰۱");
  await expect(field(page, "phone")).toHaveValue("02122050001");

  const publicPageEvent = context.waitForEvent("page");
  await page.getByRole("link", { name: "مشاهده سایت" }).click();
  const publicPage = await publicPageEvent;
  await expect(publicPage).toHaveTitle(seed.identity.brand);
  await publish(page).click();
  await expect(page.getByText("تغییرات روی این نسخهٔ سایت منتشر شد.")).toBeVisible();
  await expect(publish(page)).toBeDisabled();
  await publicPage.reload();
  await expect(publicPage).toHaveTitle(brand);
  await expect(publicPage.locator("header .brand strong")).toHaveText(brand);
  await expect(publicPage.locator('meta[name="description"]')).toHaveAttribute("content", "توضیح آزمایشی صفحه اصلی");
  await expect(publicPage.getByRole("link", { name: "آخرین اخبار، خبر تازه مرکز" })).toHaveAttribute("href", "#training");
  await expect(publicPage.locator("#training")).toBeAttached();
  await expect(publicPage.getByRole("link", { name: "شروع آزمایشی" })).toHaveAttribute("href", "#home");
  await expect(publicPage.getByRole("link", { name: "رسانه آزمایشی" })).toHaveAttribute("href", "#news");
  await publicPage.getByRole("button", { name: new RegExp(serviceTitle) }).click();
  await expect(publicPage.getByRole("dialog", { name: serviceTitle })).toContainText("توضیح خدمت تازه");
  await expect(publicPage.getByRole("dialog").getByRole("link", { name: "ورود به سامانه" })).toHaveAttribute("href", "https://core.rava-academy.ir/");
  await publicPage.keyboard.press("Escape");

  await expect(publicPage.getByRole("heading", { name: /خبر شاخص آزمایشی/ })).toBeVisible();
  await expect(publicPage.locator('time[datetime="2028-02-29"]')).toHaveText("تاریخ نمایشی آزمایشی");
  await publicPage.getByRole("link", { name: "نمایش بیشتر" }).click();
  await expect(publicPage.locator("main h1")).toHaveText("آرشیو آزمایشی");
  await expect(publicPage.locator("main")).toContainText("گزیده خبرهای مرکز");
  await publicPage.getByRole("link", { name: reportTitle }).click();
  await expect(publicPage.locator("main h1")).toHaveText(reportTitle);
  expect(decodeURI(publicPage.url())).toBe(project.origin + "/news/گزارش-تازه-برای-آرشیو");
  await expect(publicPage.locator("main article")).toContainText("متن گزارش تازه");
  await expect(publicPage.locator("main article")).toContainText("ادامه متن گزارش برای صفحه داخلی");
  await expect(publicPage.locator("main article img")).toHaveAttribute("alt", "پوشش تصویری مراسم");
  await publicPage.goto(project.origin);
  await expect(publicPage.getByRole("heading", { name: new RegExp(noticeTitle) })).toBeVisible();
  await expect(publicPage.getByRole("heading", { name: "یادداشت آزمایشی" })).toBeVisible();
  await publicPage.getByRole("button", { name: "مجموعه آزمایشی" }).click();
  await expect(publicPage.getByRole("link", { name: "تماس برای مجموعه" })).toHaveAttribute("href", new RegExp(`^mailto:${supportEmail}`));
  await publicPage.keyboard.press("Escape");
  await expect(publicPage.getByRole("heading", { name: "دستیار آزمایشی" })).toBeVisible();
  await expect(publicPage.getByRole("link", { name: "آغاز درخواست آزمایشی" })).toHaveAttribute("href", "https://core.rava-academy.ir/");
  await expect(publicPage.getByRole("link", { name: "تماس تلفنی با بنیاد مستضعفان" })).toHaveAttribute("href", "tel:02122050001");

  await publicPage.getByRole("navigation", { name: "منوی اصلی" })
    .getByRole("link", { name: seed.navigation.at(-1).label }).click();
  await expect(publicPage.getByRole("heading", { name: heading })).toBeVisible();
  await expect(publicPage.locator("main dd")).toHaveText([
    format.format(seed.services.length + 1),
    format.format(seed.stories.length + seed.photoReports.length + 2),
  ]);

  await page.reload();
  await expect(field(page, "brand")).toHaveValue(brand);
  await field(page, "brand").fill("این پیش‌نویس نباید دانلود شود");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "دریافت فایل محتوا" }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("site.json");
  const data = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(data.identity.brand).toBe(brand);
  expect(data.services.at(-1).title).toBe(serviceTitle);
  expect(data.photoReports.at(-1).title).toBe(reportTitle);
  expect(data.notices.map(({ title }) => title)).toEqual([noticeTitle]);
  expect(data.footer.email).toBe(supportEmail);
});

test("a stale editor keeps its draft when another tab publishes first", async ({ page, context }) => {
  await openEditor(page);
  const second = await context.newPage();
  await second.goto(`${project.origin}/admin`);
  await field(page, "brand").fill("نسخه منتشرشده");
  await field(second, "brand").fill("پیش‌نویس تب دوم");
  await publish(page).click();
  await expect(page.getByText("تغییرات روی این نسخهٔ سایت منتشر شد.")).toBeVisible();
  await publish(second).click();
  await expect(second.getByText(/نسخهٔ جدیدتری منتشر شده است/)).toBeVisible();
  await expect(field(second, "brand")).toHaveValue("پیش‌نویس تب دوم");
  await expect(publish(second)).toBeEnabled();
  const publicPage = await fetch(project.origin).then((response) => response.text());
  expect(publicPage).toContain("نسخه منتشرشده");
  expect(publicPage).not.toContain("پیش‌نویس تب دوم");
});

test("mobile editor guides invalid fields and preserves or discards drafts as requested", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openEditor(page);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await editor(page, "اخبار و گزارش‌ها");
  await page.getByRole("button", { name: "افزودن خبر" }).click();
  await editor(page, "معرفی و سربرگ");
  await field(page, "brand").fill("پیش‌نویس آزمایشی");
  await publish(page).click();
  await expect(page.getByRole("heading", { name: "اخبار و گزارش‌ها" })).toBeVisible();
  await expect(field(page, "title")).toHaveAttribute("aria-invalid", "true");
  await expect(field(page, "title")).toBeFocused();
  await expect(page.getByText("مقدار «عنوان» معتبر نیست.")).toBeVisible();
  await page.getByRole("button", { name: "حذف مورد" }).click();
  await editor(page, "معرفی و سربرگ");
  await expect(field(page, "brand")).toHaveValue("پیش‌نویس آزمایشی");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "خروج", exact: true }).click();
  await expect(field(page, "brand")).toHaveValue("پیش‌نویس آزمایشی");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "خروج", exact: true }).click();
  await expect(page.getByLabel("کلید ورود")).toBeEnabled();
  await openEditor(page);
  await expect(field(page, "brand")).toHaveValue(seed.identity.brand);
});

test("empty reports and notices leave the featured stories and training available", async ({ page }) => {
  const cookie = (await cookieFor()).split(";")[0];
  const response = await project.api("publish", {
    revision: 0,
    content: { ...seed, notices: [], photoReports: [] },
  }, cookie);
  expect(response.status).toBe(200);
  await page.goto(project.origin);
  await expect(page.locator(".center-notice")).toHaveCount(0);
  await expect(page.locator("#training")).toBeAttached();
  await page.getByRole("link", { name: "نمایش بیشتر" }).click();
  await expect(page.locator(".archive-grid article")).toHaveCount(seed.stories.length);
});

test("landing links, images, mobile menu and statistics work across screen sizes", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.goto(project.origin);
  const missing = await page.locator('a[href^="#"]').evaluateAll((links) =>
    links.map((link) => link.hash).filter((hash) => !document.getElementById(hash.slice(1))));
  expect(missing).toEqual([]);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator(".spotlight img")).toBeVisible();
    expect(await page.locator(".spotlight").evaluate((element) =>
      element.firstElementChild.getBoundingClientRect().bottom >= element.lastElementChild.getBoundingClientRect().bottom - 1 &&
      element.scrollHeight <= element.clientHeight)).toBe(true);
  }
  await page.getByRole("button", { name: "رویداد بعدی" }).click();
  await expect(page.locator(".spotlight img")).toHaveAttribute("alt", slides[1].alt);
  await expect(page.locator(".management-tile img")).toHaveCount(seed.collections.length);
  await page.locator("img").evaluateAll((images) => Promise.all(images.map((image) => {
    image.loading = "eager";
    return image.decode();
  })));
  const toggle = page.locator(".menu-toggle");
  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.locator('#navigation a[href="/statistics"]').click();
  await expect(page.locator("h1")).toHaveText(seed.identity.statisticsTitle);
  await page.locator('main a[href="/"]').click();
  await expect(page.locator("h1")).toHaveText(seed.identity.servicesTitle);
  expect(errors).toEqual([]);
});

test("the maximum notice list stays navigable on mobile", async ({ page }) => {
  const notices = Array.from({ length: 30 }, (_, index) => ({
    id: "notice-" + String(index).padStart(32, "0"), title: "خبر " + index, description: "متن",
  }));
  const cookie = (await cookieFor()).split(";")[0];
  const response = await project.api("publish", { revision: 0, content: { ...seed, notices } }, cookie);
  expect(response.status).toBe(200);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(project.origin);
  const controls = page.locator(".notice-controls");
  await controls.getByRole("button", { name: "مورد قبلی" }).click();
  await expect(page.locator(".notice-content h2")).toContainText(notices.at(-1).title);
  await controls.getByRole("button", { name: "مورد بعدی" }).click();
  await expect(page.locator(".notice-content h2")).toContainText(notices[0].title);
});

test("archive filters, pagination, full articles, photos and mobile links use the same published news", async ({ page }) => {
  const photoReports = Array.from({ length: 12 }, (_, index) => ({
    id: "report-" + String(index).padStart(32, "0"), title: "تازه‌های مدیریت " + index,
    label: "خبر مرکز", description: "خلاصه روزانه", slug: "archive-" + index,
    body: "بند اول گزارش\nبند دوم گزارش", cover: "growth-center.png", coverAlt: "مرکز آزمایشی",
    date: { iso: "2026-12-10", label: "۱۹ آذر ۱۴۰۵" },
  }));
  photoReports[0].slug = "خبر-جدید";
  const cookie = (await cookieFor()).split(";")[0];
  const result = await project.api("publish", { content: { ...seed, photoReports }, revision: 0 }, cookie);
  expect(result.status).toBe(200);
  await page.setViewportSize({ width: 360, height: 810 });
  await page.goto(project.origin + "/news");
  await expect(page.locator(".archive-grid article")).toHaveCount(9);
  await page.getByRole("button", { name: "صفحه بعد" }).click();
  await expect(page.locator(".archive-grid article")).toHaveCount(6);
  await page.getByRole("button", { name: "خبر مرکز" }).click();
  await expect(page.locator(".archive-grid article")).toHaveCount(9);
  await page.getByRole("searchbox").fill("نمونه ناموجود");
  await expect(page.locator(".archive-grid article")).toHaveCount(0);
  await page.getByRole("button", { name: "نمایش همه اخبار" }).click();
  await page.getByRole("searchbox").fill("مديريت 0");
  await expect(page.locator(".archive-grid article")).toHaveCount(1);
  await page.locator(".archive-grid a").click();
  await expect(page.locator("main h1")).toHaveText(photoReports[0].title);
  expect(decodeURI(page.url())).toBe(project.origin + "/news/خبر-جدید");
  await page.reload();
  await expect(page.locator("main article")).toContainText("بند دوم گزارش");
  await expect(page.locator("main article img")).toHaveAttribute("alt", photoReports[0].coverAlt);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("link", { name: "بازگشت به آرشیو" }).click();
  await expect(page.locator("main h1")).toHaveText("آرشیو اخبار");
  await page.goto(project.origin + "/news/leadership");
  await expect(page.locator("main article figure")).toHaveCount(1 + seed.stories[0].extraPhotos.length);
  await expect(page.locator('footer a[href="/#services"]').first()).toBeVisible();
  expect((await fetch(project.origin + "/news/does-not-exist")).status).toBe(404);
});

test("page builder creates a nested page, reorders blocks, previews and publishes a shared site frame", async ({ page, context }) => {
  await openEditor(page);
  await editor(page, "صفحه‌ساز و نقشه سایت");
  await editor(page, "افزودن زیرصفحه");
  await field(page, "title").fill("دوره تخصصی");
  await field(page, "menu").selectOption("append");
  await field(page, "summary").fill("معرفی دوره تخصصی");
  await field(page, "blocks-0-heading").fill("درباره این دوره");
  await field(page, "blocks-0-text").fill("به مرکز خوش آمدید.");
  await editor(page, "نقل قول");
  await field(page, "blocks-1-text").fill("یادگیری با تجربه آغاز می‌شود.");
  await editor(page, "انتقال بخش ۲ به بالا");
  await expect(field(page, "blocks-0-text")).toHaveValue("یادگیری با تجربه آغاز می‌شود.");
  await editor(page, "تصویر");
  await field(page, "blocks-2-alt").fill("محل برگزاری دوره");
  await editor(page, "دکمه پیوند");
  await field(page, "blocks-3-label").fill("مشاهده همه خبرها");
  await field(page, "blocks-3-target").selectOption("news");
  await editor(page, "تازه‌ترین اخبار");
  await editor(page, "پیش‌نمایش");
  await expect(page.getByRole("dialog").getByRole("heading", { name: "درباره این دوره" })).toBeVisible();
  await page.getByRole("dialog").getByRole("link", { name: "مشاهده همه خبرها" }).click();
  await expect(page).toHaveURL(project.origin + "/admin");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  const path = "/pages/about/دوره-تخصصی";
  expect((await fetch(project.origin + path)).status).toBe(404);
  await publish(page).click();
  await expect(page.getByText("تغییرات روی این نسخهٔ سایت منتشر شد.")).toBeVisible();
  const visitor = await context.newPage();
  await visitor.goto(project.origin);
  await visitor.locator("#navigation").getByRole("link", { name: "دوره تخصصی" }).click();
  await expect(visitor.locator("main h1")).toHaveText("دوره تخصصی");
  expect(decodeURI(visitor.url())).toBe(project.origin + path);
  await expect(visitor.locator("main article blockquote")).toContainText("یادگیری با تجربه آغاز می‌شود.");
  await expect(visitor.locator("header .brand strong")).toHaveText(seed.identity.brand);
  await expect(visitor.locator("footer")).toContainText(seed.footer.email);
  await expect(visitor.getByRole("link", { name: "مشاهده همه خبرها" })).toHaveAttribute("href", "/news");
  await visitor.locator(".breadcrumbs a").last().click();
  await expect(visitor.locator("main h1")).toHaveText("معرفی مرکز");
  await expect(visitor.locator("main details")).toHaveCount(seed.services.length);
  await visitor.locator('footer a[href="/pages"]').click();
  await expect(visitor.locator("main h1")).toHaveText("نقشه سایت");
  await expect(visitor.locator("main ul ul a")).toHaveText("دوره تخصصی");
  await page.reload();
  await editor(page, "صفحه‌ساز و نقشه سایت");
  await editor(page, "دوره تخصصی");
  await field(page, "parent").selectOption("");
  await field(page, "slug").fill("classes");
  await publish(page).click();
  await expect(page.getByText("تغییرات روی این نسخهٔ سایت منتشر شد.")).toBeVisible();
  await visitor.goto(project.origin + "/pages/classes");
  await expect(visitor.locator("main h1")).toHaveText("دوره تخصصی");
  expect((await fetch(project.origin + path)).status).toBe(404);
  await editor(page, "حذف صفحه");
  await editor(page, "تأیید حذف صفحه");
  await publish(page).click();
  await expect(page.getByText("تغییرات روی این نسخهٔ سایت منتشر شد.")).toBeVisible();
  expect((await fetch(project.origin + "/pages/classes")).status).toBe(404);
});

test("legacy content loads with a site map and invalid page structures never replace it", async ({ page }) => {
  const legacy = structuredClone(seed);
  delete legacy.pages;
  project.withDatabase((db) => db.prepare("UPDATE content SET document = ?").run(JSON.stringify(legacy)));
  await page.goto(project.origin + "/pages/about");
  await expect(page.locator("main article")).toContainText(seed.footer.about);
  const cookie = (await cookieFor()).split(";")[0];
  const base = seed.pages[0];
  const other = { ...base, id: "page-" + "a".repeat(32), menu: "" };
  for (const pages of [
    [base, other],
    [{ ...base, slug: "../admin" }],
    [{ ...base, parent: "missing" }],
    [{ ...base, parent: other.id }, { ...other, parent: base.id }],
    [{ ...base, blocks: [{ type: "raw" }] }],
    [{ ...base, blocks: [{ type: "link", target: "missing", label: "پیوند" }] }],
    [{ ...base, blocks: [{ type: "image", image: "../test", alt: "تصویر" }] }],
    [base, { ...other, slug: "more", menu: base.menu }],
  ]) {
    const invalid = await project.api("publish", { content: { ...seed, pages }, revision: 0 }, cookie);
    expect(invalid.status).toBe(422);
    expect((await invalid.json()).section).toBe("pages");
  }
  const content = structuredClone(seed);
  content.stories[1].slug = content.stories[0].id;
  expect((await project.api("publish", { content, revision: 0 }, cookie)).status).toBe(422);
  expect(project.withDatabase((db) => db.prepare("SELECT revision FROM content").get().revision)).toBe(0);
});

test("GitHub Pages builds with published content and the base path, and excludes CMS", async () => {
  const staticProject = await makeProject();
  try {
    const brand = "مرکز منتشرشده در نسخه ایستا";
    const cookie = (await cookieFor()).split(";")[0];
    const nested = { ...seed.pages[0], id: "page-" + "b".repeat(32), title: "دوره تست", parent: seed.pages[0].id, slug: "", menu: "" };
    const published = await project.api("publish", {
      revision: 0, content: { ...seed, pages: [...seed.pages, nested], identity: { ...seed.identity, brand } },
    }, cookie);
    expect(published.ok).toBe(true);
    const { content } = await published.json();
    await writeFile(join(staticProject.directory, "content", "site.json"), JSON.stringify(content));
    await staticProject.build({ PAGES_BASE_PATH: "/Landing-academy" });
    const output = join(staticProject.directory, "out");
    await checkClientFiles(output, staticProject.key);
    const files = await readdir(output, { recursive: true });
    expect(files.some((file) => /^admin(?:[./\\]|$)/.test(file))).toBe(false);
    const home = await readFile(join(output, "index.html"), "utf8");
    expect(home).toContain(brand);
    expect(home).toContain("/Landing-academy/media/logo.svg");
    expect(home).toContain("/Landing-academy" + slides[0].image);
    expect(home).toContain('href="/Landing-academy/statistics"');
    expect(home).toContain('href="/Landing-academy/news"');
    const archive = await readFile(join(output, "news.html"), "utf8");
    expect(archive).toContain('href="/Landing-academy/news/leadership"');
    expect(await readFile(join(output, "news", "leadership.html"), "utf8")).toContain(seed.stories[0].title);
    expect(await readFile(join(output, "pages", "about", "دوره-تست.html"), "utf8")).toContain(nested.title);
    const statistics = await readFile(join(output, "statistics.html"), "utf8");
    expect(statistics).toContain(seed.identity.statisticsTitle);
    expect(statistics).toContain('href="/Landing-academy"');
  } finally {
    await staticProject.dispose();
  }
});
