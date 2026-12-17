// Stable IDs link pages to each other even when their titles or URLs change.
export const pageLimit = 50;
export const blockLimit = 20;
export const pageDepth = 5;
export const blockTypes = {
  text: "متن و تیتر",
  image: "تصویر",
  quote: "نقل قول",
  link: "دکمه پیوند",
  about: "معرفی مرکز",
  services: "خدمات مرکز",
  news: "تازه‌ترین اخبار",
};

export const media = {
  "growth-center.png": "مرکز رشد",
  "chamran-one.jpg": "طرح چمران",
  "foundation-advice.jpg": "نشست مستعدین",
  "misagh.jpg": "میثاق مستعدین",
  "omrani.jpg": "طرح عمرانی",
  "talent-gathering.png": "گردهمایی مستعدین",
  "talent-awards.png": "تقدیر از برگزیدگان",
  "council.webp": "نشست شورا",
  "workshop.webp": "کارگاه مدیریت",
  "auditorium.webp": "سالن همایش",
  "center-events.png": "رویدادهای مرکز",
  "center-books.jpg": "محصولات مرکز",
  "management-writing.jpg": "یادداشت مدیریت",
};

export function slugFromTitle(title) {
  return title.trim().toLowerCase().replace(/[^a-z0-9آ-غف-يپچژگکی۰-۹]+/gu, "-")
    .slice(0, 40).replace(/^-|-$/g, "");
}

export function newsSlug(story) {
  return story.slug?.trim() || story.id;
}

// A production request can provide an encoded segment, while static generation uses the raw slug.
export function matchesSlug(slug, segment) {
  return slug === segment || encodeURIComponent(slug) === segment;
}

export function newsPath(story) {
  return `/news/${newsSlug(story)}`;
}

export function newsItems(site) {
  return [...site.stories, ...site.photoReports]
    .sort((a, b) => (b.date?.iso || "").localeCompare(a.date?.iso || ""));
}

export function storyPhoto(story) {
  if (story.cover && Object.hasOwn(media, story.cover)) {
    return { image: `/media/${story.cover}`, alt: story.coverAlt || media[story.cover] };
  }
  return { ...story, alt: story.coverAlt || story.alt };
}

export function pageBranch(pages, page) {
  const branch = [];
  while (page && !branch.includes(page)) {
    branch.unshift(page);
    page = pages.find((candidate) => candidate.id === page.parent);
  }
  return branch;
}

export function pageSegments(pages, page) {
  return pageBranch(pages, page).map((item) => item.slug.trim() || slugFromTitle(item.title));
}

export function pagePath(pages, page) {
  return "/pages/" + pageSegments(pages, page).join("/");
}

export function menuSlots(navigation) {
  return navigation.filter(({ hash }) => !["#home", "#news", "#statistics"].includes(hash));
}

export function linkOptions(site) {
  const options = [
    { id: "home", title: "صفحه اصلی", href: "/" },
    { id: "news", title: "آرشیو اخبار", href: "/news" },
    { id: "statistics", title: site.identity.statisticsTitle, href: "/statistics" },
    { id: "services", title: "میز خدمت", href: "/#services" },
    { id: "contact", title: "اطلاعات تماس", href: "/#contact-details" },
  ];
  for (const page of site.pages) {
    options.push({ id: page.id, title: page.title, href: pagePath(site.pages, page) });
  }
  for (const story of newsItems(site)) {
    options.push({ id: story.id, title: story.title, href: newsPath(story) });
  }
  return options;
}
