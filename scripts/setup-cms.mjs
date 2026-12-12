import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const origin = process.argv[2] ?? "http://localhost:3000";
let url;
try {
  url = new URL(origin);
} catch {
  process.exitCode = 1;
}

const localHttp = url?.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
if (url?.origin !== origin || (url.protocol !== "https:" && !localHttp)) {
  console.error("نشانی باید فقط مبدأ پنل باشد. برای نمونه https://example.com");
  process.exit(1);
}

const file = ".env.local";
const existing = existsSync(file) ? readFileSync(file, "utf8") : "";
if (/^\s*(?:export\s+)?CMS_(?:ORIGIN|ACCESS_KEY_HASH)\s*=/m.test(existing)) {
  console.error("تنظیمات پنل قبلاً در .env.local ثبت شده است.");
  process.exit(1);
}

const key = randomBytes(32).toString("hex");
const hash = createHash("sha256").update(key).digest("hex");
appendFileSync(file, `\nCMS_ORIGIN=${origin}\nCMS_ACCESS_KEY_HASH=${hash}\n`, { mode: 0o600 });
console.log(`کلید ورود مدیر را در مدیر رمز عبور ذخیره کنید.\n${key}\n\nنشانی پنل\n${origin}/admin`);
