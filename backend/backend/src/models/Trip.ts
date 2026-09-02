import mongoose, { Schema, Document } from "mongoose";

/* ============================================================
   SCHEDULE ITEM
   ============================================================ */

const ScheduleItemSchema = new Schema(
  {
    time: String,

    activity: String,

    type: {
      type: String,
      enum: [
        "sightseeing",
        "food",
        "travel",
        "activity",
        "rest",
      ],
    },

    /*
     * IMPORTANT:
     * 0 is allowed here because an itinerary description
     * itself may have no separate cost.
     *
     * The frontend must NOT automatically display "Free"
     * unless the dataset explicitly says the activity is free.
     */
    cost: Number,
  },
  {
    _id: false,
  }
);

/* ============================================================
   ITINERARY DAY
   ============================================================ */

const ItineraryDaySchema = new Schema(
  {
    day: Number,

    title: String,

    schedule: [ScheduleItemSchema],
  },
  {
    _id: false,
  }
);

/* ============================================================
   HOTEL SUGGESTION
   ============================================================ */

const HotelSuggestionSchema = new Schema(
  {
    name: String,

    price: Number,

    type: {
      type: String,
    },

    category: String,

    rating: Number,

    amenities: String,

    address: String,

    /*
     * Dataset/source identifiers.
     *
     * These are intentionally optional because different
     * dataset files may use different identifiers.
     */
    id: String,

    _id: String,

    sourceFile: String,

    source: String,
  },
  {
    _id: false,

    /*
     * Keep additional dataset fields.
     */
    strict: false,
  }
);

/* ============================================================
   FOOD / RESTAURANT SUGGESTION
   ============================================================ */

const ActivitySuggestionSchema = new Schema(
  {
    name: String,
    category: String,
    price: Number,
    duration: Number,
    rating: Number,
    description: String,
    id: String,
    sourceFile: String,
    source: String,
  },
  { _id: false, strict: false }
);

/* ============================================================
 * FOOD / RESTAURANT SUGGESTION
 * ============================================================ */

const FoodSuggestionSchema = new Schema(
  {
    name: String,

    cuisine: String,

    rating: Number,

    avgCostPerPerson: Number,

    mustTry: String,

    address: String,

    /*
     * Dataset/source identifiers.
     */
    id: String,

    _id: String,

    sourceFile: String,

    source: String,
  },
  {
    _id: false,

    /*
     * Keep additional dataset fields.
     */
    strict: false,
  }
);

/* ============================================================
   TRIP INTERFACE
   ============================================================ */

export interface ITrip extends Document {
  userId: mongoose.Types.ObjectId;

  destinationId: string;

  destinationName: string;

  startDate: string;

  endDate: string;

  startingCity: string;

  budget: number;

  spent: number;

  travelStyle: string;

  groupType: string;

  interests: string[];

  transport: string;

  transportDetails?: Record<string, unknown> | null;

  tripSummary?: Record<string, unknown> | null;

  itinerary: any[];

  /*
   * Dataset recommendations.
   *
   * IMPORTANT:
   * These are recommendations/options.
   * They are NOT automatically counted as actual expenses.
   */
  hotelSuggestions: Record<string, unknown>[];

  foodSuggestions: Record<string, unknown>[];

  activitySuggestions: Record<string, unknown>[];

  /*
   * ==========================================================
   * USER SELECTIONS
   * ==========================================================
   *
   * Hotel:
   *   SINGLE selection.
   *
   * Food:
   *   MULTIPLE selection.
   *
   * These fields are the important fix for the problem where
   * the tick disappeared after activating the trip.
   */

  selectedHotelIds: string[];

  selectedFoodIds: string[];

  /** Multiple activity selections. */
  selectedActivityIds: string[];

  /** Number of people used for per-person restaurant cost calculations. */
  foodPeopleCount: number;

