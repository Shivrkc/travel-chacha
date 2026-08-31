import {
  BudgetItineraryPlanner,
} from "./BudgetItineraryPlanner.js";
import { DestinationKnowledgeService } from "./DestinationKnowledgeService.js";
import { RouteService } from "./dataset/RouteService.js";
import { DestinationService } from "./dataset/DestinationService.js";

/* ============================================================
   INPUT
   ============================================================ */

export interface DatasetTripInput {
  destination: string;
  budget: number;
  totalDays: number;
  nights: number;

  // All of these are selected by the user in the trip form.
  startingCity?: string;
  transport?: string;
  travelStyle?: string;
  groupType?: string;
  interests?: string[];

  // Optional: used only for day labels/date-aware filtering.
  startDate?: string;
  endDate?: string;
}

/* ============================================================
   OUTPUT
   ============================================================ */

export interface DatasetDay {
  day: number;
  date?: string;
  title: string;
  location: string;
  description: string;
  sourceFile: string;
  evidence?: any;
  estimatedCost?: number;
  costItems?: any[];

  // Frontend tracking fields.
  trackingId: string;
  completed: boolean;
}

export interface DatasetHotelOption {
  id: string;
  name: string;
  pricePerNight: number;
  totalStayCost: number;
  category: string;
  sourceFile: string;
  evidence?: any;
  selected: boolean;
}

export interface DatasetFoodOption {
  id: string;
  name: string;
  price: number;
  quantity: number;
  totalCost: number;
  pricingType: "per_day" | "per_person" | "trip_total" | "explicit";
  sourceFile: string;
  evidence?: any;
  selected: boolean;
}

export interface DatasetHiddenGem {
  id: string;
  name: string;
  description: string;
  bestTime: string;
  approximateCost: string | number;
  sourceFile: string;
  evidence?: any;
  visited: boolean;
}

export interface DatasetPackingItem {
  id: string;
  item: string;
  category: string;
  sourceFile: string;
  evidence?: any;
  checked: boolean;
}

export interface DatasetTravelTip {
  id: string;
  question?: string;
  answer?: string;
  tip?: string;
  sourceFile: string;
  evidence?: any;
}

export interface DatasetTripPlan {
  destination: string;
  budget: number;
  days: number;
  nights: number;

  startingCity?: string;
  transport?: string;
  travelStyle?: string;
  groupType?: string;
  interests?: string[];

  itinerary: DatasetDay[];

  // Dataset-backed sections consumed directly by the frontend.
  hotelOptions: DatasetHotelOption[];
  foodOptions: DatasetFoodOption[];
  hiddenGems: DatasetHiddenGem[];
  packingChecklist: DatasetPackingItem[];
  travelTips: DatasetTravelTip[];

  tracking: {
    mode: "automatic" | "manual";
    completedDays: number[];
    selectedHotels: string[];
    selectedFood: string[];
    visitedHiddenGems: string[];
  };

  /*
   * Persistable selection fields. They start empty because the planner
   * must never silently choose a hotel or restaurant on the user's behalf.
   */
  selectedHotelIds?: string[];
  selectedFoodIds?: string[];

  selectedExpenses: any[];

  estimatedCost: number;
  remainingBudget: number;

  isWithinBudget: boolean;
  overBy: number;

  routeTransportCost?: number | null;
  routeTravelTime?: string | null;
  routeNote?: string | null;

  sourcesUsed: string[];
}

/* ============================================================
   NORMALIZATION
   ============================================================ */

function normalize(value: any): string {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[\s\-\/]+/g, "_");
}

function text(value: any): string {
  return String(value ?? "").toLowerCase().trim();
}

function cleanText(value: any): string {
  return text(value).replace(/[^a-z0-9\u0900-\u097f\s_-]/gi, " ");
}

/* ============================================================
   CATEGORY HELPERS
   ============================================================ */

function isAccommodation(category: string): boolean {
  const value = normalize(category);

  return [
    "accommodation",
    "hotel",
    "stay",
    "lodging",
    "resort",
  ].some((x) => value.includes(x));
}

function isFood(category: string): boolean {
  const value = normalize(category);

  return [
    "food",
    "food_beverage",
    "restaurant",
    "meal",
    "dining",
  ].some((x) => value.includes(x));
}

function isTransport(category: string): boolean {
  const value = normalize(category);

  return [
    "transport",
    "transportation",
    "bus",
    "train",
    "flight",
    "air",
    "taxi",
    "cab",
    "scooter",
    "bike",
    "car",
    "vehicle",
    "rail",
  ].some((x) => value.includes(x));
}

function isActivity(category: string): boolean {
  const value = normalize(category);

  return [
    "activity",
    "activity_fee",
    "water_sport",
    "water_sports",
    "equipment_rental",
    "adventure",
    "rental",
  ].some((x) => value.includes(x));
}

function isAttraction(category: string): boolean {
  const value = normalize(category);

  return [
    "attraction",
    "attraction_fee",
    "sightseeing",
    "entry_fee",
    "parking",
    "monument",
    "heritage",
  ].some((x) => value.includes(x));
}

/* ============================================================
   DATASET PRICE / RENTAL SEMANTICS
   ============================================================ */

/*
 * Any paid rental must be backed by an explicit dataset price.
 * This is intentionally generic: scooter, bike, car, equipment,
 * water-sport gear, camera, cycle, etc. are all handled by the same rule.
 */
const RENTAL_TERMS = [
  "rent",
  "rental",
  "renting",
  "hire",
  "hiring",
  "leased",
  "lease",
  "equipment_rental",
  "scooter_rent",
  "bike_rent",
  "car_rent",
];

const PAID_PRICE_TERMS = [
  "ticket",
  "entry_fee",
  "entry_ticket",
  "admission",
  "fee",
  "charge",
  "paid",
];

function isRentalExpense(expense: any): boolean {
  const category = normalize(expense?.category ?? "");
  const subcategory = normalize(expense?.subcategory ?? "");
  const value = getExpenseText(expense);

  /*
   * Do not limit rentals to one category. A dataset may store a rental
   * under activity, equipment_rental, transport, local_transport, or a
   * destination-specific category. The explicit rental wording is the
   * authoritative signal.
   */
  return (
    RENTAL_TERMS.some((term) => value.includes(term)) ||
    RENTAL_TERMS.some((term) => subcategory.includes(term)) ||
    category.includes("rental") ||
    category.includes("rent") ||
    category.includes("hire")
  );
}

function isPaidPriceExpense(expense: any): boolean {
  const category = normalize(expense?.category ?? "");
  const value = getExpenseText(expense);

  return (
    isRentalExpense(expense) ||
    isAttraction(category) ||
    isActivity(category) ||
    PAID_PRICE_TERMS.some((term) => value.includes(term))
  );
}

function dayRequiresRentalPrice(day: DatasetDay): boolean {
  const value = cleanText(
    [day.title, day.location, day.description, day.sourceFile]
      .filter(Boolean)
      .join(" ")
  );

  return RENTAL_TERMS.some((term) => value.includes(term));
}

