import defaults from "./site.json";
import { blockLimit, blockTypes, linkOptions, media, menuSlots, newsSlug, pageBranch, pageDepth, pageLimit, slugFromTitle } from "./structure";

const text = (label, limit = 120, type = "text") => ({ label, limit, type });
const optional = (field) => ({ ...field, optional: true });
const title = text("عنوان");
const label = text("برچسب", 80);
const action = optional(text("متن دکمه", 80));
const description = text("متن", 2500, "textarea");
const storyFields = {
  title, label, description,
  "date.label": optional(text("تاریخ نمایشی", 60)),
  "date.iso": optional(text("تاریخ میلادی", 10, "date")),
};
const slug = optional(text("نامک نشانی", 40));
const newsFields = {
  ...storyFields,
  description: { ...description, label: "خلاصه خبر" },
  body: optional(text("متن کامل خبر", 16000, "textarea")),
  slug,
  cover: { label: "تصویر شاخص", choices: { "": "تصویر پیش‌فرض", ...media } },
  coverAlt: optional(text("توضیح تصویر", 250)),
};

const pageFields = {
  title, slug,
  parent: optional(text("صفحه مادر", 48)),
  menu: optional(text("جایگاه در منو", 48)),
  summary: optional(text("معرفی کوتاه صفحه", 320, "textarea")),
};

export const sections = {
  identity: {
    label: "معرفی و سربرگ",
    fields: {
      brand: text("نام مرکز"), organization: text("نام سازمان"),
      announcement: text("تیتر آخرین خبر", 200), portalLabel: text("دکمه ورود به سامانه"),
      servicesTitle: text("عنوان میز خدمت"), newsTitle: text("عنوان اخبار و رسانه"),
      archiveTitle: optional(text("عنوان صفحه آرشیو اخبار")),
      archiveIntro: optional(text("معرفی صفحه آرشیو اخبار", 320, "textarea")),
      statisticsTitle: text("عنوان آمار و داده‌ها"), metaDescription: text("توضیحات سایت برای موتورهای جست‌وجو", 320, "textarea"),
    },
  },
  pages: { label: "صفحه‌ساز و نقشه سایت", list: true, fields: pageFields },
  stories: { label: "اخبار و رویدادهای شاخص", list: true, fields: newsFields },
  photoReports: { label: "اخبار و گزارش‌ها", list: true, prefix: "report", fields: newsFields },
  navigation: { label: "منوی اصلی", list: true, fields: { label } },
  quickLinks: { label: "دسترسی سریع", list: true, fields: { label } },
  services: {
    label: "میز خدمت", list: true, prefix: "service", min: 1,
    fields: {
      title, detail: { ...description, label: "راهنمای خدمت" }, action,
      icon: { label: "نماد", choices: { FilePenLine: "فرم", CalendarDays: "تقویم", UsersRound: "افراد", BadgeCheck: "گواهی" } },
    },
  },
  notices: { label: "اطلاعیه‌ها", list: true, prefix: "notice", fields: { title, description } },
  note: { label: "یادداشت مدیریت", fields: storyFields },
  collections: { label: "مجموعه‌های مرکز", list: true, fields: { title, description, action } },
  managementServices: { label: "خدمات مدیریت", list: true, fields: { title, description, action: text("متن دکمه") } },
  footer: {
    label: "درباره ما و تماس",
    fields: {
      about: { ...description, label: "درباره مرکز" }, address: text("نشانی", 240), hours: text("ساعت کاری", 60),
      phone: text("تلفن اصلی", 17, "tel"), secondaryPhone: optional(text("تلفن دوم", 17, "tel")),
      supportPhone: optional(text("شماره پاسخگویی", 17, "tel")), email: text("ایمیل مرکز", 160, "email"),
    },
  },
};

export const maxItems = 30;

export function getField(item, path) {
  const [name, child] = path.split(".");
  return (child ? item[name]?.[child] : item[name]) ?? "";
}

