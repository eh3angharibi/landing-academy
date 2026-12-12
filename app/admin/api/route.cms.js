import { NextResponse } from "next/server";
import { allowLoginAttempt, checkKey, endSession, getAuthConfig, hasSession, sessionSeconds, startSession } from "../../../content/auth";
import { publishContent } from "../../../content/database";
import { validateContent } from "../../../content/schema";

const maxBodyBytes = 1024 * 1024;
const response = (value, status = 200) => NextResponse.json(value, {
  status,
  headers: { "Cache-Control": "private, no-store" },
});

async function readBody(request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBodyBytes) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBodyBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function POST(request) {
  const config = getAuthConfig();
  if (!config) return response({ error: "پنل مدیریت فعال نیست." }, 404);
  if (request.headers.get("origin") !== config.origin) return response({ error: "مبدأ درخواست مجاز نیست." }, 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return response({ error: "قالب درخواست پشتیبانی نمی‌شود." }, 415);
  }
  let body;
  try {
    body = await readBody(request);
  } catch {
    return response({ error: "درخواست معتبر نیست." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return response({ error: "درخواست معتبر نیست." }, 400);

  try {
    const token = request.cookies.get(config.cookieName)?.value;
    const cookieOptions = { httpOnly: true, sameSite: "strict", secure: config.secure, path: "/" };
    if (body.operation === "login") {
      if (!allowLoginAttempt()) {
        const result = response({ error: "تعداد تلاش‌ها زیاد است. یک دقیقه بعد دوباره امتحان کنید." }, 429);
        result.headers.set("Retry-After", "60");
        return result;
      }
      if (!checkKey(config, body.key)) {
        return response({ error: "کلید ورود معتبر نیست." }, 401);
      }
      endSession(token);
      const result = response({ ok: true });
      result.cookies.set(config.cookieName, startSession(config), { ...cookieOptions, maxAge: sessionSeconds });
      return result;
    }
    if (body.operation === "logout") {
      endSession(token);
      const result = response({ ok: true });
      result.cookies.set(config.cookieName, "", { ...cookieOptions, maxAge: 0 });
      return result;
    }
    if (!hasSession(config, token)) return response({ error: "نشست پایان یافته است. دوباره وارد شوید." }, 401);
    if (body.operation !== "publish" || !Number.isSafeInteger(body.revision) || body.revision < 0) {
      return response({ error: "درخواست معتبر نیست." }, 400);
    }
    const validated = validateContent(body.content);
    if (!validated.content) return response(validated, 422);
    if (!publishContent(validated.content, body.revision)) {
      return response({ error: "نسخهٔ جدیدتری منتشر شده است. صفحه را دوباره باز کنید و تغییرات را روی نسخهٔ تازه اعمال کنید." }, 409);
    }
    return response({ content: validated.content, revision: body.revision + 1 });
  } catch (error) {
    console.error("CMS operation failed", error.code ?? error.name);
    return response({ error: "خطایی در سرور رخ داد. دوباره تلاش کنید." }, 500);
  }
}