function rentalMatchScore(expense: any, day: DatasetDay): number {
  if (!isRentalExpense(expense)) return Number.NEGATIVE_INFINITY;

  const expenseText = getExpenseText(expense);
  const dayText = cleanText(
    [day.title, day.location, day.description, day.sourceFile]
      .filter(Boolean)
      .join(" ")
  );

  let score = 0;

  /* Generic rental match is mandatory. */
  score += 50;

  /* Match the actual rental object, e.g. scooter/bike/car/equipment. */
  const objectTerms = [
    "scooter",
    "bike",
    "bicycle",
    "motorbike",
    "motorcycle",
    "car",
    "vehicle",
    "cycle",
    "equipment",
    "gear",
    "kayak",
    "camera",
    "boat",
    "jeep",
  ];

  for (const term of objectTerms) {
    if (dayText.includes(term) && expenseText.includes(term)) {
      score += 80;
    }
  }

  /*
   * If the day names a concrete rental object, require that same object
   * in the priced dataset record. This prevents a scooter day from being
   * assigned an unrelated boat/car/equipment rental merely because both
   * records contain the word "rental".
   */
  const mentionedObjects = objectTerms.filter((term) =>
    dayText.includes(term)
  );

  if (
    mentionedObjects.length > 0 &&
    !mentionedObjects.some((term) =>
      expenseText.includes(term)
    )
  ) {
    return Number.NEGATIVE_INFINITY;
  }

  /* Strong destination/day semantic relation. */
  score += preferenceScore(
    expenseText,
    dayText.split(/\s+/).filter((x) => x.length >= 4)
  );

  /* Same source file is strong evidence that both records belong together. */
  if (
    String(expense?.sourceFile ?? "").trim().toLowerCase() ===
    String(day.sourceFile ?? "").trim().toLowerCase()
  ) {
    score += 40;
  }

  return score;
}

/* ============================================================
   DATA VALIDATION
   ============================================================ */

function numberOrZero(value: any): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const cleaned = value.replace(/[₹â‚¹,\s]/g, "");
    const match = cleaned.match(/\d+(?:\.\d+)?/);

    if (match) {
      const n = Number(match[0]);
      return Number.isFinite(n) ? n : 0;
    }
  }

  return 0;
}

function getExpenseText(expense: any): string {
  return cleanText(
    [
      expense?.name,
      expense?.category,
      expense?.subcategory,
      expense?.description,
      expense?.sourceFile,
      expense?.evidence?.source_quote,
      expense?.evidence?.exact_claim,
      expense?.evidence?.data_origin,
    ]
      .filter(Boolean)
      .join(" ")
  );
}

function isValidExpense(expense: any): boolean {
  const cost = numberOrZero(expense?.cost);

  if (!Number.isFinite(cost) || cost <= 0) {
    return false;
  }

  const uncertaintyText = cleanText(
    [
      expense?.name,
      expense?.description,
      expense?.evidence?.uncertainty,
      expense?.evidence?.confidence,
    ]
      .filter(Boolean)
      .join(" ")
  );

  const rejectedWords = [
    "uncertain",
    "conflicting",
    "asr_typo",
    "typo",
    "unclear",
    "artifact",
    "low_confidence",
  ];

  if (rejectedWords.some((word) => uncertaintyText.includes(word))) {
    return false;
  }

  /*
   * If extraction explicitly says that the amount is not explicit,
   * do not use it for a hard budget calculation.
   */
  const origin = text(
    expense?.evidence?.data_origin ??
      expense?.evidence?.extraction_type ??
      ""
  );

  if (origin && !origin.includes("explicit")) {
    return false;
  }

  return true;
}

/* ============================================================
   FOOD SEMANTICS
   ============================================================ */

function isNonMealFood(expense: any): boolean {
  const value = getExpenseText(expense);

  return [
    "beer",
    "alcohol",
    "wine",
    "whisky",
    "whiskey",
    "vodka",
    "rum",
    "cocktail",
    "beverage_only",
    "dessert",
    "gulab_jamun",
    "ice_cream",
  ].some((word) => value.includes(word));
}

function isFoodBudgetRecord(expense: any): boolean {
  if (!isFood(String(expense?.category ?? ""))) {
    return false;
  }

  if (isNonMealFood(expense)) {
    return false;
  }

  const value = getExpenseText(expense);

  return [
    "per_day",
    "per_person",
    "food_cost",
    "food_budget",
    "food_and_drink_cost",
    "food_drink_cost",
    "for_2_days",
    "for_3_days",
    "for_4_days",
    "for_5_days",
    "for_6_days",
    "for_7_days",
    "total_for_the_trip",
    "entire_trip",
  ].some((word) => value.includes(word));
}

function isTripTotalFood(expense: any): boolean {
  const value = getExpenseText(expense);

  return [
    "for_2_days",
    "for_3_days",
    "for_4_days",
    "for_5_days",
    "for_6_days",
    "for_7_days",
    "total_for_the_trip",
    "entire_trip",
  ].some((word) => value.includes(word));
}

function isPerDayFood(expense: any): boolean {
  const value = getExpenseText(expense);

  return value.includes("per_day");
}

function isPerPersonFood(expense: any): boolean {
  const value = getExpenseText(expense);

  return value.includes("per_person");
}

/* ============================================================
   USER PREFERENCE MATCHING
   ============================================================ */

const INTEREST_ALIASES: Record<string, string[]> = {
  beach: [
    "beach",
    "sea",
    "coast",
    "shore",
    "waterfront",
    "sunset",
  ],
  nature: [
    "nature",
    "waterfall",
    "forest",
    "wildlife",
    "river",
    "lake",
    "island",
    "mountain",
    "viewpoint",
  ],
  "hidden gems": [
    "hidden_gem",
    "hidden_gems",
    "offbeat",
    "secret",
    "lesser_known",
    "local",
    "underrated",
  ],
  cafes: [
    "cafe",
    "cafes",
    "coffee",
    "bakery",
    "brunch",
    "dessert",
  ],
  nightlife: [
    "nightlife",
    "club",
    "party",
    "bar",
    "casino",
    "night",
  ],
  snow: [
    "snow",
    "snowfall",
    "ski",
    "winter",
    "glacier",
  ],
  temples: [
    "temple",
    "church",
    "mosque",
    "monastery",
    "shrine",
    "spiritual",
    "pilgrimage",
  ],
  adventure: [
    "adventure",
    "trek",
    "trekking",
    "water_sport",
    "water_sports",
    "rafting",
    "kayak",
    "parasailing",
    "scuba",
    "diving",
    "zipline",
  ],
  heritage: [
    "heritage",
    "fort",
    "palace",
    "museum",
    "historic",
    "history",
    "old_town",
  ],
  shopping: [
    "shopping",
    "market",
    "bazaar",
    "mall",
    "handicraft",
  ],
  food: [
    "food",
    "restaurant",
    "cuisine",
    "meal",
    "street_food",
    "local_food",
  ],
};

const STYLE_ALIASES: Record<string, string[]> = {
  leisure: [
    "beach",
    "cafe",
    "sunset",
    "relax",
    "relaxed",
    "nature",
    "scenic",
    "sightseeing",
  ],
  adventure: [
    "adventure",
    "trek",
    "water_sport",
    "water_sports",
    "rafting",
    "kayak",
    "scuba",
    "diving",
    "parasailing",
    "activity",
  ],
  spiritual: [
    "temple",
    "church",
    "mosque",
    "monastery",
    "shrine",
    "spiritual",
    "pilgrimage",
  ],
  cultural: [
    "heritage",
    "fort",
    "museum",
    "history",
    "culture",
    "market",
    "local",
  ],
  luxury: [
    "resort",
    "luxury",
    "spa",
    "premium",
    "fine_dining",
    "private",
  ],
  budget: [
    "free",
    "budget",
    "market",
    "street_food",
    "local",
    "walking",
  ],
  family: [
    "family",
    "park",
    "nature",
    "museum",
    "sightseeing",
    "safe",
  ],
  romantic: [
    "sunset",
    "beach",
    "cafe",
    "scenic",
    "romantic",
    "couple",
    "viewpoint",
  ],
};

