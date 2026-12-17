import type { Metadata } from "next";
import { siteConfig } from "../../lib/siteConfig";
import AboutClient from "./AboutClient";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "Про проєкт та зворотний зв'язок",
  description:
    "Дізнайтесь про команду туристичного порталу Черкас, розробників, ідею проєкту та залиште відгук, пропозицію чи повідомте про помилку.",
  alternates: {
    canonical: "/site/AboutUs",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/site/AboutUs",
    siteName: siteConfig.name,
    title: `Про проєкт та зворотний зв'язок — ${siteConfig.name}`,
    description:
      "Люди за сайтом, концепція розвитку порталу та форма зворотного зв'язку для покращення гіда Черкасами.",
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "Туристичний портал Черкас — про проєкт",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Про проєкт — ${siteConfig.name}`,
    description:
      "Команда розробки порталу Черкас та форма для відгуків і пропозицій.",
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function AboutUsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "Про туристичний портал Черкас",
    description:
      "Інформація про команду, мету проєкту та зворотний зв'язок туристичного путівника Черкасами.",
    url: `${siteConfig.url}/site/AboutUs`,
    mainEntity: {
      "@type": "Organization",
      name: siteConfig.organization,
      areaServed: {
        "@type": "City",
        name: "Черкаси",
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <AboutClient />
    </>
  );
}