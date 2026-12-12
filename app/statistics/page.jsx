import Link from "next/link";
import { getSite } from "../../content/get-site";

const formatCount = new Intl.NumberFormat("fa-IR");

export async function generateMetadata() {
  const { identity } = await getSite();
  return { title: identity.statisticsTitle };
}

export default async function Statistics() {
  const { identity, services, stories, photoReports } = await getSite();
  const statistics = [
    { label: "خدمت در میز خدمت", count: services.length },
    { label: "خبر و گزارش در آرشیو", count: stories.length + photoReports.length },
  ];

  return (
    <main className="section site-statistics" aria-labelledby="statistics-title">
      <Link href="/" className="button button-primary mb-5">بازگشت به صفحه اصلی</Link>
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
  );
}
