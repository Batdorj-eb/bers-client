import { Manrope, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { FOOTER_ABOUT } from "@/components/Footer";
import {
  buildSiteGraph,
  googleSiteVerification,
  jsonLdString,
} from "@/lib/seo";
import {
  FACEBOOK_PAGE_URL,
  HOME_TITLE,
  LOGO_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
  TITLE_TEMPLATE,
} from "@/lib/site";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-manrope",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin", "cyrillic"],
  style: ["normal", "italic"],
  variable: "--font-source-serif",
  display: "swap",
});

const googleVerification = googleSiteVerification();

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: TITLE_TEMPLATE,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "mn_MN",
    siteName: SITE_NAME,
  },
  twitter: {
    card: "summary_large_image",
  },
  ...(googleVerification
    ? { verification: { google: googleVerification } }
    : {}),
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

const siteJsonLd = buildSiteGraph({
  siteUrl: SITE_URL,
  siteName: SITE_NAME,
  description: FOOTER_ABOUT,
  facebookUrl: FACEBOOK_PAGE_URL,
  logoUrl: LOGO_URL,
});

export default function RootLayout({ children }) {
  return (
    <html lang="mn" className={`${manrope.variable} ${sourceSerif.variable}`}>
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title={SITE_TITLE}
          href={`${SITE_URL}/rss.xml`}
        />
      </head>
      <body className="min-h-screen font-body antialiased text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(siteJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
