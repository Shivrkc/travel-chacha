import { Response } from "express";
import { Expense } from "../models/Expense.js";
import { Trip } from "../models/Trip.js";
import { AuthedRequest } from "../middleware/auth.js";

async function recalcSpent(tripId: string) {
  const expenses = await Expense.find({ tripId });
  const spent = expenses.reduce((sum, e) => sum + e.amount, 0);
  await Trip.findByIdAndUpdate(tripId, { spent });
}

export async function listExpenses(req: AuthedRequest, res: Response) {
  const trip = await Trip.findById(req.params.tripId);
  if (!trip || trip.userId.toString() !== req.userId) {
    return res.status(404).json({ error: "Trip not found" });
  }
  const expenses = await Expense.find({ tripId: req.params.tripId }).sort({ date: -1 });
  res.json(expenses);
}

export async function addExpense(req: AuthedRequest, res: Response) {
  const { tripId } = req.params;
  const trip = await Trip.findById(tripId);
  if (!trip || trip.userId.toString() !== req.userId) {
    return res.status(404).json({ error: "Trip not found" });
  }

  const { amount, category, description, date } = req.body;
  const expense = await Expense.create({
    tripId,
    amount: Number(amount),
    category,
    description,
    date: date || new Date().toISOString().split("T")[0],
  });

  await recalcSpent(tripId);
  res.status(201).json(expense);
}

export async function deleteExpense(req: AuthedRequest, res: Response) {
  const expense = await Expense.findById(req.params.id);
  if (!expense) return res.status(404).json({ error: "Expense not found" });

  const trip = await Trip.findById(expense.tripId);
  if (!trip || trip.userId.toString() !== req.userId) {
    return res.status(403).json({ error: "Not your expense" });
  }

  await expense.deleteOne();
  await recalcSpent(expense.tripId.toString());
  res.json({ success: true });
}
