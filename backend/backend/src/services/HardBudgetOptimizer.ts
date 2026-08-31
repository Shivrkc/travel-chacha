export interface BudgetExpense {
  name: string;
  cost: number;
  category: string;
  sourceFile: string;
  evidence?: any;
}

export interface SelectedExpense extends BudgetExpense {
  quantity: number;
  totalCost: number;
  required: boolean;
}

export interface HardBudgetResult {
  budget: number;
  totalCost: number;
  remainingBudget: number;
  isWithinBudget: boolean;
  overBy: number;
  utilizationPercent: number;
  selectedExpenses: SelectedExpense[];
}

function normalizeCategory(category: string): string {
  return String(category ?? "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");
}

function isCategory(
  category: string,
  values: string[]
): boolean {
  const normalized = normalizeCategory(category);

  return values.some((value) =>
    normalized.includes(value)
  );
}

/*
 * Required categories.
 *
 * These are the things needed to construct an
 * actual travel plan.
 */
const REQUIRED_CATEGORIES = {
  accommodation: [
    "accommodation",
    "hotel",
    "stay",
    "lodging",
  ],

  food: [
    "food",
    "food_beverage",
    "restaurant",
    "meal",
  ],

  transport: [
    "transportation",
    "transport",
    "bus",
    "train",
    "flight",
    "taxi",
    "cab",
    "vehicle",
    "scooter",
    "bike",
    "car",
  ],
};

/*
 * Optional categories.
 *
 * These can be added when enough budget remains.
 */
const OPTIONAL_CATEGORIES = [
  "activity",
  "activity_fee",
  "attraction",
  "attraction_fee",
  "sightseeing",
  "permit",
  "equipment_rental",
  "rental",
  "parking",
  "nightlife",
];

function isRequiredExpense(
  expense: BudgetExpense
): boolean {

  const category =
    normalizeCategory(expense.category);

  return (
    isCategory(
      category,
      REQUIRED_CATEGORIES.accommodation
    ) ||
    isCategory(
      category,
      REQUIRED_CATEGORIES.food
    ) ||
    isCategory(
      category,
      REQUIRED_CATEGORIES.transport
    )
  );
}

function isOptionalExpense(
  expense: BudgetExpense
): boolean {

  const category =
    normalizeCategory(expense.category);

  return OPTIONAL_CATEGORIES.some(
    (value) =>
      category.includes(value)
  );
}

/**
 * Hard-budget optimizer.
 *
 * IMPORTANT:
 *
 * This function NEVER invents a price.
 * Every selected price must exist in the dataset.
 *
 * It also NEVER exceeds the user's budget.
 */
export function optimizeBudget(
  expenses: BudgetExpense[],
  budget: number,
  totalDays: number,
  nights: number
): HardBudgetResult {

  if (
    !Number.isFinite(budget) ||
    budget <= 0
  ) {
    throw new Error(
      "Budget must be greater than zero."
    );
  }

  const validExpenses =
    expenses.filter(
      (item) =>
        Number.isFinite(
          Number(item.cost)
        ) &&
        Number(item.cost) > 0
    );

  /*
   * ----------------------------------------------------------
   * 1. Separate required and optional data
   * ----------------------------------------------------------
   */

  const required =
    validExpenses.filter(
      isRequiredExpense
    );

  const optional =
    validExpenses.filter(
      isOptionalExpense
    );

  /*
   * ----------------------------------------------------------
   * 2. Remove duplicates by name
   * ----------------------------------------------------------
   */

  const unique = (
    items: BudgetExpense[]
  ): BudgetExpense[] =>
    items.filter(
      (item, index, array) =>
        array.findIndex(
          (x) =>
            x.name.toLowerCase() ===
            item.name.toLowerCase()
        ) === index
    );

  const uniqueRequired =
    unique(required);

  const uniqueOptional =
    unique(optional);

  /*
   * ----------------------------------------------------------
   * 3. Calculate baseline costs
   * ----------------------------------------------------------
   *
   * IMPORTANT:
   *
   * Accommodation is per night.
   * Food is per day.
   * Transport is treated as a trip-level cost.
   */

  let total = 0;

  const selectedExpenses:
    SelectedExpense[] = [];

  /*
   * Cheapest accommodation.
   */

  const accommodation =
    uniqueRequired
      .filter((item) =>
        isCategory(
          item.category,
          REQUIRED_CATEGORIES.accommodation
        )
      )
      .sort(
        (a, b) =>
          a.cost - b.cost
      )[0];

  if (accommodation) {

    const totalCost =
      accommodation.cost *
      Math.max(1, nights);

    if (
      total +
      totalCost <=
      budget
    ) {

      selectedExpenses.push({
        ...accommodation,
        quantity: Math.max(
          1,
          nights
        ),
        totalCost,
        required: true,
      });

      total += totalCost;
    }
  }

  /*
   * Cheapest food.
   *
   * Food is multiplied by number of days.
   */

  const food =
    uniqueRequired
      .filter((item) =>
        isCategory(
          item.category,
          REQUIRED_CATEGORIES.food
        )
      )
      .sort(
        (a, b) =>
          a.cost - b.cost
      )[0];

  if (food) {

    const totalCost =
      food.cost *
      Math.max(1, totalDays);

    if (
      total +
      totalCost <=
      budget
    ) {

      selectedExpenses.push({
        ...food,
        quantity: Math.max(
          1,
          totalDays
        ),
        totalCost,
        required: true,
      });

      total += totalCost;
    }
  }

  /*
   * Cheapest transport.
   *
   * Trip-level expense.
   */

  const transport =
    uniqueRequired
      .filter((item) =>
        isCategory(
          item.category,
          REQUIRED_CATEGORIES.transport
        )
      )
      .sort(
        (a, b) =>
          a.cost - b.cost
      )[0];

  if (transport) {

    if (
      total +
      transport.cost <=
      budget
    ) {

      selectedExpenses.push({
        ...transport,
        quantity: 1,
        totalCost: transport.cost,
        required: true,
      });

      total += transport.cost;
    }
  }

  /*
   * ----------------------------------------------------------
   * 4. Add optional experiences
   * ----------------------------------------------------------
   *
   * Here we try to use more of the user's budget,
   * but NEVER cross it.
   *
   * We prefer higher-cost experiences first so that
   * the final plan uses the available budget efficiently.
   */

  const remainingOptional =
    [...uniqueOptional].sort(
      (a, b) =>
        b.cost - a.cost
    );

  for (
    const item of remainingOptional
  ) {

    if (
      total +
      item.cost >
      budget
    ) {
      continue;
    }

    selectedExpenses.push({
      ...item,
      quantity: 1,
      totalCost: item.cost,
      required: false,
    });

    total += item.cost;
  }

  /*
   * ----------------------------------------------------------
   * 5. Final hard validation
   * ----------------------------------------------------------
   */

  const remainingBudget =
    budget - total;

  const isWithinBudget =
    total <= budget;

  const overBy =
    isWithinBudget
      ? 0
      : total - budget;

  return {
    budget,

    totalCost: total,

    remainingBudget,

    isWithinBudget,

    overBy,

    utilizationPercent:
      Number(
        (
          (total / budget) *
          100
        ).toFixed(2)
      ),

    selectedExpenses,
  };
}