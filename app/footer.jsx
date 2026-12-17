import { assetPath } from "./asset-path";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, ArrowUpLeft, Mail, Phone } from "lucide-react";
const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
const displayPhone = (number) => number.replace(/[0-9]/g, (digit) => persianDigits[digit]);

// https://www.sksco.ir/themes/frontend/sksco/files/images/footer-svg/Asset-13.svg through Asset-18.svg
const companies = [
  ["nahavand", "سیمان نهاوند"],
  ["ilam", "سیمان ایلام"],
  ["hegmatan", "سیمان هگمتان"],
  ["tehran", "سیمان تهران"],
  ["kaveh-aluminium", "آلومینیوم کاوه"],
  ["ghaleganj", "آهک کاوه قلعه‌گنج"],
];
const awards = [1, 2, 3];
const footerGroups = (email) => [
  {
    title: "پیوندها",
    links: [["صفحه اصلی", "/"], ["آرشیو اخبار", "/news"], ["نقشه سایت", "/pages"], ["یادداشت‌ها و تحلیل‌ها", "#management-note"], ["اطلاعات تماس", "#contact-details"]],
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

export function SiteFooter({ brand, contact, home }) {
  const { email, about, address, hours, phone, secondaryPhone, supportPhone } = contact;
  function destination(href) {
    if (!home && href.startsWith("#") && href !== "#contact-details") return "/" + href;
    return href;
  }
  const logos = companies.map(([slug, name]) => (
    <Image key={slug} src={assetPath(`/media/company-${slug}.svg`)} alt={name} width={130} height={128} />
  ));

  return (
    <footer id="contact" className="footer">
      <div className="footer-marks">
        <div className="footer-shell footer-logo-viewport" role="group" aria-label="شرکت‌های زیرمجموعه بنیاد مستضعفان">
          <div className="footer-logo-group">{logos}</div>
          <div className="footer-logo-group" aria-hidden="true">{logos}</div>
        </div>
      </div>

      <div className="footer-primary">
        <div className="footer-shell footer-columns">
          <div id="footer-about">
            <FooterHeading>درباره ما</FooterHeading>
            <p>{about}</p>
            <Link className="button footer-more" href={destination("#services")}>اطلاعات بیشتر <ArrowUpLeft size={15} aria-hidden="true" /></Link>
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
              <p><a href="https://www.waze.com/live-map/directions/bnyad-mstdhafan-anqlab-aslamy-24-w%2C-soleimani-hwy-thran?to=place.w.33685861.336989686.12223858" target="_blank" rel="noopener noreferrer">{address}</a></p>
              <dl className="footer-contact-list">
                <div><dt>ساعت کاری</dt><dd>{hours}</dd></div>
                <div><dt>تلفن تماس</dt><dd><a href={`tel:${phone}`}>{displayPhone(phone)}</a>{secondaryPhone && <a href={`tel:${secondaryPhone}`}>{displayPhone(secondaryPhone)}</a>}</dd></div>
                {supportPhone && <div><dt>سامانه پاسخگویی</dt><dd><a href={`tel:${supportPhone}`}>{displayPhone(supportPhone)}</a></dd></div>}
                <div><dt>پست الکترونیکی</dt><dd><a href={`mailto:${email}`}><bdi>{email}</bdi></a></dd></div>
              </dl>
            </address>
            <div className="footer-contact-actions">
              <a href={`tel:${phone}`} aria-label="تماس تلفنی با بنیاد مستضعفان"><Phone size={16} /></a>
              <a href={`mailto:${email}`} aria-label="ارسال ایمیل به مرکز"><Mail size={17} /></a>
            </div>
          </div>
        </div>
      </div>

      <nav className="footer-secondary" aria-label="پیوندهای فوتر">
        <div className="footer-shell footer-columns">
          {footerGroups(email).map(({ title, links }) => (
            <div key={title}>
              <FooterHeading>{title}</FooterHeading>
              <ul>{links.map(([label, href]) => <li key={label}><Link href={destination(href)}>{label}</Link></li>)}</ul>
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
