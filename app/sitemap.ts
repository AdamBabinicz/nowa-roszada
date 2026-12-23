import type { MetadataRoute } from "next";

const SITE_UPDATED_AT =
  process.env.NEXT_PUBLIC_SITE_UPDATED_AT || "2026-12-23";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL &&
    !process.env.NEXT_PUBLIC_SITE_URL.includes("localhost")
      ? process.env.NEXT_PUBLIC_SITE_URL
      : "https://roszada.radom.pl"
  ).replace(/\/$/, "");

  const lastModified = new Date(SITE_UPDATED_AT);

  return [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
      alternates: {
        languages: {
          pl: `${baseUrl}/`,
          en: `${baseUrl}/?lang=en`,
          de: `${baseUrl}/?lang=de`,
          hu: `${baseUrl}/?lang=hu`,
          "x-default": `${baseUrl}/`,
        },
      },
    },
    {
      url: `${baseUrl}/polityka-prywatnosci`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
      alternates: {
        languages: {
          pl: `${baseUrl}/polityka-prywatnosci`,
          en: `${baseUrl}/privacy-policy`,
          de: `${baseUrl}/datenschutz`,
          hu: `${baseUrl}/adatvedelem`,
          "x-default": `${baseUrl}/polityka-prywatnosci`,
        },
      },
    },
    {
      url: `${baseUrl}/regulamin`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
      alternates: {
        languages: {
          pl: `${baseUrl}/regulamin`,
          en: `${baseUrl}/terms`,
          de: `${baseUrl}/agb`,
          hu: `${baseUrl}/szabalyzat`,
          "x-default": `${baseUrl}/regulamin`,
        },
      },
    },
  ];
}