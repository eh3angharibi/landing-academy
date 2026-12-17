import { Breadcrumbs, SiteFrame } from "../site-frame";
import { getSite } from "../../content/get-site";

const formatCount = new Intl.NumberFormat("fa-IR");

export async function generateMetadata() {
  const { identity } = await getSite();
  return { title: identity.statisticsTitle, description: identity.metaDescription };
}

export default async function Statistics() {
  const site = await getSite();
  const { identity, services, stories, photoReports } = site;
  const statistics = [
    { label: "خدمت در میز خدمت", count: services.length },
    { label: "خبر و گزارش در آرشیو", count: stories.length + photoReports.length },
  ];

  return (
    <SiteFrame site={site} current="/statistics">
      <main id="main" tabIndex={-1} className="section site-statistics" aria-labelledby="statistics-title">
        <Breadcrumbs links={[]} title={identity.statisticsTitle} />
        <div className="section-heading">
          <h1 id="statistics-title"><span className="ornament" aria-hidden="true"><i /><i /><i /></span>{identity.statisticsTitle}</h1>
        </div>
        <dl>
          {statistics.map(({ label, count }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{formatCount.format(count)}</dd>
            </div>
          ))}
        </dl>
      </main>
    </SiteFrame>
  );
}
