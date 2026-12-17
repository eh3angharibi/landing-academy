"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  ArrowDown, ArrowUp, ArrowUpLeft, Bell, BookOpen, Boxes, BriefcaseBusiness,
  Contact, Download, Eye, FolderTree, House, LayoutGrid, LockKeyhole,
  LogOut, Menu, Newspaper, PenLine, Plus, Save, Star, Trash2, X,
} from "lucide-react";
import { getField, maxItems, sections, setField } from "../../content/schema";
import { newsPath, pagePath, slugFromTitle } from "../../content/structure";
import { NewsArticle, PageArticle } from "../published-content";
import { Field } from "./field";
import { PageBuilder } from "./page-builder";
import styles from "./panel.module.css";

const sectionIcons = {
  identity: House, pages: FolderTree, stories: Star, photoReports: Newspaper, navigation: Menu,
  quickLinks: LayoutGrid, services: BriefcaseBusiness, notices: Bell, note: PenLine,
  collections: BookOpen, managementServices: Boxes, footer: Contact,
};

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

function ContentPreview({ page, item, site }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={styles.secondary} onClick={() => { setOpen(true); dialog.current.showModal(); }}><Eye size={16} />پیش‌نمایش</button>
      <dialog ref={dialog} className={styles.preview} aria-label="پیش‌نمایش محتوا" onClose={() => setOpen(false)}>
        <div className={styles.blockHeader}>
          <strong>پیش‌نمایش محتوا</strong>
          <button className={styles.secondary} onClick={() => dialog.current.close()}><X size={16} />بستن</button>
        </div>
        <div onClickCapture={(event) => { if (event.target.closest("a")) event.preventDefault(); }}>
          {open && (page ? <PageArticle page={item} site={site} /> : <NewsArticle article={item} />)}
        </div>
      </dialog>
    </>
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
  const isNews = key === "stories" || key === "photoReports";
  const isBuilder = key === "pages";
  const savedItem = (isNews || isBuilder) && saved.content[key].find((entry) => entry.id === item?.id);
  const invalidPath = message?.section === key && (message.index ?? 0) === selected ? message.path : null;
  const suggestedSlug = isNews && item && !savedItem ? slugFromTitle(item.title) : "";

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

  useEffect(() => {
    if (message?.path && !busy) {
      document.querySelector('[aria-invalid="true"]')?.focus();
    }
  }, [message, busy]);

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
    flushSync(() => updateList([...items, entry], items.length));
    document.getElementById("field-title")?.focus();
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
    const photoReports = draft.photoReports.map((report) => {
      if (report.slug || saved.content.photoReports.some((entry) => entry.id === report.id)) return report;
      return { ...report, slug: slugFromTitle(report.title) };
    });
    const result = await submit("publish", { content: { ...draft, photoReports }, revision: saved.revision });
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
          {Object.entries(sections).map(([name, config]) => {
            const Icon = sectionIcons[name];
            return (
              <button type="button" key={name} aria-current={key === name ? "true" : undefined} disabled={busy} onClick={() => changeSection(name)}>
                <Icon size={17} aria-hidden="true" />{config.label}
              </button>
            );
          })}
        </nav>

        <section className={styles.editor} aria-labelledby="section-title">
          <div className={styles.sectionHeader}>
            <h2 id="section-title">{section.label}</h2>
            <div className={styles.toolbar}>
              {savedItem && (
                <a className={styles.secondary} target="_blank" rel="noopener"
                  href={isBuilder ? pagePath(saved.content.pages, savedItem) : newsPath(savedItem)}>
                  نسخه منتشرشده <ArrowUpLeft size={16} />
                </a>
              )}
              {(isBuilder || isNews) && item && <ContentPreview page={isBuilder} site={draft} item={item} />}
              {section.prefix && <button className={styles.secondary} disabled={busy || items.length >= maxItems} onClick={addItem}><Plus size={16} aria-hidden="true" />{isNews ? "افزودن خبر" : "افزودن مورد"}</button>}
            </div>
          </div>
          {isBuilder ? (
            <PageBuilder site={draft} selected={selected} onSelect={setSelected} onChange={updateList} busy={busy} invalidPath={invalidPath} />
          ) : (
            <div className={items ? styles.columns : undefined}>
              {items && (
                <div className={styles.entries} aria-label="موارد این بخش">
                  {isNews && <a href="/news" className={styles.secondary} target="_blank" rel="noopener">آرشیو اخبار <ArrowUpLeft size={16} /></a>}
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
                  <div className={isNews ? styles.newsFields : styles.fields}>
                    {Object.entries(section.fields).map(([path, field]) => (
                      <Field key={path} path={path} field={field} value={getField(item, path)} onChange={updateField}
                        placeholder={path === "slug" ? suggestedSlug || item.id : undefined} invalid={invalidPath === path} />
                    ))}
                  </div>
                  {isNews && <div className={styles.path} dir="ltr">{newsPath({ ...item, slug: item.slug || suggestedSlug })}</div>}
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
          )}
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
