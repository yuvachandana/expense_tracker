import { Router } from "express";
import Expense from "../models/Expense.js";
import Budget from "../models/Budget.js";

const router = Router();
const MONTH_RE = /^\d{4}-\d{2}$/;

const bad = (message) => Object.assign(new Error(message), { status: 400 });

// GET /api/expenses?month=YYYY-MM  -> list + summary + budget
router.get("/", async (req, res, next) => {
  try {
    const { month } = req.query;
    if (!MONTH_RE.test(month || "")) throw bad("month must be YYYY-MM");

    const [expenses, budgetDoc, byCategory] = await Promise.all([
      Expense.find({ month }).sort({ date: -1, createdAt: -1 }),
      Budget.findOne({ month }),
      Expense.aggregate([
        { $match: { month } },
        { $group: { _id: "$category", total: { $sum: "$amount" } } },
        { $sort: { total: -1 } },
      ]),
    ]);

    const total = expenses.reduce((s, e) => s + e.amount, 0);
    res.json({
      expenses,
      budget: budgetDoc?.amount || 0,
      total,
      count: expenses.length,
      byCategory: byCategory.map((c) => ({ category: c._id, total: c.total })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/expenses
router.post("/", async (req, res, next) => {
  try {
    const { description, amount, category, date } = req.body;
    if (!description?.trim()) throw bad("description is required");
    if (!(Number(amount) >= 0)) throw bad("amount must be a non-negative number");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) throw bad("date must be YYYY-MM-DD");

    const expense = await Expense.create({
      description,
      amount: Number(amount),
      category,
      date,
      month: date.slice(0, 7),
    });
    res.status(201).json(expense);
  } catch (err) {
    if (err.name === "ValidationError") err.status = 400;
    next(err);
  }
});

// DELETE /api/expenses/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const removed = await Expense.findByIdAndDelete(req.params.id);
    if (!removed) throw Object.assign(new Error("Not found"), { status: 404 });
    res.json({ ok: true });
  } catch (err) {
    if (err.name === "CastError") err.status = 400;
    next(err);
  }
});

// DELETE /api/expenses?month=YYYY-MM  -> clear a month
router.delete("/", async (req, res, next) => {
  try {
    const { month } = req.query;
    if (!MONTH_RE.test(month || "")) throw bad("month must be YYYY-MM");
    const r = await Expense.deleteMany({ month });
    res.json({ deleted: r.deletedCount });
  } catch (err) {
    next(err);
  }
});

// PUT /api/expenses/budget  { month, amount }
router.put("/budget", async (req, res, next) => {
  try {
    const { month, amount } = req.body;
    if (!MONTH_RE.test(month || "")) throw bad("month must be YYYY-MM");
    if (!(Number(amount) >= 0)) throw bad("amount must be a non-negative number");
    const doc = await Budget.findOneAndUpdate(
      { month },
      { amount: Number(amount) },
      { upsert: true, new: true }
    );
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

export default router;
