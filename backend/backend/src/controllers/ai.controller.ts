import { Response } from "express";

import { groqChat, hasGroqKey } from "../utils/groqClient.js";
import { AuthedRequest } from "../middleware/auth.js";
import { buildAIPromptContext } from "../utils/datasetLoader.js";

import { DatasetService } from "../services/dataset/DatasetService.js";
import { RouteService } from "../services/dataset/RouteService.js";
import { HotelService } from "../services/dataset/HotelService.js";
import { FestivalService } from "../services/dataset/FestivalService.js";
import { FAQService } from "../services/dataset/FAQService.js";
import { HiddenGemService } from "../services/dataset/HiddenGemService.js";
import { LocalFoodService } from "../services/dataset/LocalFoodService.js";
import { ShoppingService } from "../services/dataset/ShoppingService.js";
import { PackingGuideService } from "../services/dataset/PackingGuideService.js";
import { DestinationService } from "../services/dataset/DestinationService.js";
import { RestaurantService } from "../services/dataset/RestaurantService.js";
import { DestinationKnowledgeService } from "../services/DestinationKnowledgeService.js";

import {
  buildDatasetItinerary,
  DatasetTripPlan,
} from "../services/DatasetItineraryPlanner.js";

/* ============================================================================
 * MODELS
 * ========================================================================== */

const CHAT_MODEL = "llama-3.1-8b-instant";

/* ============================================================================
 * CACHE
 * ========================================================================== */

const tripCache = new Map<
  string,
  {
    data: any;
    expiresAt: number;
  }
>();

const TRIP_CACHE_TTL_MS =
  60 * 60 * 1000;

const TRIP_CACHE_VERSION =
  "selection-flow-v1";

/* ============================================================================
 * BASIC HELPERS
 * ========================================================================== */

function safeNumber(
  value: any,
  fallback = 0
): number {
  const numberValue = Number(value);

  return Number.isFinite(numberValue)
    ? numberValue
    : fallback;
}

function normalizeText(
  value: any
): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function uniqueBy<T>(
  items: T[],
  keyFn: (item: T) => string
): T[] {
  const seen = new Set<string>();

  return items.filter(
    (item: T) => {
      const key = keyFn(item);

      if (!key || seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    }
  );
}

function buildTripCacheKey(
  body: any
): string {
  const {
    startingCity,
    destinationId,
    destinationName,
    budget,
    startDate,
    endDate,
    travelStyle,
    groupType,
    interests,
    transport,
    selectionMode,
    selectedHotelIds,
    selectedFoodIds,
    selectedActivityIds,
    foodPeopleCount,
  } = body;

  return JSON.stringify({
    cacheVersion:
      TRIP_CACHE_VERSION,
    startingCity,
    destinationId,
    destinationName,
    budget,
    startDate,
    endDate,
    travelStyle,
    groupType,
    interests: Array.isArray(
      interests
    )
      ? [...interests].sort()
      : [],
    transport,
    selectionMode: selectionMode ?? "selection",
    selectedHotelIds: Array.isArray(selectedHotelIds) ? [...selectedHotelIds].map(String).sort() : [],
    selectedFoodIds: Array.isArray(selectedFoodIds) ? [...selectedFoodIds].map(String).sort() : [],
    selectedActivityIds: Array.isArray(selectedActivityIds) ? [...selectedActivityIds].map(String).sort() : [],
    foodPeopleCount: Number(foodPeopleCount ?? 1),
  });
}

/* ============================================================================
 * BUDGET CATEGORY
 * ========================================================================== */

function resolveBudgetCategory(
  budget: number
): "budget" | "mid_range" | "luxury" {
  if (budget <= 15000) {
    return "budget";
  }

  if (budget <= 50000) {
    return "mid_range";
  }

  return "luxury";
}

/* ============================================================================
 * ROUTE COST
 * ========================================================================== */

function getRouteEstimatedCost(
  routeRecord: any,
  transport: string
): {
  cost: number | null;
  available: boolean;
  note?: string;
  travelTime?: string | null;
} {
  if (!routeRecord) {
    return {
      cost: null,
      available: false,
      travelTime: null,
    };
  }

  const mode = normalizeText(transport);

  /*
   * Select ONLY the cost belonging to the user's selected
   * transport mode. Never fall back to another mode.
   */
  let costData: any = null;
  let modeTravelTime: string | null = null;

  if (
    mode.includes("flight") ||
    mode.includes("fly") ||
    mode.includes("air")
  ) {
    costData = routeRecord.flight_cost_estimate;
    modeTravelTime =
      routeRecord.flight_travel_time ??
      routeRecord.flight_time ??
      routeRecord.air_travel_time ??
      null;
  } else if (
    mode.includes("train") ||
    mode.includes("rail")
  ) {
    costData = routeRecord.train_cost_estimate;
    modeTravelTime =
      routeRecord.train_travel_time ??
      routeRecord.train_time ??
      routeRecord.rail_travel_time ??
      null;
  } else if (
    mode.includes("bus") ||
    mode.includes("volvo")
  ) {
    costData = routeRecord.bus_cost_estimate;
    modeTravelTime =
      routeRecord.bus_travel_time ??
      routeRecord.bus_time ??
      null;
  }

  /*
   * Some dataset route records store all travel times in one string,
   * for example:
   * "1.5 hrs by air / 9 hrs by train / 10 hrs by bus".
   *
   * Extract only the selected mode.
   */
  if (!modeTravelTime) {
    const combinedTime = String(
      routeRecord.approximate_travel_time ?? ""
    ).trim();

    if (combinedTime) {
      const parts = combinedTime
        .split("/")
        .map((part: string) => part.trim())
        .filter(Boolean);

      if (
        mode.includes("flight") ||
        mode.includes("fly") ||
        mode.includes("air")
      ) {
        modeTravelTime =
          parts.find((part: string) =>
            /air|flight|fly/i.test(part)
          ) ?? null;
      } else if (
        mode.includes("train") ||
        mode.includes("rail")
      ) {
        modeTravelTime =
          parts.find((part: string) =>
            /train|rail/i.test(part)
          ) ?? null;
      } else if (
        mode.includes("bus") ||
        mode.includes("volvo")
      ) {
        modeTravelTime =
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
      travelTime: modeTravelTime,
    };
  }

  const min = safeNumber(costData.min);
  const max = safeNumber(costData.max);

  /*
   * Dataset route prices are ranges. Use the midpoint as the
   * single dataset estimate displayed to the user.
   */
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
      note: costData.note,
      travelTime: modeTravelTime,
    };
  }

  return {
    cost: midpoint,
    available: true,
    note: costData.note,
    travelTime: modeTravelTime,
  };
}

