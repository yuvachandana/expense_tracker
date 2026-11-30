async function request(url, options) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const getMonth = (month) => request(`/api/expenses?month=${month}`);
export const addExpense = (body) =>
  request("/api/expenses", { method: "POST", body: JSON.stringify(body) });
export const deleteExpense = (id) => request(`/api/expenses/${id}`, { method: "DELETE" });
export const clearMonth = (month) =>
  request(`/api/expenses?month=${month}`, { method: "DELETE" });
export const saveBudget = (month, amount) =>
  request("/api/expenses/budget", { method: "PUT", body: JSON.stringify({ month, amount }) });
