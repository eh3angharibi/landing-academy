import Link from "next/link";
import { ArrowLeft, Quote } from "lucide-react";
import { linkOptions, newsItems, newsPath, storyPhoto } from "../content/structure";
import { ContentPhoto } from "./content-photo";

function Figure({ item, caption, eager }) {
  return (
    <figure>
      <div className="content-photo"><ContentPhoto item={item} eager={eager} sizes="(max-width: 900px) 100vw, 820px" /></div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function NewsList({ entries }) {
  return (
    <ul className="news-links">
      {entries.map((entry) => {
        const photo = storyPhoto(entry);
        return (
          <li key={entry.id}>
            <Link href={newsPath(entry)}>
              {photo.image && <span className="content-photo"><ContentPhoto item={photo} sizes="96px" /></span>}
              <span><small>{entry.date?.label || entry.label}</small>{entry.title}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function NewsArticle({ article }) {
  const photo = storyPhoto(article);
  return (
    <article className="reading-content">
      <div className="article-meta">
        <span>{article.label}</span>
        {article.date?.label && <time dateTime={article.date.iso}>{article.date.label}</time>}
      </div>
      <h1>{article.title}</h1>
      <p className="reading-lead">{article.description}</p>
      {photo.image && <Figure item={photo} eager />}
      {article.body && <p>{article.body}</p>}
      {article.extraPhotos?.map((extra) => (
        <section key={extra.image}>
          {extra.title && <h2>{extra.title}</h2>}
          <Figure item={extra} />
          {extra.description && <p>{extra.description}</p>}
        </section>
      ))}
    </article>
  );
}

function PageBlock({ block, site }) {
  switch (block.type) {
    case "text":
      return <section>{block.heading && <h2>{block.heading}</h2>}<p>{block.text}</p></section>;
    case "image":
      return block.image && <Figure item={{ image: `/media/${block.image}`, alt: block.alt }} caption={block.caption} />;
    case "quote":
      return (
        <blockquote>
          <Quote size={24} aria-hidden="true" />
          <p>{block.text}</p>
          {block.source && <cite>{block.source}</cite>}
        </blockquote>
      );
    case "link": {
      const target = linkOptions(site).find(({ id }) => id === block.target);
      return target && <Link className="button button-primary" href={target.href}>{block.label}<ArrowLeft size={17} /></Link>;
    }
    case "about":
      return <p>{site.footer.about}</p>;
    case "services":
      return (
        <section>
          <h2>{site.identity.servicesTitle}</h2>
          {site.services.map((service) => (
            <details key={service.id}><summary>{service.title}</summary><p>{service.detail}</p></details>
          ))}
          <Link className="archive-link" href="/#services">میز خدمت <ArrowLeft size={16} /></Link>
        </section>
      );
    case "news":
      return (
        <section>
          <h2>{site.identity.newsTitle}</h2>
          <NewsList entries={newsItems(site).slice(0, 3)} />
          <Link className="archive-link" href="/news">آرشیو اخبار <ArrowLeft size={16} /></Link>
        </section>
      );
  }
}

export function PageArticle({ page, site }) {
  return (
    <article className="reading-content">
      <h1>{page.title}</h1>
      {page.summary && <p className="reading-lead">{page.summary}</p>}
      {page.blocks.map((block, index) => <PageBlock key={index} block={block} site={site} />)}
    </article>
  );
}
