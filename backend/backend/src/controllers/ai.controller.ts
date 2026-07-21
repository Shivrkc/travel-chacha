import { Response } from "express";
import { getGeminiClient } from "../utils/geminiClient.js";
import { AuthedRequest } from "../middleware/auth.js";

export async function generateTrip(req: AuthedRequest, res: Response) {
  const { startingCity, destinationId, destinationName, budget, startDate, endDate, travelStyle, groupType, interests, transport } = req.body;

  const start = new Date(startDate);
  const end = new Date(endDate);
  const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1);

  const prompt = `You are "Travel Chacha" (Your AI Travel Companion), an expert, charming, and highly knowledgeable local travel advisor.
Generate a comprehensive, custom-tailored, exciting travel itinerary and trip plan in valid JSON format.
Starting City: ${startingCity}
Destination: ${destinationName} (ID: ${destinationId})
Travel Dates: ${startDate} to ${endDate} (${totalDays} Days)
Budget Cap: ₹${budget}
Travel Style: ${travelStyle}
Group Type: ${groupType}
Interests: ${interests ? interests.join(", ") : "Sightseeing, Local Food"}
Preferred Transport: ${transport}

The output MUST be a single, strict JSON object. No markdown syntax like "\`\`\`json" surrounding it, just pure valid JSON text.
The JSON must strictly conform to this TypeScript schema:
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
}

Ensure all estimated costs are realistic for the travel style (${travelStyle}) and total budget Cap of ₹${budget}. Focus heavily on recommending beautiful real attractions and local hidden gems for ${destinationName}.`;

  const gemini = getGeminiClient();
  if (!gemini) {
    console.log("No Gemini API key, using simulated planning");
    return res.json(getSimulatedTrip(destinationName, totalDays, budget));
  }

  try {
    const result = await gemini.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    const parsedData = JSON.parse(result.text || "{}");
    res.json(parsedData);
  } catch (err) {
    console.error("Gemini Generation Error:", err);
    res.json(getSimulatedTrip(destinationName, totalDays, budget));
  }
}

export async function askChacha(req: AuthedRequest, res: Response) {
  const { message, context } = req.body;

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

  const gemini = getGeminiClient();
  if (!gemini) {
    return res.json({
      text: `Namaste beta! Chacha is running in simulation mode right now since the Gemini secret key isn't set. But let me tell you: for ${context?.destination || "your trip"}, always carry a sturdy sunscreen, rent a cozy local scooter, and don't miss the local roadside chai Ji! How else can Chacha guide you today?`,
    });
  }

  try {
    const result = await gemini.models.generateContent({
      model: "gemini-3.5-flash",
      contents: message,
      config: { systemInstruction },
    });
    res.json({ text: result.text || "Chacha is thinking..." });
  } catch (err) {
    console.error("Gemini Chat Error:", err);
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
