import type { Metadata } from "next";
import { siteConfig } from "../../lib/siteConfig";
import ExcursionsClient from "./ExcursionsClient";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "Екскурсії та маршрути Черкасами",
  description:
    "Готові екскурсійні маршрути Черкасами: тривалість, зупинки, карта та ідеї для прогулянок містом і околицями.",
  keywords: [
    ...siteConfig.keywords,
    "екскурсії Черкаси",
    "маршрути Черкасами",
    "прогулянки Черкаси",
  ],
  alternates: {
    canonical: "/site/Excursions",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/site/Excursions",
    siteName: siteConfig.name,
    title: `Екскурсії та маршрути Черкасами — ${siteConfig.name}`,
    description:
      "Обирайте маршрут Черкасами з описом, тривалістю та переліком локацій.",
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "Екскурсійні маршрути Черкасами",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Екскурсії Черкасами — ${siteConfig.name}`,
    description:
      "Маршрути та екскурсії Черкасами для самостійних і тематичних прогулянок.",
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ExcursionsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Екскурсії та маршрути Черкасами",
    description:
      "Каталог екскурсійних маршрутів у Черкасах.",
    url: `${siteConfig.url}/site/Excursions`,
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
      <ExcursionsClient />
    </>
  );
}