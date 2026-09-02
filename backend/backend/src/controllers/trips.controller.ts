import { Response } from "express";

import { Trip } from "../models/Trip.js";

import { AuthedRequest } from "../middleware/auth.js";

/* ============================================================
   TYPES
   ============================================================ */

type AnyRecord = Record<string, any>;

/* ============================================================
   FIND OWNED TRIP
   ============================================================ */

async function findOwnedTrip(
  id: string,
  userId?: string
) {
  const trip = await Trip.findById(id);

  if (!trip) {
    return {
      trip: null,
      forbidden: false,
    };
  }

  if (
    trip.userId.toString() !==
    String(userId ?? "")
  ) {
    return {
      trip: null,
      forbidden: true,
    };
  }

  return {
    trip,
    forbidden: false,
  };
}

/* ============================================================
   NORMALIZE ID
   ============================================================ */

function normalizeId(
  value: unknown
): string {
  return String(value ?? "").trim();
}

/* ============================================================
   UNIQUE IDS
   ============================================================ */

function uniqueIds(
  values: unknown
): string[] {
  if (!Array.isArray(values)) {
    return [];
  }

  return [
    ...new Set(
      values
        .map(normalizeId)
        .filter(Boolean)
    ),
  ];
}

/* ============================================================
   SAFE NUMBER
   ============================================================ */

function numberOrZero(
  value: unknown
): number {
  if (
    typeof value === "number" &&
    Number.isFinite(value)
  ) {
    return value;
  }

  if (
    typeof value === "string"
  ) {
    const cleaned =
      value
        .replace(/[₹,\s]/g, "")
        .trim();

    const match =
      cleaned.match(
        /-?\d+(\.\d+)?/
      );

    if (match) {
      const number =
        Number(match[0]);

      return Number.isFinite(number)
        ? number
        : 0;
    }
  }

  return 0;
}

/* ============================================================
   READ OBJECT ID FROM DATASET ITEM
   ============================================================ */

function getItemId(
  item: AnyRecord
): string {
  return normalizeId(
    item?.id ??
      item?._id ??
      item?.slug ??
      item?.code ??
      item?.name
  );
}

/* ============================================================
   NORMALIZE NAME
   ============================================================ */

