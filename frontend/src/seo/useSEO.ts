import { useEffect } from "react";

const SITE_NAME = "Travel Chacha";
const CANONICAL_ORIGIN = "https://travell-chacha.in";
const DEFAULT_OG_IMAGE = `${CANONICAL_ORIGIN}/og-image.jpg`;
const DEFAULT_TITLE = "Travel Chacha — AI Trip Planner for India | Plan Smarter, Travel Better";
const DEFAULT_DESCRIPTION =
  "Travel Chacha is India's smartest AI-powered trip planner. Get personalised itineraries, budget breakdowns, hotel suggestions, and connect with a community of real travellers — free.";

export interface SEOProps {
  title?: string;
  description?: string;
  canonical?: string;
  ogType?: "website" | "article" | "profile";
  ogImage?: string;
  ogImageAlt?: string;
  noIndex?: boolean;
  keywords?: string;
  /** Pass a valid JSON-LD object; it will be injected as <script type="application/ld+json"> */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

function setMeta(nameOrProperty: string, content: string, isProperty = false) {
  const attr = isProperty ? "property" : "name";
  let el = document.querySelector(`meta[${attr}="${nameOrProperty}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, nameOrProperty);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setLink(rel: string, href: string) {
  let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.rel = rel;
    document.head.appendChild(el);
  }
  el.href = href;
}

function injectJsonLd(id: string, data: Record<string, unknown> | Record<string, unknown>[]) {
  const existing = document.getElementById(id);
  if (existing) existing.remove();
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.id = id;
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
}

export function useSEO({
  title,
  description,
  canonical,
  ogType = "website",
  ogImage = DEFAULT_OG_IMAGE,
  ogImageAlt,
  noIndex = false,
  keywords,
  jsonLd,
}: SEOProps = {}) {
  useEffect(() => {
    const finalTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
    const finalDesc = description || DEFAULT_DESCRIPTION;
    const finalCanonical = canonical ? `${CANONICAL_ORIGIN}${canonical}` : CANONICAL_ORIGIN;
    const finalImageAlt = ogImageAlt || finalTitle;

    // Title
    document.title = finalTitle;

    // Basic meta
    setMeta("description", finalDesc);
    if (keywords) setMeta("keywords", keywords);
    setMeta("robots", noIndex ? "noindex, nofollow" : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1");

    // Canonical
    setLink("canonical", finalCanonical);

    // Open Graph
    setMeta("og:type", ogType, true);
    setMeta("og:site_name", SITE_NAME, true);
    setMeta("og:title", finalTitle, true);
    setMeta("og:description", finalDesc, true);
    setMeta("og:url", finalCanonical, true);
    setMeta("og:image", ogImage, true);
    setMeta("og:image:alt", finalImageAlt, true);
    setMeta("og:locale", "en_IN", true);

    // Twitter
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", finalTitle);
    setMeta("twitter:description", finalDesc);
    setMeta("twitter:image", ogImage);
    setMeta("twitter:image:alt", finalImageAlt);

    // JSON-LD
    if (jsonLd) {
      injectJsonLd("dynamic-jsonld", jsonLd);
    } else {
      const old = document.getElementById("dynamic-jsonld");
      if (old) old.remove();
    }
  }, [title, description, canonical, ogType, ogImage, ogImageAlt, noIndex, keywords, jsonLd]);
}
