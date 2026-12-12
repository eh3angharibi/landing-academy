"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpLeft, Download, LockKeyhole, LogOut, Plus, Save, Trash2 } from "lucide-react";
import { getField, maxItems, sections, setField } from "../../content/schema";
import styles from "./panel.module.css";

async function submit(operation, data) {
  try {
    const response = await fetch("/admin/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operation, ...data }),
    });
    return await response.json();
  } catch {
    return { error: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید." };
  }
}

export function Login() {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setReady(true), []);

  async function signIn(event) {
    event.preventDefault();
    const key = new FormData(event.currentTarget).get("key").trim();
    setBusy(true);
    setError("");
    const result = await submit("login", { key });
    if (!result.error) {
      window.location.reload();
      return;
    }
    setError(result.error);
    setBusy(false);
  }

  return (
    <div className={styles.loginShell}>
      <form className={styles.login} method="post" action="/admin/api" onSubmit={signIn}>
        <div className={styles.symbol}><LockKeyhole size={24} aria-hidden="true" /></div>
        <h1>ورود به مدیریت محتوا</h1>
        <p>کلید ورود مدیر را وارد کنید.</p>
        <label htmlFor="cms-key">کلید ورود</label>
        <input id="cms-key" name="key" type="password" dir="ltr" autoComplete="current-password" required maxLength={80} disabled={busy || !ready} />
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primary} disabled={busy || !ready}>{busy ? "در حال ورود…" : "ورود به پنل"}</button>
        <a className={styles.siteLink} href="/">بازگشت به سایت <ArrowUpLeft size={15} aria-hidden="true" /></a>
      </form>
    </div>
  );
}

function Field({ field, path, value, onChange, invalid }) {
  const id = `field-${path.replace(".", "-")}`;
  const props = { id, value, onChange: (event) => onChange(path, event.target.value), "aria-invalid": invalid || undefined, required: !field.optional };
  return (
    <label className={styles.field} htmlFor={id}>
      <span>{field.label} {field.optional && <small>اختیاری</small>}</span>
      {field.choices ? (
        <select {...props}>
          {Object.entries(field.choices).map(([key, caption]) => <option key={key} value={key}>{caption}</option>)}
        </select>
      ) : field.type === "textarea" ? (
        <textarea {...props} maxLength={field.limit} dir="auto" rows={4} />
      ) : (
        <input {...props} maxLength={field.limit} type={field.type} dir={["email", "tel", "date"].includes(field.type) ? "ltr" : "auto"} />
      )}
    </label>
  );
}

