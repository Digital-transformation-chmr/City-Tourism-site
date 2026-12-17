import type { Metadata } from "next";
import { siteConfig } from "../../lib/siteConfig";
import WhereToEatClient from "./WhereToEatClient";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "Де поїсти в Черкасах — ресторани та кафе путівник",
  description:
    "Гастрономічний путівник Черкасами: добірка ресторанів і кафе з адресами, годинами роботи, описом та швидким переходом на карту.",
  keywords: [
    ...siteConfig.keywords,
    "де поїсти Черкаси",
    "ресторани Черкаси",
    "кафе Черкаси",
    "заклади харчування Черкаси",
    "гастрономічний путівник Черкаси",
  ],
  alternates: {
    canonical: "/site/WhereToEat",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/site/WhereToEat",
    siteName: siteConfig.name,
    title: `Де поїсти в Черкасах — ${siteConfig.name}`,
    description:
      "Ресторани й кафе Черкас у форматі інтерактивного путівника з пошуком та картою.",
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "Де поїсти в Черкасах — гастрономічний путівник",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Де поїсти в Черкасах — ${siteConfig.name}`,
    description:
      "Ресторани та кафе Черкас із описом, контактами й маршрутом на карті.",
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function WhereToEatPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Де поїсти в Черкасах — ресторани та кафе",
    description:
      "Каталог ресторанів і кафе Черкас у форматі гастрономічного путівника.",
    url: `${siteConfig.url}/site/WhereToEat`,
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
      <WhereToEatClient />
    </>
  );
}