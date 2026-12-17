import type { Metadata } from "next";
import { siteConfig } from "../../../lib/siteConfig";
import PlaceDetailClient from "./PlaceDetailClient";

type PageProps = {
  params: Promise<{ id: string }>;
};

type PlaceMetaItem = {
  id: number | string;
  title?: string;
  subtitle?: string | null;
  description?: string | null;
  images?: string[] | null;
  type?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  tags?: string[] | null;
};

async function getPlaceById(id: string): Promise<PlaceMetaItem | null> {
  try {
    const res = await fetch(`${siteConfig.url}/api/places/${id}`, {
      cache: "no-store",
    });

    if (!res.ok) return null;

    const data = await res.json();
    if (!data?.id) return null;

    return data as PlaceMetaItem;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const place = await getPlaceById(id);

  if (!place) {
    return {
      metadataBase: new URL(siteConfig.url),
      title: `Локація не знайдена — ${siteConfig.name}`,
      description:
        "Сторінка локації в Черкасах не знайдена або була переміщена.",
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  const title = place.title
    ? `${place.title} — ${siteConfig.name}`
    : `Локація Черкас — ${siteConfig.name}`;

  const rawDescription =
    place.subtitle?.trim() ||
    place.description?.trim() ||
    `Детальна інформація, фото та розташування локації «${place.title ?? "у Черкасах"}» на карті міста.`;

  const description =
    rawDescription.length > 160
      ? `${rawDescription.slice(0, 157).trimEnd()}...`
      : rawDescription;

  const primaryImage =
    place.images && place.images.length > 0 && place.images[0]
      ? place.images[0]
      : siteConfig.ogImage;

  const keywords = [
    ...siteConfig.keywords,
    place.title ?? "",
    place.type ?? "",
    place.address ?? "",
    ...(Array.isArray(place.tags) ? place.tags : []),
  ].filter(Boolean);

  return {
    metadataBase: new URL(siteConfig.url),
    title,
    description,
    keywords,
    alternates: {
      canonical: `/site/PlacePage/${id}`,
    },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      url: `/site/PlacePage/${id}`,
      siteName: siteConfig.name,
      title,
      description,
      images: [
        {
          url: primaryImage,
          width: 1200,
          height: 630,
          alt: place.title ?? "Локація Черкас",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [primaryImage],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function PlacePage({ params }: PageProps) {
  const { id } = await params;
  const place = await getPlaceById(id);

  const jsonLd = place
    ? {
        "@context": "https://schema.org",
        "@type": "TouristAttraction",
        name: place.title,
        description: place.subtitle || place.description || undefined,
        image:
          place.images && place.images.length > 0
            ? place.images
            : [`${siteConfig.url}${siteConfig.ogImage}`],
        url: `${siteConfig.url}/site/PlacePage/${id}`,
        ...(place.address
          ? {
              address: {
                "@type": "PostalAddress",
                streetAddress: place.address,
                addressLocality: "Черкаси",
                addressCountry: "UA",
              },
            }
          : {}),
        ...(typeof place.lat === "number" && typeof place.lng === "number"
          ? {
              geo: {
                "@type": "GeoCoordinates",
                latitude: place.lat,
                longitude: place.lng,
              },
            }
          : {}),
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
      <PlaceDetailClient />
    </>
  );
}