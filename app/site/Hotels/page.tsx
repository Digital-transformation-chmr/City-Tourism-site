import type { Metadata } from "next";
import { siteConfig } from "../../lib/siteConfig";
import HotelsClient from "./HotelsClient";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "Готелі Черкас — де зупинитися під час подорожі",
  description:
    "Каталог готелів у Черкасах з пошуком по назві та зручним переглядом варіантів розміщення для туристів і гостей міста.",
  keywords: [
    ...siteConfig.keywords,
    "готелі Черкаси",
    "де зупинитися в Черкасах",
    "житло Черкаси",
    "бронювання готелів Черкаси",
  ],
  alternates: {
    canonical: "/site/Hotels",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/site/Hotels",
    siteName: siteConfig.name,
    title: `Готелі Черкас — ${siteConfig.name}`,
    description:
      "Підбірка готелів Черкас із миттєвим пошуком за назвою.",
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "Готелі Черкас — туристичний путівник",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Готелі Черкас — ${siteConfig.name}`,
    description:
      "Каталог готелів у Черкасах із пошуком за назвою.",
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function HotelsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Готелі Черкас",
    description: "Каталог готелів у місті Черкаси.",
    url: `${siteConfig.url}/site/Hotels`,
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
      <HotelsClient />
    </>
  );
}