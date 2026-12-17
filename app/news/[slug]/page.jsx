import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getSite } from "../../../content/get-site";
import defaults from "../../../content/site.json";
import { matchesSlug, newsItems, newsSlug } from "../../../content/structure";
import { Breadcrumbs, SiteFrame } from "../../site-frame";
import { NewsArticle, NewsList } from "../../published-content";

export function generateStaticParams() {
  return newsItems(defaults).map((item) => ({ slug: newsSlug(item) }));
}

async function getArticle(params) {
  const { slug } = await params;
  const site = await getSite();
  const entries = newsItems(site);
  const article = entries.find((entry) => matchesSlug(newsSlug(entry), slug));
  if (!article) notFound();
  return { site, article, entries };
}

export async function generateMetadata({ params }) {
  const { site, article } = await getArticle(params);
  return { title: `${article.title} | ${site.identity.brand}`, description: article.description.slice(0, 320) };
}

export default async function SingleNews({ params }) {
  const { site, article, entries } = await getArticle(params);
  const related = entries.filter((entry) => entry.id !== article.id)
    .sort((a, b) => Number(b.label === article.label) - Number(a.label === article.label)).slice(0, 4);
  return (
    <SiteFrame site={site} current="/news">
      <main id="main" tabIndex={-1} className="inner-page">
        <Breadcrumbs title={article.title} links={[{ label: site.identity.archiveTitle || "آرشیو اخبار", href: "/news" }]} />
        <div className="reading-layout">
          <NewsArticle article={article} />
          <aside className="reading-aside">
            <h2>اخبار دیگر</h2>
            <NewsList entries={related} />
            <Link href="/news" className="archive-link"><ArrowRight size={16} aria-hidden="true" />بازگشت به آرشیو</Link>
          </aside>
        </div>
      </main>
    </SiteFrame>
  );
}
