// Taskflow — task CRUD, Local Storage, search and filters.
const STORAGE_KEY = "taskflow_tasks_v1";
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const categoryInput = document.getElementById("categoryInput");
const priorityInput = document.getElementById("priorityInput");
const dueDateInput = document.getElementById("dueDateInput");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const formMessage = document.getElementById("formMessage");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const toast = document.getElementById("toast");
let tasks = loadTasks();
let activeFilter = "all";
let editingId = null;
let toastTimer;

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Could not read saved tasks:", error);
    return [];
  }
}
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    showToast("Unable to save tasks in this browser.");
    console.error(error);
  }
}
function makeId() {
  return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}
function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${task.dueDate}T00:00:00`) < today;
}
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;
  const percent = total ? Math.round(completed / total * 100) : 0;
  document.getElementById("totalCount").textContent = total;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("completedCount").textContent = completed;
  document.getElementById("progressPercent").textContent = `${percent}%`;
  document.getElementById("progressBar").style.width = `${percent}%`;
  document.getElementById("progressCaption").textContent = total ? `${completed} of ${total} completed` : "Let's get started";
  document.getElementById("sideAll").textContent = total;
  document.getElementById("sidePending").textContent = pending;
  document.getElementById("sideCompleted").textContent = completed;
}
function getVisibleTasks() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  return tasks.filter(task => {
    const matchesStatus = activeFilter === "all" ||
      (activeFilter === "pending" && !task.completed) ||
      (activeFilter === "completed" && task.completed);
    const matchesSearch = task.title.toLowerCase().includes(query);
    const matchesCategory = category === "all" || task.category === category;
    return matchesStatus && matchesSearch && matchesCategory;
  }).sort((a, b) => {
    if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
    const priorityRank = { High: 0, Medium: 1, Low: 2 };
    return priorityRank[a.priority] - priorityRank[b.priority] || b.createdAt - a.createdAt;
  });
}
function renderTasks() {
  updateStats();
  const visibleTasks = getVisibleTasks();
  document.getElementById("visibleCount").textContent = visibleTasks.length;
  document.getElementById("listSummary").textContent = `${visibleTasks.length} ${visibleTasks.length === 1 ? "task" : "tasks"} shown`;
  taskList.innerHTML = visibleTasks.map(task => `
    <article class="task-row ${task.completed ? "completed" : ""}" data-id="${escapeHTML(task.id)}">
      <input class="task-check" type="checkbox" aria-label="Mark ${escapeHTML(task.title)} as completed" ${task.completed ? "checked" : ""}>
      <div class="task-main">
        <div class="task-title">${escapeHTML(task.title)}</div>
        <div class="task-meta">
          <span class="task-category">${escapeHTML(task.category)}</span>
          <span class="priority ${escapeHTML(task.priority)}">${escapeHTML(task.priority)} priority</span>
          ${task.dueDate ? `<span class="task-date">Due ${escapeHTML(formatDate(task.dueDate))}</span>` : ""}
        </div>
      </div>
      <span class="due-date ${isOverdue(task) ? "overdue" : ""}">${isOverdue(task) ? "Overdue" : (task.dueDate ? " " : "")}</span>
      <div class="row-actions">
        <button class="icon-button edit" data-action="edit" aria-label="Edit task">✎</button>
        <button class="icon-button delete" data-action="delete" aria-label="Delete task">×</button>
      </div>
      <span></span>
    </article>`).join("");
  emptyState.classList.toggle("visible", visibleTasks.length === 0);
}
function setFilter(filter) {
  activeFilter = filter;
  document.querySelectorAll("[data-filter]").forEach(button => {
    button.classList.toggle("active", button.dataset.filter === filter);
  });
  renderTasks();
}
function resetForm() {
  taskForm.reset();
  editingId = null;
  document.getElementById("submitButton").innerHTML = 'Add task <span>↗</span>';
  formMessage.textContent = "";
}
taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (title.length < 2) {
    formMessage.textContent = "Please enter a task with at least 2 characters.";
    taskInput.focus();
    return;
  }
  if (title.length > 100) {
    formMessage.textContent = "Task title must be 100 characters or fewer.";
    taskInput.focus();
    return;
  }
  const taskData = {
    title,
    category: categoryInput.value,
    priority: priorityInput.value,
    dueDate: dueDateInput.value,
    updatedAt: Date.now()
  };
  if (editingId) {
    tasks = tasks.map(task => task.id === editingId ? { ...task, ...taskData } : task);
    showToast("Task updated successfully.");
  } else {
    tasks.unshift({ id: makeId(), ...taskData, completed: false, createdAt: Date.now() });
    showToast("Task added to your list.");
  }
  saveTasks();
  resetForm();
  setFilter("all");
});
taskList.addEventListener("change", (event) => {
  if (!event.target.classList.contains("task-check")) return;
  const id = event.target.closest(".task-row").dataset.id;
  tasks = tasks.map(task => task.id === id ? { ...task, completed: event.target.checked, updatedAt: Date.now() } : task);
  saveTasks();
  renderTasks();
  showToast(event.target.checked ? "Task completed. Nice work!" : "Task moved back to pending.");
});
taskList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const row = button.closest(".task-row");
  const task = tasks.find(item => item.id === row.dataset.id);
  if (!task) return;
  if (button.dataset.action === "delete") {
    tasks = tasks.filter(item => item.id !== task.id);
    saveTasks();
    renderTasks();
    showToast("Task deleted.");
  }
  if (button.dataset.action === "edit") {
    editingId = task.id;
    taskInput.value = task.title;
    categoryInput.value = task.category;
    priorityInput.value = task.priority;
    dueDateInput.value = task.dueDate || "";
    document.getElementById("submitButton").innerHTML = 'Save changes <span>↗</span>';
    formMessage.textContent = "Editing task — update the fields and save.";
    taskInput.focus();
    document.querySelector(".task-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  }
});
document.querySelectorAll("[data-filter]").forEach(button => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});
searchInput.addEventListener("input", renderTasks);
categoryFilter.addEventListener("change", renderTasks);
document.getElementById("clearCompleted").addEventListener("click", () => {
  const completedCount = tasks.filter(task => task.completed).length;
  if (!completedCount) {
    showToast("There are no completed tasks to clear.");
    return;
  }
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
  showToast(`${completedCount} completed task${completedCount === 1 ? "" : "s"} cleared.`);
});
document.getElementById("focusAdd").addEventListener("click", () => {
  taskInput.focus();
  document.querySelector(".task-form").scrollIntoView({ behavior: "smooth", block: "center" });
});
document.getElementById("todayLabel").textContent = new Date().toLocaleDateString(undefined, {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
}).toUpperCase();
renderTasks();
