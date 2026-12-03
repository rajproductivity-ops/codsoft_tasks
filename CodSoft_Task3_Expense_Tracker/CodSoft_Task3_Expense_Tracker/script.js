// Pennywise — transaction CRUD, totals, category summary and Local Storage.
const STORAGE_KEY = "pennywise_transactions_v1";
const form = document.getElementById("transactionForm");
const titleInput = document.getElementById("titleInput");
const amountInput = document.getElementById("amountInput");
const categoryInput = document.getElementById("categoryInput");
const dateInput = document.getElementById("dateInput");
const typeInput = document.getElementById("typeInput");
const formMessage = document.getElementById("formMessage");
const transactionList = document.getElementById("transactionList");
const emptyState = document.getElementById("emptyState");
const toast = document.getElementById("toast");
let transactions = loadTransactions();
let editingId = null;
let toastTimer;

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Could not read saved transactions:", error);
    return [];
  }
}
function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    showToast("Unable to save data in this browser.");
    console.error(error);
  }
}
function makeId() {
  return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}
function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}
function formatDate(value) {
  if (!value) return "";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
function updateSummary() {
  const income = transactions.filter(item => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const expenses = transactions.filter(item => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  const balance = income - expenses;
  document.getElementById("balanceValue").textContent = money(balance);
  document.getElementById("incomeValue").textContent = money(income);
  document.getElementById("expenseValue").textContent = money(expenses);
  document.getElementById("balanceCaption").textContent = balance < 0 ? "Expenses exceed recorded income" : "Your available balance";
  document.getElementById("chartTotal").textContent = money(expenses);
  document.getElementById("transactionCount").textContent = `${transactions.length} ${transactions.length === 1 ? "entry" : "entries"}`;
  renderCategoryChart(expenses);
}
function renderCategoryChart(totalExpenses) {
  const chart = document.getElementById("categoryChart");
  const empty = document.getElementById("chartEmpty");
  const byCategory = {};
  transactions.filter(item => item.type === "expense").forEach(item => {
    byCategory[item.category] = (byCategory[item.category] || 0) + item.amount;
  });
  const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  empty.classList.toggle("visible", entries.length === 0);
  chart.style.display = entries.length ? "grid" : "none";
  chart.innerHTML = entries.map(([category, amount]) => {
    const percentage = totalExpenses ? (amount / totalExpenses) * 100 : 0;
    return `<div class="category-row">
      <span class="category-name">${escapeHTML(category)}</span>
      <div class="category-track"><div class="category-fill" style="width:${percentage.toFixed(2)}%"></div></div>
      <span class="category-amount">${money(amount)}</span>
    </div>`;
  }).join("");
}
function getVisibleTransactions() {
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const type = document.getElementById("typeFilter").value;
  const category = document.getElementById("categoryFilter").value;
  return transactions.filter(item => {
    const matchesQuery = item.title.toLowerCase().includes(query) || item.category.toLowerCase().includes(query);
    const matchesType = type === "all" || item.type === type;
    const matchesCategory = category === "all" || item.category === category;
    return matchesQuery && matchesType && matchesCategory;
  }).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}
function renderTransactions() {
  updateSummary();
  const visible = getVisibleTransactions();
  transactionList.innerHTML = visible.map(item => `
    <article class="transaction-row" data-id="${escapeHTML(item.id)}">
      <span class="transaction-symbol ${item.type}">${item.type === "income" ? "↗" : "↘"}</span>
      <div><div class="transaction-description">${escapeHTML(item.title)}</div><div class="transaction-subtitle">${item.type === "income" ? "Income" : "Expense"} · ${escapeHTML(item.category)}</div></div>
      <span class="transaction-category">${escapeHTML(item.category)}</span>
      <span class="transaction-date">${escapeHTML(formatDate(item.date))}</span>
      <div><div class="transaction-amount ${item.type}">${item.type === "income" ? "+" : "−"}${money(item.amount)}</div><div class="transaction-actions"><button class="action-button edit" data-action="edit" aria-label="Edit transaction">✎</button><button class="action-button delete" data-action="delete" aria-label="Delete transaction">×</button></div></div>
    </article>`).join("");
  emptyState.classList.toggle("visible", visible.length === 0);
  document.getElementById("listSummary").textContent = `Showing ${visible.length} of ${transactions.length} transactions`;
}
function setType(type) {
  typeInput.value = type;
  document.querySelectorAll(".type-button").forEach(button => button.classList.toggle("active", button.dataset.type === type));
  const options = [...categoryInput.options];
  const incomeCategories = ["Salary", "Freelance", "Investment", "Other"];
  options.forEach(option => option.hidden = type === "income" ? !incomeCategories.includes(option.value) : incomeCategories.includes(option.value));
  if (categoryInput.selectedOptions[0]?.hidden) categoryInput.value = type === "income" ? "Salary" : "Food";
}
document.querySelectorAll(".type-button").forEach(button => button.addEventListener("click", () => setType(button.dataset.type)));

function resetForm() {
  form.reset();
  editingId = null;
  setType("income");
  dateInput.value = new Date().toISOString().slice(0, 10);
  document.getElementById("formTitle").textContent = "Add transaction";
  document.getElementById("saveButton").innerHTML = 'Add transaction <span>↗</span>';
  document.getElementById("cancelEdit").hidden = true;
  formMessage.textContent = "";
}
form.addEventListener("submit", event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const amount = Number(amountInput.value);
  if (title.length < 2) {
    formMessage.textContent = "Please enter a description with at least 2 characters.";
    titleInput.focus();
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    formMessage.textContent = "Please enter an amount greater than zero.";
    amountInput.focus();
    return;
  }
  if (!dateInput.value) {
    formMessage.textContent = "Please choose a transaction date.";
    dateInput.focus();
    return;
  }
  const data = { title, amount: Math.round(amount * 100) / 100, type: typeInput.value, category: categoryInput.value, date: dateInput.value, updatedAt: Date.now() };
  if (editingId) {
    transactions = transactions.map(item => item.id === editingId ? { ...item, ...data } : item);
    showToast("Transaction updated.");
  } else {
    transactions.push({ id: makeId(), ...data, createdAt: Date.now() });
    showToast("Transaction added.");
  }
  saveTransactions();
  resetForm();
  renderTransactions();
});
transactionList.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const row = button.closest(".transaction-row");
  const item = transactions.find(transaction => transaction.id === row.dataset.id);
  if (!item) return;
  if (button.dataset.action === "delete") {
    transactions = transactions.filter(transaction => transaction.id !== item.id);
    saveTransactions();
    renderTransactions();
    showToast("Transaction deleted.");
  }
  if (button.dataset.action === "edit") {
    editingId = item.id;
    titleInput.value = item.title;
    amountInput.value = item.amount;
    dateInput.value = item.date;
    setType(item.type);
    categoryInput.value = item.category;
    document.getElementById("formTitle").textContent = "Edit transaction";
    document.getElementById("saveButton").innerHTML = 'Save changes <span>↗</span>';
    document.getElementById("cancelEdit").hidden = false;
    formMessage.textContent = "Update the fields and save your changes.";
    titleInput.focus();
    document.querySelector(".add-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  }
});
document.getElementById("cancelEdit").addEventListener("click", resetForm);
["searchInput", "typeFilter", "categoryFilter"].forEach(id => {
  document.getElementById(id).addEventListener(id === "searchInput" ? "input" : "change", renderTransactions);
});
document.getElementById("clearAll").addEventListener("click", () => {
  if (!transactions.length) {
    showToast("There are no transactions to clear.");
    return;
  }
  if (!window.confirm("Delete all transactions? This cannot be undone.")) return;
  transactions = [];
  saveTransactions();
  renderTransactions();
  resetForm();
  showToast("All transactions cleared.");
});
document.getElementById("todayLabel").textContent = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase();
dateInput.value = new Date().toISOString().slice(0, 10);
setType("income");
renderTransactions();