  /*
   * Optional selected objects.
   *
   * These make the activated trip easier to render even when
   * the recommendation list changes.
   *
   * They do NOT replace the IDs as the source of selection state.
   */
  selectedHotel?: Record<string, unknown> | null;

  selectedFood?: Record<string, unknown>[];

  /*
   * Actual expenses selected by the user.
   *
   * This should contain only expenses that are actually
   * selected/confirmed for the trip.
   */
  selectedExpenses?: Record<string, unknown>[];

  /*
   * Dataset-derived cost summary.
   */
  localFood?: Record<string, unknown>[];

  hiddenGems?: Record<string, unknown>[];

  shoppingGuide?: Record<string, unknown> | null;

  festivalInfo?: Record<string, unknown>[];

  travelTips?: Record<string, unknown>[];

  costSummary?: Record<string, unknown> | null;

  /*
   * Packing tracker.
   */
  packingChecklist: {
    id: string;
    item: string;
    category: string;
    checked: boolean;
  }[];

  saved: boolean;

  status: "upcoming" | "completed" | "draft";
}

/* ============================================================
   TRIP SCHEMA
   ============================================================ */

const TripSchema = new Schema<ITrip>(
  {
    /* ========================================================
       BASIC TRIP INFORMATION
       ======================================================== */

    userId: {
      type: Schema.Types.ObjectId,

      ref: "User",

      required: true,

      index: true,
    },

    destinationId: String,

    destinationName: String,

    startDate: String,

    endDate: String,

    startingCity: String,

    budget: Number,

    spent: {
      type: Number,

      default: 0,
    },

    travelStyle: String,

    groupType: String,

    interests: [String],

    /* ========================================================
       TRANSPORT
       ======================================================== */

    transport: String,

    /*
     * Keep generated route / dataset transport information.
     */
    transportDetails: {
      type: Schema.Types.Mixed,

      default: null,
    },

    tripSummary: {
      type: Schema.Types.Mixed,

      default: null,
    },

    /* ========================================================
       ITINERARY
       ======================================================== */

    itinerary: [
      ItineraryDaySchema,
    ],

    /* ========================================================
       DATASET RECOMMENDATIONS
       ======================================================== */

    hotelSuggestions: [
      HotelSuggestionSchema,
    ],

    foodSuggestions: [
      FoodSuggestionSchema,
    ],

    activitySuggestions: {
      type: [ActivitySuggestionSchema],
      default: [],
    },

    /* ========================================================
       SELECTED HOTEL
       ========================================================

       IMPORTANT:

       Hotel is SINGLE SELECT.

       Example:

       selectedHotelIds: ["hotel_123"]

       NOT:

       selectedHotelIds: [
         "hotel_123",
         "hotel_456"
       ]

       Frontend should enforce one selected hotel.
       */

    selectedHotelIds: {
      type: [String],

      default: [],
    },

    /* ========================================================
       SELECTED FOOD / RESTAURANTS
       ========================================================

       IMPORTANT:

       Food is MULTI SELECT.

       Example:

       selectedFoodIds: [
         "restaurant_123",
         "restaurant_456",
         "restaurant_789"
       ]

       All selected restaurants can contribute to food cost.
       */

    selectedActivityIds: {
      type: [String],
      default: [],
    },

    selectedFoodIds: {
      type: [String],

      default: [],
    },

    foodPeopleCount: {
      type: Number,
      min: 1,
      default: 1,
    },

    /* ========================================================
       SELECTED HOTEL OBJECT
       ========================================================

       Optional snapshot of the selected dataset hotel.

       The ID remains the primary selection state.
       */

    selectedHotel: {
      type: Schema.Types.Mixed,

      default: null,
    },

    /* ========================================================
       SELECTED FOOD OBJECTS
       ========================================================

       Multiple restaurants are allowed.
       */

    selectedFood: {
      type: [Schema.Types.Mixed],

      default: [],
    },

    /* ========================================================
       ACTUAL SELECTED EXPENSES
       ========================================================

       Only confirmed/selected expenses should be stored here.

       Recommendations must NOT automatically become expenses.
       */

    selectedExpenses: {
      type: [Schema.Types.Mixed],

      default: [],
    },

    /* ========================================================
       OTHER DATASET INFORMATION
       ======================================================== */

    localFood: [
      {
        type: Schema.Types.Mixed,
      },
    ],

    hiddenGems: [
      {
        type: Schema.Types.Mixed,
      },
    ],

    shoppingGuide: {
      type: Schema.Types.Mixed,

      default: null,
    },

    festivalInfo: [
      {
        type: Schema.Types.Mixed,
      },
    ],

    travelTips: [
      {
        type: Schema.Types.Mixed,
      },
    ],

    /* ========================================================
       COST SUMMARY
       ======================================================== */

    costSummary: {
      type: Schema.Types.Mixed,

      default: null,
    },

    /* ========================================================
       PACKING CHECKLIST
       ======================================================== */

    packingChecklist: [
      {
        id: String,

        item: String,

        category: String,

        checked: {
          type: Boolean,

          default: false,
        },

        _id: false,
      },
    ],

    /* ========================================================
       TRIP STATUS
       ======================================================== */

    saved: {
      type: Boolean,

      default: true,
    },

    status: {
      type: String,

      enum: [
        "upcoming",
        "completed",
        "draft",
      ],

      default: "upcoming",
    },
  },

  {
    timestamps: true,

    /*
     * Do NOT globally set strict:false.
     *
     * We explicitly define the fields that must persist.
     */
  }
);

