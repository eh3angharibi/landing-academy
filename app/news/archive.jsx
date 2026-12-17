"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { ContentPhoto } from "../content-photo";

const perPage = 9;
const normalize = (text) => text.replaceAll("ي", "ی").replaceAll("ك", "ک")
  .replace(/[\s\u200c]+/gu, " ").toLowerCase().trim();

export function Archive({ entries, title, intro }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const categories = [...new Set(entries.map((item) => item.label))];
  const term = normalize(query);
  const matching = entries.filter((item) =>
    (!category || item.label === category) && normalize([item.title, item.label, item.description].join(" ")).includes(term));
  const count = Math.ceil(matching.length / perPage);

  function showPage(next) {
    setPage(next);
    document.getElementById("results-title")?.focus();
  }

  return (
    <>
      <div className="archive-toolbar">
        <h1>{title}</h1>
        <label className="archive-search">
          <Search size={19} aria-hidden="true" />
          <input type="search" placeholder="جست‌وجو در اخبار" aria-label="جست‌وجو در اخبار" value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
        </label>
      </div>
      {intro && <p className="archive-intro">{intro}</p>}
      <div className="archive-filters">
        <div role="group" aria-label="دسته‌بندی اخبار">
          {["", ...categories].map((label) => (
            <button type="button" key={label} aria-pressed={category === label}
              onClick={() => { setCategory(label); setPage(1); }}>{label || "همه"}</button>
          ))}
        </div>
        <span id="results-title" tabIndex={-1} role="status">{matching.length.toLocaleString("fa-IR")} مطلب</span>
      </div>
      {matching.length === 0 && (
        <div className="archive-empty">
          <p>خبری با این مشخصات پیدا نشد.</p>
          <button type="button" className="button button-outline" onClick={() => { setQuery(""); setCategory(""); }}>نمایش همه اخبار</button>
        </div>
      )}
      <div className="archive-grid">
        {matching.slice((page - 1) * perPage, page * perPage).map((entry) => (
          <article key={entry.href}>
            <Link href={entry.href} className="news-card" aria-label={entry.title}>
              {entry.image && <div className="content-photo"><ContentPhoto item={entry} sizes="(max-width: 650px) 100vw, (max-width: 980px) 50vw, 400px" /></div>}
              <div className="news-card-copy">
                <div className="article-meta">
                  <span>{entry.label}</span>
                  {entry.date?.label && <time dateTime={entry.date.iso}>{entry.date.label}</time>}
                </div>
                <h2>{entry.title}</h2>
                <p>{entry.description}</p>
                <span className="archive-link">مطالعه خبر <ArrowLeft size={16} aria-hidden="true" /></span>
              </div>
            </Link>
          </article>
        ))}
      </div>
      {count > 1 && (
        <nav className="archive-pages" aria-label="صفحه‌بندی اخبار">
          <button type="button" aria-label="صفحه قبل" disabled={page === 1} onClick={() => showPage(page - 1)}><ChevronRight size={18} /></button>
          {Array.from({ length: count }, (_, index) => (
            <button type="button" key={index} aria-current={page === index + 1 ? "page" : undefined}
              onClick={() => showPage(index + 1)}>{(index + 1).toLocaleString("fa-IR")}</button>
          ))}
          <button type="button" aria-label="صفحه بعد" disabled={page === count} onClick={() => showPage(page + 1)}><ChevronLeft size={18} /></button>
        </nav>
      )}
    </>
  );
}
