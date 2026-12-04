import AdvertisePage from "@/components/AdvertisePage";
import { ADVERTISE_INTRO } from "@/lib/adPricing";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

const title = "Зар сурталчилгаа байршуулах";
const pageUrl = `${SITE_URL}/advertise`;
const image = {
  url: DEFAULT_OG_IMAGE,
  secureUrl: DEFAULT_OG_IMAGE,
  alt: title,
  width: 1200,
  height: 630,
  type: "image/png",
};

export const metadata = {
  title: `${title} | BERS.mn`,
  description: ADVERTISE_INTRO,
  robots: {
    index: false,
    follow: false,
  },
  alternates: { canonical: pageUrl },
  openGraph: {
    title,
    description: ADVERTISE_INTRO,
    url: pageUrl,
    type: "website",
    siteName: SITE_NAME,
    images: [image],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: ADVERTISE_INTRO,
    images: [image],
  },
};

export default function Page() {
  return <AdvertisePage />;
}
