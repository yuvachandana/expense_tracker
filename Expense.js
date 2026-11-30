import mongoose from "mongoose";

export const CATEGORIES = [
  "Food", "Rent", "Transport", "Bills", "Shopping",
  "Health", "Entertainment", "Education", "Other",
];

const expenseSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true, maxlength: 200 },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, enum: CATEGORIES, default: "Other" },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // YYYY-MM-DD
    month: { type: String, required: true, index: true }, // YYYY-MM
  },
  { timestamps: true }
);

export default mongoose.model("Expense", expenseSchema);