/* ============================================================================
 * FESTIVALS
 * ========================================================================== */

function getRelevantFestivals(
  destinationId: string,
  startDate: string,
  endDate: string
) {
  /*
   * Resolve the user's destination to the canonical dataset destination ID.
   *
   * The request may contain:
   * - destination id
   * - destination slug
   * - destination name
   *
   * FestivalService expects the exact dataset destination_id.
   */
  const destination =
    DestinationService.findByIdOrSlug(
      destinationId
    ) ??
    DestinationService.findByName(
      destinationId
    );

  const canonicalDestinationId =
    String(
      destination?.id ??
        ""
    ).trim();

  const requestedDestinationId =
    String(
      destinationId ??
        ""
    ).trim();

  const festivalDestinationId =
    canonicalDestinationId ||
    requestedDestinationId;

  const festivals =
    festivalDestinationId
      ? FestivalService.getFestivals(
          festivalDestinationId
        )
      : [];

  if (!festivals.length) {
    return [];
  }

  const start =
    new Date(startDate);

  const end =
    new Date(endDate);

  if (
    Number.isNaN(
      start.getTime()
    ) ||
    Number.isNaN(
      end.getTime()
    ) ||
    end < start
  ) {
    return [];
  }

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  /*
   * Build trip months using year/month integers.
   *
   * This avoids Date rollover problems that can happen when using
   * cursor.setMonth() on dates such as the 29th, 30th, or 31st.
   */
  const tripMonths =
    new Set<string>();

  let year =
    start.getFullYear();

  let month =
    start.getMonth();

  const endYear =
    end.getFullYear();

  const endMonth =
    end.getMonth();

  while (
    year < endYear ||
    (
      year === endYear &&
      month <= endMonth
    )
  ) {
    tripMonths.add(
      monthNames[month]
    );

    month++;

    if (month > 11) {
      month = 0;
      year++;
    }
  }

  /*
   * Match the festival's dataset month against the months
   * covered by the user's trip.
   *
   * Supports values such as:
   * - November
   * - November to February
   * - September / October
   * - Sep - Oct
   * - Dec
   */
  return festivals.filter(
    (festival: any) => {
      if (!festival?.month) {
        return false;
      }

      const festivalMonth =
        normalizeText(
          festival.month
        );

      if (!festivalMonth) {
        return false;
      }

      return Array.from(
        tripMonths
      ).some(
        (month: string) => {
          const normalizedMonth =
            normalizeText(
              month
            );

          const shortMonth =
            normalizedMonth.substring(
              0,
              3
            );

          return (
            festivalMonth.includes(
              normalizedMonth
            ) ||
            festivalMonth.includes(
              shortMonth
            )
          );
        }
      );
    }
  );
}

/* ============================================================================
 * DESTINATION MATCH
 * ========================================================================== */

function destinationMatches(
  record: any,
  destinationId: string,
  destinationName: string
): boolean {
  const recordDestination =
    normalizeText(
      record?.destination_id ??
        record?.destinationId ??
        record?.destination ??
        record?.destination_name
    );

  const id =
    normalizeText(
      destinationId
    );

  const name =
    normalizeText(
      destinationName
    );

  return (
    (!!id &&
      recordDestination === id) ||
    (!!name &&
      recordDestination === name)
  );
}

/* ============================================================================
 * HOTEL SUGGESTIONS
 * ========================================================================== */

function getHotelSuggestions(
  destinationId: string,
  budget: number,
  nights: number,
  totalDays: number,
  routeCost: number
) {
  const budgetCategory =
    resolveBudgetCategory(
      budget
    );

  const destination =
    DestinationService.findByIdOrSlug(
      destinationId
    );

  const hotelsByCategory =
    HotelService.getByCategory(
      destinationId
    );

  const preferredHotels =
    hotelsByCategory?.[
      budgetCategory
    ] ?? [];

  const allHotels =
    uniqueBy(
      [
        ...preferredHotels,
        ...(hotelsByCategory?.budget ??
          []),
        ...(hotelsByCategory?.mid_range ??
          []),
        ...(hotelsByCategory?.luxury ??
          []),
      ],
      (hotel: any) =>
        String(
          hotel?.id ??
            hotel?.name ??
            ""
        )
    );

  const localTransportPerDay =
    safeNumber(
      (
        destination?.daily_costs?.[
          budgetCategory
        ] as any
      )?.local_transport_per_day
    );

  const localTransport =
    localTransportPerDay *
    totalDays;

  const hotelBudget =
    Math.max(
      0,
      budget -
        routeCost -
        localTransport
    );

  const affordableHotels =
    allHotels
      .filter(
        (hotel: any) => {
          const price =
            safeNumber(
              hotel?.price_per_night_inr
            );

          return (
            price > 0 &&
            price * nights <=
              hotelBudget
          );
        }
      )
      .sort(
        (
          a: any,
          b: any
        ) =>
          safeNumber(
            a?.price_per_night_inr
          ) -
          safeNumber(
            b?.price_per_night_inr
          )
      );

  const hotelsToReturn =
    affordableHotels.length
      ? affordableHotels
      : allHotels
          .filter(
            (hotel: any) =>
              safeNumber(
                hotel?.price_per_night_inr
              ) > 0
          )
          .sort(
            (
              a: any,
              b: any
            ) =>
              safeNumber(
                a?.price_per_night_inr
              ) -
              safeNumber(
                b?.price_per_night_inr
              )
          );

  return hotelsToReturn
    .slice(0, 5)
    .map(
      (hotel: any) => {
        const pricePerNight =
          safeNumber(
            hotel?.price_per_night_inr
          );

        const totalCost =
          pricePerNight *
          nights;

        return {
          id:
            hotel?.id ??
            null,

          name:
            hotel?.name ??
            "",

          price:
            pricePerNight,

          pricePerNight,

          nights,

          totalCost,

          category:
            hotel?.category ??
            budgetCategory,

          rating:
            safeNumber(
              hotel?.rating
            ),

          amenities:
            hotel?.facilities ??
            hotel?.amenities ??
            "",

          address:
            hotel?.address ??
            "",

          fitsBudget:
            totalCost <=
            hotelBudget,

          sourceFile:
            hotel?.sourceFile ??
            "hotels.csv",

          evidence:
            hotel?.evidence ??
            null,
        };
      }
    );
}

