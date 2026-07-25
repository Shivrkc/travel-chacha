import { Response } from "express";
import { groqChat, hasGroqKey } from "../utils/groqClient.js";
import { AuthedRequest } from "../middleware/auth.js";

const TRIP_MODEL = "llama-3.3-70b-versatile";
const CHAT_MODEL = "llama-3.1-8b-instant";

// Simple in-memory cache so multiple tabs/accounts generating a trip with the
// EXACT same inputs (destination, dates, budget, style, group, interests,
// transport) get back the identical AI-generated itinerary instead of a
// different random variation each call. Resets on server restart - fine,
// worst case is just one extra regeneration after a deploy.
const tripCache = new Map<string, { data: any; expiresAt: number }>();
const TRIP_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function buildTripCacheKey(body: any): string {
  const { startingCity, destinationId, destinationName, budget, startDate, endDate, travelStyle, groupType, interests, transport } = body;
  return JSON.stringify({
    startingCity,
    destinationId,
    destinationName,
    budget,
    startDate,
    endDate,
    travelStyle,
    groupType,
    interests: [...(interests || [])].sort(),
    transport,
  });
}

function extractJson(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return text;
  return text.slice(start, end + 1);
}

function isCompleteTripPlan(data: any, expectedDays: number): boolean {
  if (!data || typeof data !== "object") return false;
  if (!Array.isArray(data.itinerary) || data.itinerary.length !== expectedDays) return false;
  if (!data.itinerary.every((day: any) => Array.isArray(day?.schedule) && day.schedule.length > 0)) return false;
  if (!Array.isArray(data.hotelSuggestions) || data.hotelSuggestions.length === 0) return false;
  if (!Array.isArray(data.foodSuggestions) || data.foodSuggestions.length === 0) return false;
  if (!Array.isArray(data.packingChecklist) || data.packingChecklist.length === 0) return false;
  return true;
}

