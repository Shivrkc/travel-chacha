export interface DatasetCostItem {
  name: string;
  category: string;
  cost: number;
  quantity: number;
  totalCost: number;
  sourceFile: string;
  evidence?: any;
  required?: boolean;
}

export interface DatasetCostResult {
  transport: number;
  accommodation: number;
  food: number;
  localTransport: number;
  activities: number;
  attractions: number;
  other: number;

  totalCost: number;
  budget: number;
  remainingBudget: number;

  isWithinBudget: boolean;
  overBy: number;

  items: DatasetCostItem[];
}

/* ============================================================
   NORMALIZE
   ============================================================ */

function normalize(value: any): string {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");
}

/* ============================================================
   CATEGORY MATCHING
   ============================================================ */

function matches(
  category: string,
  words: string[]
): boolean {
  const value = normalize(category);

  return words.some((word) =>
    value.includes(normalize(word))
  );
}

/* ============================================================
   CATEGORY HELPERS
   ============================================================ */

function isTransport(category: string): boolean {
  return matches(category, [
    "transport",
    "transportation",
    "bus",
    "train",
    "flight",
    "taxi",
    "cab",
    "scooter",
    "bike",
    "car",
    "vehicle",
  ]);
}

function isAccommodation(category: string): boolean {
  return matches(category, [
    "accommodation",
    "hotel",
    "stay",
    "lodging",
  ]);
}

function isFood(category: string): boolean {
  return matches(category, [
    "food",
    "food_beverage",
    "restaurant",
    "meal",
  ]);
}

function isActivity(category: string): boolean {
  return matches(category, [
    "activity",
    "activity_fee",
    "water_sport",
    "water_sports",
    "rental",
    "equipment_rental",
  ]);
}

function isAttraction(category: string): boolean {
  return matches(category, [
    "attraction",
    "attraction_fee",
    "sightseeing",
    "entry_fee",
    "parking",
  ]);
}

/* ============================================================
   VALID DATASET COST ITEM
   ============================================================ */

function isValidSelectedExpense(
  expense: any
): boolean {

  const cost =
    Number(expense?.cost);

  const quantity =
    Number(expense?.quantity);

  if (
    !Number.isFinite(cost) ||
    cost <= 0
  ) {
    return false;
  }

  if (
    !Number.isFinite(quantity) ||
    quantity <= 0
  ) {
    return false;
  }

  /*
   * Reject explicitly uncertain records.
   */

  const text = [
    expense?.name,
    expense?.evidence?.uncertainty,
  ]
    .join(" ")
    .toLowerCase();

  if (
    text.includes("uncertain") ||
    text.includes("conflicting") ||
    text.includes("asr typo") ||
    text.includes("typo") ||
    text.includes("unclear")
  ) {
    return false;
  }

  return true;
}

/* ============================================================
   CREATE EXACT COST ITEM
   ============================================================ */

function makeExactCostItem(
  expense: any
): DatasetCostItem {

  const cost =
    Number(expense.cost);

  const quantity =
    Number(expense.quantity);

  return {
    name:
      String(
        expense.name ?? ""
      ),

    category:
      String(
        expense.category ?? ""
      ),

    cost,

    quantity,

    totalCost:
      cost * quantity,

    sourceFile:
      String(
        expense.sourceFile ?? ""
      ),

    evidence:
      expense.evidence,

    required:
      Boolean(
        expense.required
      ),
  };
}

/* ============================================================
   CALCULATE DATASET COST
   ============================================================

   IMPORTANT:

   This function DOES NOT select expenses.

   It DOES NOT:
   - find cheapest hotel
   - find cheapest food
   - find cheapest transport
   - generate new expenses
   - multiply food by trip days
   - add activities automatically

   The planner has already selected the expenses.

   This function ONLY calculates the exact selected
   expenses passed to it.
   ============================================================ */

export function calculateDatasetCost(
  expenses: any[],
  budget: number,
  totalDays: number,
  nights: number
): DatasetCostResult {

  /*
   * totalDays and nights are intentionally accepted
   * for API compatibility.
   *
   * Quantities must already be decided by the planner.
   */

  void totalDays;
  void nights;

  const items: DatasetCostItem[] = [];

  let transport = 0;
  let accommodation = 0;
  let food = 0;
  let localTransport = 0;
  let activities = 0;
  let attractions = 0;
  let other = 0;

  /* ==========================================================
     USE ONLY SELECTED DATASET EXPENSES
     ========================================================== */

  const selectedExpenses =
    Array.isArray(expenses)
      ? expenses
      : [];

  for (
    const expense of selectedExpenses
  ) {

    /*
     * Invalid records are ignored.
     */

    if (
      !isValidSelectedExpense(
        expense
      )
    ) {
      continue;
    }

    /*
     * IMPORTANT:
     *
     * Use the quantity already selected
     * by DatasetItineraryPlanner.
     */

    const item =
      makeExactCostItem(
        expense
      );

    items.push(item);

    const category =
      normalize(
        item.category
      );

    const itemTotal =
      item.totalCost;

    /* ========================================================
       CATEGORY TOTALS
       ======================================================== */

    if (
      isTransport(category)
    ) {

      transport +=
        itemTotal;

    } else if (
      isAccommodation(category)
    ) {

      accommodation +=
        itemTotal;

    } else if (
      isFood(category)
    ) {

      food +=
        itemTotal;

    } else if (
      isActivity(category)
    ) {

      activities +=
        itemTotal;

    } else if (
      isAttraction(category)
    ) {

      /*
       * Parking and entry fees are treated
       * as attraction-related costs.
       */

      attractions +=
        itemTotal;

    } else {

      other +=
        itemTotal;
    }
  }

  /* ==========================================================
     FINAL TOTAL
     ========================================================== */

  const totalCost =
    transport +
    accommodation +
    food +
    localTransport +
    activities +
    attractions +
    other;

  /* ==========================================================
     HARD BUDGET CHECK
     ========================================================== */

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

    items,
  };
}