/* ============================================================================
 * RESTAURANT SUGGESTIONS
 * ========================================================================== */

function getFoodSuggestions(
  destinationId: string
) {
  let restaurants: any[] = [];

  try {
    restaurants =
      RestaurantService.topRated(
        destinationId,
        10
      );
  } catch {
    restaurants = [];
  }

  return restaurants
    .slice(0, 6)
    .map(
      (restaurant: any) => ({
        id:
          restaurant?.id ??
          null,

        name:
          restaurant?.name ??
          "",

        cuisine:
          restaurant?.cuisine ??
          "Local",

        rating:
          safeNumber(
            restaurant?.rating
          ),

        avgCostPerPerson:
          safeNumber(
            restaurant?.avg_cost_per_person_inr
          ),

        mustTry:
          restaurant?.must_try ??
          "",

        address:
          restaurant?.address ??
          "",

        sourceFile:
          restaurant?.sourceFile ??
          "restaurants.csv",

        evidence:
          restaurant?.evidence ??
          null,
      })
    );
}

/* ============================================================================
 * ACTIVITY SUGGESTIONS
 * ========================================================================== */

function getActivitySuggestions(
  destinationId: string,
  destinationName: string,
  interests: string[]
) {
  const activities: any[] =
    Array.isArray(
      (DatasetService as any)
        .activities
    )
      ? (
          (DatasetService as any)
            .activities as any[]
        ).filter(
          (activity: any) =>
            destinationMatches(
              activity,
              destinationId,
              destinationName
            )
        )
      : [];

  const normalizedInterests =
    interests.map(
      normalizeText
    );

  const scored: Array<{
    activity: any;
    score: number;
  }> = activities.map(
    (
      activity: any
    ) => {
      const text =
        normalizeText(
          `${activity?.name ?? ""} ${
            activity?.category ?? ""
          } ${
            activity?.description ?? ""
          }`
        );

      const interestScore =
        normalizedInterests.reduce(
          (
            total: number,
            interest: string
          ) =>
            total +
            (
              interest &&
              text.includes(
                interest
              )
                ? 10
                : 0
            ),
          0
        );

      return {
        activity,
        score:
          interestScore +
          safeNumber(
            activity?.rating
          ),
      };
    }
  );

  return scored
    .filter(({ activity }) => safeNumber(activity?.price_per_person_inr) > 0)
    .sort(
      (
        a: {
          activity: any;
          score: number;
        },
        b: {
          activity: any;
          score: number;
        }
      ) =>
        b.score - a.score
    )
    .map(
      ({
        activity,
      }: {
        activity: any;
      }) => ({
        id:
          activity?.id ??
          null,

        name:
          activity?.name ??
          "",

        category:
          activity?.category ??
          "Activity",

        price:
          safeNumber(
            activity?.price_per_person_inr
          ),

        duration:
          safeNumber(
            activity?.duration_hrs,
            2
          ),

        rating:
          safeNumber(
            activity?.rating
          ),

        description:
          activity?.description ??
          "",

        sourceFile:
          activity?.sourceFile ??
          "activities.csv",

        evidence:
          activity?.evidence ??
          null,
      })
    );
}

/* ============================================================================
 * ATTRACTIONS
 * ========================================================================== */

function getAttractionSuggestions(
  destinationId: string,
  destinationName: string
) {
  const attractions: any[] =
    Array.isArray(
      (DatasetService as any)
        .attractions
    )
      ? (
          (DatasetService as any)
            .attractions as any[]
        ).filter(
          (attraction: any) =>
            destinationMatches(
              attraction,
              destinationId,
              destinationName
            )
        )
      : [];

  return attractions
    .sort(
      (
        a: any,
        b: any
      ) =>
        safeNumber(
          b?.rating
        ) -
        safeNumber(
          a?.rating
        )
    )
    .slice(0, 8)
    .map(
      (attraction: any) => ({
        id:
          attraction?.id ??
          null,

        name:
          attraction?.name ??
          "",

        type:
          "sightseeing",

        entryFee:
          safeNumber(
            attraction?.entry_fee_inr_indian
          ),

        duration:
          safeNumber(
            attraction?.visit_duration_hrs,
            1.5
          ),

        rating:
          safeNumber(
            attraction?.rating
          ),

        description:
          attraction?.description ??
          "",

        sourceFile:
          attraction?.sourceFile ??
          "attractions.csv",

        evidence:
          attraction?.evidence ??
          null,
      })
    );
}

/* ============================================================================
 * HIDDEN GEMS
 * ========================================================================== */

function getHiddenGems(
  destinationId: string
) {
  return HiddenGemService
    .getHiddenGems(
      destinationId
    )
    .slice(0, 6)
    .map(
      (gem: any) => ({
        id:
          gem?.id ??
          null,

        name:
          gem?.name ??
          "",

        type:
          "hidden_gem",

        description:
          gem?.description ??
          "",

        bestTime:
          gem?.best_time ??
          "",

        approximateCost:
          gem?.approximate_cost ??
          "Free",

        cost:
          safeNumber(
            gem?.cost
          ),

        sourceFile:
          gem?.sourceFile ??
          "hidden_gems.json",

        evidence:
          gem?.evidence ??
          null,
      })
    );
}

/* ============================================================================
 * LOCAL FOOD
 * ========================================================================== */

function getLocalFood(
  destinationId: string
) {
  const record =
    LocalFoodService.getLocalFoods(
      destinationId
    );

  if (!record) {
    return [];
  }

  const result: any[] =
    [];

  const traditional =
    (
      record as any
    ).traditional_dishes ??
    [];

  const streetFood =
    (
      record as any
    ).street_food ??
    [];

  traditional
    .filter(
      (dish: any) =>
        dish?.must_try
    )
    .slice(0, 6)
    .forEach(
      (dish: any) => {
        result.push({
          foodName:
            dish?.name ??
            "",

          type:
            "traditional",

          description:
            dish?.description ??
            "",

          estimatedCost:
            safeNumber(
              dish?.avg_cost_inr
            ),

          sourceFile:
            "local_food.json",

          evidence:
            dish?.evidence ??
            null,
        });
      }
    );

  streetFood
    .slice(0, 6)
    .forEach(
      (food: any) => {
        result.push({
          foodName:
            food?.name ??
            "",

          type:
            "street_food",

          where:
            food?.where ??
            "",

          description:
            food?.description ??
            "",

          estimatedCost:
            safeNumber(
              food?.avg_cost_inr
            ),

          sourceFile:
            "local_food.json",

          evidence:
            food?.evidence ??
            null,
        });
      }
    );

  return result;
}

