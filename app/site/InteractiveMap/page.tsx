import { Suspense } from "react";
import type { Metadata } from "next";
import { siteConfig } from "../../lib/siteConfig";
import MapClient from "./MapClient";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "Інтерактивна карта Черкас — місця та маршрути транспорту",
  description:
    "Інтерактивна карта Черкас: цікаві локації, парки, музеї, готелі, заклади та маршрути міського транспорту.",
  keywords: [
    ...siteConfig.keywords,
    "карта Черкас",
    "інтерактивна карта Черкаси",
    "маршрути транспорту Черкаси",
    "локації на карті Черкаси",
  ],
  alternates: {
    canonical: "/site/Map",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/site/Map",
    siteName: siteConfig.name,
    title: `Інтерактивна карта Черкас — ${siteConfig.name}`,
    description:
      "Досліджуйте локації Черкас та маршрути автобусів і тролейбусів на інтерактивній карті.",
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "Інтерактивна карта Черкас",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Інтерактивна карта Черкас — ${siteConfig.name}`,
    description:
      "Локації Черкас і транспортні маршрути на інтерактивній карті.",
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function MapPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Інтерактивна карта Черкас",
    description:
      "Інтерактивна карта туристичних локацій та міського транспорту Черкас.",
    url: `${siteConfig.url}/site/Map`,
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense
        fallback={
          <div className="flex h-dvh items-center justify-center text-sm text-white/60">
            Завантаження карти...
          </div>
        }
      >
        <MapClient />
      </Suspense>
    </>
  );
}