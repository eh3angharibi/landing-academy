import defaults from "./site.json";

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

export const sections = {
  identity: {
    label: "معرفی و سربرگ",
    fields: {
      brand: text("نام مرکز"), organization: text("نام سازمان"),
      announcement: text("تیتر آخرین خبر", 200), portalLabel: text("دکمه ورود به سامانه"),
      servicesTitle: text("عنوان میز خدمت"), newsTitle: text("عنوان اخبار و رسانه"),
      statisticsTitle: text("عنوان آمار و داده‌ها"), metaDescription: text("توضیحات سایت برای موتورهای جست‌وجو", 320, "textarea"),
    },
  },
  navigation: { label: "منوی اصلی", list: true, fields: { label } },
  quickLinks: { label: "دسترسی سریع", list: true, fields: { label } },
  services: {
    label: "میز خدمت", list: true, prefix: "service", min: 1,
    fields: {
      title, detail: { ...description, label: "راهنمای خدمت" }, action,
      icon: { label: "نماد", choices: { FilePenLine: "فرم", CalendarDays: "تقویم", UsersRound: "افراد", BadgeCheck: "گواهی" } },
    },
  },
  stories: { label: "اخبار و رویدادهای شاخص", list: true, fields: storyFields },
  photoReports: { label: "گزارش‌ها و آرشیو", list: true, prefix: "report", fields: storyFields },
  notices: { label: "اطلاعیه‌ها", list: true, prefix: "notice", fields: { title, description } },
  note: { label: "یادداشت مدیریت", fields: storyFields },
  collections: { label: "مجموعه‌های مرکز", list: true, fields: { title, description, action } },
  managementServices: { label: "خدمات مدیریت", list: true, fields: { title, description, action: text("متن دکمه") } },
  footer: {
    label: "درباره ما و تماس",
    fields: {
      about: { ...description, label: "درباره مرکز" }, address: text("نشانی", 240), hours: text("ساعت کاری", 60),
      phone: text("تلفن اصلی", 17, "tel"), secondaryPhone: text("تلفن دوم", 17, "tel"),
      supportPhone: text("شماره پاسخگویی", 17, "tel"), email: text("ایمیل مرکز", 160, "email"),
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
  if (value.length > field.limit || /[\u0000-\u0008\u000B-\u001F\u007F]/u.test(value)) return false;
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

export function validateContent(input) {
  if (!isRecord(input)) return { error: "محتوای فرم معتبر نیست." };
  const content = {};
  for (const [key, section] of Object.entries(sections)) {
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
      result.push(item);
    }
    content[key] = section.list ? result : result[0];
  }
  return { content };
}
