import { DestinationKnowledgeService } from "./DestinationKnowledgeService.js";

export interface BudgetPlannerInput {
  destination: string;
  budget: number;
  totalDays: number;
  nights: number;
  startingCity?: string;
  transport?: string;
  travelStyle?: string;
  groupType?: string;
}

/*
 * Keep the original dataset information.
 *
 * IMPORTANT:
 * We preserve description / subcategory / amount / price range
 * because the later budget-aware planner may need them.
 */
export interface BudgetItem {
  name: string;
  cost: number;
  category: string;
  subcategory?: string;
  description?: string;

  /*
   * Original extracted price information.
   */
  amount?: any;
  priceRange?: {
    min: number;
    max: number;
  };

  sourceFile: string;
  evidence?: any;

  /*
   * Original dataset record.
   */
  raw?: any;
}

export interface BudgetPlannerResult {
  success: boolean;

  destination: string;
  budget: number;

  essentialTotal: number;
  remainingBudget: number;
  budgetUtilization: number;

  sourcesUsed: string[];

  data: {
    destinations: any[];
    itineraryIdeas: any[];
    expenses: BudgetItem[];
    practicalInformation: any[];
  };

  message?: string;
}

/* ============================================================
   NUMBER NORMALIZATION
   ============================================================ */

function numberOrZero(value: any): number {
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

    /*
     * Support values such as:
     *
     * "₹500"
     * "500"
     * "500 per person"
     * "₹500-₹1000"
     */
    const match =
      cleaned.match(
        /\d+(?:\.\d+)?/
      );

    if (match) {
      const n =
        Number(match[0]);

      return Number.isFinite(n)
        ? n
        : 0;
    }
  }

  return 0;
}

/* ============================================================
   ARRAY HELPER
   ============================================================ */

function getArray(
  data: any,
  key: string
): any[] {

  return Array.isArray(
    data?.[key]
  )
    ? data[key]
    : [];
}

/* ============================================================
   NORMALIZE TEXT
   ============================================================ */