/* ============================================================================
 * SHOPPING
 * ========================================================================== */

function getShoppingGuide(
  destinationId: string,
  budget: number,
  totalDays: number
) {
  const shoppingData =
    ShoppingService.getShoppingGuide(
      destinationId
    );

  if (!shoppingData) {
    return {
      recommended: [],
      bestBuys: [],
      tips: [],
      estimatedBudget: 0,
      optional: true,
    };
  }

  const budgetCategory =
    resolveBudgetCategory(
      budget
    );

  const budgetPerDay =
    safeNumber(
      (
        shoppingData
          .suggested_budget_per_day_inr as any
      )?.[budgetCategory]
    );

  return {
    recommended:
      (
        (shoppingData as any)
          .markets ?? []
      )
        .slice(0, 6)
        .map(
          (market: any) => ({
            name:
              market?.name ??
              "",

            type:
              market?.type ??
              "",

            description:
              market?.description ??
              "",

            bestFor:
              market?.best_for ??
              "",

            timings:
              market?.timings ??
              "",

            day:
              market?.day ??
              "",
          })
        ),

    bestBuys:
      (
        (shoppingData as any)
          .best_buys ?? []
      ).slice(0, 8),

    tips:
      (
        (shoppingData as any)
          .shopping_tips ?? []
      ).slice(0, 6),

    estimatedBudget:
      budgetPerDay *
      totalDays,

    optional: true,

    sourceFile:
      "shopping.json",
  };
}

/* ============================================================================
 * TRAVEL TIPS
 * ========================================================================== */

function getTravelTips(
  destinationId: string
) {
  return FAQService
    .getFAQs(
      destinationId,
      10
    )
    .slice(0, 8)
    .map(
      (faq: any) => ({
        question:
          faq?.q ??
          faq?.question ??
          "",

        answer:
          faq?.a ??
          faq?.answer ??
          "",

        sourceFile:
          "faqs.json",

        evidence:
          faq?.evidence ??
          null,
      })
    );
}

/* ============================================================================
 * PACKING
 * ========================================================================== */

function getPackingChecklist(
  destinationId: string
) {
  const guide =
    PackingGuideService.getPackingGuide(
      destinationId
    );

  if (!guide) {
    return [];
  }

  return [
    ...(
      (
        guide as any
      ).clothes ?? []
    )
      .slice(0, 6)
      .map(
        (item: string) => ({
          item,
          category:
            "Clothing",
          sourceFile:
            "packing_guides.json",
        })
      ),

    ...(
      (
        guide as any
      ).medicines ?? []
    )
      .slice(0, 5)
      .map(
        (item: string) => ({
          item,
          category:
            "Health",
          sourceFile:
            "packing_guides.json",
        })
      ),

    ...(
      (
        guide as any
      ).electronics ?? []
    )
      .slice(0, 5)
      .map(
        (item: string) => ({
          item,
          category:
            "Electronics",
          sourceFile:
            "packing_guides.json",
        })
      ),

    ...(
      (
        guide as any
      ).accessories ?? []
    )
      .slice(0, 5)
      .map(
        (item: string) => ({
          item,
          category:
            "Accessories",
          sourceFile:
            "packing_guides.json",
        })
      ),
  ];
}

/* ============================================================================
 * EXPENSE CATEGORY HELPERS
 * ========================================================================== */

function expenseMatches(
  item: any,
  regex: RegExp
): boolean {
  return regex.test(
    normalizeText(
      item?.category
    )
  );
}

function sumExpenses(
  expenses: any[],
  regex: RegExp
): number {
  return expenses
    .filter(
      (item: any) =>
        expenseMatches(
          item,
          regex
        )
    )
    .reduce(
      (
        total: number,
        item: any
      ) =>
        total +
        safeNumber(
          item?.totalCost ??
            item?.cost ??
            0
        ),
      0
    );
}

/* ============================================================================
 * ITINERARY CONVERTER
 * ========================================================================== */

function convertItinerary(
  itinerary: any[]
) {
  return (
    itinerary ?? []
  ).map(
    (day: any) => ({
      day:
        day?.day,

      date:
        day?.date ??
        undefined,

      title:
        day?.title ??
        `Day ${
          day?.day ??
          ""
        }`,

      schedule: [
        ...(
          day?.costItems ??
          []
        ).map(
          (item: any) => {
            const category =
              normalizeText(
                item?.category
              );

            let type:
              | "food"
              | "travel"
              | "activity"
              | "sightseeing"
              | "rest" =
              "rest";

            if (
              /food|restaurant|meal|dining/.test(
                category
              )
            ) {
              type = "food";
            } else if (
              /transport|flight|train|bus|taxi|cab|vehicle/.test(
                category
              )
            ) {
              type = "travel";
            } else if (
              /activity/.test(
                category
              )
            ) {
              type = "activity";
            } else if (
              /attraction|sightseeing|entry/.test(
                category
              )
            ) {
              type =
                "sightseeing";
            }

            return {
              time:
                item?.required
                  ? "Planned"
                  : "Flexible",

              activity:
                item?.name ??
                "",

              type,

              cost:
                safeNumber(
                  item?.totalCost ??
                    item?.cost
                ),

              sourceFile:
                item?.sourceFile ??
                null,

              evidence:
                item?.evidence ??
                null,
            };
          }
        ),

        ...(day?.description
          ? [
              {
                time:
                  "Flexible",

                activity:
                  day.description,

                type:
                  "sightseeing" as const,

                cost: 0,

                sourceFile:
                  day?.sourceFile ??
                  null,

                evidence:
                  day?.evidence ??
                  null,
              },
            ]
          : []),
      ],
    })
  );
}