export function setField(item, path, value) {
  const [name, child] = path.split(".");
  return { ...item, [name]: child ? { ...item[name], [child]: value } : value };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validField(value, field) {
  if (field.choices) return Object.hasOwn(field.choices, value);
  if (value.length > field.limit || !value.isWellFormed() || /[\u0000-\u0008\u000B-\u001F\u007F]/u.test(value)) return false;
  if (!value) return Boolean(field.optional);
  if (field.type === "tel") return /^\+?[0-9]{3,16}$/.test(value);
  if (field.type === "email") return /^[a-z0-9][a-z0-9._+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(value);
  if (field.type === "date") {
    const timestamp = Date.parse(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(timestamp)
      && new Date(timestamp).toISOString().slice(0, 10) === value;
  }
  return true;
}

function validateItem(input, base, fields) {
  if (!isRecord(input) || ("date" in input && !isRecord(input.date))) return { error: "محتوای فرم معتبر نیست." };
  let item = { ...base };
  for (const [path, field] of Object.entries(fields)) {
    const value = getField(input, path);
    if (typeof value !== "string" || !validField(value.trim(), field)) {
      return { error: `مقدار «${field.label}» معتبر نیست.`, path };
    }
    item = setField(item, path, value.trim());
  }
  if (Boolean(item.date?.label) !== Boolean(item.date?.iso)) {
    return { error: "هر دو فیلد تاریخ را پر کنید یا هر دو را خالی بگذارید.", path: "date.label" };
  }
  return { item };
}

const invalidSlug = "نامک باید شامل حروف فارسی یا انگلیسی کوچک، عدد و خط تیره باشد.";
function validSlug(value) {
  return value && value === slugFromTitle(value) && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(value);
}

export const blockFields = {
  text: { heading: optional(text("تیتر بخش")), text: text("متن بخش", 12000, "textarea") },
  image: { image: { label: "تصویر", choices: media }, alt: text("توضیح تصویر", 250), caption: optional(text("زیرنویس", 250)) },
  quote: { text: text("نقل قول", 1200, "textarea"), source: optional(text("گوینده")) },
  link: { label: text("عنوان دکمه"), target: text("مقصد پیوند", 48) },
  about: {}, services: {}, news: {},
};

function validatePages(entries, site) {
  if (!Array.isArray(entries) || entries.length > pageLimit) return { error: "تعداد صفحه‌ها معتبر نیست." };
  const pages = [];
  const ids = new Set();
  const slots = new Set(menuSlots(site.navigation).map(({ hash }) => hash));
  for (const [index, input] of entries.entries()) {
    const { item, error, path } = validateItem(input, {}, pageFields);
    if (error) return { error, index, path };
    const id = input.id;
    if (typeof id !== "string" || !/^page-(about|[0-9a-f]{32})$/.test(id) || ids.has(id)) {
      return { error: "شناسه صفحه معتبر نیست.", index };
    }
    ids.add(id);
    item.slug ||= slugFromTitle(item.title);
    if (!validSlug(item.slug)) return { error: invalidSlug, index, path: "slug" };
    if (pages.some((page) => page.parent === item.parent && page.slug === item.slug)) {
      return { error: "در این شاخه، صفحه‌ای با این نشانی وجود دارد.", index, path: "slug" };
    }
    if (item.menu && item.menu !== "append" && !slots.delete(item.menu)) {
      return { error: "این جایگاه منو در دسترس نیست.", index, path: "menu" };
    }
    if (!Array.isArray(input.blocks) || !input.blocks.length || input.blocks.length > blockLimit) {
      return { error: "هر صفحه باید بین ۱ تا ۲۰ بخش داشته باشد.", index };
    }
    const blocks = [];
    for (const [position, block] of input.blocks.entries()) {
      if (typeof block?.type !== "string" || !Object.hasOwn(blockTypes, block.type)) {
        return { error: "نوع بخش صفحه معتبر نیست.", index };
      }
      const result = validateItem(block, { type: block.type }, blockFields[block.type]);
      if (result.error) return { error: result.error, index, path: `blocks.${position}.${result.path}` };
      blocks.push(result.item);
    }
    pages.push({ id, ...item, blocks });
  }
  const destinations = new Set(linkOptions({ ...site, pages }).map(({ id }) => id));
  for (const [index, page] of pages.entries()) {
    const branch = pageBranch(pages, page);
    if (branch[0].parent || branch.length > pageDepth) {
      return { error: "صفحه مادر را بررسی کنید. حداکثر عمق نقشه ۵ سطح است.", index, path: "parent" };
    }
    const broken = page.blocks.findIndex((block) =>
      block.type === "link" && (block.target === page.id || !destinations.has(block.target)));
    if (broken !== -1) {
      return { error: "مقصد پیوند را دوباره انتخاب کنید.", index, path: `blocks.${broken}.target` };
    }
  }
  return { pages };
}

export function validateContent(input) {
  if (!isRecord(input)) return { error: "محتوای فرم معتبر نیست." };
  const content = {};
  const newsSlugs = new Set();
  for (const [key, section] of Object.entries(sections)) {
    if (key === "pages") continue;
    const value = input[key];
    const base = defaults[key];
    const entries = section.list ? value : [value];
    const minimum = section.prefix ? (section.min ?? 0) : section.list ? base.length : 1;
    const maximum = section.prefix ? maxItems : minimum;
    if (!Array.isArray(entries) || entries.length < minimum || entries.length > maximum) {
      return { error: `تعداد موارد «${section.label}» معتبر نیست.`, section: key };
    }
    const result = [];
    const ids = new Set();
    for (const [index, entry] of entries.entries()) {
      let original = section.list ? base[index] : base;
      if (section.prefix) {
        const id = entry?.id;
        original = base.find((item) => item.id === id);
        const newId = new RegExp(`^${section.prefix}-[a-f0-9]{32}$`);
        if (typeof id !== "string" || ids.has(id) || (!original && !newId.test(id))) {
          return { error: "شناسهٔ مورد معتبر نیست.", section: key, index };
        }
        ids.add(id);
        original ??= { id };
      }
      const { item, error, path } = validateItem(entry, original, section.fields);
      if (error) return { error, section: key, index, path };
      if (section.fields === newsFields) {
        if (item.slug && !validSlug(item.slug)) return { error: invalidSlug, section: key, index, path: "slug" };
        const address = newsSlug(item);
        if (newsSlugs.has(address)) return { error: "این نشانی برای خبر دیگری استفاده شده است.", section: key, index, path: "slug" };
        newsSlugs.add(address);
      }
      result.push(item);
    }
    content[key] = section.list ? result : result[0];
  }
  const result = validatePages(input.pages === undefined ? defaults.pages ?? [] : input.pages, content);
  if (result.error) return { ...result, section: "pages" };
  return { content: { ...content, pages: result.pages } };
}
