import { assetPath } from "./asset-path";
import Image from "next/image";
import { ArrowUpLeft, Captions, ImageIcon, Quote, Video } from "lucide-react";
import { brand, organization, services, stories } from "./content";
import { Navigation, ServiceDetail, Spotlight } from "./interactions";
import { NewsAndNotices } from "./news";
import { ManagementResources } from "./management";
import { SiteFooter } from "./footer";

const quickAccess = [
  { icon: ImageIcon, label: "تولیدات چندرسانه‌ای", href: "#news" },
  { icon: Quote, label: "هم‌اندیشی‌ها", href: "#council" },
  { icon: Video, label: "همایش‌ها و نشست‌ها", href: "#leadership" },
  { icon: Captions, label: "آرشیو آموزش", href: "#training" },
];

function Brand() {
  return (
    <a className="brand" href="#home">
      <span className="brand-mark"><Image src={assetPath("/media/mark.png")} alt="" width={23} height={31} /></span>
      <span><strong>{brand}</strong><small>{organization}</small></span>
    </a>
  );
}

function SectionTitle({ id, children }) {
  return (
    <div className="section-heading">
      <h2 id={id}><span className="ornament" aria-hidden="true"><i /><i /><i /></span>{children}</h2>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">رفتن به محتوای اصلی</a>
      <header id="home">
        <div className="announcement">
          <div className="shell flex items-center justify-between gap-4">
            <Brand />
            <a className="announcement-news" href="#training"><strong>آخرین اخبار</strong><span>برگزاری دوره مدیران برتر در سطح بیست‌ویک گروه بنیاد</span></a>
            <a href="#contact" className="button header-contact">ارتباط با مرکز <ArrowUpLeft size={16} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="site-header">
          <div className="shell header-inner">
            <Navigation />
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="hero" aria-labelledby="services-title">
          <div className="hero-grid grid grid-cols-1 items-stretch md:grid-cols-[minmax(0,.94fr)_minmax(0,1.06fr)]">
            <div id="services" className="hero-services flex min-w-0 flex-col">
              <h1 id="services-title"><span className="ornament" aria-hidden="true"><i /><i /><i /></span>برترین و پر استفاده‌ترین خدمات‌ها</h1>
              <div className="service-scroll" role="region" aria-labelledby="services-title" tabIndex={0}>
                <ul className="service-list">
                  {services.map(({ icon: Icon, title, action, detail }) => (
                    <li key={title}>
                      <ServiceDetail title={title} action={action} detail={detail}><Icon size={22} strokeWidth={1.55} aria-hidden="true" /></ServiceDetail>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Spotlight slides={[stories[2], stories[0], stories[1]]} />
          </div>
          <nav aria-label="دسترسی سریع" className="quick-access grid grid-cols-2 md:grid-cols-4">
            {quickAccess.map(({ icon: Icon, label, href }) => (
              <a className="flex items-center gap-2" key={href} href={href}><Icon size={22} strokeWidth={1.6} aria-hidden="true" />{label}</a>
            ))}
          </nav>
        </section>

        <NewsAndNotices heading={<SectionTitle id="news-title">اخبار و رسانه</SectionTitle>} />
        <ManagementResources />

      </main>

      <SiteFooter />
    </>
  );
}
