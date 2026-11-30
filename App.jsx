import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "./api.js";

const CATEGORIES = [
  "Food", "Rent", "Transport", "Bills", "Shopping",
  "Health", "Entertainment", "Education", "Other",
];

const pad = (n) => String(n).padStart(2, "0");
const now = new Date();
const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const inr = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function App() {
  const [month, setMonth] = useState(todayStr.slice(0, 7));
  const [data, setData] = useState({ expenses: [], budget: 0, total: 0, count: 0, byCategory: [] });
  const [budgetInput, setBudgetInput] = useState("");
  const [form, setForm] = useState({ description: "", amount: "", category: "Food", date: todayStr });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const budgetTimer = useRef(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const d = await api.getMonth(month);
      setData(d);
      setBudgetInput(d.budget ? String(d.budget) : "");
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const onAdd = async (e) => {
    e.preventDefault();
    try {
      await api.addExpense({ ...form, amount: Number(form.amount) });
      const newMonth = form.date.slice(0, 7);
      setForm((f) => ({ ...f, description: "", amount: "" }));
      if (newMonth !== month) setMonth(newMonth);
      else await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const onDelete = async (id) => {
    try { await api.deleteExpense(id); await load(); }
    catch (err) { setError(err.message); }
  };

  const onClear = async () => {
    if (!confirm(`Delete all expenses for ${month}?`)) return;
    try { await api.clearMonth(month); await load(); }
    catch (err) { setError(err.message); }
  };

  const onBudget = (value) => {
    setBudgetInput(value);
    clearTimeout(budgetTimer.current);
    budgetTimer.current = setTimeout(async () => {
      try {
        await api.saveBudget(month, Number(value) || 0);
        setData((d) => ({ ...d, budget: Number(value) || 0 }));
      } catch (err) { setError(err.message); }
    }, 500);
  };

  const onCsv = () => {
    if (!data.expenses.length) return alert("Nothing to export.");
    const rows = [["Date", "Description", "Category", "Amount"],
      ...data.expenses.map((e) => [e.date, e.description, e.category, e.amount])];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `expenses-${month}.csv`;
    a.click();
  };

  // derived stats
  const [y, m] = month.split("-").map(Number);
  const isCurrent = month === todayStr.slice(0, 7);
  const days = isCurrent ? now.getDate() : new Date(y, m, 0).getDate();
  const left = data.budget - data.total;
  const pct = data.budget > 0 ? Math.min(100, (data.total / data.budget) * 100) : 0;

  return (
    <div className="wrap">
      <h1>💰 Monthly Expense Tracker</h1>
      <div className="sub">MERN stack · data is stored in MongoDB</div>

      {error && <div className="error" onClick={() => setError("")}>⚠ {error} (click to dismiss)</div>}

      <div className="card">
        <div className="row">
          <div>
            <label>Month</label>
            <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          </div>
          <div>
            <label>Monthly budget (₹)</label>
            <input type="number" min="0" placeholder="e.g. 30000" value={budgetInput}
              onChange={(e) => onBudget(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="stats">
          <div className="stat"><div className="v">{inr(data.total)}</div><div className="l">Total spent</div></div>
          <div className="stat">
            <div className="v" style={{ color: data.budget ? (left < 0 ? "var(--danger)" : "var(--ok)") : undefined }}>
              {data.budget ? (left < 0 ? "-" : "") + inr(Math.abs(left)) : "—"}
            </div>
            <div className="l">Remaining budget</div>
          </div>
          <div className="stat"><div className="v">{data.count}</div><div className="l">Transactions</div></div>
          <div className="stat"><div className="v">{inr(data.total / days)}</div><div className="l">Avg per day</div></div>
        </div>
        {data.budget > 0 && (
          <div className={"bar" + (data.total > data.budget ? " over" : "")}>
            <div style={{ width: pct + "%" }} />
          </div>
        )}
      </div>

      <div className="card">
        <form onSubmit={onAdd}>
          <div className="row">
            <div style={{ flex: "2 1 200px" }}>
              <label>Description</label>
              <input required placeholder="e.g. Groceries" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <label>Amount (₹)</label>
              <input type="number" required min="0" step="0.01" placeholder="0" value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <label>Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label>Date</label>
              <input type="date" required value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div style={{ flex: "0 1 120px", alignSelf: "end" }}>
              <button type="submit">Add</button>
            </div>
          </div>
        </form>
      </div>

      <div className="card">
        <h2 className="h2">By category</h2>
        {data.byCategory.length === 0 ? (
          <div className="empty">Nothing to show yet.</div>
        ) : (
          data.byCategory.map((c) => {
            const p = data.total ? (c.total / data.total) * 100 : 0;
            return (
              <div className="cat" key={c.category}>
                <div className="top">
                  <span>{c.category}</span>
                  <span>{inr(c.total)} · {p.toFixed(0)}%</span>
                </div>
                <div className="bar cat-bar"><div style={{ width: p + "%" }} /></div>
              </div>
            );
          })
        )}
      </div>

      <div className="card">
        <div className="head">
          <h2 className="h2" style={{ margin: 0 }}>Expenses</h2>
          <div className="tools">
            <button className="ghost" onClick={onCsv}>Export CSV</button>
            <button className="ghost" onClick={onClear}>Clear month</button>
          </div>
        </div>
        <table>
          <thead>
            <tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th></th></tr>
          </thead>
          <tbody>
            {data.expenses.map((e) => (
              <tr key={e._id}>
                <td>{e.date}</td>
                <td>{e.description}</td>
                <td>{e.category}</td>
                <td className="amt">{inr(e.amount)}</td>
                <td><button className="del" onClick={() => onDelete(e._id)}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && data.expenses.length === 0 && (
          <div className="empty">No expenses for this month yet.</div>
        )}
      </div>
    </div>
  );
}