function normalizeName(
  value: unknown
): string {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/* ============================================================
   FIND DATASET ITEM BY ID
   ============================================================ */

function findByIdOrName(
  items: AnyRecord[],
  requestedId: string
): AnyRecord | null {
  const normalizedRequested =
    normalizeId(requestedId);

  if (!normalizedRequested) {
    return null;
  }

  /*
   * First preference:
   * exact ID match.
   */

  const exact =
    items.find(
      (item) =>
        getItemId(item) ===
        normalizedRequested
    );

  if (exact) {
    return exact;
  }

  /*
   * Fallback:
   * name match.
   *
   * This helps with older trips where the
   * frontend may have saved the item name
   * instead of Mongo/dataset ID.
   */

  const byName =
    items.find(
      (item) =>
        normalizeName(
          item?.name ??
            item?.hotelName ??
            item?.foodName ??
            item?.restaurantName
        ) ===
        normalizeName(
          requestedId
        )
    );

  return byName ?? null;
}

/* ============================================================
   GET HOTEL PRICE
   ============================================================ */

function getHotelPrice(
  hotel: AnyRecord
): number {
  return (
    numberOrZero(
      hotel?.price
    ) ||
    numberOrZero(
      hotel?.pricePerNight
    ) ||
    numberOrZero(
      hotel?.nightlyPrice
    ) ||
    numberOrZero(
      hotel?.cost
    ) ||
    numberOrZero(
      hotel?.amount
    )
  );
}

/* ============================================================
   GET FOOD PRICE
   ============================================================ */

function getFoodPrice(
  food: AnyRecord
): number {
  return (
    numberOrZero(
      food?.avgCostPerPerson
    ) ||
    numberOrZero(
      food?.averageCostPerPerson
    ) ||
    numberOrZero(
      food?.price
    ) ||
    numberOrZero(
      food?.cost
    ) ||
    numberOrZero(
      food?.amount
    )
  );
}

/* ============================================================
   GET NUMBER OF NIGHTS
   ============================================================ */

function getTripNights(
  trip: AnyRecord
): number {
  /*
   * Prefer explicit nights if available.
   */

  const explicitNights =
    numberOrZero(
      trip?.nights
    );

  if (
    explicitNights > 0
  ) {
    return Math.max(
      1,
      Math.floor(
        explicitNights
      )
    );
  }

  /*
   * Calculate from dates if possible.
   */

  const start =
    new Date(
      String(
        trip?.startDate ?? ""
      )
    );

  const end =
    new Date(
      String(
        trip?.endDate ?? ""
      )
    );

  if (
    !Number.isNaN(
      start.getTime()
    ) &&
    !Number.isNaN(
      end.getTime()
    )
  ) {
    const difference =
      end.getTime() -
      start.getTime();

    const days =
      Math.round(
        difference /
          (1000 *
            60 *
            60 *
            24)
      );

    if (days > 0) {
      return days;
    }
  }

  /*
   * Safe fallback.
   */

  return 1;
}

/* ============================================================
   GET TOTAL DAYS
   ============================================================ */

function getTripDays(
  trip: AnyRecord
): number {
  const start =
    new Date(
      String(
        trip?.startDate ?? ""
      )
    );

  const end =
    new Date(
      String(
        trip?.endDate ?? ""
      )
    );

  if (
    !Number.isNaN(
      start.getTime()
    ) &&
    !Number.isNaN(
      end.getTime()
    )
  ) {
    const difference =
      end.getTime() -
      start.getTime();

    const days =
      Math.round(
        difference /
          (1000 *
            60 *
            60 *
            24)
      );

    if (days >= 1) {
      return days + 1;
    }
  }

  return 1;
}

/* ============================================================
   GROUP SIZE
   ============================================================

   We intentionally do NOT invent a group size.

   If the trip contains an explicit numeric group size,
   use it.

   Otherwise food cost is treated as the dataset's
   displayed restaurant cost without inventing a multiplier.
   ============================================================ */

function getGroupSize(
  trip: AnyRecord
): number {
  const candidates = [
    trip?.groupSize,
    trip?.tripSummary?.groupSize,
    trip?.tripSummary?.travellers,
    trip?.tripSummary?.travelers,
    trip?.tripSummary?.numberOfPeople,
  ];

  for (
    const candidate of candidates
  ) {
    const value =
      numberOrZero(
        candidate
      );

    if (
      value > 0
    ) {
      return Math.max(
        1,
        Math.floor(value)
      );
    }
  }

  return 1;
}

/* ============================================================
   CALCULATE SELECTED HOTEL COST
   ============================================================ */

function calculateSelectedHotelCost(
  hotel: AnyRecord | null,
  trip: AnyRecord
): number {
  if (!hotel) {
    return 0;
  }

  const price =
    getHotelPrice(
      hotel
    );

  if (
    price <= 0
  ) {
    return 0;
  }

  const nights =
    getTripNights(
      trip
    );

  return (
    price *
    nights
  );
}

/* ============================================================
   CALCULATE SELECTED FOOD COST
   ============================================================ */

function calculateSelectedActivityCost(
  activities: AnyRecord[]
): number {
  return activities.reduce((total, activity) => {
    const price = Number(activity?.price ?? activity?.pricePerPerson ?? activity?.price_per_person_inr ?? 0);
    return total + (Number.isFinite(price) && price > 0 ? price : 0);
  }, 0);
}

/* ============================================================
   CALCULATE SELECTED FOOD COST
   ============================================================ */

function calculateSelectedFoodCost(
  foods: AnyRecord[],
  trip: AnyRecord
): number {
  if (
    foods.length === 0
  ) {
    return 0;
  }

  const groupSize =
    getGroupSize(
      trip
    );

  /*
   * Each selected restaurant represents a
   * separate restaurant choice.
   *
   * Multiple selected restaurants are therefore
   * added together.
   *
   * We use the actual dataset price.
   */

  return foods.reduce(
    (
      total,
      food
    ) => {
      const price =
        getFoodPrice(
          food
        );

      if (
        price <= 0
      ) {
        return total;
      }

      return (
        total +
        price *
        groupSize
      );
    },
    0
  );
}

/* ============================================================
   UPDATE COST SUMMARY
   ============================================================ */

function updateCostSummary(
  trip: AnyRecord,
  selectedHotelCost: number,
  selectedFoodCost: number,
  selectedActivityCost?: number
) {
  const existing =
    trip.costSummary &&
    typeof trip.costSummary ===
      "object"
      ? {
          ...trip.costSummary,
        }
      : {};

  /*
   * Preserve backend-generated categories.
   */

  const transport =
    numberOrZero(
      existing.transport ??
        existing.transportCost
    );

  const activities =
    selectedActivityCost === undefined
      ? numberOrZero(
          existing.activities ??
            existing.activitiesCost
        )
      : selectedActivityCost;

  const attractions =
    numberOrZero(
      existing.attractions ??
        existing.attractionsCost
    );

  const localTransport =
    numberOrZero(
      existing.localTransport ??
        existing.localTransportCost
    );

  const other =
    numberOrZero(
      existing.other
    );

  /*
   * These two categories are authoritative
   * from the currently selected hotel/food.
   */

  const accommodation =
    selectedHotelCost;

  const food =
    selectedFoodCost;

  const totalCost =
    transport +
    accommodation +
    food +
    localTransport +
    activities +
    attractions +
    other;

  const budget =
    numberOrZero(
      trip.budget
    );

  const remainingBudget =
    budget -
    totalCost;

  const isWithinBudget =
    totalCost <=
    budget;

  const overBy =
    isWithinBudget
      ? 0
      : totalCost -
        budget;

  return {
    ...existing,

    transport,

    accommodation,

    food,

    localTransport,

    activities,

    attractions,

    other,

    totalCost,

    budget,

    remainingBudget,

    isWithinBudget,

    overBy,
  };
}

/* ============================================================
   LIST TRIPS
   ============================================================ */

export async function listTrips(
  req: AuthedRequest,
  res: Response
) {
  const trips =
    await Trip.find({
      userId: req.userId,
    }).sort({
      createdAt: -1,
    });

  res.json(
    trips
  );
}

/* ============================================================
   CREATE TRIP
   ============================================================ */

export async function createTrip(
  req: AuthedRequest,
  res: Response
) {
  const body: AnyRecord =
    req.body &&
    typeof req.body ===
      "object"
      ? {
          ...req.body,
        }
      : {};

  /*
   * Never trust user-provided userId.
   */

  delete body.userId;

  /*
   * Normalize selections at creation time.
   */

  const selectedHotelIds =
    uniqueIds(
      body.selectedHotelIds
    );

  const selectedFoodIds =
    uniqueIds(
      body.selectedFoodIds
    );

  /*
   * Hotel is single-select.
   */

  const normalizedHotelIds =
    selectedHotelIds.length > 0
      ? [
          selectedHotelIds[
            selectedHotelIds.length - 1
          ],
        ]
      : [];

  const trip =
    await Trip.create({
      ...body,

      userId:
        req.userId,

      spent: 0,

      selectedHotelIds:
        normalizedHotelIds,

      selectedFoodIds,
    });

  res
    .status(201)
    .json(trip);
}

/* ============================================================
   UPDATE TRIP
   ============================================================ */

export async function updateTrip(
  req: AuthedRequest,
  res: Response
) {
  const {
    trip,
    forbidden,
  } =
    await findOwnedTrip(
      req.params.id,
      req.userId
    );

  if (
    forbidden
  ) {
    return res
      .status(403)
      .json({
        error:
          "Not your trip",
      });
  }

  if (!trip) {
    return res
      .status(404)
      .json({
        error:
          "Trip not found",
      });
  }

  const body: AnyRecord =
    req.body &&
    typeof req.body ===
      "object"
      ? req.body
      : {};

  /* ==========================================================
     NORMAL FIELDS
     ========================================================== */

  /*
   * Do not allow ownership changes.
   */

  delete body.userId;

  /*
   * Do not allow clients to arbitrarily overwrite spent.
   *
   * We calculate it below when hotel/food selections are
   * changed.
   */

  delete body.spent;

  /* ==========================================================
     HOTEL SELECTION
     ========================================================== */

  let hotelSelectionChanged =
    false;

  let foodSelectionChanged =
    false;

  let activitySelectionChanged =
    false;

  if (
    Object.prototype.hasOwnProperty.call(
      body,
      "selectedHotelIds"
    )
  ) {
    hotelSelectionChanged =
      true;

    const requestedHotelIds =
      uniqueIds(
        body.selectedHotelIds
      );

    /*
     * SINGLE HOTEL SELECTION
     *
     * Only one hotel can be active.
     */

    const selectedHotelIds =
      requestedHotelIds.length > 0
        ? [
            requestedHotelIds[
              requestedHotelIds.length - 1
            ],
          ]
        : [];

    trip.selectedHotelIds =
      selectedHotelIds;
  }

  /* ==========================================================
     FOOD SELECTION
     ========================================================== */

  if (
    Object.prototype.hasOwnProperty.call(
      body,
      "selectedFoodIds"
    )
  ) {
    foodSelectionChanged =
      true;

    /*
     * MULTIPLE RESTAURANTS ARE ALLOWED.
     */

    trip.selectedFoodIds =
      uniqueIds(
        body.selectedFoodIds
      );
  }

  /* ==========================================================
     ACTIVITY SELECTION
     ========================================================== */

  if (Object.prototype.hasOwnProperty.call(body, "selectedActivityIds")) {
    activitySelectionChanged = true;
    trip.selectedActivityIds = uniqueIds(body.selectedActivityIds);
  } else if (!Array.isArray(trip.selectedActivityIds)) {
    trip.selectedActivityIds = [];
  }

  /* ==========================================================
     RESOLVE DATASET RECOMMENDATIONS
     ========================================================== */

  const hotels =
    Array.isArray(
      trip.hotelSuggestions
    )
      ? (
          trip.hotelSuggestions as unknown as AnyRecord[]
        )
      : [];

  const foods =
    Array.isArray(
      trip.foodSuggestions
    )
      ? (
          trip.foodSuggestions as unknown as AnyRecord[]
        )
      : [];

  const activities =
    Array.isArray(trip.activitySuggestions)
      ? (trip.activitySuggestions as unknown as AnyRecord[])
      : [];

  /* ==========================================================
     RESOLVE SELECTED HOTEL
     ========================================================== */

  let selectedHotel:
    AnyRecord | null =
    null;

  if (
    trip.selectedHotelIds.length >
    0
  ) {
    selectedHotel =
      findByIdOrName(
        hotels,
        trip.selectedHotelIds[0]
      );

    /*
     * If ID does not exist in the trip's own dataset
     * recommendations, reject it.
     *
     * This prevents random/external hotel records.
     */

    if (!selectedHotel) {
      return res
        .status(400)
        .json({
          error:
            "Selected hotel was not found in this trip's dataset recommendations.",
        });
    }

    trip.selectedHotel =
      selectedHotel;
  } else {
    trip.selectedHotel =
      null;
  }

  /* ==========================================================
     RESOLVE SELECTED FOOD
     ========================================================== */

  const selectedFoods:
    AnyRecord[] = [];

  if (
    trip.selectedFoodIds.length >
    0
  ) {
    for (
      const foodId of
        trip.selectedFoodIds
    ) {
      const food =
        findByIdOrName(
          foods,
          foodId
        );

      /*
       * Do not allow a random restaurant to become
       * a selected trip expense.
       */

      if (!food) {
        return res
          .status(400)
          .json({
            error:
              `Selected restaurant "${foodId}" was not found in this trip's dataset recommendations.`,
          });
      }

      selectedFoods.push(
        food
      );
    }
  }

  trip.selectedFood =
    selectedFoods;

  const selectedActivities: AnyRecord[] = [];
  if (trip.selectedActivityIds.length > 0) {
    for (const activityId of trip.selectedActivityIds) {
      const activity = findByIdOrName(activities, activityId);
      if (!activity) {
        return res.status(400).json({ error: `Selected activity "${activityId}" was not found in this trip's dataset recommendations.` });
      }
      selectedActivities.push(activity);
    }
  }

  /* ==========================================================
     COST RECALCULATION
     ========================================================== */

  /*
   * Only recalculate hotel/food categories when selection
   * actually changed.
   *
   * This prevents unrelated PUT requests from accidentally
   * changing an existing cost summary.
   */

  if (
    hotelSelectionChanged ||
    foodSelectionChanged ||
    activitySelectionChanged
  ) {
    const selectedHotelCost =
      calculateSelectedHotelCost(
        selectedHotel,
        trip
      );

    const selectedFoodCost =
      calculateSelectedFoodCost(
        selectedFoods,
        trip
      );

    const selectedActivityCost =
      calculateSelectedActivityCost(selectedActivities);

    trip.costSummary =
      updateCostSummary(
        trip,
        selectedHotelCost,
        selectedFoodCost,
        activitySelectionChanged
          ? selectedActivityCost
          : undefined
      );

    /*
     * `spent` represents the currently selected/confirmed
     * trip cost.
     *
     * It does NOT include unselected hotel/food
     * recommendations.
     */

    trip.spent =
      numberOrZero(
        (
          trip.costSummary as AnyRecord
        )?.totalCost
      );
  }

  /* ==========================================================
     COPY SAFE NORMAL FIELDS
     ========================================================== */

  /*
   * Do NOT copy selection fields again through Object.assign.
   * They were normalized and validated above.
   */

  delete body.selectedHotelIds;

  delete body.selectedFoodIds;

  delete body.selectedHotel;

  delete body.selectedFood;

  /*
   * Do not allow arbitrary direct replacement of costSummary
   * when selection is being changed.
   *
   * Our server-calculated summary is authoritative.
   */

  if (
    hotelSelectionChanged ||
    foodSelectionChanged ||
    activitySelectionChanged
  ) {
    delete body.costSummary;
  }

  /*
   * Copy the remaining allowed trip fields.
   */

  Object.assign(
    trip,
    body
  );

  /* ==========================================================
     SAVE
     ========================================================== */

  await trip.save();

  /* ==========================================================
     RESPONSE
     ========================================================== */

  res.json(
    trip
  );
}

/* ============================================================
   DELETE TRIP
   ============================================================ */

export async function deleteTrip(
  req: AuthedRequest,
  res: Response
) {
  const {
    trip,
    forbidden,
  } =
    await findOwnedTrip(
      req.params.id,
      req.userId
    );

  if (
    forbidden
  ) {
    return res
      .status(403)
      .json({
        error:
          "Not your trip",
      });
  }

  if (!trip) {
    return res
      .status(404)
      .json({
        error:
          "Trip not found",
      });
  }

  await trip.deleteOne();

  res.json({
    success: true,
  });
}

/* ============================================================
   ADD CHECKLIST ITEM
   ============================================================ */

export async function addChecklistItem(
  req: AuthedRequest,
  res: Response
) {
  const {
    trip,
    forbidden,
  } =
    await findOwnedTrip(
      req.params.id,
      req.userId
    );

  if (
    forbidden
  ) {
    return res
      .status(403)
      .json({
        error:
          "Not your trip",
      });
  }

  if (!trip) {
    return res
      .status(404)
      .json({
        error:
          "Trip not found",
      });
  }

  trip.packingChecklist.push({
    id:
      "pack_" +
      Date.now(),

    item:
      String(
        req.body?.item ??
          ""
      ).trim(),

    category:
      String(
        req.body?.category ??
          "Packing"
      ).trim() ||
      "Packing",

    checked:
      false,
  });

  await trip.save();

  res.json(
    trip
  );
}
