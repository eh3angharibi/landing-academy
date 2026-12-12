import { assetPath } from "./asset-path";
import Image from "next/image";
import { ArrowUp, ArrowUpLeft, Mail, Phone } from "lucide-react";
import { brand, email, organization } from "./content";

const logoSizes = [[68, 76], [108, 62], [126, 67], [82, 71], [152, 70], [87, 85]];
const awards = [1, 2, 3];
const footerGroups = [
  {
    title: "پیوندها",
    links: [["صفحه اصلی", "#home"], ["اخبار و رسانه", "#news"], ["یادداشت‌ها و تحلیل‌ها", "#management-note"], ["اطلاعات تماس", "#contact-details"]],
  },
  {
    title: "خدمات مرکز",
    links: [["میز خدمت", "#services"], ["اطلاعیه‌های آموزشی", "#training"], ["همایش‌ها و نشست‌ها", "#leadership"]],
  },
  {
    title: "مشارکت الکترونیک",
    links: [["ارسال پیشنهاد", `mailto:${email}?subject=${encodeURIComponent("پیشنهاد برای مرکز")}`], ["درخواست راهنمایی", "#services"]],
  },
];

function FooterHeading({ children }) {
  return <h2 className="footer-heading"><span aria-hidden="true" />{children}</h2>;
}

export function SiteFooter() {
  return (
    <footer id="contact" className="footer">
      <div className="footer-marks">
        <div className="footer-shell footer-logo-row" role="img" aria-label="نشان‌های سازمانی درج‌شده در مرجع مرکز">
          {logoSizes.map(([width, height], index) => (
            <Image key={width} src={assetPath(`/media/footer-logo-${index + 1}.webp`)} alt="" width={width} height={height} />
          ))}
        </div>
      </div>

      <div className="footer-primary">
        <div className="footer-shell footer-columns">
          <div id="footer-about">
            <FooterHeading>درباره ما</FooterHeading>
            <p>{brand} در {organization} با برنامه‌های آموزشی، کارگاه‌ها و نشست‌های تخصصی از توسعهٔ مدیران پشتیبانی می‌کند.</p>
            <a className="button footer-more" href="#services">اطلاعات بیشتر <ArrowUpLeft size={15} aria-hidden="true" /></a>
          </div>
          <div>
            <FooterHeading>جوایز</FooterHeading>
            <div className="footer-awards" role="img" aria-label="سه نشان و تندیس درج‌شده در مرجع مرکز">
              {awards.map((award) => (
                <Image key={award} src={assetPath(`/media/footer-award-${award}.webp`)} alt="" width={86} height={121} />
              ))}
            </div>
          </div>
          <div id="contact-details">
            <FooterHeading>اطلاعات تماس</FooterHeading>
            <address>
              <p>خیابان نلسون ماندلا (آفریقا)، نبش خیابان مریم، برج مریم</p>
              <dl className="footer-contact-list">
                <div><dt>ساعت کاری</dt><dd>۸ تا ۱۶</dd></div>
                <div><dt>تلفن تماس</dt><dd><a href="tel:22050001">۲۲۰۵۰۰۰۱</a><a href="tel:24550004">۲۴۵۵۰۰۰۴</a></dd></div>
                <div><dt>سامانه پاسخگویی</dt><dd><a href="tel:2342">۲۳۴۲</a></dd></div>
                <div><dt>پست الکترونیکی</dt><dd><a href={`mailto:${email}`}><bdi>{email}</bdi></a></dd></div>
              </dl>
            </address>
            <div className="footer-contact-actions">
              <a href="tel:22050001" aria-label="تماس تلفنی با مرکز"><Phone size={16} /></a>
              <a href={`mailto:${email}`} aria-label="ارسال ایمیل به مرکز"><Mail size={17} /></a>
            </div>
          </div>
        </div>
      </div>

      <nav className="footer-secondary" aria-label="پیوندهای فوتر">
        <div className="footer-shell footer-columns">
          {footerGroups.map(({ title, links }) => (
            <div key={title}>
              <FooterHeading>{title}</FooterHeading>
              <ul>{links.map(([label, href]) => <li key={label}><a href={href}>{label}</a></li>)}</ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="footer-bottom">
        <div className="footer-shell footer-bottom-inner">
          <a href="#home" className="footer-top-link"><ArrowUp size={16} aria-hidden="true" /> بازگشت به بالا</a>
          <small><span aria-hidden="true">©</span> {brand}</small>
        </div>
      </div>
    </footer>
  );
}
