const ORIGIN = "https://travell-chacha.in";
const ORG_ID = `${ORIGIN}/#organization`;
const SITE_ID = `${ORIGIN}/#website`;

export const webPageSchema = (name: string, description: string, path: string) => ({
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${ORIGIN}${path}`,
  "name": name,
  "description": description,
  "url": `${ORIGIN}${path}`,
  "inLanguage": "en-IN",
  "isPartOf": { "@id": SITE_ID },
  "publisher": { "@id": ORG_ID },
});

export const breadcrumbSchema = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": items.map((item, i) => ({
    "@type": "ListItem",
    "position": i + 1,
    "name": item.name,
    "item": `${ORIGIN}${item.path}`,
  })),
});

export const destinationSchema = (name: string, description: string, image: string, rating?: number) => ({
  "@context": "https://schema.org",
  "@type": "TouristDestination",
  "@id": `${ORIGIN}/explore#${name.toLowerCase().replace(/\s+/g, "-")}`,
  "name": name,
  "description": description,
  "url": `${ORIGIN}/explore?dest=${encodeURIComponent(name.toLowerCase())}`,
  "image": {
    "@type": "ImageObject",
    "url": image,
    "description": `Travel photo of ${name}`,
  },
  "touristType": ["Adventure Traveller", "Budget Traveller", "Backpacker", "Family Traveller"],
  "geo": { "@type": "GeoCoordinates" },
  ...(rating
    ? {
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": String(rating),
          "bestRating": "5",
          "worstRating": "1",
          "ratingCount": "100",
        },
      }
    : {}),
});

export const communityPageSchema = () => ({
  "@context": "https://schema.org",
  "@type": "DiscussionForumPosting",
  "name": "Travel Chacha Community — Travel Tips, Stories & Local Advice",
  "description": "Join the Travel Chacha community. Share travel experiences, ask for advice, post local tips, and connect with Indian travellers who have been there.",
  "url": `${ORIGIN}/community`,
  "inLanguage": "en-IN",
  "publisher": { "@id": ORG_ID },
});

export const profileSchema = (profile: { username: string; name: string; bio?: string; avatar?: string; memberSince?: string }) => ({
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${ORIGIN}/user/${profile.username}`,
  "name": profile.name,
  "alternateName": `@${profile.username}`,
  "description": profile.bio || `${profile.name} is a traveller on Travel Chacha.`,
  "url": `${ORIGIN}/user/${profile.username}`,
  ...(profile.avatar ? { "image": { "@type": "ImageObject", "url": profile.avatar } } : {}),
  ...(profile.memberSince ? { "memberOf": { "@type": "Organization", "name": "Travel Chacha", "url": ORIGIN } } : {}),
});

export const travelActionSchema = (destination: string) => ({
  "@context": "https://schema.org",
  "@type": "TravelAction",
  "name": `Plan a trip to ${destination}`,
  "description": `Use Travel Chacha's AI to plan a complete trip to ${destination} with day-by-day itinerary, budget, and hotel suggestions.`,
  "object": {
    "@type": "TouristDestination",
    "name": destination,
  },
  "result": {
    "@type": "Trip",
    "name": `AI-generated trip to ${destination}`,
    "description": `Complete AI trip plan for ${destination} including itinerary, hotels, food, and budget breakdown.`,
  },
  "provider": { "@id": ORG_ID },
});