/*
 * User group labels are used as preference signals only.
 * We never invent a group size multiplier from "Friends",
 * "Family", etc. because the form does not provide a numeric count.
 */
const GROUP_ALIASES: Record<string, string[]> = {
  solo: ["solo", "single", "backpacker"],
  couple: ["couple", "romantic", "honeymoon", "two_people"],
  friends: ["friends", "group", "friends_group"],
  family: ["family", "kids", "children", "family_friendly"],
  other: [],
};

function getPreferenceTokens(
  interests: string[] = [],
  travelStyle = "",
  groupType = ""
): string[] {
  const tokens = new Set<string>();

  for (const interest of interests) {
    const key = text(interest);
    tokens.add(key);

    for (const alias of INTEREST_ALIASES[key] ?? []) {
      tokens.add(alias);
    }
  }

  const styleKey = text(travelStyle);

  if (styleKey) {
    tokens.add(styleKey);

    for (const alias of STYLE_ALIASES[styleKey] ?? []) {
      tokens.add(alias);
    }
  }

  const groupKey = text(groupType);

  if (groupKey) {
    tokens.add(groupKey);

    for (const alias of GROUP_ALIASES[groupKey] ?? []) {
      tokens.add(alias);
    }
  }

  return [...tokens].filter(Boolean);
}

function preferenceScore(
  candidateText: string,
  tokens: string[]
): number {
  const value = cleanText(candidateText);

  let score = 0;

  for (const token of tokens) {
    const normalized = cleanText(token);

    if (!normalized) continue;

    if (value.includes(normalized)) {
      score += 30;
    }

    /*
     * Token-level fallback for phrases such as "hidden gems".
     */
    for (const part of normalized.split(/\s+/)) {
      if (part.length >= 4 && value.includes(part)) {
        score += 8;
      }
    }
  }

  return score;
}

/* ============================================================
   ITINERARY SCORING
   ============================================================ */

function scoreItinerary(
  item: any,
  interests: string[],
  travelStyle: string,
  groupType: string
): number {
  const candidateText = [
    item?.title,
    item?.location,
    item?.description,
    item?.category,
    item?.tags,
    item?.sourceFile,
  ]
    .filter(Boolean)
    .join(" ");

  const tokens = getPreferenceTokens(
    interests,
    travelStyle,
    groupType
  );

  let score = preferenceScore(candidateText, tokens);

  const value = cleanText(candidateText);

  /*
   * Dataset-backed records are always preferred.
   */
  if (item?.evidence) score += 20;
  if (item?.description) score += 5;
  if (item?.sourceFile) score += 5;

  /*
   * Small generic quality signals. These do NOT override explicit
   * user interests.
   */
  const qualityWords = [
    "beach",
    "heritage",
    "sunset",
    "waterfall",
    "fort",
    "temple",
    "nature",
    "sightseeing",
    "hidden",
    "local",
  ];

  for (const word of qualityWords) {
    if (value.includes(word)) score += 2;
  }

  return score;
}

/* ============================================================
   UNIQUE RECORDS
   ============================================================ */

