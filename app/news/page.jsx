import { getSite } from "../../content/get-site";
import { newsItems, newsPath, storyPhoto } from "../../content/structure";
import { Breadcrumbs, SiteFrame } from "../site-frame";
import { Archive } from "./archive";

export async function generateMetadata() {
  const { identity } = await getSite();
  const title = identity.archiveTitle || "آرشیو اخبار";
  return { title: `${title} | ${identity.brand}`, description: identity.archiveIntro || `اخبار، رویدادها و گزارش‌های ${identity.brand}` };
}

export default async function NewsArchive() {
  const site = await getSite();
  const title = site.identity.archiveTitle || "آرشیو اخبار";
  const entries = newsItems(site).map((story) => {
    const { image, alt, objectPosition } = storyPhoto(story);
    return {
      title: story.title, description: story.description, date: story.date,
      label: story.label, href: newsPath(story), image, alt, objectPosition,
    };
  });
  return (
    <SiteFrame site={site} current="/news">
      <main id="main" className="inner-page" tabIndex={-1}>
        <Breadcrumbs links={[]} title={title} />
        <Archive entries={entries} title={title} intro={site.identity.archiveIntro} />
      </main>
    </SiteFrame>
  );
}