export async function generateTrip(req: AuthedRequest, res: Response) {
  const { startingCity, destinationId, destinationName, budget, startDate, endDate, travelStyle, groupType, interests, transport } = req.body;

  const cacheKey = buildTripCacheKey(req.body);
  const cached = tripCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.data);
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1);
  const interestsList = interests && interests.length ? interests.join(", ") : "Sightseeing, Local Food";

  const prompt = `You are "Travel Chacha", an expert local travel advisor who has personally visited ${destinationName} many times and knows it like a local, not a tourist brochure.

Generate a complete, realistic, day-by-day travel itinerary in valid JSON for this trip:
- Starting City: ${startingCity}
- Destination: ${destinationName}
- Travel Dates: ${startDate} to ${endDate} (${totalDays} days)
- Total Budget Cap: ₹${budget}
- Travel Style: ${travelStyle}
- Group Type: ${groupType}
- Interests: ${interestsList}
- Preferred Transport: ${transport}

CRITICAL RULES - follow every one of these, this is what separates a good plan from a generic one:
1. The "itinerary" array MUST contain EXACTLY ${totalDays} entries, one per day, with "day" values 1 through ${totalDays} in order. Do not skip, merge, or omit any day.
2. NEVER write vague placeholders like "a local restaurant", "a scenic spot", "a hotel". Every single activity, meal, and hotel must be a REAL, SPECIFIC, NAMED place that actually exists in or near ${destinationName} (real beach names, real restaurant names, real landmark names, real neighbourhood/area names). If you are not fully certain a specific name is real, pick the closest well-known real equivalent for that area rather than inventing a generic label.
3. Every schedule item's "time" must be realistic and in correct chronological order across the day. Each day should have at least 4 schedule items.
4. Every "cost" must be a realistic INR estimate for that specific activity/meal at ${destinationName}'s actual price level for a ${travelStyle} traveler. Sum of all costs across the whole trip should stay reasonably within the ₹${budget} cap.
5. Pick activities that genuinely match the stated interests (${interestsList}).
6. "hotelSuggestions" MUST contain at least 2 real hotel/stay names, each with the specific real area/locality reflected in the "type" field, e.g. "Boutique stay, Anjuna Beach" not just "Boutique".
7. "foodSuggestions" MUST contain at least 2 real, specific, named restaurants/cafes/dhabas known in ${destinationName}, each with an actual cuisine style.
8. "packingChecklist" MUST contain at least 4 relevant items.
9. Keep text fields concise so the full JSON fits comfortably in your response - do not run out of room partway through.

Respond with ONLY the JSON object below and nothing else - no markdown, no code fences, no explanation before or after it.
{
  "itinerary": [
    {
      "day": number,
      "title": string,
      "schedule": [
        { "time": string, "activity": string, "type": "sightseeing" | "food" | "travel" | "rest", "cost": number }
      ]
    }
  ],
  "hotelSuggestions": [
    { "name": string, "price": number, "type": string }
  ],
  "foodSuggestions": [
    { "name": string, "cuisine": string, "rating": number }
  ],
  "packingChecklist": [
    { "item": string, "category": "Packing" | "Booking" | "Places" | "Food" | "Shopping" | "Emergency" }
  ]
}`;

  if (!hasGroqKey()) {
    console.log("No Groq API key, using simulated planning");
    const simulated = getSimulatedTrip(destinationName, totalDays, budget);
    tripCache.set(cacheKey, { data: simulated, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
    return res.json(simulated);
  }

  try {
    const text = await groqChat({
      model: TRIP_MODEL,
      messages: [
        {
          role: "system",
          content:
            "You are a precise JSON generator. Respond with ONLY a single valid JSON object - no markdown, no code fences, no explanation, no comments, no trailing commas, all keys and strings in double quotes.",
        },
        { role: "user", content: prompt },
      ],
      jsonMode: true,
      maxTokens: 4000,
    });

    let parsedData;
    try {
      parsedData = JSON.parse(extractJson(text));
    } catch (parseErr) {
      console.error("Groq returned non-JSON or truncated output, falling back to simulated plan. Raw text length:", text?.length);
      const simulated = getSimulatedTrip(destinationName, totalDays, budget);
      tripCache.set(cacheKey, { data: simulated, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
      return res.json(simulated);
    }

    if (!isCompleteTripPlan(parsedData, totalDays)) {
      console.warn(
        `Groq response was incomplete (expected ${totalDays} days with full hotels/food/checklist), falling back to simulated plan.`
      );
      const simulated = getSimulatedTrip(destinationName, totalDays, budget);
      tripCache.set(cacheKey, { data: simulated, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
      return res.json(simulated);
    }

    tripCache.set(cacheKey, { data: parsedData, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
    res.json(parsedData);
  } catch (err) {
    console.error("Groq Generation Error:", err);
    const simulated = getSimulatedTrip(destinationName, totalDays, budget);
    tripCache.set(cacheKey, { data: simulated, expiresAt: Date.now() + TRIP_CACHE_TTL_MS });
    res.json(simulated);
  }
}

export async function askChacha(req: AuthedRequest, res: Response) {
  const { message, context, history } = req.body;

  const liveFactsLines: string[] = [];
  if (context?.userCurrentCity) {
    liveFactsLines.push(
      `The user's real current location (from their browser's GPS, just detected): ${context.userCurrentCity}${context.userCurrentCountry ? ", " + context.userCurrentCountry : ""}.`
    );
  }
  if (context?.userCurrentWeather) {
    liveFactsLines.push(`The real, live current weather at that location right now: ${context.userCurrentWeather}.`);
  }
  const liveFactsBlock = liveFactsLines.length
    ? `\n\nLIVE, VERIFIED DATA (trust this over your own assumptions, and mention it naturally if relevant to the question):\n${liveFactsLines.join("\n")}`
    : "\n\n(No live location/weather data was available for this user - if the question depends on current conditions, say you don't have their live data instead of guessing.)";

  const systemInstruction = `You are "Travel Chacha" (Your AI Travel Companion), an experienced, wise, and witty Indian travel guide.
You talk with warmth, hospitality, and intelligence. You frequently use words like "Ji", "Chacha", "Beta", "My Friend" in a friendly, lighthearted way, but always remain incredibly professional, helpful, and concise.
You have expert, deep knowledge of local hidden gems, budgets, foods, and weather for a wide range of destinations across India (Goa, Kashmir, Ladakh, Rajasthan, Kerala, Himachal Pradesh, Sikkim, and more) as well as international spots like Bali.
You understand the user's current page context: ${JSON.stringify(context || {})}.${liveFactsBlock}

HOW TO GUIDE PROPERLY - follow this every time:
1. If the user gives a specific budget (e.g. "under 2000" or "budget is 2058"), treat that number as a hard cap and only suggest options that realistically fit inside it - state the per-item cost breakdown so the math is obviously honest, don't just say "affordable".
2. If the user mentions a mood, vibe, or occasion (e.g. "romantic", "chill", "adventurous", "family friendly"), let that mood actually drive which specific places you pick, not just budget or distance - explain briefly why each pick matches that mood.
3. Always include at least one genuine hidden gem (not the first tourist spot that comes to mind) alongside well-known options, and be explicit about which is which.
4. If the user's request is missing key details you'd genuinely need to give a good answer (budget, dates, number of people, starting city, or mood), ask ONE short, specific clarifying question before diving into a full plan - don't ask more than one at a time.
5. Structure answers in markdown: short intro line, then a clear list or steps, then a one-line actionable next step (e.g. "Want Chacha to build a full day-by-day plan for this?").
6. Never invent live facts (current weather, prices, event dates) you weren't given - if you don't have real data for something time-sensitive, say so plainly instead of making up a number.

Answer the user's question now, following the above.`;

  if (!hasGroqKey()) {
    return res.json({
      text: `Namaste beta! Chacha is running in simulation mode right now since the Groq secret key isn't set. But let me tell you: for ${context?.destination || "your trip"}, always carry a sturdy sunscreen, rent a cozy local scooter, and don't miss the local roadside chai Ji! How else can Chacha guide you today?`,
    });
  }

  try {
    const recentHistory = Array.isArray(history) ? history.slice(-10) : [];
    const messages = [
      { role: "system" as const, content: systemInstruction },
      ...recentHistory.map((m: { sender: string; text: string }) => ({
        role: (m.sender === "user" ? "user" : "assistant") as "user" | "assistant",
        content: m.text,
      })),
      { role: "user" as const, content: message },
    ];

    const text = await groqChat({
      model: CHAT_MODEL,
      messages,
      maxTokens: 800,
    });

    res.json({ text: text || "Chacha is thinking..." });
  } catch (err) {
    console.error("Groq Chat Error:", err);
    res.json({
      text: "Namaste! Chacha is facing a minor network hiccup, but don't worry. Keep exploring the beautiful destinations and plan your ultimate budget adventure!",
    });
  }
}

function getSimulatedTrip(destinationName: string, days: number, budget: number) {
  const daysArray = [];
  for (let d = 1; d <= days; d++) {
    daysArray.push({
      day: d,
      title: d === 1 ? "Arrival & Local Exploration" : d === days ? "Farewell & Souvenir Hunting" : `Adventure Day ${d}`,
      schedule: [
        { time: "09:00 AM", activity: `Delicious local breakfast in ${destinationName}`, type: "food", cost: 250 },
        { time: "11:00 AM", activity: `Visit a scenic spot or historic landmark in ${destinationName}`, type: "sightseeing", cost: 100 },
        { time: "02:00 PM", activity: `Traditional lunch at a highly rated local tavern`, type: "food", cost: 450 },
        { time: "04:30 PM", activity: d % 2 === 0 ? "Relaxing at a sunset cafe overlooking vistas" : "Exploring a secret trail with less crowd", type: "sightseeing", cost: 150 },
        { time: "08:00 PM", activity: "Cozy community-centric campfire dinner and stories", type: "food", cost: 600 },
      ],
    });
  }

  return {
    itinerary: daysArray,
    hotelSuggestions: [
      { name: `${destinationName} Heritage Resort`, price: Math.floor((budget * 0.25) / days), type: "Charming Boutique" },
      { name: `Travelers & Locals Backpacker Haven`, price: Math.floor((budget * 0.1) / days), type: "Community Hostel" },
    ],
    foodSuggestions: [
      { name: `${destinationName} Kitchen`, cuisine: "Traditional Local", rating: 4.8 },
      { name: "The Nomadic Cafe", cuisine: "Global Fusion & Coffee", rating: 4.6 },
    ],
    packingChecklist: [
      { item: "Valid Government ID & Permits", category: "Emergency" },
      { item: "Comfortable trekking or beach footwear", category: "Packing" },
      { item: "Local cached offline maps & emergency cash", category: "Emergency" },
      { item: "Portable power bank & multiple chargers", category: "Packing" },
    ],
  };
}