function normalizeText(
  value: any
): string {

  return String(
    value ?? ""
  )
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/* ============================================================
   PRICE RANGE
   ============================================================ */

function extractPriceRange(
  item: any
): {
  min: number;
  max: number;
} {

  let min =
    numberOrZero(
      item?.price_range?.min_amount
    );

  let max =
    numberOrZero(
      item?.price_range?.max_amount
    );

  /*
   * If the dataset has a direct amount,
   * that is the strongest usable price.
   */

  const amount =
    numberOrZero(
      item?.amount
    );

  if (amount > 0) {
    min = amount;
    max = amount;
  }

  /*
   * If only max exists.
   */

  if (
    min <= 0 &&
    max > 0
  ) {
    min = max;
  }

  /*
   * If only min exists.
   */

  if (
    max <= 0 &&
    min > 0
  ) {
    max = min;
  }

  /*
   * Ensure range is logically ordered.
   */

  if (
    min > 0 &&
    max > 0 &&
    max < min
  ) {
    const temp = min;
    min = max;
    max = temp;
  }

  return {
    min,
    max,
  };
}

/* ============================================================
   USABLE DATASET PRICE
   ============================================================ */

function getUsableCost(
  item: any
): number {

  const amount =
    numberOrZero(
      item?.amount
    );

  /*
   * Explicit amount takes priority.
   */

  if (amount > 0) {
    return amount;
  }

  const range =
    extractPriceRange(
      item
    );

  /*
   * For hard-budget planning, use the
   * lowest explicitly stated value.
   *
   * NEVER invent a price.
   */

  if (range.min > 0) {
    return range.min;
  }

  if (range.max > 0) {
    return range.max;
  }

  return 0;
}

/* ============================================================
   UNCERTAINTY CHECK
   ============================================================ */

function containsUncertainty(
  item: any
): boolean {

  const evidence =
    item?.evidence ?? {};

  const text = [
    item?.item_description,
    item?.subcategory,
    item?.category,
    item?.description,

    evidence?.uncertainty,
    evidence?.confidence,
    evidence?.data_origin,
    evidence?.extraction_type,
  ]
    .map(normalizeText)
    .join(" ");

  const blockedWords = [
    "uncertain",
    "conflicting",
    "unclear",
    "asr typo",
    "typo",
    "artifact",
    "low confidence",
  ];

  return blockedWords.some(
    (word) =>
      text.includes(word)
  );
}

/* ============================================================
   EXPLICIT DATA CHECK
   ============================================================ */

function hasExplicitEvidence(
  item: any
): boolean {

  const evidence =
    item?.evidence;

  /*
   * If there is no evidence field at all,
   * we don't automatically reject it.
   *
   * Some valid dataset records may not have
   * extraction metadata.
   */

  if (!evidence) {
    return true;
  }

  const origin =
    normalizeText(
      evidence?.data_origin ??
      evidence?.extraction_type ??
      ""
    );

  /*
   * If origin is explicitly provided,
   * only explicit data is accepted.
   */

  if (
    origin &&
    !origin.includes("explicit")
  ) {
    return false;
  }

  return true;
}

/* ============================================================
   EXPENSE VALIDATION
   ============================================================ */

function isValidExpense(
  item: any
): boolean {

  if (!item) {
    return false;
  }

  const cost =
    getUsableCost(
      item
    );

  if (
    !Number.isFinite(cost) ||
    cost <= 0
  ) {
    return false;
  }

  if (
    containsUncertainty(
      item
    )
  ) {
    return false;
  }

  if (
    !hasExplicitEvidence(
      item
    )
  ) {
    return false;
  }

  return true;
}

/* ============================================================
   EXPENSE NAME
   ============================================================ */

function getExpenseName(
  item: any
): string {

  return String(
    item?.item_description ??
    item?.subcategory ??
    item?.category ??
    item?.name ??
    "Travel expense"
  ).trim();
}

/* ============================================================
   EXPENSE CATEGORY
   ============================================================ */

function getExpenseCategory(
  item: any
): string {

  return String(
    item?.category ??
    "miscellaneous"
  ).trim();
}

/* ============================================================
   BUILD NORMALIZED EXPENSE
   ============================================================ */

function normalizeExpense(
  item: any,
  sourceFile: string
): BudgetItem | null {

  if (
    !isValidExpense(
      item
    )
  ) {
    return null;
  }

  const range =
    extractPriceRange(
      item
    );

  const cost =
    getUsableCost(
      item
    );

  return {
    name:
      getExpenseName(
        item
      ),

    cost,

    category:
      getExpenseCategory(
        item
      ),

    subcategory:
      item?.subcategory
        ? String(
            item.subcategory
          )
        : undefined,

    description:
      item?.description
        ? String(
            item.description
          )
        : undefined,

    amount:
      item?.amount,

    priceRange:
      range.min > 0 ||
      range.max > 0
        ? {
            min: range.min,
            max: range.max,
          }
        : undefined,

    sourceFile,

    evidence:
      item?.evidence,

    raw:
      item,
  };
}

/* ============================================================
   EXPENSE DEDUPLICATION
   ============================================================ */

function uniqueExpenses(
  expenses: BudgetItem[]
): BudgetItem[] {

  const seen =
    new Set<string>();

  const result:
    BudgetItem[] = [];

  for (
    const expense of expenses
  ) {

    const key =
      [
        normalizeText(
          expense.name
        ),
        normalizeText(
          expense.category
        ),
        String(
          expense.cost
        ),
      ].join("|");

    if (
      !key ||
      seen.has(key)
    ) {
      continue;
    }

    seen.add(key);

    result.push(
      expense
    );
  }

  return result;
}

/* ============================================================
   SORT EXPENSES
   ============================================================

   Cheapest first is useful for the later
   budget-aware planner, but this service does
   NOT select expenses.

   It only prepares clean dataset data.
   ============================================================ */

function sortExpenses(
  expenses: BudgetItem[]
): BudgetItem[] {

  return [
    ...expenses,
  ].sort(
    (a, b) =>
      a.cost - b.cost
  );
}

/* ============================================================
   MAIN PLANNER
   ============================================================ */

export const BudgetItineraryPlanner = {

  async plan(
    input: BudgetPlannerInput
  ): Promise<BudgetPlannerResult> {

    /* ========================================================
       VALIDATE INPUT
       ======================================================== */

    const destination =
      String(
        input.destination ?? ""
      )
        .toLowerCase()
        .trim();

    const budget =
      Number(
        input.budget
      );

    const totalDays =
      Math.max(
        1,
        Number(
          input.totalDays ?? 1
        )
      );

    const nights =
      Math.max(
        0,
        Number(
          input.nights ??
          totalDays - 1
        )
      );

    if (!destination) {
      throw new Error(
        "Destination is required."
      );
    }

    if (
      !Number.isFinite(
        budget
      ) ||
      budget <= 0
    ) {
      throw new Error(
        "Budget must be greater than zero."
      );
    }

    /* ========================================================
       LOAD VERIFIED MONGODB KNOWLEDGE
       ======================================================== */

    const knowledge =
      await DestinationKnowledgeService
        .getByDestination(
          destination
        );

    if (
      !knowledge.length
    ) {

      return {
        success: false,

        destination,

        budget,

        essentialTotal: 0,

        remainingBudget:
          budget,

        budgetUtilization: 0,

        sourcesUsed: [],

        data: {
          destinations: [],
          itineraryIdeas: [],
          expenses: [],
          practicalInformation: [],
        },

        message:
          `No verified knowledge found for ${destination}.`,
      };
    }

    console.log(
      `[BudgetPlanner] ${destination}: ${knowledge.length} sources loaded`
    );

    /* ========================================================
       NORMALIZED DATA ARRAYS
       ======================================================== */

    const destinations:
      any[] = [];

    const itineraryIdeas:
      any[] = [];

    const expenses:
      BudgetItem[] = [];

    const practicalInformation:
      any[] = [];

    const sourcesUsed:
      string[] = [];

    /* ========================================================
       READ ALL VERIFIED SOURCES
       ======================================================== */

    for (
      const source of knowledge
    ) {

      const sourceFile =
        String(
          source.sourceFile ??
          ""
        );

      if (
        sourceFile &&
        !sourcesUsed.includes(
          sourceFile
        )
      ) {
        sourcesUsed.push(
          sourceFile
        );
      }

      const data:
        any =
        source.data ??
        {};

      /* ======================================================
         DESTINATIONS
         ====================================================== */

      for (
        const item of getArray(
          data,
          "destinations"
        )
      ) {

        destinations.push({
          ...item,

          sourceFile,
        });
      }

      /* ======================================================
         ITINERARY
         ====================================================== */

      for (
        const item of getArray(
          data,
          "itinerary"
        )
      ) {

        itineraryIdeas.push({
          ...item,

          sourceFile,
        });
      }

      /* ======================================================
         EXPENSES
         ====================================================== */

      for (
        const item of getArray(
          data,
          "expenses"
        )
      ) {

        const normalized =
          normalizeExpense(
            item,
            sourceFile
          );

        if (
          normalized
        ) {
          expenses.push(
            normalized
          );
        }
      }

      /* ======================================================
         PRACTICAL INFORMATION
         ====================================================== */

      for (
        const item of getArray(
          data,
          "practicalInformation"
        )
      ) {

        practicalInformation.push({
          ...item,

          sourceFile,
        });
      }
    }

    /* ========================================================
       CLEAN EXPENSES
       ======================================================== */

    const uniquePricedExpenses =
      uniqueExpenses(
        expenses
      );

    const pricedExpenses =
      sortExpenses(
        uniquePricedExpenses
      );

    /* ========================================================
       DEBUG INFORMATION
       ======================================================== */

    console.log(
      `[BudgetPlanner] Destinations: ${destinations.length}`
    );

    console.log(
      `[BudgetPlanner] Itinerary ideas: ${itineraryIdeas.length}`
    );

    console.log(
      `[BudgetPlanner] Priced expenses: ${pricedExpenses.length}`
    );

    /* ========================================================
       IMPORTANT
       ========================================================

       THIS SERVICE DOES NOT:

       ❌ choose cheapest hotel
       ❌ choose cheapest food
       ❌ choose activities
       ❌ spend the budget
       ❌ generate itinerary days
       ❌ invent prices
       ❌ multiply expenses

       It only loads and normalizes verified
       MongoDB knowledge.

       DatasetItineraryPlanner is responsible
       for budget-aware selection.
       ======================================================== */

    return {

      success: true,

      destination,

      budget,

      /*
       * No expenses have been selected yet.
       */
      essentialTotal: 0,

      remainingBudget:
        budget,

      budgetUtilization:
        0,

      sourcesUsed,

      data: {

        destinations,

        itineraryIdeas,

        expenses:
          pricedExpenses,

        practicalInformation,
      },

      message:
        "Verified destination data loaded successfully.",
    };
  },
};