function downloadContent(content) {
  const file = new Blob([JSON.stringify(content, null, 2), "\n"], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "site.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Editor({ published }) {
  const [saved, setSaved] = useState(published);
  const [draft, setDraft] = useState(published.content);
  const [key, setKey] = useState("identity");
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const signingOut = useRef(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved.content);
  const section = sections[key];
  const items = section.list ? draft[key] : null;
  const item = items ? items[selected] : draft[key];

  useEffect(() => {
    if (!dirty) return;
    function preventUnload(event) {
      if (signingOut.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", preventUnload);
    return () => window.removeEventListener("beforeunload", preventUnload);
  }, [dirty]);

  function changeSection(next) {
    setKey(next);
    setSelected(0);
  }

  function updateField(path, value) {
    if (section.fields[path].type === "tel") {
      value = value.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15));
    }
    const updated = setField(item, path, value);
    setDraft({ ...draft, [key]: items ? items.map((entry, index) => index === selected ? updated : entry) : updated });
    setMessage(null);
  }

  function updateList(next, index) {
    setDraft({ ...draft, [key]: next });
    setSelected(index);
    setMessage(null);
  }

  function addItem() {
    const id = `${section.prefix}-${crypto.randomUUID().replaceAll("-", "")}`;
    const entry = Object.entries(section.fields).reduce((current, [path, field]) =>
      setField(current, path, field.choices ? Object.keys(field.choices)[0] : ""), { id });
    updateList([...items, entry], items.length);
  }

  function moveItem(offset) {
    const target = selected + offset;
    const next = [...items];
    [next[selected], next[target]] = [next[target], next[selected]];
    updateList(next, target);
  }

  async function publish() {
    setBusy(true);
    setMessage(null);
    const result = await submit("publish", { content: draft, revision: saved.revision });
    if (result.error) {
      if (result.section) {
        setKey(result.section);
        setSelected(result.index ?? 0);
      }
      setMessage(result);
    } else {
      setSaved(result);
      setDraft(result.content);
      setMessage({ success: "تغییرات روی این نسخهٔ سایت منتشر شد." });
    }
    setBusy(false);
  }

  async function signOut() {
    if (dirty && !window.confirm("با خروج، تغییرات منتشرنشده را از دست می‌دهید. خارج می‌شوید؟")) return;
    setBusy(true);
    const result = await submit("logout");
    if (!result.error) {
      signingOut.current = true;
      window.location.reload();
      return;
    }
    setMessage(result);
    setBusy(false);
  }

  return (
    <div className={styles.dashboard}>
      <header className={styles.topbar}>
        <div className={styles.heading}>
          <h1>مدیریت محتوا</h1>
          <p>{saved.content.identity.brand}</p>
        </div>
        <div className={styles.toolbar}>
          <a className={styles.secondary} href="/" target="_blank" rel="noopener">مشاهده سایت <ArrowUpLeft size={16} aria-hidden="true" /></a>
          <button className={styles.secondary} onClick={() => downloadContent(saved.content)} disabled={busy}><Download size={16} aria-hidden="true" /> دریافت فایل محتوا</button>
          <button className={styles.secondary} onClick={signOut} disabled={busy}><LogOut size={16} aria-hidden="true" /> خروج</button>
        </div>
      </header>

      <div className={styles.workspace}>
        <nav className={styles.nav} aria-label="بخش‌های قابل ویرایش">
          {Object.entries(sections).map(([name, config]) => (
            <button type="button" key={name} aria-current={key === name ? "true" : undefined} disabled={busy} onClick={() => changeSection(name)}>
              {config.label}
            </button>
          ))}
        </nav>

        <section className={styles.editor} aria-labelledby="section-title">
          <div className={styles.sectionHeader}>
            <h2 id="section-title">{section.label}</h2>
            {section.prefix && <button className={styles.secondary} disabled={busy || items.length >= maxItems} onClick={addItem}><Plus size={16} aria-hidden="true" /> افزودن مورد</button>}
          </div>
          <div className={items ? styles.columns : undefined}>
            {items && (
              <div className={styles.entries} aria-label="موارد این بخش">
                {!items.length && <p>برای شروع یک مورد اضافه کنید.</p>}
                {items.map((entry, index) => (
                  <button type="button" key={entry.id ?? index} aria-current={selected === index ? "true" : undefined} onClick={() => setSelected(index)} disabled={busy}>
                    {entry.title || entry.label || "مورد تازه"}
                  </button>
                ))}
              </div>
            )}
            {item && (
              <fieldset className={styles.fields} disabled={busy}>
                <legend className="sr-only">فیلدهای محتوا</legend>
                {Object.entries(section.fields).map(([path, field]) => (
                  <Field key={path} path={path} field={field} value={getField(item, path)} onChange={updateField}
                    invalid={message?.section === key && (message.index ?? 0) === selected && message.path === path} />
                ))}
                {section.prefix && (
                  <div className={styles.toolbar}>
                    <button type="button" className={styles.secondary} disabled={selected === 0} onClick={() => moveItem(-1)}><ArrowUp size={16} aria-hidden="true" /> بالاتر</button>
                    <button type="button" className={styles.secondary} disabled={selected === items.length - 1} onClick={() => moveItem(1)}><ArrowDown size={16} aria-hidden="true" /> پایین‌تر</button>
                    <button type="button" className={styles.danger} disabled={items.length <= (section.min ?? 0)}
                      onClick={() => updateList(items.filter((_, index) => index !== selected), Math.max(0, Math.min(selected, items.length - 2)))}><Trash2 size={16} aria-hidden="true" /> حذف مورد</button>
                  </div>
                )}
              </fieldset>
            )}
          </div>
          <div className={styles.publish}>
            <div aria-live="polite">
              {message?.error && <p className={styles.error}>{message.error}</p>}
              {message?.success && <p className={styles.success}>{message.success}</p>}
              {!message && <p>{dirty ? "تغییرات منتشرنشده" : "همه تغییرات منتشر شده‌اند"}</p>}
            </div>
            <button className={styles.primary} onClick={publish} disabled={busy || !dirty}><Save size={17} aria-hidden="true" />{busy ? "لطفاً صبر کنید…" : "انتشار تغییرات"}</button>
          </div>
        </section>
      </div>
    </div>
  );
}
