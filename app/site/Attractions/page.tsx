import type { Metadata } from "next";
import { siteConfig } from "../../lib/siteConfig";
import AttractionsClient from "./AttractionsClient";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "Пам'ятки та цікаві місця Черкас",
  description:
    "Каталог пам'яток і цікавих локацій Черкас: парки, набережна, історичні та культурні місця з пошуком по назві або тегу.",
  keywords: [
    ...siteConfig.keywords,
    "пам'ятки Черкаси",
    "цікаві місця Черкаси",
    "каталог локацій Черкаси",
  ],
  alternates: {
    canonical: "/site/Attractions",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/site/Attractions",
    siteName: siteConfig.name,
    title: `Пам'ятки та цікаві місця Черкас — ${siteConfig.name}`,
    description:
      "Обирайте цікаві локації Черкас для прогулянок та подорожей з інтерактивним пошуком і добіркою місць.",
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "Пам'ятки та локації Черкас",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Пам'ятки Черкас — ${siteConfig.name}`,
    description:
      "Цікаві місця та пам'ятки Черкас з пошуком по назві або тегу.",
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function AttractionsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Пам'ятки та цікаві місця Черкас",
    description:
      "Каталог пам'яток і туристичних локацій у місті Черкаси.",
    url: `${siteConfig.url}/site/Attractions`,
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
      <AttractionsClient />
    </>
  );
}