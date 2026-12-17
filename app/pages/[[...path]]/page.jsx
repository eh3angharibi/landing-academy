import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronLeft } from "lucide-react";
import { getSite } from "../../../content/get-site";
import defaults from "../../../content/site.json";
import { matchesSlug, pageBranch, pagePath, pageSegments } from "../../../content/structure";
import { Breadcrumbs, SiteFrame } from "../../site-frame";
import { PageArticle } from "../../published-content";

export function generateStaticParams() {
  const pages = defaults.pages ?? [];
  return [{ path: [] }, ...pages.map((page) => ({ path: pageSegments(pages, page) }))];
}

async function getPage(params) {
  const { path = [] } = await params;
  const site = await getSite();
  const pages = site.pages ?? [];
  let page;
  for (const slug of path) {
    const parent = page?.id ?? "";
    page = pages.find((entry) => entry.parent === parent && matchesSlug(entry.slug, slug));
    if (!page) notFound();
  }
  return { site, pages, page };
}

export async function generateMetadata({ params }) {
  const { site, page } = await getPage(params);
  return {
    title: `${page?.title ?? "نقشه سایت"} | ${site.identity.brand}`,
    description: page?.summary || site.identity.metaDescription,
  };
}

function PageTree({ pages, parent = "", current }) {
  const children = pages.filter((page) => page.parent === parent);
  if (!children.length) return null;
  return (
    <ul>
      {children.map((page) => (
        <li key={page.id}>
          <Link href={pagePath(pages, page)} aria-current={current === page.id ? "page" : undefined}>
            <ChevronLeft size={16} aria-hidden="true" />{page.title}
          </Link>
          <PageTree pages={pages} parent={page.id} current={current} />
        </li>
      ))}
    </ul>
  );
}

function SiteMap({ site, pages }) {
  return (
    <>
      <Breadcrumbs links={[]} title="نقشه سایت" />
      <h1>نقشه سایت</h1>
      <div className="site-directory">
        <section className="page-tree">
          <h2>صفحه‌های سایت</h2>
          <Link href="/">صفحه اصلی</Link>
          <PageTree pages={pages} />
          <Link href="/news">آرشیو اخبار</Link>
          <Link href="/statistics">{site.identity.statisticsTitle}</Link>
        </section>
        <section className="page-tree">
          <h2>بخش‌های صفحه اصلی</h2>
          {site.navigation.filter(({ hash }) => !["#home", "#statistics"].includes(hash)).map(({ hash, label }) => (
            <Link href={"/" + hash} key={hash}>{label}</Link>
          ))}
          <Link href="/#contact-details">اطلاعات تماس</Link>
        </section>
      </div>
    </>
  );
}

export default async function CustomPage({ params }) {
  const { site, pages, page } = await getPage(params);
  const branch = pageBranch(pages, page);
  const ancestors = branch.slice(0, -1).map((item) => ({ label: item.title, href: pagePath(pages, item) }));
  const current = page ? pagePath(pages, page) : "/pages";
  return (
    <SiteFrame site={site} current={current}>
      <main id="main" tabIndex={-1} className="inner-page">
        {page ? (
          <>
            <Breadcrumbs title={page.title} links={[{ label: "نقشه سایت", href: "/pages" }, ...ancestors]} />
            <div className="reading-layout">
              <PageArticle site={site} page={page} />
              <aside className="reading-aside">
                <h2>صفحه‌های سایت</h2>
                <nav className="page-tree" aria-label="صفحه‌ها و زیرصفحه‌ها">
                  <PageTree pages={pages} current={page.id} />
                </nav>
                <Link href="/pages" className="archive-link">نقشه سایت <ArrowLeft size={16} aria-hidden="true" /></Link>
              </aside>
            </div>
          </>
        ) : <SiteMap site={site} pages={pages} />}
      </main>
    </SiteFrame>
  );
}