/* ============================================================================
 * STRICT DATASET PLAN
 * ========================================================================== */

async function buildStrictDatasetPlan(
  input: {
    startingCity: string;
    destinationId: string;
    destinationName: string;
    budget: number;
    startDate: string;
    endDate: string;
    travelStyle: string;
    groupType: string;
    interests: string[];
    transport: string;
    totalDays: number;
    nights: number;
    selectionMode?: "selection" | "final";
    selectedHotelIds?: string[];
    selectedFoodIds?: string[];
    selectedActivityIds?: string[];
    foodPeopleCount?: number;
  }
): Promise<any> {
  const destination =
    DestinationService.findByIdOrSlug(
      input.destinationId
    );

  const destinationName =
    destination?.name ??
    input.destinationName;

  /*
   * IMPORTANT:
   * This is the real DatasetTripPlan returned
   * by your DatasetItineraryPlanner.
   */
  const plan: DatasetTripPlan =
    await buildDatasetItinerary({
      destination:
        destinationName,

      budget:
        input.budget,

      totalDays:
        input.totalDays,

      nights:
        input.nights,

      startingCity:
        input.startingCity,

      transport:
        input.transport,

      travelStyle:
        input.travelStyle,

      groupType:
        input.groupType,

      interests:
        input.interests,

      startDate:
        input.startDate,

      endDate:
        input.endDate,

      destinationId:
        input.destinationId,

      selectionMode:
        input.selectionMode ?? "selection",

      selectedHotelIds:
        input.selectedHotelIds ?? [],

      selectedFoodIds:
        input.selectedFoodIds ?? [],

      selectedActivityIds:
        input.selectedActivityIds ?? [],

      foodPeopleCount:
        input.foodPeopleCount ?? 1,
    });

  /*
   * ---------------------------------------------------------------
   * SAFETY
   * ---------------------------------------------------------------
   */

  if (!plan) {
    throw new Error(
      "Dataset planner returned no plan."
    );
  }

  const selectedExpenses =
    Array.isArray(
      plan.selectedExpenses
    )
      ? plan.selectedExpenses
      : [];

  /*
   * ---------------------------------------------------------------
   * AUTHORITATIVE MAIN TRANSPORT COST
   * ---------------------------------------------------------------
   * RouteService is the source of truth for the user's selected
   * inter-city transport mode. This prevents a generic/incorrect
   * selected dataset expense (for example ₹200 for a flight) from
   * becoming the displayed or budgeted main transport cost.
   *
   * Local transport is intentionally NOT replaced.
   * ---------------------------------------------------------------
   */
  const routeRecord =
    RouteService.findRoute(
      input.startingCity,
      input.destinationId
    );

  const routeCostInfo =
    getRouteEstimatedCost(
      routeRecord,
      input.transport
    );

  let authoritativeSelectedExpenses = [
    ...selectedExpenses,
  ];

  if (routeCostInfo.available && routeCostInfo.cost !== null) {
    authoritativeSelectedExpenses =
      authoritativeSelectedExpenses.filter(
        (item: any) =>
          !expenseMatches(
            item,
            /^(?!.*local[_\s-]*transport)(transport|flight|train|bus|taxi|cab|scooter|bike|vehicle)/
          )
      );

    authoritativeSelectedExpenses.push({
      name: `${input.transport || "Transport"} from ${input.startingCity} to ${destinationName}`,
      category: "transport",
      transportMode: input.transport,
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
    });
  }


  /*
   * ---------------------------------------------------------------
   * ACTUAL EXPENSES
   * ---------------------------------------------------------------
   */

  const accommodationExpenses =
    authoritativeSelectedExpenses.filter(
      (item: any) =>
        expenseMatches(
          item,
          /accommodation|hotel|stay|lodging|resort/
        )
    );

  const foodExpenses =
    authoritativeSelectedExpenses.filter(
      (item: any) =>
        expenseMatches(
          item,
          /food|restaurant|meal|dining/
        )
    );

  const transportExpenses =
    authoritativeSelectedExpenses.filter(
      (item: any) =>
        expenseMatches(
          item,
          /transport|flight|train|bus|taxi|cab|scooter|bike|vehicle/
        )
    );

  /*
   * ---------------------------------------------------------------
   * ACTUAL CATEGORY COSTS
   *
   * These values are derived from selectedExpenses.
   *
   * We NEVER access:
   * plan.costBreakdown
   * plan.hotelCost
   * plan.foodCost
   * etc.
   * ---------------------------------------------------------------
   */

  /*
   * IMPORTANT:
   * Keep category matching aligned with DatasetItineraryPlanner.
   *
   * - local_transport is NOT normal transport
   * - rental / equipment_rental are activities
   * - parking / entry fees are attractions
   */
  const transportTotal =
    sumExpenses(
      authoritativeSelectedExpenses,
      /^(?!.*local[_\s-]*transport)(transport|flight|train|bus|taxi|cab|scooter|bike|vehicle)/
    );

  const hotelTotal =
    sumExpenses(
      authoritativeSelectedExpenses,
      /accommodation|hotel|stay|lodging|resort/
    );

  const foodTotal =
    sumExpenses(
      authoritativeSelectedExpenses,
      /food|restaurant|meal|dining/
    );

  const activityTotal =
    sumExpenses(
      authoritativeSelectedExpenses,
      /activity|activities|rental|equipment[_\s-]*rental|water[_\s-]*sport/
    );

  const attractionTotal =
    sumExpenses(
      authoritativeSelectedExpenses,
      /attraction|sightseeing|entry[_\s-]*fee|entry|parking/
    );

  const localTransportTotal =
    sumExpenses(
      authoritativeSelectedExpenses,
      /local[_\s-]*transport/
    );

  /*
   * Calculate the exact total of every selected dataset expense.
   * This prevents the UI total from disagreeing with the selected
   * dataset items because of an incomplete category regex.
   */
  const authoritativeSelectedExpensesTotal =
    authoritativeSelectedExpenses.reduce(
      (total: number, item: any) => {
        const directTotal = Number(item?.totalCost);

        if (Number.isFinite(directTotal)) {
          return total + directTotal;
        }

        const cost = safeNumber(item?.cost);
        const quantity = Math.max(
          1,
          safeNumber(item?.quantity, 1)
        );

        return total + cost * quantity;
      },
      0
    );

  const categorizedTotal =
    transportTotal +
    hotelTotal +
    foodTotal +
    activityTotal +
    attractionTotal +
    localTransportTotal;

  /*
   * Preserve any genuinely uncategorized dataset expense.
   */
  const otherTotal =
    Math.max(
      0,
      authoritativeSelectedExpensesTotal -
        categorizedTotal
    );

  const calculatedEssentialTotal =
    categorizedTotal +
    otherTotal;

  /*
   * ---------------------------------------------------------------
   * OPTIONAL SHOPPING
   *
   * Shopping is NOT included in the hard budget.
   * ---------------------------------------------------------------
   */

  const shoppingGuide =
    getShoppingGuide(
      input.destinationId,
      input.budget,
      input.totalDays
    );

  /*
   * ---------------------------------------------------------------
   * RECOMMENDATIONS
   *
   * These are recommendations only.
   * They do NOT get added to estimatedCost.
   * ---------------------------------------------------------------
   */

  const hotelSuggestions =
    getHotelSuggestions(
      input.destinationId,
      input.budget,
      input.nights,
      input.totalDays,
      safeNumber(
        routeCostInfo.cost
      )
    );

  const foodSuggestions =
    getFoodSuggestions(
      input.destinationId
    );

  const activitySuggestions =
    getActivitySuggestions(
      input.destinationId,
      destinationName,
      input.interests
    );

  const attractionSuggestions =
    getAttractionSuggestions(
      input.destinationId,
      destinationName
    );

  const hiddenGems =
    getHiddenGems(
      input.destinationId
    );

  const localFood =
    getLocalFood(
      input.destinationId
    );

  const festivalInfo =
    getRelevantFestivals(
      input.destinationId,
      input.startDate,
      input.endDate
    ).map(
      (festival: any) => ({
        name:
          festival?.name ??
          "",

        month:
          festival?.month ??
          "",

        duration:
          festival?.duration ??
          "",

        description:
          festival?.description ??
          "",

        touristImpact:
          festival?.tourist_impact ??
          "",

        isPublicHoliday:
          Boolean(
            festival?.is_public_holiday
          ),

        sourceFile:
          "festivals.json",

        evidence:
          festival?.evidence ??
          null,
      })
    );

  const travelTips =
    getTravelTips(
      input.destinationId
    );

  const packingChecklist =
    getPackingChecklist(
      input.destinationId
    );

  /*
   * ---------------------------------------------------------------
   * ITINERARY
   * ---------------------------------------------------------------
   */

  const itinerary =
    convertItinerary(
      plan.itinerary
    );

  /*
   * ---------------------------------------------------------------
   * SELECTED HOTEL
   * ---------------------------------------------------------------
   */

  const selectedHotel =
    accommodationExpenses[0]
      ? {
          name:
            accommodationExpenses[0]
              ?.name ??
            "",

          price:
            safeNumber(
              accommodationExpenses[0]
                ?.cost
            ),

          quantity:
            safeNumber(
              accommodationExpenses[0]
                ?.quantity,
              1
            ),

          totalCost:
            safeNumber(
              accommodationExpenses[0]
                ?.totalCost ??
                accommodationExpenses[0]
                  ?.cost
            ),

          sourceFile:
            accommodationExpenses[0]
              ?.sourceFile ??
            null,

          evidence:
            accommodationExpenses[0]
              ?.evidence ??
            null,
        }
      : null;

  /*
   * ---------------------------------------------------------------
   * COST SUMMARY
   *
   * selectedExpensesTotal is authoritative for the UI.
   * It is calculated directly from the dataset expenses selected
   * by DatasetItineraryPlanner.
   * ---------------------------------------------------------------
   */

  const essentialTotal =
    calculatedEssentialTotal;

  const remainingBudget =
    input.budget -
    essentialTotal;

  const isWithinBudget =
    essentialTotal <=
    input.budget;

  const overBy =
    Math.max(
      0,
      essentialTotal -
        input.budget
    );

  const budgetUtilization =
    input.budget > 0
      ? Number(
          (
            (essentialTotal /
              input.budget) *
            100
          ).toFixed(2)
        )
      : 0;

  const budgetStatus:
    | "within_budget"
    | "near_budget"
    | "over_budget" =
    !isWithinBudget
      ? "over_budget"
      : essentialTotal >
        input.budget * 0.9
      ? "near_budget"
      : "within_budget";

  /*
   * ---------------------------------------------------------------
   * RETURN
   * ---------------------------------------------------------------
   */

  return {
    selectionStage:
      input.selectionMode === "final"
        ? "final"
        : "selection",

    tripSummary: {
      startingCity:
        input.startingCity,

      destination:
        plan.destination ??
        destinationName,

      destinationId:
        input.destinationId,

      destinationDescription:
        destination?.description ??
        "",

      idealDuration:
        destination?.ideal_trip_duration ??
        "",

      days:
        plan.days,

      nights:
        plan.nights,

      travelStyle:
        input.travelStyle,

      groupType:
        input.groupType,

      interests:
        input.interests,

      budget:
        plan.budget,

      startDate:
        input.startDate,

      endDate:
        input.endDate,

      bestTimeToVisit:
        destination?.best_time_to_visit ??
        "",
    },

    /*
     * ---------------------------------------------------------------
     * TRANSPORT
     * ---------------------------------------------------------------
     */

    transport: {
      from:
        input.startingCity,

      to:
        plan.destination ??
        destinationName,

      mode:
        input.transport,

      available:
        transportExpenses.length > 0 ||
        routeCostInfo.available,

      estimatedCost:
        routeCostInfo.available
          ? routeCostInfo.cost
          : transportTotal,

      selectedDatasetExpense:
        transportExpenses[0] ??
        null,

      sourceFile:
        transportExpenses[0]
          ?.sourceFile ??
        null,

      evidence:
        transportExpenses[0]
          ?.evidence ??
        null,

      travelTime:
        routeCostInfo.travelTime ??
        null,

      note:
        routeCostInfo.note ??
        null,
    },

    /*
     * ---------------------------------------------------------------
     * ITINERARY
     * ---------------------------------------------------------------
     */

    itinerary,

    /*
     * ---------------------------------------------------------------
     * DATASET RECOMMENDATIONS
     * ---------------------------------------------------------------
     */

    hotelSuggestions,

    foodSuggestions,

    activitySuggestions,

    attractionSuggestions,

    hiddenGems,

    localFood,

    shoppingGuide,

    festivalInfo,

    travelTips,

    packingChecklist,

    /*
     * ---------------------------------------------------------------
     * ACTUAL SELECTED EXPENSES
     * ---------------------------------------------------------------
     */

    selectedHotel,

    selectedFood:
      foodExpenses,

    selectedExpenses:
      authoritativeSelectedExpenses,

    sourcesUsed:
      plan.sourcesUsed ?? [],

    /*
     * ---------------------------------------------------------------
     * COST SUMMARY
     * ---------------------------------------------------------------
     *
     * IMPORTANT:
     *
     * The authoritative total is calculated from selectedExpenses.
     *
     * Category totals are also calculated from selectedExpenses.
     * ---------------------------------------------------------------
     */

    costSummary: {
      budget:
        input.budget,

      transport:
        routeCostInfo.available
          ? safeNumber(routeCostInfo.cost)
          : transportTotal,

      hotel:
        hotelTotal,

      food:
        foodTotal,

      activities:
        activityTotal,

      attractions:
        attractionTotal,

      localTransport:
        localTransportTotal,

      other:
        otherTotal,

      authoritativeSelectedExpensesTotal,

      shoppingOptional:
        safeNumber(
          shoppingGuide.estimatedBudget
        ),

      essentialTotal,

      estimatedTotal:
        essentialTotal,

      totalWithOptionalShopping:
        essentialTotal +
        safeNumber(
          shoppingGuide.estimatedBudget
        ),

      budgetLimit:
        input.budget,

      remainingBudget,

      budgetUtilization,

      budgetStatus,

      isWithinBudget,

      overBy,
    },
  };
}