/* ============================================================
   NORMALIZE SELECTED IDS
   ============================================================

   This protects the database from duplicate selection IDs.

   Hotel:
   - only one ID is kept.

   Food:
   - multiple unique IDs are allowed.
   */

TripSchema.pre("save", function (next) {
  /*
   * ----------------------------------------------------------
   * HOTEL
   * ----------------------------------------------------------
   *
   * Hotel is single-select.
   */

  if (
    Array.isArray(this.selectedHotelIds)
  ) {
    const hotelIds = this.selectedHotelIds
      .map((id) => String(id).trim())
      .filter(Boolean);

    /*
     * Keep only the last selected hotel.
     *
     * If frontend correctly sends one ID, this simply
     * preserves that ID.
     */

    this.selectedHotelIds =
      hotelIds.length > 0
        ? [hotelIds[hotelIds.length - 1]]
        : [];
  }

  /*
   * ----------------------------------------------------------
   * FOOD
   * ----------------------------------------------------------
   *
   * Restaurants are multi-select.
   *
   * Remove duplicates but preserve selection order.
   */

  if (
    Array.isArray(this.selectedActivityIds)
  ) {
    this.selectedActivityIds = [
      ...new Set(
        this.selectedActivityIds
          .map((id) => String(id).trim())
          .filter(Boolean)
      ),
    ];
  }

  if (
    Array.isArray(this.selectedFoodIds)
  ) {
    const foodIds = this.selectedFoodIds
      .map((id) => String(id).trim())
      .filter(Boolean);

    this.selectedFoodIds =
      [...new Set(foodIds)];
  }

  next();
});

/* ============================================================
   JSON TRANSFORM
   ============================================================ */

TripSchema.set(
  "toJSON",
  {
    transform: (_doc, ret: any) => {
      /*
       * Convert Mongo _id to frontend-friendly id.
       */

      ret.id =
        ret._id?.toString?.() ??
        ret._id;

      /*
       * Convert userId to string.
       */

      ret.userId =
        ret.userId
          ?.toString?.() ??
        ret.userId;

      /*
       * Remove Mongo internal fields.
       */

      delete ret._id;

      delete ret.__v;

      return ret;
    },
  }
);

/* ============================================================
   EXPORT
   ============================================================ */

export const Trip =
  mongoose.model<ITrip>(
    "Trip",
    TripSchema
  );
