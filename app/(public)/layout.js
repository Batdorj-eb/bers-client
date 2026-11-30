import Script from "next/script";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { GA_MEASUREMENT_ID } from "@/lib/site";

export default function PublicLayout({ children }) {
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
      </Script>
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