/* ============================================================================
 * GENERATE TRIP
 * ========================================================================== */

export async function generateTrip(
  req: AuthedRequest,
  res: Response
) {
  try {
    const {
      startingCity,
      destinationId,
      destinationName,
      budget,
      startDate,
      endDate,
      travelStyle,
      groupType,
      interests,
      transport,
      selectionMode,
      selectedHotelIds,
      selectedFoodIds,
      selectedActivityIds,
      foodPeopleCount,
    } = req.body;

    /*
     * ---------------------------------------------------------------
     * VALIDATION
     * ---------------------------------------------------------------
     */

    if (!startingCity) {
      return res.status(400).json({
        error:
          "Starting city is required.",
      });
    }

    if (
      !destinationId &&
      !destinationName
    ) {
      return res.status(400).json({
        error:
          "Destination is required.",
      });
    }

    if (
      !startDate ||
      !endDate
    ) {
      return res.status(400).json({
        error:
          "Start date and end date are required.",
      });
    }

    const numericBudget =
      Number(budget);

    if (
      !Number.isFinite(
        numericBudget
      ) ||
      numericBudget <= 0
    ) {
      return res.status(400).json({
        error:
          "Budget must be greater than zero.",
      });
    }

    const start =
      new Date(startDate);

    const end =
      new Date(endDate);

    if (
      Number.isNaN(
        start.getTime()
      ) ||
      Number.isNaN(
        end.getTime()
      )
    ) {
      return res.status(400).json({
        error:
          "Invalid start or end date.",
      });
    }

    if (end < start) {
      return res.status(400).json({
        error:
          "End date cannot be before start date.",
      });
    }

    const totalDays =
      Math.max(
        1,
        Math.ceil(
          (
            end.getTime() -
            start.getTime()
          ) /
            (1000 *
              60 *
              60 *
              24)
        ) + 1
      );

    const nights =
      Math.max(
        0,
        totalDays - 1
      );

    const interestsList =
      Array.isArray(
        interests
      )
        ? interests
            .filter(Boolean)
            .map(String)
        : [];

    const selectedTravelStyle =
      String(
        travelStyle ??
          "Leisure"
      ).trim();

    const selectedGroupType =
      String(
        groupType ??
          "Friends"
      ).trim();

    const selectedTransport =
      String(
        transport ??
          ""
      ).trim();

    const requestedSelectionMode =
      selectionMode === "final"
        ? "final"
        : "selection";

    const requestedHotelIds =
      Array.isArray(selectedHotelIds)
        ? selectedHotelIds.map(String).filter(Boolean)
        : [];

    const requestedFoodIds =
      Array.isArray(selectedFoodIds)
        ? selectedFoodIds.map(String).filter(Boolean)
        : [];

    const requestedActivityIds =
      Array.isArray(selectedActivityIds)
        ? selectedActivityIds.map(String).filter(Boolean)
        : [];

    const requestedFoodPeopleCount =
      Math.max(
        1,
        Math.min(50, Math.floor(safeNumber(foodPeopleCount, 1)))
      );

    if (requestedSelectionMode === "final" && requestedHotelIds.length !== 1) {
      return res.status(400).json({
        error: "Please select exactly one hotel before generating the final itinerary.",
      });
    }

    console.log(
      "[TripGenerator] Dataset-only request:",
      {
        startingCity,
        destinationId,
        destinationName,
        budget:
          numericBudget,
        startDate,
        endDate,
        totalDays,
        nights,
        travelStyle:
          selectedTravelStyle,
        groupType:
          selectedGroupType,
        transport:
          selectedTransport,
        interests:
          interestsList,
      }
    );

    /*
     * ---------------------------------------------------------------
     * CACHE
     * ---------------------------------------------------------------
     */

    const cacheKey =
      buildTripCacheKey({
        startingCity,
        destinationId,
        destinationName,
        budget:
          numericBudget,
        startDate,
        endDate,
        travelStyle:
          selectedTravelStyle,
        groupType:
          selectedGroupType,
        interests:
          interestsList,
        transport:
          selectedTransport,
        selectionMode:
          requestedSelectionMode,
        selectedHotelIds:
          requestedHotelIds,
        selectedFoodIds:
          requestedFoodIds,
        selectedActivityIds:
          requestedActivityIds,
        foodPeopleCount:
          requestedFoodPeopleCount,
      });

    const cached =
      tripCache.get(
        cacheKey
      );

    if (
      cached &&
      cached.expiresAt >
        Date.now()
    ) {
      return res.json(
        cached.data
      );
    }

    /*
     * ---------------------------------------------------------------
     * STRICT DATASET PLANNER
     * ---------------------------------------------------------------
     */

    const result =
      await buildStrictDatasetPlan({
        startingCity:
          String(
            startingCity
          ),

        destinationId:
          String(
            destinationId ??
              ""
          ),

        destinationName:
          String(
            destinationName ??
              destinationId ??
              ""
          ),

        budget:
          numericBudget,

        startDate:
          String(
            startDate
          ),

        endDate:
          String(
            endDate
          ),

        travelStyle:
          selectedTravelStyle,

        groupType:
          selectedGroupType,

        interests:
          interestsList,

        transport:
          selectedTransport,

        totalDays,

        nights,

        selectionMode:
          requestedSelectionMode,

        selectedHotelIds:
          requestedHotelIds,

        selectedFoodIds:
          requestedFoodIds,

        selectedActivityIds:
          requestedActivityIds,

        foodPeopleCount:
          requestedFoodPeopleCount,
      });

    /*
     * ---------------------------------------------------------------
     * HARD BUDGET CHECK
     * ---------------------------------------------------------------
     */

    if (
      !result?.costSummary
        ?.isWithinBudget
    ) {
      return res.status(422).json({
        error:
          `No feasible itinerary is available within the requested budget of ₹${numericBudget}.`,

        budget:
          numericBudget,

        essentialCost:
          result?.costSummary
            ?.essentialTotal ??
          null,

        remainingBudget:
          result?.costSummary
            ?.remainingBudget ??
          null,

        overBy:
          result?.costSummary
            ?.overBy ??
          null,
      });
    }

    /*
     * ---------------------------------------------------------------
     * CACHE
     * ---------------------------------------------------------------
     */

    tripCache.set(
      cacheKey,
      {
        data: result,

        expiresAt:
          Date.now() +
          TRIP_CACHE_TTL_MS,
      }
    );

    return res.json(
      result
    );
  } catch (error: any) {
    console.error(
      "[TripGenerator] Dataset planner failed:",
      error
    );

    return res.status(422).json({
      error:
        error?.message ??
        "Unable to generate a dataset-backed trip plan.",
    });
  }
}