function uniqueByTitle(items: any[]): any[] {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = String(
      item?.title ??
        item?.location ??
        item?.name ??
        ""
    )
      .trim()
      .toLowerCase();

    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function expenseKey(expense: any): string {
  return [
    expense?.sourceFile ?? "",
    expense?.name ?? "",
    expense?.cost ?? "",
    expense?.category ?? "",
  ]
    .join("|")
    .toLowerCase();
}

/* ============================================================
   TRANSPORT MATCHING
   ============================================================ */

function transportTokens(transport: string): string[] {
  const value = text(transport);

  if (!value) return [];

  if (
    value.includes("flight") ||
    value.includes("fly") ||
    value.includes("air")
  ) {
    return [
      "flight",
      "air",
      "airfare",
      "airline",
      "airport",
    ];
  }

  if (
    value.includes("train") ||
    value.includes("rail")
  ) {
    return [
      "train",
      "rail",
      "railway",
      "irctc",
    ];
  }

  if (value.includes("bus")) {
    return [
      "bus",
      "volvo",
      "coach",
    ];
  }

  if (
    value.includes("taxi") ||
    value.includes("cab")
  ) {
    return [
      "taxi",
      "cab",
      "car",
    ];
  }

  if (
    value.includes("scooter") ||
    value.includes("bike")
  ) {
    return [
      "scooter",
      "bike",
      "motorbike",
    ];
  }

  if (value.includes("car")) {
    return [
      "car",
      "vehicle",
    ];
  }

  return [
    value,
  ];
}

function transportMatchScore(
  expense: any,
  transport: string
): number {
  const tokens = transportTokens(transport);

  if (!tokens.length) return 0;

  const value = getExpenseText(expense);

  let score = 0;

  for (const token of tokens) {
    if (value.includes(token)) {
      score += 50;
    }
  }

  return score;
}

/* ============================================================
   BUDGET / QUALITY SCORING
   ============================================================ */

/*
 * We do NOT use fixed "₹10K / ₹20K / ₹30K" plans.
 *
 * Every budget amount follows the same algorithm.
 *
 * A higher-priced verified option is allowed only when:
 * 1. it still fits the hard budget, and
 * 2. it materially improves relevance/quality.
 *
 * Price alone can never make an item win.
 */

function affordabilityScore(
  cost: number,
  remainingBudget: number
): number {
  if (
    !Number.isFinite(cost) ||
    cost <= 0 ||
    cost > remainingBudget
  ) {
    return Number.NEGATIVE_INFINITY;
  }

  /*
   * Small preference for using available budget, but never enough
   * to beat a much more relevant dataset record.
   */
  const utilization = cost / Math.max(1, remainingBudget);

  return Math.min(15, utilization * 15);
}

function rankExpense(
  expense: any,
  remainingBudget: number,
  preference: number,
  extraScore = 0
): number {
  const cost = numberOrZero(expense?.cost);

  if (cost <= 0 || cost > remainingBudget) {
    return Number.NEGATIVE_INFINITY;
  }

  return (
    preference * 10 +
    extraScore +
    affordabilityScore(cost, remainingBudget)
  );
}

/* ============================================================
   DATE HELPERS
   ============================================================ */

function getDateForDay(
  startDate: string | undefined,
  day: number
): string | undefined {
  if (!startDate) return undefined;

  const start = new Date(startDate);

  if (Number.isNaN(start.getTime())) {
    return undefined;
  }

  start.setDate(start.getDate() + day - 1);

  return start.toISOString().slice(0, 10);
}

/* ============================================================
   AUTHORITATIVE INTER-CITY ROUTE COST
   ============================================================ */

function getRouteEstimatedCost(
  routeRecord: any,
  transport: string
): {
  cost: number | null;
  available: boolean;
  travelTime?: string | null;
  note?: string | null;
} {
  if (!routeRecord) {
    return {
      cost: null,
      available: false,
      travelTime: null,
      note: null,
    };
  }

  const mode = text(transport);
  let costData: any = null;
  let travelTime: string | null = null;

  if (
    mode.includes("flight") ||
    mode.includes("fly") ||
    mode.includes("air")
  ) {
    costData = routeRecord.flight_cost_estimate;
    travelTime =
      routeRecord.flight_travel_time ??
      routeRecord.flight_time ??
      routeRecord.air_travel_time ??
      null;
  } else if (
    mode.includes("train") ||
    mode.includes("rail")
  ) {
    costData = routeRecord.train_cost_estimate;
    travelTime =
      routeRecord.train_travel_time ??
      routeRecord.train_time ??
      routeRecord.rail_travel_time ??
      null;
  } else if (
    mode.includes("bus") ||
    mode.includes("volvo")
  ) {
    costData = routeRecord.bus_cost_estimate;
    travelTime =
      routeRecord.bus_travel_time ??
      routeRecord.bus_time ??
      null;
  } else if (
    mode.includes("taxi") ||
    mode.includes("cab") ||
    mode.includes("car")
  ) {
    costData =
      routeRecord.taxi_cost_estimate ??
      routeRecord.cab_cost_estimate ??
      routeRecord.car_cost_estimate ??
      null;
    travelTime =
      routeRecord.taxi_travel_time ??
      routeRecord.cab_travel_time ??
      routeRecord.car_travel_time ??
      null;
  }

  if (!travelTime) {
    const combined = String(
      routeRecord.approximate_travel_time ?? ""
    ).trim();

    if (combined) {
      const parts = combined
        .split("/")
        .map((part: string) => part.trim())
        .filter(Boolean);

      if (
        mode.includes("flight") ||
        mode.includes("fly") ||
        mode.includes("air")
      ) {
        travelTime =
          parts.find((part: string) =>
            /air|flight|fly/i.test(part)
          ) ?? null;
      } else if (
        mode.includes("train") ||
        mode.includes("rail")
      ) {
        travelTime =
          parts.find((part: string) =>
            /train|rail/i.test(part)
          ) ?? null;
      } else if (
        mode.includes("bus") ||
        mode.includes("volvo")
      ) {
        travelTime =
          parts.find((part: string) =>
            /bus|volvo/i.test(part)
          ) ?? null;
      }
    }
  }

  if (!costData) {
    return {
      cost: null,
      available: false,
      travelTime,
      note: null,
    };
  }

  const min = numberOrZero(costData.min);
  const max = numberOrZero(costData.max);

  const midpoint =
    min > 0 && max > 0
      ? Math.round((min + max) / 2)
      : min > 0
        ? min
        : max > 0
          ? max
          : 0;

  if (midpoint <= 0) {
    return {
      cost: null,
      available: false,
      travelTime,
      note: costData.note ?? null,
    };
  }

  return {
    cost: midpoint,
    available: true,
    travelTime,
    note: costData.note ?? null,
  };
}

function isMainInterCityTransport(expense: any): boolean {
  const category = normalize(
    expense?.category ?? ""
  );

  return (
    isTransport(category) &&
    !category.includes("local_transport") &&
    !category.includes("localtransport")
  );
}

/* ============================================================
   DATASET-ONLY SECTION HELPERS
   ============================================================ */

function stableId(
  prefix: string,
  value: any,
  index: number
): string {
  const raw = String(
    value?.id ??
      value?._id ??
      value?.slug ??
      value?.name ??
      value?.title ??
      value?.foodName ??
      `${prefix}_${index}`
  )
    .trim()
    .toLowerCase();

  return `${prefix}_${raw.replace(/[^a-z0-9_-]+/g, "_")}_${index}`;
}

/*
 * Selection IDs must survive planner -> activation -> dashboard.
 *
 * The frontend restores selections using the dataset item's real id/_id
 * (with name/slug as legacy fallback). The old planner added a generated
 * suffix such as "_0", which made a saved hotel/food selection impossible
 * to match after activation. Keep a deterministic ID here.
 */
function stableOptionId(
  value: any,
  fallbackName: string
): string {
  const explicit =
    value?.id ??
    value?._id ??
    value?.datasetId ??
    value?.dataset_id ??
    value?.slug ??
    value?.code;

  if (explicit !== undefined && explicit !== null) {
    const id = String(explicit).trim();
    if (id) return id;
  }

  const name = String(
    value?.name ??
      value?.hotelName ??
      value?.hotel_name ??
      value?.restaurantName ??
      value?.restaurant_name ??
      value?.foodName ??
      fallbackName ??
      ""
  ).trim();

  if (name) {
    return name.toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
  }

  return fallbackName;
}

function asArray(value: any): any[] {
  return Array.isArray(value) ? value : [];
}

function firstNonEmptyString(...values: any[]): string {
  for (const value of values) {
    const result = String(value ?? "").trim();
    if (result) return result;
  }
  return "";
}

function collectArrayByKeys(
  sources: any[],
  keys: string[]
): Array<{ item: any; sourceFile: string; evidence?: any }> {
  const wanted = new Set(
    keys.map((key) => normalize(key))
  );

  const result: Array<{
    item: any;
    sourceFile: string;
    evidence?: any;
  }> = [];

  for (const source of sources) {
    const data = source?.data ?? {};

    for (const key of Object.keys(data)) {
      if (!wanted.has(normalize(key))) continue;

      for (const item of asArray(data[key])) {
        result.push({
          item,
          sourceFile: String(source?.sourceFile ?? ""),
          evidence: item?.evidence,
        });
      }
    }
  }

  return result;
}

function buildDatasetSections(
  sources: any[],
  validExpenses: any[],
  totalDays: number,
  nights: number
): {
  hotelOptions: DatasetHotelOption[];
  foodOptions: DatasetFoodOption[];
  hiddenGems: DatasetHiddenGem[];
  packingChecklist: DatasetPackingItem[];
  travelTips: DatasetTravelTip[];
} {
  /*
   * IMPORTANT:
   * These sections are built ONLY from MongoDB DestinationKnowledge
   * records or already validated expenses. No fallback text, fake
   * place, guessed price, or external API is used.
   */

  // -------------------- HOTELS --------------------
  const accommodationExpenses = validExpenses
    .filter((expense) =>
      isAccommodation(
        String(expense?.category ?? "")
      )
    )
    .filter((expense) => numberOrZero(expense?.cost) > 0);

  const hotelRaw = collectArrayByKeys(
    sources,
    [
      "hotels",
      "hotelSuggestions",
      "accommodations",
      "stays",
      "lodging",
    ]
  );

  const hotelOptions: DatasetHotelOption[] = [];

  const hotelSeen = new Set<string>();

  const addHotel = (
    name: string,
    pricePerNight: number,
    category: string,
    sourceFile: string,
    evidence?: any,
    originalItem?: any
  ) => {
    if (!name || pricePerNight <= 0) return;

    const key = `${name.toLowerCase()}|${pricePerNight}`;

    if (hotelSeen.has(key)) return;

    hotelSeen.add(key);

    hotelOptions.push({
      id: stableOptionId(originalItem, name),
      name,
      pricePerNight,
      totalStayCost:
        pricePerNight * Math.max(0, nights),
      category: category || "accommodation",
      sourceFile,
      evidence,
      selected: false,
    });
  };

  for (const record of hotelRaw) {
    const item = record.item;

    addHotel(
      firstNonEmptyString(
        item?.name,
        item?.hotel_name,
        item?.hotelName,
        item?.property_name
      ),
      numberOrZero(
        item?.price_per_night_inr ??
          item?.price_per_night ??
          item?.nightly_price ??
          item?.price ??
          item?.cost ??
          item?.amount
      ),
      firstNonEmptyString(
        item?.category,
        item?.type,
        "accommodation"
      ),
      record.sourceFile,
      record.evidence,
      item
    );
  }

  /*
   * If the MongoDB source does not contain a separate hotels array,
   * use validated accommodation expenses. These are still dataset
   * records and therefore remain safe.
   */
  for (const expense of accommodationExpenses) {
    addHotel(
      String(expense?.name ?? "").trim(),
      numberOrZero(expense?.cost),
      String(expense?.category ?? "accommodation"),
      String(expense?.sourceFile ?? ""),
      expense?.evidence,
      expense
    );
  }

  // -------------------- FOOD --------------------
  const foodRaw = collectArrayByKeys(
    sources,
    [
      "restaurants",
      "foodSuggestions",
      "foods",
      "food",
      "local_food",
    ]
  );

  const foodOptions: DatasetFoodOption[] = [];
  const foodSeen = new Set<string>();

  const addFood = (
    name: string,
    price: number,
    quantity: number,
    pricingType: DatasetFoodOption["pricingType"],
    sourceFile: string,
    evidence?: any,
    originalItem?: any
  ) => {
    if (!name || price <= 0 || quantity <= 0) return;

    const totalCost = price * quantity;
    const key = `${name.toLowerCase()}|${price}|${pricingType}`;

    if (foodSeen.has(key)) return;

    foodSeen.add(key);

    foodOptions.push({
      id: stableOptionId(originalItem, name),
      name,
      price,
      quantity,
      totalCost,
      pricingType,
      sourceFile,
      evidence,
      selected: false,
    });
  };

  for (const record of foodRaw) {
    const item = record.item;

    const price = numberOrZero(
      item?.avg_cost_per_person_inr ??
        item?.average_cost_per_person_inr ??
        item?.price_per_person_inr ??
        item?.price_per_person ??
        item?.avg_cost_inr ??
        item?.price ??
        item?.cost ??
        item?.amount
    );

    const explicitPricingText = getExpenseText(item);

    const pricingType: DatasetFoodOption["pricingType"] =
      explicitPricingText.includes("per_day")
        ? "per_day"
        : explicitPricingText.includes("per_person")
          ? "per_person"
          : explicitPricingText.includes("for_2_days") ||
              explicitPricingText.includes("for_3_days") ||
              explicitPricingText.includes("for_4_days") ||
              explicitPricingText.includes("for_5_days") ||
              explicitPricingText.includes("for_6_days") ||
              explicitPricingText.includes("for_7_days") ||
              explicitPricingText.includes("total_for_the_trip") ||
              explicitPricingText.includes("entire_trip")
            ? "trip_total"
            : "explicit";

    const quantity =
      pricingType === "per_day"
        ? totalDays
        : 1;

    addFood(
      firstNonEmptyString(
        item?.name,
        item?.restaurant_name,
        item?.restaurantName,
        item?.foodName,
        item?.item_description,
        item?.dish
      ),
      price,
      quantity,
      pricingType,
      record.sourceFile,
      record.evidence,
      item
    );
  }

  /*
   * Validated food budget records are the authoritative fallback when
   * a restaurant-specific source is not available.
   */
  for (const expense of validExpenses.filter(isFoodBudgetRecord)) {
    const quantity =
      isTripTotalFood(expense)
        ? 1
        : isPerDayFood(expense)
          ? totalDays
          : 1;

    addFood(
      String(expense?.name ?? "").trim(),
      numberOrZero(expense?.cost),
      quantity,
      isTripTotalFood(expense)
        ? "trip_total"
        : isPerDayFood(expense)
          ? "per_day"
          : isPerPersonFood(expense)
            ? "per_person"
            : "explicit",
      String(expense?.sourceFile ?? ""),
      expense?.evidence,
      expense
    );
  }

  // -------------------- HIDDEN GEMS --------------------
  const hiddenGemRaw = collectArrayByKeys(
    sources,
    [
      "hidden_gems",
      "hiddenGems",
      "hidden_gem",
    ]
  );

  const hiddenGems: DatasetHiddenGem[] = [];
  const gemSeen = new Set<string>();

  for (const record of hiddenGemRaw) {
    const item = record.item;

    const name = firstNonEmptyString(
      item?.name,
      item?.title
    );

    if (!name) continue;

    const key = name.toLowerCase();
    if (gemSeen.has(key)) continue;
    gemSeen.add(key);

    hiddenGems.push({
      id: stableId("gem", name, hiddenGems.length),
      name,
      description: firstNonEmptyString(
        item?.description,
        item?.details
      ),
      bestTime: firstNonEmptyString(
        item?.best_time,
        item?.bestTime,
        item?.best_time_to_visit
      ),
      approximateCost:
        item?.approximate_cost ??
        item?.approximateCost ??
        item?.cost ??
        "",
      sourceFile: record.sourceFile,
      evidence: record.evidence,
      visited: false,
    });
  }

  // -------------------- PACKING --------------------
  const packingRaw = collectArrayByKeys(
    sources,
    [
      "packing_guides",
      "packingGuides",
      "packing_guide",
      "packingGuide",
      "packing",
    ]
  );

  const packingChecklist: DatasetPackingItem[] = [];
  const packingSeen = new Set<string>();

  const addPacking = (
    value: any,
    category: string,
    sourceFile: string,
    evidence?: any
  ) => {
    const item = String(value ?? "").trim();

    if (!item) return;

    const key = item.toLowerCase();

    if (packingSeen.has(key)) return;
    packingSeen.add(key);

    packingChecklist.push({
      id: stableId("packing", item, packingChecklist.length),
      item,
      category: category || "Packing",
      sourceFile,
      evidence,
      checked: false,
    });
  };

  for (const record of packingRaw) {
    const item = record.item;

    const groups: Array<[string, any]> = [
      ["Clothing", item?.clothes],
      ["Health", item?.medicines],
      ["Electronics", item?.electronics],
      ["Accessories", item?.accessories],
      ["Documents", item?.documents],
    ];

    for (const [category, values] of groups) {
      for (const value of asArray(values)) {
        addPacking(
          value,
          category,
          record.sourceFile,
          record.evidence
        );
      }
    }

    /*
     * Some datasets may store packing items directly as:
     * { item: "...", category: "..." }
     */
    if (item?.item) {
      addPacking(
        item.item,
        firstNonEmptyString(
          item?.category,
          "Packing"
        ),
        record.sourceFile,
        record.evidence
      );
    }
  }

  // -------------------- TIPS / FAQ --------------------
  const tipsRaw = collectArrayByKeys(
    sources,
    [
      "faqs",
      "faq",
      "travelTips",
      "travel_tips",
      "tips",
      "practicalInformation",
      "practical_information",
    ]
  );

  const travelTips: DatasetTravelTip[] = [];
  const tipSeen = new Set<string>();

  for (const record of tipsRaw) {
    const item = record.item;

    const question = firstNonEmptyString(
      item?.q,
      item?.question
    );

    const answer = firstNonEmptyString(
      item?.a,
      item?.answer
    );

    const tip = firstNonEmptyString(
      item?.tip,
      item?.description
    );

    const identity =
      `${question}|${answer}|${tip}`.toLowerCase();

    if (!identity.replace(/\|/g, "").trim()) continue;
    if (tipSeen.has(identity)) continue;

    tipSeen.add(identity);

    travelTips.push({
      id: stableId(
        "tip",
        question || answer || tip,
        travelTips.length
      ),
      question: question || undefined,
      answer: answer || undefined,
      tip: tip || undefined,
      sourceFile: record.sourceFile,
      evidence: record.evidence,
    });
  }

  return {
    hotelOptions,
    foodOptions,
    hiddenGems,
    packingChecklist,
    travelTips,
  };
}

/* ============================================================
   MAIN DATASET ITINERARY BUILDER
   ============================================================ */

export async function buildDatasetItinerary(
  input: DatasetTripInput
): Promise<DatasetTripPlan> {

  /* ==========================================================
     1. VALIDATE USER INPUT
     ========================================================== */

  const destination =
    text(input.destination);

  const budget =
    numberOrZero(input.budget);

  const totalDays =
    Math.max(
      1,
      Math.floor(numberOrZero(input.totalDays))
    );

  const nights =
    Math.max(
      0,
      Math.floor(numberOrZero(input.nights))
    );

  const interests =
    Array.isArray(input.interests)
      ? input.interests.filter(Boolean).map(String)
      : [];

  const transport =
    String(input.transport ?? "").trim();

  const travelStyle =
    String(input.travelStyle ?? "").trim();

  const groupType =
    String(input.groupType ?? "").trim();

  if (!destination) {
    throw new Error("Destination is required.");
  }

  if (!Number.isFinite(budget) || budget <= 0) {
    throw new Error("Budget must be greater than zero.");
  }

  if (totalDays <= 0) {
    throw new Error("Trip duration must be greater than zero.");
  }

  if (nights < 0) {
    throw new Error("Nights cannot be negative.");
  }

  /*
   * Keep the user's selections visible in logs. This makes it much
   * easier to verify that the backend is not replacing form values.
   */
  console.log(
    `[DatasetPlanner] User request: destination=${destination}, ` +
      `budget=₹${budget}, days=${totalDays}, nights=${nights}, ` +
      `startingCity=${input.startingCity ?? ""}, ` +
      `transport=${transport}, ` +
      `travelStyle=${travelStyle}, ` +
      `groupType=${groupType}, ` +
      `interests=${interests.join(", ")}`
  );

  /* ==========================================================
     2. LOAD ONLY VERIFIED MONGODB KNOWLEDGE
     ========================================================== */

  const knowledge =
    await BudgetItineraryPlanner.plan({
      destination,
      budget,
      totalDays,
      nights,
      startingCity: input.startingCity,
      transport,
      travelStyle,
      groupType,
    });

  /*
   * Load the same verified MongoDB destination knowledge again for
   * UI sections that are not part of BudgetItineraryPlanner's normalized
   * four-field result (hotels, restaurants, hidden gems, packing, tips).
   *
   * No web/API/random fallback is used.
   */
  const rawKnowledge =
    await DestinationKnowledgeService.getByDestination(
      destination
    );

  if (!knowledge.success) {
    throw new Error(
      knowledge.message ??
        "Verified destination knowledge unavailable."
    );
  }

  const itineraryData =
    Array.isArray(knowledge.data?.itineraryIdeas)
      ? knowledge.data.itineraryIdeas
      : [];

  const rawExpenses =
    Array.isArray(knowledge.data?.expenses)
      ? knowledge.data.expenses
      : [];

  const validExpenses =
    rawExpenses.filter(isValidExpense);

  if (!itineraryData.length) {
    throw new Error(
      `No itinerary knowledge found for ${destination}.`
    );
  }

  if (!validExpenses.length) {
    throw new Error(
      `No usable priced expenses found for ${destination}.`
    );
  }

  /*
   * Build all frontend sections strictly from the verified dataset.
   * These are recommendations/options; they do not increase the hard
   * budget until the user selects them in the frontend.
   */
  const datasetSections =
    buildDatasetSections(
      rawKnowledge,
      validExpenses,
      totalDays,
      nights
    );

  console.log(
    `[DatasetPlanner] Dataset sections: ` +
      `hotels=${datasetSections.hotelOptions.length}, ` +
      `food=${datasetSections.foodOptions.length}, ` +
      `hiddenGems=${datasetSections.hiddenGems.length}, ` +
      `packing=${datasetSections.packingChecklist.length}, ` +
      `tips=${datasetSections.travelTips.length}`
  );

  /* ==========================================================
     3. RANK ITINERARY BY USER CHOICES
     ========================================================== */

  const itineraryIdeas =
    uniqueByTitle(itineraryData)
      .map((item) => ({
        ...item,
        _score: scoreItinerary(
          item,
          interests,
          travelStyle,
          groupType
        ),
      }))
      .sort(
        (a, b) =>
          b._score - a._score
      );

  if (!itineraryIdeas.length) {
    throw new Error(
      `No usable itinerary records found for ${destination}.`
    );
  }

  /* ==========================================================
     4. BUILD EXACTLY THE USER'S NUMBER OF DAYS
     ========================================================== */

  const itinerary: DatasetDay[] = [];

  /*
   * First pass: use different high-relevance dataset records.
   *
   * We do NOT create:
   *   "Explore Goa"
   *   "Local sightseeing"
   *   "Enjoy the city"
   *
   * unless the dataset itself contains such a record.
   */
  const usedItineraryKeys =
    new Set<string>();

  for (let day = 1; day <= totalDays; day++) {

    const source =
      itineraryIdeas.find((item) => {
        const key = String(
          item?.title ??
            item?.location ??
            ""
        )
          .trim()
          .toLowerCase();

        return key && !usedItineraryKeys.has(key);
      }) ??
      itineraryIdeas[0];

    const key = String(
      source?.title ??
        source?.location ??
        ""
    )
      .trim()
      .toLowerCase();

    if (key) {
      usedItineraryKeys.add(key);
    }

    itinerary.push({
      day,

      date: getDateForDay(
        input.startDate,
        day
      ),

      title:
        String(
          source?.title ??
            `Day ${day}`
        ),

      location:
        String(
          source?.location ??
            destination
        ),

      description:
        String(
          source?.description ??
            ""
        ),

      sourceFile:
        String(
          source?.sourceFile ??
            ""
        ),

      evidence:
        source?.evidence,

      estimatedCost: 0,

      costItems: [],

      // Stable frontend tracking identifier.
      trackingId: stableId(
        "day",
        `${input.startDate ?? ""}_${day}_${source?.title ?? source?.location ?? ""}`,
        day
      ),

      completed: false,
    });
  }

  /* ==========================================================
     5. COST TRACKING
     ========================================================== */

  let totalCost = 0;

  const selectedExpenses: any[] = [];

  const usedExpenseKeys =
    new Set<string>();

  function addExpenseToDay(
    day: DatasetDay,
    expense: any,
    quantity: number,
    required: boolean
  ): boolean {

    if (!day || !expense) {
      return false;
    }

    const cost =
      numberOrZero(expense.cost);

    const safeQuantity =
      numberOrZero(quantity);

    if (
      cost <= 0 ||
      safeQuantity <= 0
    ) {
      return false;
    }

    const itemTotal =
      cost * safeQuantity;

    /*
     * HARD CAP:
     * No insertion is allowed if it exceeds the exact user budget.
     */
    if (
      totalCost + itemTotal >
      budget
    ) {
      return false;
    }

    const key =
      expenseKey(expense);

    if (usedExpenseKeys.has(key)) {
      return false;
    }

    const selectedItem = {
      name: String(
        expense?.name ?? ""
      ),

      category: String(
        expense?.category ?? ""
      ),

      cost,

      quantity: safeQuantity,

      totalCost: itemTotal,

      sourceFile: String(
        expense?.sourceFile ?? ""
      ),

      evidence:
        expense?.evidence,

      required,
    };

    usedExpenseKeys.add(key);

    selectedExpenses.push(
      selectedItem
    );

    day.costItems =
      day.costItems ?? [];

    day.costItems.push(
      selectedItem
    );

    day.estimatedCost =
      numberOrZero(day.estimatedCost) +
      itemTotal;

    totalCost += itemTotal;

    return true;
  }

  /* ==========================================================
     6. ACCOMMODATION — RECOMMENDATIONS ONLY
     ========================================================== */

  /*
   * IMPORTANT:
   *
   * Hotels are NOT automatically selected anymore.
   *
   * The planner returns verified hotel options separately. The user
   * selects exactly one hotel in the frontend. Only that selection is
   * counted in the live cost summary.
   *
   * This prevents a dataset hotel (for example a ₹14,000 cottage)
   * from appearing as a planned/paid itinerary item before the user
   * selects it.
   */
  const accommodationCandidates =
    validExpenses.filter((expense) =>
      isAccommodation(
        String(expense?.category ?? "")
      )
    );

  const accommodationRanked =
    accommodationCandidates
      .map((expense) => {
        const candidateText =
          getExpenseText(expense);

        const preference =
          preferenceScore(
            candidateText,
            getPreferenceTokens(
              interests,
              travelStyle,
              groupType
            )
          );

        const quality =
          numberOrZero(
            expense?.evidence?.confidence_score
          );

        return {
          expense,
          score:
            preference * 10 +
            quality,
        };
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          numberOrZero(a.expense.cost) -
            numberOrZero(b.expense.cost)
      );

  /*
   * Do NOT call addExpenseToDay() for accommodation.
   *
   * Hotel options are exposed through datasetSections.hotelOptions
   * below and are selected by the user in the UI.
   */

  /* ==========================================================
     7. USER-SELECTED INTER-CITY TRANSPORT
     ========================================================== */

  /*
   * IMPORTANT:
   * The route dataset is authoritative for the user's selected
   * inter-city transport mode.
   *
   * This prevents a bad/generic expense record such as a Flight
   * costing ₹200 from becoming the actual Mumbai → Goa transport
   * cost when the route dataset has a verified flight range.
   *
   * Local transport expenses remain untouched.
   */
  const destinationRecord =
    DestinationService.findByIdOrSlug(destination);

  const routeDestinationId =
    String(
      destinationRecord?.id ??
        destination
    );

  const routeRecord =
    input.startingCity && routeDestinationId
      ? RouteService.findRoute(
          input.startingCity,
          routeDestinationId
        )
      : null;

  const routeCostInfo =
    getRouteEstimatedCost(
      routeRecord,
      transport
    );

  const transportCandidates =
    validExpenses.filter((expense) =>
      isMainInterCityTransport(expense)
    );

  let selectedTransport: any | undefined;

  if (
    routeCostInfo.available &&
    routeCostInfo.cost !== null
  ) {
    /*
     * Remove only the old main inter-city transport expense.
     * Local transport is deliberately preserved.
     */
    for (let i = selectedExpenses.length - 1; i >= 0; i--) {
      if (isMainInterCityTransport(selectedExpenses[i])) {
        const old = selectedExpenses[i];
        const oldTotal = numberOrZero(old?.totalCost);
        totalCost -= oldTotal;
        selectedExpenses.splice(i, 1);
        usedExpenseKeys.delete(expenseKey(old));

        for (const day of itinerary) {
          if (!Array.isArray(day.costItems)) continue;
          const index = day.costItems.findIndex(
            (item: any) =>
              expenseKey(item) === expenseKey(old)
          );
          if (index >= 0) {
            day.costItems.splice(index, 1);
            day.estimatedCost = Math.max(
              0,
              numberOrZero(day.estimatedCost) - oldTotal
            );
            break;
          }
        }
      }
    }

    const routeExpense = {
      name:
        `${transport || "Transport"} from ${
          input.startingCity ?? ""
        } to ${destination}`,
      category: "transport",
      subcategory: text(transport),
      transportMode: transport,
      cost: routeCostInfo.cost,
      quantity: 1,
      totalCost: routeCostInfo.cost,
      required: true,
      sourceFile:
        routeRecord?.sourceFile ??
        "routes.json",
      evidence:
        routeRecord?.evidence ??
        null,
      travelTime:
        routeCostInfo.travelTime ??
        null,
      note:
        routeCostInfo.note ??
        null,
    };

    if (!addExpenseToDay(
      itinerary[0],
      routeExpense,
      1,
      true
    )) {
      throw new Error(
        `The selected transport "${transport}" does not fit within the remaining budget of ₹${Math.max(
          0,
          budget - totalCost
        )}.`
      );
    }

    selectedTransport = routeExpense;
  } else if (transport) {
    /*
     * If the route dataset does not contain the selected mode, we may
     * use an explicit matching expense from the destination dataset.
     * We NEVER silently change the user's selected mode.
     */
    const exactTransportMatches =
      transportCandidates
        .map((expense) => ({
          expense,
          score:
            transportMatchScore(
              expense,
              transport
            ) +
            preferenceScore(
              getExpenseText(expense),
              getPreferenceTokens(
                interests,
                travelStyle,
                groupType
              )
            ),
        }))
        .filter((x) => x.score > 0)
        .sort(
          (a, b) =>
            b.score - a.score ||
            numberOrZero(a.expense.cost) -
              numberOrZero(b.expense.cost)
        );

    selectedTransport =
      exactTransportMatches[0]?.expense;

    if (!selectedTransport) {
      throw new Error(
        `No verified ${transport} transport cost was found in the route or destination dataset for ${destination}. The planner will not silently replace your selected transport mode.`
      );
    }

    if (!addExpenseToDay(
      itinerary[0],
      selectedTransport,
      1,
      true
    )) {
      throw new Error(
        `The selected transport "${transport}" does not fit within the remaining budget of ₹${Math.max(
          0,
          budget - totalCost
        )}.`
      );
    }
  } else {
    /*
     * Backward compatibility: if no transport was selected by the
     * caller, use the cheapest explicit transport record that fits.
     */
    selectedTransport =
      transportCandidates
        .filter(
          (expense) =>
            numberOrZero(expense.cost) <=
            budget - totalCost
        )
        .sort(
          (a, b) =>
            numberOrZero(a.cost) -
            numberOrZero(b.cost)
        )[0];

    if (selectedTransport) {
      addExpenseToDay(
        itinerary[0],
        selectedTransport,
        1,
        true
      );
    }
  }

  /* ==========================================================
     8. FOOD — RECOMMENDATIONS ONLY
     ========================================================== */

  /*
   * Food/restaurant options are NOT automatically selected.
   *
   * The frontend shows the verified dataset restaurant choices with a
   * checkbox. Only the selected restaurant contributes to the live
   * hotel/food cost.
   *
   * We intentionally do not invent a group-size multiplier because
   * "Friends"/"Family" is not a numeric headcount.
   */
  const foodCandidates =
    validExpenses
      .filter(isFoodBudgetRecord);

  /*
   * Keep the ranked dataset information available for diagnostics, but
   * do NOT add a food record to selectedExpenses or itinerary.costItems.
   */
  const foodRanked =
    foodCandidates
      .map((expense) => {
        const candidateText =
          getExpenseText(expense);

        const preference =
          preferenceScore(
            candidateText,
            getPreferenceTokens(
              interests,
              travelStyle,
              groupType
            )
          );

        let semanticScore = 0;

        if (isPerDayFood(expense)) {
          semanticScore += 50;
        }

        if (isPerPersonFood(expense)) {
          semanticScore += 20;
        }

        if (isTripTotalFood(expense)) {
          semanticScore += 40;
        }

        return {
          expense,
          score:
            preference * 10 +
            semanticScore,
        };
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          numberOrZero(a.expense.cost) -
            numberOrZero(b.expense.cost)
      );

  /*
   * Do NOT call addExpenseToDay() for food.
   *
   * Food choices are exposed through datasetSections.foodOptions and
   * selected only from the frontend.
   */

  /* ==========================================================
     9. DATASET-BACKED PAID RENTALS + OPTIONAL ACTIVITIES
     ========================================================== */

  /*
   * IMPORTANT GENERAL RULE:
   *
   * If an itinerary record says that something is rented / hired, the
   * planner MUST look for the corresponding verified priced dataset
   * expense. It must never display that rental as Free and must never
   * invent a price.
   *
   * This is generic and is NOT limited to scooters. It covers any rental
   * represented in the dataset: scooter, bike, car, equipment, water-sport
   * gear, camera, boat, etc.
   */
  for (const day of itinerary) {
    if (!dayRequiresRentalPrice(day)) {
      continue;
    }

    const rentalCandidates = validExpenses
      .filter((expense) => isRentalExpense(expense))
      .filter((expense) => isValidExpense(expense))
      .filter(
        (expense) => !usedExpenseKeys.has(expenseKey(expense))
      )
      .map((expense) => ({
        expense,
        score: rentalMatchScore(expense, day),
      }))
      .filter((item) => Number.isFinite(item.score))
      .sort(
        (a, b) =>
          b.score - a.score ||
          numberOrZero(a.expense.cost) - numberOrZero(b.expense.cost)
      );

    const bestRental = rentalCandidates[0];

    if (!bestRental) {
      throw new Error(
        `A paid rental is mentioned for Day ${day.day}, but no verified priced rental record was found in the dataset for ${destination}.`
      );
    }

    const rentalAdded = addExpenseToDay(
      day,
      bestRental.expense,
      1,
      true
    );

    if (!rentalAdded) {
      throw new Error(
        `The verified rental "${String(
          bestRental.expense?.name ?? "rental"
        )}" costs ₹${numberOrZero(
          bestRental.expense?.cost
        )} and does not fit within the remaining budget of ₹${Math.max(
          0,
          budget - totalCost
        )}.`
      );
    }
  }

  const preferenceTokens =
    getPreferenceTokens(
      interests,
      travelStyle,
      groupType
    );

  function candidateScore(
    expense: any,
    day: DatasetDay
  ): number {
    const remaining = budget - totalCost;
    const cost = numberOrZero(expense.cost);

    if (cost <= 0 || cost > remaining) {
      return Number.NEGATIVE_INFINITY;
    }

    const dayText = [
      day.title,
      day.location,
      day.description,
      day.sourceFile,
    ].join(" ");

    const relevance =
      preferenceScore(
        [getExpenseText(expense), dayText].join(" "),
        preferenceTokens
      );

    const dayRelation =
      preferenceScore(
        getExpenseText(expense),
        cleanText(dayText)
          .split(/\s+/)
          .filter((x) => x.length >= 5)
      );

    let score =
      relevance * 10 +
      dayRelation * 2;

    if (
      String(expense?.sourceFile ?? "").toLowerCase() ===
      String(day.sourceFile ?? "").toLowerCase()
    ) {
      score += 25;
    }

    /* Rental records are preferred when the day itself mentions renting. */
    if (dayRequiresRentalPrice(day) && isRentalExpense(expense)) {
      score += 100;
    }

    score += affordabilityScore(cost, remaining);

    if (relevance >= 30) {
      score += 40;
    }

    return score;
  }

  /*
   * Keep the existing anti-overpopulation rule for ordinary optional
   * activities, but rental items selected above are NOT counted against
   * this limit. This means a required rental can never disappear simply
   * because two other optional activities were selected first.
   */
  const optionalPerDay =
    new Map<number, number>();

  for (const day of itinerary) {
    optionalPerDay.set(day.day, 0);
  }

  while (true) {
    let best:
      | {
          expense: any;
          day: DatasetDay;
          score: number;
        }
      | undefined;

    for (const day of itinerary) {
      const currentCount =
        optionalPerDay.get(day.day) ?? 0;

      if (currentCount >= 2) {
        continue;
      }

      const candidates =
        validExpenses
          .filter((expense) =>
            isActivity(
              String(expense?.category ?? "")
            ) ||
            isAttraction(
              String(expense?.category ?? "")
            )
          )
          .filter(
            (expense) =>
              !usedExpenseKeys.has(
                expenseKey(expense)
              )
          )
          /* Required rentals have already been selected above. */
          .filter((expense) => !isRentalExpense(expense))
          .map((expense) => ({
            expense,
            day,
            score: candidateScore(expense, day),
          }))
          .filter((x) => Number.isFinite(x.score))
          .sort((a, b) => b.score - a.score);

      const candidate = candidates[0];

      if (
        candidate &&
        (!best || candidate.score > best.score)
      ) {
        best = candidate;
      }
    }

    if (!best) {
      break;
    }

    if (best.score < 30) {
      break;
    }

    const added = addExpenseToDay(
      best.day,
      best.expense,
      1,
      false
    );

    if (!added) {
      break;
    }

    optionalPerDay.set(
      best.day.day,
      (optionalPerDay.get(best.day.day) ?? 0) + 1
    );
  }

  /* ==========================================================
     10. FINAL HARD BUDGET VALIDATION
     ========================================================== */

  const remainingBudget =
    Math.max(0, budget - totalCost);

  const isWithinBudget =
    totalCost <= budget;

  const overBy =
    isWithinBudget
      ? 0
      : totalCost - budget;

  if (!isWithinBudget) {
    throw new Error(
      `Internal budget validation failed: ₹${totalCost} exceeds ₹${budget}.`
    );
  }

  /* ==========================================================
     11. SOURCES
     ========================================================== */

  const sourcesUsed =
    [
      ...new Set(
        [
          ...knowledge.sourcesUsed,
          ...selectedExpenses.map(
            (item) =>
              item.sourceFile
          ),
          ...itinerary.map(
            (day) =>
              day.sourceFile
          ),
        ].filter(Boolean)
      ),
    ];

  /* ==========================================================
     12. FINAL RESULT
     ========================================================== */

  return {
    destination,

    budget,

    days:
      totalDays,

    nights,

    startingCity:
      input.startingCity,

    transport:
      input.transport,

    travelStyle:
      input.travelStyle,

    groupType:
      input.groupType,

    interests,

    itinerary,

    /*
     * These are dataset-backed recommendation sections.
     * They are intentionally NOT added to totalCost automatically.
     * The frontend can let the user select what they actually used.
     */
    hotelOptions:
      datasetSections.hotelOptions,

    foodOptions:
      datasetSections.foodOptions,

    hiddenGems:
      datasetSections.hiddenGems,

    packingChecklist:
      datasetSections.packingChecklist,

    travelTips:
      datasetSections.travelTips,

    selectedHotelIds: [],
    selectedFoodIds: [],

    selectedExpenses,

    estimatedCost:
      totalCost,

    remainingBudget,

    isWithinBudget,

    overBy,

    routeTransportCost:
      routeCostInfo.cost,

    routeTravelTime:
      routeCostInfo.travelTime ?? null,

    routeNote:
      routeCostInfo.note ?? null,

    /*
     * Initial tracking state. The frontend changes these values as the
     * user completes days / selects a hotel or food / visits a hidden gem.
     * Persistence belongs to the trip API/database, not this planner.
     */
    tracking: {
      mode: "automatic" as const,
      completedDays: [] as number[],
      selectedHotels: [] as string[],
      selectedFood: [] as string[],
      visitedHiddenGems: [] as string[],
    },

    sourcesUsed,
  };
}