"use client";

import { ContentPhoto } from "./content-photo";
import { assetPath } from "./asset-path";
import Image from "next/image";
import Link from "next/link";
import { newsPath, storyPhoto } from "../content/structure";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CalendarDays, FilePenLine, X } from "lucide-react";

function CarouselControls({ items, selected, onSelect, vertical = false, label }) {
  const Previous = vertical ? ArrowUp : ArrowRight;
  const Next = vertical ? ArrowDown : ArrowLeft;
  const step = (direction) => onSelect((selected + direction + items.length) % items.length);

  return (
    <div className={`slide-controls news-controls${vertical ? " notice-controls" : ""}`} role="group" aria-label={label}>
      <button type="button" className="icon-button" aria-label="مورد قبلی" onClick={() => step(-1)}><Previous size={14} /></button>
      {vertical && items.length > 3 ? (
        <span aria-live="polite" dir="ltr">{(selected + 1).toLocaleString("fa-IR")}/{items.length.toLocaleString("fa-IR")}</span>
      ) : items.map(({ id, title }, index) => (
        <button type="button" key={id} className="slide-dot" aria-label={title} aria-pressed={index === selected} onClick={() => onSelect(index)} />
      ))}
      <button type="button" className="icon-button" aria-label="مورد بعدی" onClick={() => step(1)}><Next size={14} /></button>
    </div>
  );
}

function FeaturedPhotos({ photos, index, setIndex }) {
  const track = useRef(null);

  function select(position) {
    const el = track.current;
    el.scrollTo({ left: -position * el.clientWidth });
  }

  useEffect(() => {
    const el = track.current;
    function wheel(event) {
      if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const next = index + Math.sign(event.deltaY);
      if (next < 0 || next >= el.children.length) return;
      event.preventDefault();
      select(next);
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [index]);

  return (
    <div className="featured-image content-photo">
      <div className="featured-track" dir="rtl" ref={track}
        onScroll={({ currentTarget: el }) => setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth))}>
        {photos.map((photo, position) => (
          <div className="content-photo" key={position}>
            <ContentPhoto item={photo} sizes="(max-width: 767px) 100vw, (max-width: 1440px) 50vw, 700px" />
          </div>
        ))}
      </div>
      {photos.length > 1 && <CarouselControls items={photos.map((photo, id) => ({ id, title: photo.alt }))} selected={index} onSelect={select} label="تصاویر خبر" />}
    </div>
  );
}

function OlderStory({ story }) {
  const photo = storyPhoto(story);
  return (
    <article id={story.id} className="older-story">
      {photo.image && (
        <Link href={newsPath(story)} className="older-image content-photo" aria-label={story.title} tabIndex={-1}>
          <ContentPhoto item={photo} sizes="175px" />
        </Link>
      )}
      <div className="older-copy">
        <p><FilePenLine size={14} aria-hidden="true" />{story.description}</p>
        <h3><Link href={newsPath(story)}>{story.title}</Link></h3>
        <div className="older-meta">
          <span><CalendarDays size={13} aria-hidden="true" />{story.date?.label || story.label}</span>
          <Link href={newsPath(story)}>ادامه مطلب<span className="sr-only"> {story.title}</span></Link>
        </div>
      </div>
    </article>
  );
}

export function NewsAndNotices({ heading, stories: featuredStories, photoReports, centerNotices }) {
  const [leadership, council, training] = featuredStories;
  const olderStories = [council, ...photoReports, training];
  const [noticeIndex, setNoticeIndex] = useState(0);
  const [openedStory, setOpenedStory] = useState(null);
  const dialog = useRef(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = [{ ...leadership, ...storyPhoto(leadership) }, ...(leadership.extraPhotos ?? [])];
  const featured = photos[photoIndex] ?? leadership;
  const notice = centerNotices[noticeIndex];

  function readStory(story) {
    setOpenedStory(story);
    dialog.current.showModal();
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
          <div className="news-heading">
            {heading}
            <Link className="archive-link" href="/news">آرشیو اخبار <ArrowLeft size={16} aria-hidden="true" /></Link>
          </div>
          <div className="news-grid grid gap-6 md:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)]">
            <div className="featured-news">
              <article id="leadership" className="featured-story">
                <FeaturedPhotos photos={photos} index={photoIndex} setIndex={setPhotoIndex} />
                <div className="featured-copy" aria-live="polite">
                  <div className="featured-title">
                    <FilePenLine size={18} aria-hidden="true" />
                    <h3><Link href={newsPath(leadership)}>{featured.title}</Link></h3>
                    {featured.date?.label && <time dateTime={featured.date.iso}>{featured.date.label}</time>}
                  </div>
                  <p>{featured.description}</p>
                </div>
              </article>
            </div>
            <div className="older-news">
              <div className="news-list" role="region" aria-label="خبرهای قبلی" tabIndex={0} onScroll={updateScroll}>
                {olderStories.map((story) => <OlderStory key={story.id} story={story} />)}
                <Link href="/news" className="more-news">نمایش بیشتر <ArrowLeft size={16} aria-hidden="true" /></Link>
              </div>
              <span className="news-scroll-track" aria-hidden="true"><i /></span>
            </div>
          </div>
        </div>
      </section>

      {notice && <section className="center-notice" aria-label="اطلاع‌رسانی‌های مرکز">
        <Image className="notice-mark" src={assetPath("/media/mark.png")} alt="بنیاد مستضعفان انقلاب اسلامی" width={43} height={59} />
        <div className="notice-content" aria-live="polite">
          <h2>اطلاع‌رسانی: {notice.title}</h2>
          <p>{notice.description}</p>
          <button type="button" className="notice-more" onClick={() => readStory(notice)}>بیشتر بخوانید</button>
        </div>
        {centerNotices.length > 1 && (
          <CarouselControls items={centerNotices} selected={noticeIndex} onSelect={setNoticeIndex} vertical label="اطلاعیه‌ها" />
        )}
      </section>}

      <dialog ref={dialog} className="service-dialog news-dialog" aria-labelledby="news-dialog-title">
        <form method="dialog"><button type="submit" className="icon-button dialog-close" aria-label="بستن مطلب"><X size={20} /></button></form>
        {openedStory && (
          <>
            <h3 id="news-dialog-title">{openedStory.title}</h3>
            {openedStory.image && (
              <div className="dialog-news-image content-photo">
                <ContentPhoto item={openedStory} sizes="(max-width: 600px) 90vw, 540px" />
              </div>
            )}
            <p>{openedStory.description}</p>
          </>
        )}
      </dialog>
    </>
  );
}
