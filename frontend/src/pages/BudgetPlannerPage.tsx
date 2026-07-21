import { apiFetch } from "../lib/api";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  Plus,
  Trash2,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  ArrowDownToLine,
  Activity,
  Calculator,
  Loader2
} from "lucide-react";
import { Expense, Trip, BudgetCategory } from "../types";

export const BudgetPlannerPage: React.FC = () => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState("");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<BudgetCategory["category"]>("Food");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrips();
  }, []);

  useEffect(() => {
    if (selectedTripId) {
      fetchExpenses();
    }
  }, [selectedTripId]);

  const fetchTrips = async () => {
    try {
      const res = await apiFetch("/api/trips");
      if (res.ok) {
        const data = await res.json();
        setTrips(data);
        if (data.length > 0) {
          setSelectedTripId(data[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchExpenses = async () => {
    try {
      const res = await apiFetch(`/api/trips/${selectedTripId}/expenses`);
      if (res.ok) {
        const data = await res.json();
        setExpenses(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTripId || !amount || !description) return;

    try {
      const res = await apiFetch(`/api/trips/${selectedTripId}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(amount),
          description,
          category,
        }),
      });

      if (res.ok) {
        setAmount("");
        setDescription("");
        fetchExpenses();
        // Update trips totals
        fetchTrips();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    try {
      const res = await apiFetch(`/api/expenses/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setExpenses((prev) => prev.filter((e) => e.id !== id));
        fetchTrips();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  const activeTrip = trips.find((t) => t.id === selectedTripId);

  // Group expenses by category
  const categories: BudgetCategory[] = [
    { category: "Hotel", allocated: activeTrip ? activeTrip.budget * 0.4 : 0, spent: 0 },
    { category: "Transport", allocated: activeTrip ? activeTrip.budget * 0.3 : 0, spent: 0 },
    { category: "Food", allocated: activeTrip ? activeTrip.budget * 0.2 : 0, spent: 0 },
    { category: "Shopping", allocated: activeTrip ? activeTrip.budget * 0.05 : 0, spent: 0 },
    { category: "Emergency", allocated: activeTrip ? activeTrip.budget * 0.05 : 0, spent: 0 },
    { category: "Other", allocated: 0, spent: 0 }
  ];

  expenses.forEach((e) => {
    const cat = categories.find((c) => c.category === e.category);
    if (cat) {
      cat.spent += e.amount;
    } else {
      categories.find((c) => c.category === "Other")!.spent += e.amount;
    }
  });

  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const remainingBudget = activeTrip ? activeTrip.budget - totalSpent : 0;

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-200/50 pb-6">
          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-gray-900 tracking-tight flex items-center gap-2">
              <Wallet className="h-7 w-7 text-amber-500" />
              <span>Budget Planner</span>
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Log expenditures and review dynamic bento progress reports on your wallets.
            </p>
          </div>

          {/* Selector */}
          <div>
            <select
              value={selectedTripId}
              onChange={(e) => setSelectedTripId(e.target.value)}
              className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:outline-none"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.destinationName} Itinerary (₹{t.budget})
                </option>
              ))}
            </select>
          </div>
        </div>

        {activeTrip ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Balance Grid */}
            <div className="lg:col-span-2 space-y-8">
              {/* Bento balances overview */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="bg-white border border-amber-100 p-5 rounded-3xl text-center space-y-1 shadow-sm">
                  <span className="text-[10px] uppercase font-bold text-gray-400">Total Budget Limit</span>
                  <p className="text-2xl font-extrabold text-gray-900 font-mono">₹{activeTrip.budget}</p>
                </div>
                <div className="bg-white border border-amber-100 p-5 rounded-3xl text-center space-y-1 shadow-sm">
                  <span className="text-[10px] uppercase font-bold text-rose-500">Total Spent</span>
                  <p className="text-2xl font-extrabold text-rose-600 font-mono">₹{totalSpent}</p>
                </div>
                <div className="bg-white border border-amber-100 p-5 rounded-3xl text-center space-y-1 shadow-sm">
                  <span className="text-[10px] uppercase font-bold text-green-600">Remaining</span>
                  <p className={`text-2xl font-extrabold font-mono ${remainingBudget < 0 ? "text-rose-600" : "text-green-600"}`}>
                    ₹{remainingBudget}
                  </p>
                </div>
              </div>

              {/* Category Breakdown Bar graphs */}
              <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-5 shadow-sm">
                <h3 className="font-display font-bold text-sm text-gray-900">Expenses by Category</h3>

                <div className="space-y-4">
                  {categories.map((cat, idx) => {
                    const pct = cat.allocated > 0 ? Math.min(100, Math.floor((cat.spent / cat.allocated) * 100)) : 0;
                    return (
                      <div key={idx} className="space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-gray-700">{cat.category}</span>
                          <span className="font-mono text-gray-500">
                            ₹{cat.spent} {cat.allocated > 0 ? `/ ₹${cat.allocated} (${pct}%)` : ""}
                          </span>
                        </div>
                        <div className="h-2 bg-gray-50 rounded-full overflow-hidden border border-gray-100">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              pct >= 90 ? "bg-rose-500" : pct >= 50 ? "bg-amber-500" : "bg-green-500"
                            }`}
                            style={{ width: `${pct || (cat.spent > 0 ? 100 : 0)}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Expenses lists */}
              <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-4 shadow-sm">
                <h3 className="font-display font-bold text-sm text-gray-900">Logged Expenses</h3>

                {expenses.length > 0 ? (
                  <div className="space-y-2.5">
                    {expenses.map((e) => (
                      <div key={e.id} className="flex justify-between items-center p-3.5 bg-gray-50 rounded-2xl border border-gray-100 text-xs">
                        <div className="space-y-0.5 text-left">
                          <p className="font-bold text-gray-800">{e.description}</p>
                          <div className="flex gap-1.5 items-center">
                            <span className="text-[9px] font-mono text-gray-400 font-semibold uppercase">{e.category}</span>
                            <span className="text-[9px] text-gray-400 font-mono">• {e.date}</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className="font-mono font-bold text-rose-600">₹{e.amount}</span>
                          <button
                            onClick={() => handleDeleteExpense(e.id)}
                            className="p-1.5 hover:bg-rose-50 hover:text-rose-600 rounded-lg text-gray-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-6">No expenses logged yet Ji. Log taxi or chai above!</p>
                )}
              </div>
            </div>

            {/* Right log action & advisor */}
            <div className="space-y-8">
              {/* Add Expense form */}
              <div className="bg-white rounded-3xl border border-amber-100 p-6 space-y-4 shadow-sm">
                <h3 className="font-display font-bold text-sm text-gray-900">Add Expense Item</h3>

                <form onSubmit={handleAddExpense} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1.5">Amount (INR)</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 500"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1.5">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as BudgetCategory["category"])}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
                    >
                      <option value="Hotel">Hotel / Stays</option>
                      <option value="Transport">Transport / Taxi</option>
                      <option value="Food">Meals & Coffee</option>
                      <option value="Shopping">Shopping & Local crafts</option>
                      <option value="Emergency">Emergency medical/permits</option>
                      <option value="Other">Other Miscellaneous</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1.5">Description</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Uber Cab to Anjuna"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-amber-500/10 flex items-center justify-center space-x-1"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Log Expense Entry</span>
                  </button>
                </form>
              </div>

              {/* Chacha Saving Advice */}
              <div className="bg-amber-50/50 border border-amber-200/50 rounded-3xl p-6 space-y-4 shadow-sm">
                <div className="flex items-center space-x-2">
                  <Activity className="h-5 w-5 text-amber-600 animate-pulse" />
                  <h3 className="font-display font-bold text-sm text-amber-950">Chacha's Financial Tip Ji</h3>
                </div>
                <div className="text-xs text-amber-900 space-y-2 font-sans leading-relaxed">
                  <p>
                    "Beta, looking closely at your logs: your **Food & Cafe** expenses represent the highest rising segment!"
                  </p>
                  <p>
                    "Try to enjoy sunset drinks at smaller shacks instead of high-end beach clubs which levy a 10% premium Ji. This will easily free up ₹3,000 for local souvenirs!"
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center p-12 bg-white rounded-3xl border border-dashed border-gray-200 max-w-md mx-auto">
            <Calculator className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <h3 className="font-display font-bold text-sm text-gray-900">No trips planned to calculate budget Ji</h3>
            <p className="text-xs text-gray-500 mt-1 mb-4">Please generate an itinerary first to unlock budget sheets.</p>
            <Link to="/planner" className="px-4 py-2 bg-amber-500 text-white text-xs font-bold rounded-xl">Create Trip</Link>
          </div>
        )}
      </div>
    </div>
  );
};
export default BudgetPlannerPage;
