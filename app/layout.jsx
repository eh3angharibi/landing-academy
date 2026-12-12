import { assetPath } from "./asset-path";
import "./globals.css";
import { brand } from "./content";

export const metadata = {
  title: brand,
  description: "معرفی مرکز رشد و توسعه مدیریت، خدمات توسعه مدیران و اخبار دوره‌ها و رویدادها.",
  icons: { icon: assetPath("/media/mark.png") },
};

export default function RootLayout({ children }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <link rel="stylesheet" href={assetPath("/Farsi%20Numerals%20WebFont/fontiran.css")} />
      </head>
      <body>{children}</body>
    </html>
  );
}
