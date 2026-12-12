"use client";

import { assetPath } from "./asset-path";
import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CalendarDays, FilePenLine, ImageIcon, X } from "lucide-react";
import { centerNotices, photoReports, stories } from "./content";

const featuredStories = [stories[0], stories[1], stories[2]];
const olderStories = [stories[1], ...photoReports, stories[2]];
const archive = [stories[0], ...olderStories];

function NewsPlaceholder({ className }) {
  return <div className={`news-placeholder ${className}`} aria-hidden="true"><ImageIcon strokeWidth={1.3} /></div>;
}

function CarouselControls({ items, selected, onSelect, vertical = false, label }) {
  const Previous = vertical ? ArrowUp : ArrowRight;
  const Next = vertical ? ArrowDown : ArrowLeft;
  const step = (direction) => onSelect((selected + direction + items.length) % items.length);

  return (
    <div className={`slide-controls news-controls${vertical ? " notice-controls" : ""}`} role="group" aria-label={label}>
      <button type="button" className="icon-button" aria-label="مورد قبلی" onClick={() => step(-1)}><Previous size={14} /></button>
      {items.map(({ id, title }, index) => (
        <button type="button" key={id} className="slide-dot" aria-label={title} aria-pressed={index === selected} onClick={() => onSelect(index)} />
      ))}
      <button type="button" className="icon-button" aria-label="مورد بعدی" onClick={() => step(1)}><Next size={14} /></button>
    </div>
  );
}

function OlderStory({ story, onRead }) {
  return (
    <article id={story.id} className="older-story">
      <NewsPlaceholder className="older-image" />
      <div className="older-copy">
        <p><FilePenLine size={14} aria-hidden="true" />{story.description}</p>
        <h3>{story.title}</h3>
        <div className="older-meta">
          <span><CalendarDays size={13} aria-hidden="true" />{story.date?.label ?? story.label}</span>
          <button type="button" onClick={() => onRead(story)}>ادامه مطلب<span className="sr-only"> {story.title}</span></button>
        </div>
      </div>
    </article>
  );
}

export function NewsAndNotices({ heading }) {
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [noticeIndex, setNoticeIndex] = useState(0);
  const [openedStory, setOpenedStory] = useState(null);
  const [showArchive, setShowArchive] = useState(false);
  const dialog = useRef(null);
  const archiveHeading = useRef(null);
  const archiveTrigger = useRef(null);
  const featured = featuredStories[featuredIndex];
  const notice = centerNotices[noticeIndex];

  function readStory(story) {
    setOpenedStory(story);
    dialog.current.showModal();
  }

  function openArchive(event) {
    archiveTrigger.current = event.currentTarget;
    setShowArchive(true);
    requestAnimationFrame(() => archiveHeading.current?.focus());
  }

  function updateScroll(event) {
    const list = event.currentTarget;
    const distance = list.scrollHeight - list.clientHeight;
    list.parentElement.style.setProperty("--news-scroll", distance > 0 ? list.scrollTop / distance : 0);
  }

  return (
    <>
      <section id="news" className="news" aria-labelledby="news-title">
        <div className="news-shell">
          {heading}
          <div className="news-grid grid gap-6 md:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)]">
            <div className="featured-news">
              <article id="leadership" className="featured-story">
                <div className="featured-image">
                  <NewsPlaceholder className="featured-placeholder" />
                  <CarouselControls items={featuredStories} selected={featuredIndex} onSelect={setFeaturedIndex} label="خبرهای شاخص" />
                </div>
                <div className="featured-copy" aria-live="polite">
                  <div className="featured-title">
                    <FilePenLine size={18} aria-hidden="true" />
                    <h3>{featuredIndex === 0 ? "گزارش اختصاصی از برگزاری " : ""}{featured.title}</h3>
                    {featured.date && <time dateTime={featured.date.iso}>{featured.date.label}</time>}
                  </div>
                  <p>{featured.description}</p>
                </div>
              </article>
            </div>
            <div className="older-news">
              <div className="news-list" role="region" aria-label="خبرهای قبلی" tabIndex={0} onScroll={updateScroll}>
                {olderStories.slice(0, 5).map((story) => <OlderStory key={story.id} story={story} onRead={readStory} />)}
                <button type="button" className="more-news" aria-expanded={showArchive} aria-controls="media-archive" onClick={openArchive}>نمایش بیشتر <ArrowLeft size={16} aria-hidden="true" /></button>
              </div>
              <span className="news-scroll-track" aria-hidden="true"><i /></span>
            </div>
          </div>

          <section className="media-archive" id="media-archive" hidden={!showArchive} aria-labelledby="archive-title">
            <div className="archive-heading">
              <h3 id="archive-title" tabIndex={-1} ref={archiveHeading}>آرشیو رسانه</h3>
              <button type="button" className="icon-button" aria-label="بستن آرشیو رسانه" onClick={() => {
                setShowArchive(false);
                archiveTrigger.current?.focus();
              }}><X size={18} /></button>
            </div>
            <ul>{archive.map((story) => (
              <li key={story.id}><button type="button" onClick={() => readStory(story)}>{story.title}<ArrowLeft size={16} aria-hidden="true" /></button></li>
            ))}</ul>
          </section>
        </div>
      </section>

      <section className="center-notice" aria-label="اطلاع‌رسانی‌های مرکز">
        <Image className="notice-mark" src={assetPath("/media/mark.png")} alt="" width={86} height={118} />
        <div className="notice-content" aria-live="polite">
          <h2>اطلاع‌رسانی: {notice.title}</h2>
          <p>{notice.description}</p>
          <button type="button" className="notice-more" onClick={() => readStory(notice)}>بیشتر بخوانید</button>
        </div>
        <CarouselControls items={centerNotices} selected={noticeIndex} onSelect={setNoticeIndex} vertical label="اطلاعیه‌ها" />
      </section>

      <dialog ref={dialog} className="service-dialog news-dialog" aria-labelledby="news-dialog-title">
        <form method="dialog"><button type="submit" className="icon-button dialog-close" aria-label="بستن مطلب"><X size={20} /></button></form>
        {openedStory && (
          <>
            <h3 id="news-dialog-title">{openedStory.title}</h3>
            {openedStory.image && (
              <NewsPlaceholder className="dialog-news-image" />
            )}
            <p>{openedStory.description}</p>
          </>
        )}
      </dialog>
    </>
  );
}
