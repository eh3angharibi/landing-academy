import slides from "../content/slides.json";
import { Captions, ImageIcon, Quote, Video } from "lucide-react";
import { getSite } from "../content/get-site";
import { serviceIcons } from "./content";
import { ServiceDetail, Spotlight } from "./interactions";
import { NewsAndNotices } from "./news";
import { ManagementResources } from "./management";
import { SiteFrame } from "./site-frame";

const quickIcons = [ImageIcon, Quote, Video, Captions];

function SectionTitle({ id, children }) {
  return (
    <div className="section-heading">
      <h2 id={id}><span className="ornament" aria-hidden="true"><i /><i /><i /></span>{children}</h2>
    </div>
  );
}

export async function generateMetadata() {
  const { identity } = await getSite();
  return { title: identity.brand, description: identity.metaDescription };
}

export default async function Home() {
  const site = await getSite();
  const { identity, quickLinks, services, notices, note, collections, managementServices, footer } = site;
  const stories = site.stories.map(({ body, ...summary }) => summary);
  const photoReports = site.photoReports.slice(0, 3).map(({ body, ...summary }) => summary);

  return (
    <SiteFrame site={site} current="/">
      <main id="main" tabIndex={-1}>
        <section className="hero" aria-labelledby="services-title">
          <div className="hero-grid grid grid-cols-1 items-stretch md:grid-cols-[minmax(0,.94fr)_minmax(0,1.06fr)]">
            <div id="services" className="hero-services flex min-w-0 flex-col">
              <h1 id="services-title"><span className="ornament" aria-hidden="true"><i /><i /><i /></span>{identity.servicesTitle}</h1>
              <div className="service-scroll" role="region" aria-labelledby="services-title" tabIndex={0}>
                <ul className="service-list">
                  {services.map(({ id, icon, title, action, detail }) => {
                    const Icon = serviceIcons[icon];
                    return (
                      <li key={id}>
                        <ServiceDetail id={id} title={title} action={action || undefined} detail={detail}><Icon size={22} strokeWidth={1.55} aria-hidden="true" /></ServiceDetail>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
            <Spotlight slides={slides} />
          </div>
          <nav aria-label="دسترسی سریع" className="quick-access grid grid-cols-2 md:grid-cols-4">
            {quickLinks.map(({ label, href }, index) => {
              const Icon = quickIcons[index];
              return <a className="flex items-center gap-2" key={href} href={href}><Icon size="1.85em" strokeWidth={1.7} aria-hidden="true" />{label}</a>;
            })}
          </nav>
        </section>

        <NewsAndNotices stories={stories} photoReports={photoReports} centerNotices={notices} heading={<SectionTitle id="news-title">{identity.newsTitle}</SectionTitle>} />
        <ManagementResources editorial={[note, stories[0], stories[1]]} collections={collections} services={managementServices} email={footer.email} />
      </main>
    </SiteFrame>
  );
}
