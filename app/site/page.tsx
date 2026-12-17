import type { Metadata } from "next";
import { siteConfig } from "../lib/siteConfig";
import HomeClient from "./HomeClient";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: siteConfig.title,
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  alternates: {
    canonical: "/site",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/site",
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "Долина Троянд та краєвиди Черкас",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function SiteHomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: "Черкаси",
    description: siteConfig.description,
    url: `${siteConfig.url}/site`,
    touristType: ["Культурний туризм", "Прогулянки та парки", "Архітектура"],
    containedInPlace: {
      "@type": "AdministrativeArea",
      name: "Черкаська область, Україна",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeClient />
    </>
  );
}