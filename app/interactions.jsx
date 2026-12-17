"use client";

import { portalUrl } from "./content";
import { ContentPhoto } from "./content-photo";
import { assetPath } from "./asset-path";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Menu, X } from "lucide-react";

export function LatestNews({ href, text }) {
  const [visibleLength, setVisibleLength] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisibleLength(text.length);
      return;
    }

    let length = 0;
    const typing = window.setInterval(() => {
      length += 1;
      setVisibleLength(length);
      if (length >= text.length) window.clearInterval(typing);
    }, 48);

    return () => window.clearInterval(typing);
  }, [text]);

  return (
    <a className="announcement-news" href={href} aria-label={`آخرین اخبار، ${text}`}>
      <strong aria-hidden="true">آخرین اخبار</strong>
      <span className="announcement-headline" aria-hidden="true">
        <span className="announcement-headline-size">{text}</span>
        <span className={visibleLength < text.length ? "announcement-headline-text is-typing" : "announcement-headline-text"}>{text.slice(0, visibleLength)}</span>
      </span>
    </a>
  );
}

export function Navigation({ navigation, current }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);

  return (
    <div onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <button type="button" className="menu-toggle icon-button" ref={toggle} aria-label={open ? "بستن منو" : "باز کردن منو"} aria-expanded={open} aria-controls="navigation" onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>
      <nav aria-label="منوی اصلی" id="navigation" className={open ? "navigation is-open" : "navigation"}>
        {navigation.map(({ label, href }) => (
          <Link href={href} key={href} aria-current={href === current ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>
        ))}
      </nav>
    </div>
  );
}

export function Spotlight({ slides }) {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const step = (direction) => setIndex((current) => (current + direction + slides.length) % slides.length);

  return (
    <section id="events" className="spotlight" aria-label="رویدادهای منتخب">
      <div className="content-photo">
        <ContentPhoto item={slide} sizes="(max-width: 767px) 100vw, (max-width: 1440px) 48vw, 660px" eager />
      </div>
      <div className="spotlight-caption">
        <div aria-live="polite" className="spotlight-copy">
          <a href={assetPath(slide.image)}>{slide.title}</a>
        </div>
        <div className="slide-controls">
          <button type="button" className="icon-button" aria-label="رویداد قبلی" onClick={() => step(-1)}><ArrowRight size={13} /></button>
          {slides.map(({ id, title }, position) => (
            <button key={id} type="button" className="slide-dot" aria-label={title} aria-pressed={index === position} onClick={() => setIndex(position)} />
          ))}
          <button type="button" className="icon-button" aria-label="رویداد بعدی" onClick={() => step(1)}><ArrowLeft size={13} /></button>
        </div>
      </div>
    </section>
  );
}

export function ServiceDetail({ id, title, detail, action = "ورود به صفحه", children }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const labelId = `${id}-title`;
  if (action === "ورود به سامانه") return (
    <a className="service-action flex w-full items-center text-right" href={portalUrl}>
      {children}<span>{title}</span><small className="ms-auto">{action}</small>
    </a>
  );

  return (
    <>
      <button type="button" className="service-action flex w-full items-center text-right" ref={trigger} onClick={() => dialog.current?.showModal()}>
        {children}<span>{title}</span><small className="ms-auto">{action}</small>
      </button>
      <dialog ref={dialog} className="service-dialog" aria-labelledby={labelId} onClose={() => trigger.current?.focus()}>
        <form method="dialog">
          <button type="submit" className="icon-button dialog-close" aria-label="بستن راهنما"><X size={20} /></button>
        </form>
        <h3 id={labelId}>{title}</h3>
        <p>{detail}</p>
        <a className="button button-primary" href={portalUrl}>ورود به سامانه <ArrowLeft size={17} aria-hidden="true" /></a>
      </dialog>
    </>
  );
}
