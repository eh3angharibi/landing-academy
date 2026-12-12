import { BadgeCheck, CalendarDays, FilePenLine, UsersRound } from "lucide-react";

export const brand = "مرکز رشد و توسعه مدیریت";
export const organization = "بنیاد مستضعفان انقلاب اسلامی";
export const email = "Info@Centrosht.ir";

export const navigation = [
  { label: "صفحه اصلی", hash: "#home" },
  { label: "معرفی مرکز", hash: "#footer-about" },
  { label: "خدمات مرکز", hash: "#services" },
  { label: "اخبار و رسانه", hash: "#news" },
];

export const services = [
  {
    icon: FilePenLine,
    title: "ساخت مسیر رشد",
    action: "ورود به سامانه",
    detail: "برای آشنایی با فرایند ساخت مسیر رشد، نقش فعلی و حوزه‌ای را که می‌خواهید در آن پیشرفت کنید، در پیام خود ذکر کنید.",
  },
  {
    icon: CalendarDays,
    title: "تقویم رویدادها",
    action: "ورود به سامانه",
    detail: "برای دریافت زمان‌بندی و شرایط حضور در دوره‌ها و رویدادها، عنوان برنامه یا حوزهٔ مورد علاقهٔ خود را برای مرکز بنویسید.",
  },
  {
    icon: UsersRound,
    title: "مشاوره تخصصی دریافت خدمات",
    detail: "موضوع مشاوره و نیاز آموزشی یا سازمانی خود را به‌اختصار توضیح دهید تا مرکز بتواند شما را دربارهٔ خدمات مرتبط راهنمایی کند.",
  },
  {
    icon: BadgeCheck,
    title: "دریافت نتایج کانون‌ها",
    detail: "برای پیگیری نتایج، نام کانون و عنوان برنامه را در درخواست ذکر کنید.",
  },
  {
    icon: BadgeCheck,
    title: "استعلام اصالت گواهی‌نامه‌ها",
    detail: "برای استعلام اصالت گواهی‌نامه، عنوان گواهی‌نامه را در درخواست ذکر کنید.",
  },
];

export const stories = [
  {
    id: "leadership",
    label: "گزارش اختصاصی",
    title: "کارگاه قطب‌نمای توسعه رهبری مدیران عامل",
    image: "/media/leadership.webp",
    alt: "سخنرانان کارگاه توسعه رهبری مدیران عامل در کنار میز نشست",
    date: { label: "۱۵ خرداد ۱۴۰۴", iso: "2025-06-05" },
    description: "در این کارگاه، چشم‌انداز آینده بنیاد و شایستگی‌های مورد نیاز مدیران برای تحقق آن بررسی شد.",
  },
  {
    id: "council",
    label: "نشست",
    title: "بررسی تأثیرات مرکز رشد و توسعه مدیریت در بنیاد",
    image: "/media/council.webp",
    alt: "سخنرانی در جمع حاضران یک نشست",
    description: "در حاشیهٔ چهارصد و نود و ششمین نشست شورای عالی، از خدمات چهار عضو پیشین شورا قدردانی شد.",
  },
  {
    id: "training",
    label: "اطلاعیه آموزشی",
    title: "برگزاری دوره مدیران برتر",
    image: "/media/auditorium.webp",
    alt: "حاضران در سالن بزرگ همایش",
    description: "اطلاعیهٔ برگزاری دورهٔ مدیران برتر در سطح بیست‌ویک گروه بنیاد.",
  },
];

export const photoReports = [
  {
    id: "recognition",
    label: "گزارش تصویری",
    title: "قدردانی از اعضای پیشین شورای عالی",
    image: "/media/recognition.webp",
    alt: "تصویری از مراسم قدردانی در جمع حاضران",
    description: "در حاشیه نشست شورای عالی، از خدمات چهار عضو پیشین شورا قدردانی شد.",
  },
  {
    id: "workshop",
    label: "گزارش تصویری",
    title: "گزارش تصویری کارگاه توسعه مدیریت",
    image: "/media/workshop.webp",
    alt: "ارائه آموزشی در یک کارگاه با حضور مدیران",
    description: "نمایی از ارائه و گفت‌وگو در کارگاه آموزشی مرکز رشد و توسعه مدیریت.",
  },
];

export const centerNotices = [
  {
    id: "financial-exhibition",
    title: "شانزدهمین نمایشگاه بین‌المللی صنعت مالی",
    description: "نمایشگاه صنعت مالی ایران با حضور فعالان بورس، بانک، بیمه و فین‌تک برگزار می‌شود. این رویداد فرصتی برای معرفی توانمندی‌ها، ارائه دستاوردهای نوآورانه و تسهیل ارتباط میان فعالان صنعت مالی است.",
  },
  stories[2],
];
