import Image from "next/image";
import Link from "next/link";
import { ArrowUpLeft, ChevronLeft } from "lucide-react";
import { pagePath } from "../content/structure";
import { assetPath } from "./asset-path";
import { portalUrl } from "./content";
import { LatestNews, Navigation } from "./interactions";
import { SiteFooter } from "./footer";

export function Breadcrumbs({ links, title }) {
  return (
    <nav className="breadcrumbs" aria-label="مسیر صفحه">
      <Link href="/">صفحه اصلی</Link>
      {links.map(({ label, href }) => (
        <span key={href}><ChevronLeft size={14} aria-hidden="true" /><Link href={href}>{label}</Link></span>
      ))}
      <span aria-current="page"><ChevronLeft size={14} aria-hidden="true" />{title}</span>
    </nav>
  );
}

export function SiteFrame({ site, current, children }) {
  const { identity, footer, navigation, pages = [] } = site;
  const home = current === "/";
  const fixed = { "#home": home ? "#home" : "/", "#news": "/news", "#statistics": "/statistics" };
  const links = navigation.map(({ label, hash }) => {
    const target = pages.find((page) => page.menu === hash);
    const href = target ? pagePath(pages, target) : fixed[hash] ?? (home ? hash : "/" + hash);
    return { label, href };
  });
  for (const page of pages.filter((item) => item.menu === "append")) {
    links.push({ label: page.title, href: pagePath(pages, page) });
  }

  return (
    <>
      <a className="skip-link" href="#main">رفتن به محتوای اصلی</a>
      <header id="home">
        <div className="announcement">
          <div className="shell">
            <Link className="brand" href={home ? "#home" : "/"}>
              <Image className="brand-mark" src={assetPath("/media/logo.svg")} alt="" width={36} height={36} />
              <span><strong>{identity.brand}</strong><small>{identity.organization}</small></span>
            </Link>
            <LatestNews href={home ? "#training" : assetPath("/#training")} text={identity.announcement} />
            <a href={portalUrl} className="button header-portal">{identity.portalLabel} <ArrowUpLeft size={16} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="site-header">
          <div className="shell header-inner">
            <Navigation navigation={links} current={home ? "#home" : current} />
          </div>
        </div>
      </header>
      {children}
      <SiteFooter brand={identity.brand} contact={footer} home={home} />
    </>
  );
}
