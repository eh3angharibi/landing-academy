import { assetPath } from "./asset-path";
import "./globals.css";
import "./inner-pages.css";
import defaults from "../content/site.json";

export const metadata = {
  title: defaults.identity.brand,
  description: defaults.identity.metaDescription,
  icons: { icon: { url: assetPath("/media/logo.svg"), type: "image/svg+xml" } },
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
