"use client";

import { portalUrl } from "./content";
import { ContentPhoto } from "./content-photo";
import { assetPath } from "./asset-path";
import Image from "next/image";
import Link from "next/link";
import { newsPath, storyPhoto } from "../content/structure";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Folder, X } from "lucide-react";
const serviceIllustrations = [Robot, IranMap];

function Robot() {
  const face = useRef(null);
  useEffect(() => {
    const node = face.current;
    let frame;
    function reset() {
      cancelAnimationFrame(frame);
      node.style.removeProperty("--look-x");
      node.style.removeProperty("--look-y");
    }
    function follow({ clientX, clientY, pointerType }) {
      if (pointerType === "touch") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = node.getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight) return;
        const x = clientX - box.left - box.width / 2;
        const y = clientY - box.top - box.height / 2;
        const distance = Math.max(box.width, Math.hypot(x, y), 1);
        node.style.setProperty("--look-x", x / distance * 85 + "%");
        node.style.setProperty("--look-y", y / distance * 68 + "%");
      });
    }
    window.addEventListener("pointermove", follow);
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      window.removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", reset);
      reset();
    };
  }, []);

  return (
    <div className="assistant-art" aria-hidden="true">
      <div className="robot-shadow" />
      <div className="robot-body">
        <div className="robot-face" ref={face}><i /><i /></div>
      </div>
      <span className="robot-pat" />
    </div>
  );
}

function IranMap() {
  return (
    <div className="iran-art" aria-hidden="true">
      <Image src={assetPath("/media/iran-map.webp")} alt="" width={194} height={177} />
      <i /><i /><i />
    </div>
  );
}

export function ManagementResources({ editorial, collections, services, email }) {
  const [index, setIndex] = useState(0);
  const [item, setItem] = useState(null);
  const dialog = useRef(null);
  const note = editorial[index];
  const step = (direction) => setIndex((current) => (current + direction + editorial.length) % editorial.length);

  function openItem(resource) {
    setItem(resource);
    dialog.current.showModal();
  }

  return (
    <section className="management" aria-label="منابع و خدمات مدیریت">
      <div className="management-grid grid gap-4 md:grid-cols-2">
        <article id="management-note" className="management-note">
          <div className="note-bar" aria-hidden="true" />
          <div className="note-grid">
            <div className="note-copy" aria-live="polite">
              <span className="note-label">{note.label}</span>
              <div className="note-title">
                <h2>{note.title}</h2>
                {note.date?.label && <time dateTime={note.date.iso}>{note.date.label}</time>}
              </div>
              <p>{note.description}</p>
              {index === 0 ? (
                <button type="button" className="button button-primary" onClick={() => openItem(note)}>مطالعه یادداشت</button>
              ) : <Link className="button button-primary" href={newsPath(note)}>مطالعه گزارش</Link>}
            </div>
            <div className="content-photo">
              <ContentPhoto item={storyPhoto(note)} sizes="(max-width: 540px) 100vw, (max-width: 1100px) 50vw, 280px" />
            </div>
          </div>
          <div className="note-controls slide-controls" role="group" aria-label="پیمایش یادداشت‌ها و گزارش‌ها">
            <button type="button" className="icon-button" aria-label="مطلب قبلی" onClick={() => step(-1)}><ArrowRight size={14} /></button>
            {editorial.map((entry, position) => <button type="button" className="slide-dot" key={entry.id} aria-label={entry.title} aria-pressed={index === position} onClick={() => setIndex(position)} />)}
            <button type="button" className="icon-button" aria-label="مطلب بعدی" onClick={() => step(1)}><ArrowLeft size={14} /></button>
          </div>
        </article>

        <div className="management-tiles grid grid-cols-2">
          {collections.map((collection, position) => (
            <button type="button" className="management-tile" key={collection.image ?? position} onClick={() => openItem(collection)}>
              <span className="content-photo">
                <ContentPhoto item={collection} sizes="(max-width: 767px) 50vw, 310px" />
              </span>
              <span className="tile-label"><span className="ornament" aria-hidden="true"><i /><i /><i /></span>{collection.title}</span>
            </button>
          ))}
        </div>
      </div>

      <div id="management-services" className="management-services grid gap-5 md:grid-cols-2">
        {services.map(({ title, description, action }, index) => {
          const Illustration = serviceIllustrations[index];
          return (
            <article className="management-service" key={index}>
              <h2>{title}</h2>
              <p>{description}</p>
              <div className="management-service-actions">
                <a className="button button-primary" href={portalUrl}><Folder size={16} aria-hidden="true" />{action}</a>
                <Illustration />
              </div>
            </article>
          );
        })}
      </div>

      <dialog ref={dialog} className="service-dialog" aria-labelledby="management-dialog-title">
        <form method="dialog"><button type="submit" className="icon-button dialog-close" aria-label="بستن مطلب"><X size={20} /></button></form>
        {item && <>
          <h3 id="management-dialog-title">{item.title}</h3>
          <p className={item === editorial[0] ? "note-text" : undefined}>{item.description}</p>
          {!item.label && (
            <a className="button button-primary" href={item.href ?? `mailto:${email}?subject=${encodeURIComponent(item.title)}`} onClick={() => dialog.current.close()}>
              {item.action || "ارتباط با مرکز"}<ArrowLeft size={16} aria-hidden="true" />
            </a>
          )}
        </>}
      </dialog>
    </section>
  );
}