/* ============================================================================
 * ASK CHACHA
 * ========================================================================== */

export async function askChacha(
  req: AuthedRequest,
  res: Response
) {
  const {
    message,
    context,
    history,
  } = req.body;

  const liveFactsLines: string[] =
    [];

  if (
    context?.userCurrentCity
  ) {
    liveFactsLines.push(
      `The user's real current location from browser GPS is: ${context.userCurrentCity}${
        context.userCurrentCountry
          ? ", " +
            context.userCurrentCountry
          : ""
      }.`
    );
  }

  if (
    context?.userCurrentWeather
  ) {
    liveFactsLines.push(
      `The verified current weather is: ${context.userCurrentWeather}.`
    );
  }

  const liveFactsBlock =
    liveFactsLines.length
      ? `

LIVE VERIFIED DATA:

${liveFactsLines.join(
  "\n"
)}`
      : `

No live location/weather data is available.
Do not guess current conditions.`;

  let datasetContext =
    "";

  try {
    datasetContext =
      buildAIPromptContext(
        String(
          context?.destinationId ??
            context?.destination ??
            ""
        ),
        String(
          context?.userCurrentCity ??
            context?.startingCity ??
            ""
        ),
        String(
          context?.budget ??
            ""
        )
      );
  } catch (error) {
    console.error(
      "[AskChacha] Dataset context error:",
      error
    );
  }

  let knowledgeContext =
    "";

  try {
    const destinationId =
      String(
        context?.destinationId ??
          context?.destination ??
          ""
      );

    if (destinationId) {
      const knowledge =
        await DestinationKnowledgeService.getByDestination(
          destinationId
        );

      if (
        Array.isArray(
          knowledge
        ) &&
        knowledge.length
      ) {
        knowledgeContext = `

VERIFIED DESTINATION KNOWLEDGE:

${knowledge
  .slice(0, 10)
  .map(
    (source: any) => {
      let data = "";

      try {
        data =
          JSON.stringify(
            source?.data
          );
      } catch {
        data =
          String(
            source?.data ??
              ""
          );
      }

      return `
SOURCE FILE: ${
        source?.sourceFile ??
        "unknown"
      }

SOURCE TYPE: ${
        source?.sourceType ??
        "unknown"
      }

DATA:
${data.substring(
  0,
  1200
)}
`;
    }
  )
  .join("\n")}
`;
      }
    }
  } catch (error) {
    console.error(
      "[AskChacha] Knowledge error:",
      error
    );
  }

  const systemInstruction = `
You are Travel Chacha, a friendly and knowledgeable
Indian travel companion.

PAGE CONTEXT:
${JSON.stringify(
  context ?? {}
)}

DATASET CONTEXT:
${datasetContext}

${knowledgeContext}

${liveFactsBlock}

RULES:

1. Never invent current weather, live prices,
   events, availability or other live information.

2. Prefer verified Travel Chacha dataset information.

3. If a specific budget is supplied, respect it.

4. Clearly distinguish estimated prices from
   actual selected expenses.

5. Be concise and useful.

6. Use markdown where useful.

Answer the user's question now.
`;

  if (!hasGroqKey()) {
    return res.json({
      text:
        "Namaste beta! Chacha is currently running without the Groq API key. Please configure GROQ_API_KEY to enable AI chat.",
    });
  }

  try {
    const recentHistory =
      Array.isArray(history)
        ? history.slice(-10)
        : [];

    const messages = [
      {
        role:
          "system" as const,
        content:
          systemInstruction,
      },

      ...recentHistory.map(
        (
          item: {
            sender: string;
            text: string;
          }
        ) => ({
          role:
            item.sender ===
            "user"
              ? ("user" as const)
              : ("assistant" as const),

          content:
            item.text,
        })
      ),

      {
        role:
          "user" as const,

        content:
          String(
            message ?? ""
          ),
      },
    ];

    const text =
      await groqChat({
        model:
          CHAT_MODEL,

        messages,

        maxTokens:
          800,
      });

    return res.json({
      text:
        text ||
        "Chacha is thinking...",
    });
  } catch (error) {
    console.error(
      "Groq Chat Error:",
      error
    );

    return res.json({
      text:
        "Namaste! Chacha is facing a temporary network issue. Please try again.",
    });
  }
}
