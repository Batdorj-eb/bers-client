import { Manrope, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import {
  FACEBOOK_PAGE_URL,
  SITE_DESCRIPTION,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";
import { FOOTER_ABOUT } from "@/components/Footer";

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

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "BERS.mn",
  url: SITE_URL,
  description: FOOTER_ABOUT,
  email: "bersmn@gmail.com",
  telephone: "+1-720-257-2799",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Denver",
    addressRegion: "CO",
    addressCountry: "US",
  },
  sameAs: [FACEBOOK_PAGE_URL],
};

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
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
