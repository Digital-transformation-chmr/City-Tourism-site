import type { Metadata } from "next";
import { siteConfig } from "../../../lib/siteConfig";
import ExcursionDetailClient from "./ExcursionDetailClient";

type ExcursionMetaItem = {
  slug: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  coverImage?: string | null;
  status?: string;
};

async function getPublishedExcursion(
  slug: string
): Promise<ExcursionMetaItem | null> {
  try {
    const baseUrl = siteConfig.url;
    const response = await fetch(`${baseUrl}/api/excursions`, {
      next: { revalidate: 300 },
    });

    if (!response.ok) return null;

    const data = await response.json();
    if (!Array.isArray(data?.excursions)) return null;

    return (
      data.excursions.find(
        (item: ExcursionMetaItem) =>
          item.slug === slug && item.status === "published"
      ) ?? null
    );
  } catch {
    return null;
  }
}

function buildDescription(excursion: ExcursionMetaItem): string {
  const raw =
    excursion.subtitle?.trim() ||
    excursion.description?.trim() ||
    "Екскурсійний маршрут по цікавих місцях та пам'ятках Черкас.";

  return raw.length > 155 ? `${raw.slice(0, 152).trimEnd()}...` : raw;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const excursion = await getPublishedExcursion(slug);

  if (!excursion) {
    return {
      metadataBase: new URL(siteConfig.url),
      title: "Маршрут не знайдено",
      description: "Запитаний екскурсійний маршрут у Черкасах не знайдено.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const description = buildDescription(excursion);
  const imageUrl = excursion.coverImage || siteConfig.ogImage;
  const canonicalPath = `/site/Excursions/${excursion.slug}`;

  return {
    metadataBase: new URL(siteConfig.url),
    title: `${excursion.title} — Екскурсії Черкасами`,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
      locale: siteConfig.locale,
      url: canonicalPath,
      siteName: siteConfig.name,
      title: excursion.title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: excursion.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: excursion.title,
      description,
      images: [imageUrl],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function ExcursionSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const excursion = await getPublishedExcursion(slug);

  const jsonLd = excursion
    ? {
        "@context": "https://schema.org",
        "@type": "TouristTrip",
        name: excursion.title,
        description: buildDescription(excursion),
        url: `${siteConfig.url}/site/Excursions/${excursion.slug}`,
        image: excursion.coverImage
          ? `${siteConfig.url}${excursion.coverImage}`
          : `${siteConfig.url}${siteConfig.ogImage}`,
        itinerary: {
          "@type": "ItemList",
          itemListOrder: "https://schema.org/ItemListOrderAscending",
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ExcursionDetailClient />
    </>
  );
}