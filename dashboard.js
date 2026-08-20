const API_URL = "http://localhost:5000/tasks";

let tasks = [];
let activities = JSON.parse(localStorage.getItem("activities")) || [];
let editId = null;

const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user"));

if (!token) {
  window.location.href = "index.html";
}

const authHeaders = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
};

const addTaskBtn = document.getElementById("addTaskBtn");
const taskPopup = document.getElementById("taskPopup");
const closePopup = document.getElementById("closePopup");
const saveTask = document.getElementById("saveTask");

const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskDate = document.getElementById("taskDate");
const taskPriority = document.getElementById("taskPriority");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");

const todayBtn = document.getElementById("todayBtn");
const tomorrowBtn = document.getElementById("tomorrowBtn");
const nextWeekBtn = document.getElementById("nextWeekBtn");

const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progressFill");
const productivityScore = document.getElementById("productivityScore");

const totalTasks = document.getElementById("totalTasks");
const pendingTasks = document.getElementById("pendingTasks");
const completedTasks = document.getElementById("completedTasks");
const highPriorityTasks = document.getElementById("highPriorityTasks");

const profileBtn = document.getElementById("profileBtn");
const profileModal = document.getElementById("profileModal");
const closeProfile = document.getElementById("closeProfile");
const profileTotal = document.getElementById("profileTotal");
const profileCompleted = document.getElementById("profileCompleted");
const profileScore = document.getElementById("profileScore");
const profileName = document.getElementById("profileName");

const deadlineList = document.getElementById("deadlineList");
const activityList = document.getElementById("activityList");

const themeToggle = document.getElementById("themeToggle");
const toast = document.getElementById("toast");
const searchTask = document.getElementById("searchTask");

const logoutBtn = document.getElementById("logoutBtn");
const profileLogoutBtn = document.getElementById("profileLogoutBtn");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function addActivity(message) {
  activities.unshift(message);

  if (activities.length > 5) {
    activities.pop();
  }

  localStorage.setItem("activities", JSON.stringify(activities));
  renderActivity();
}

function getPriorityValue(value) {
  if (value.includes("High")) return "High";
  if (value.includes("Medium")) return "Medium";
  return "Low";
}

function getPriorityText(priority) {
  return `${priority} Priority`;
}

function getDueText(dateValue) {
  if (!dateValue) return "No deadline";

  const today = new Date();
  const selectedDate = new Date(dateValue);

  today.setHours(0, 0, 0, 0);
  selectedDate.setHours(0, 0, 0, 0);

  const diffDays = (selectedDate - today) / (1000 * 60 * 60 * 24);

  if (diffDays === 0) return "Due Today";
  if (diffDays === 1) return "Due Tomorrow";
  if (diffDays > 1) return `${diffDays} Days Left`;
  return "Overdue";
}

function updateGreeting() {
  const hour = new Date().getHours();

  let greeting = "Good Evening";

  if (hour < 12) {
    greeting = "Good Morning";
  } else if (hour < 17) {
    greeting = "Good Afternoon";
  }

  document.getElementById(
    "welcomeTitle"
  ).textContent = `${greeting}, ${user?.name || "User"} 👋`;

  if (profileName) {
    profileName.textContent = `👤 ${user?.name || "User"}`;
  }
}

function updateProgress() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const high = tasks.filter((task) => task.priority === "High").length;

  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  progressText.textContent = `${completed} of ${total} tasks completed`;
  progressFill.style.width = `${percentage}%`;
  productivityScore.textContent = `${percentage}%`;

  totalTasks.textContent = total;
  pendingTasks.textContent = pending;
  completedTasks.textContent = completed;
  highPriorityTasks.textContent = high;

  profileTotal.textContent = total;
  profileCompleted.textContent = completed;
  profileScore.textContent = `${percentage}%`;
}

function clearForm() {
  taskTitle.value = "";
  taskDescription.value = "";
  taskDate.value = "";
  taskPriority.value = "Low";
  editId = null;
  saveTask.textContent = "Add Task";
}

async function fetchTasks() {
  try {
    const response = await fetch(API_URL, {
      headers: authHeaders,
    });

    const data = await response.json();

    if (!response.ok) {
      showToast(data.message || "Failed to load tasks");
      return;
    }

    tasks = data;
    renderTasks();
  } catch (error) {
    showToast("Server not connected");
  }
}

function createTaskCard(task) {
  const newTask = document.createElement("div");
  newTask.classList.add("task-card");

  if (task.completed) {
    newTask.classList.add("completed");
  }

  newTask.innerHTML = `
    <button class="delete-btn">×</button>
    <button class="complete-btn">✓</button>
    <button class="edit-btn">✏</button>

    <h3>${task.title}</h3>

    <p class="priority ${task.priority.toLowerCase()}">
      ${getPriorityText(task.priority)}
    </p>

    <span>${task.description || "No description"}</span>
    <br><br>
    <span>${getDueText(task.date)}</span>
  `;

  const deleteBtn = newTask.querySelector(".delete-btn");
  const completeBtn = newTask.querySelector(".complete-btn");
  const editBtn = newTask.querySelector(".edit-btn");

  deleteBtn.addEventListener("click", async () => {
    const confirmDelete = confirm("Are you sure you want to delete this task?");

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${task._id}`, {
        method: "DELETE",
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok) {
        showToast(data.message || "Failed to delete task");
        return;
      }

      addActivity(`🗑️ Deleted task: ${task.title}`);
      showToast("🗑️ Task deleted");
      fetchTasks();
    } catch (error) {
      showToast("Failed to delete task");
    }
  });

  completeBtn.addEventListener("click", async () => {
    try {
      const response = await fetch(`${API_URL}/${task._id}`, {
        method: "PUT",
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok) {
        showToast(data.message || "Failed to update task");
        return;
      }

      if (data.completed) {
        addActivity(`✅ Completed task: ${task.title}`);
        showToast("🎉 Task completed successfully!");
      } else {
        addActivity(`↩️ Marked pending: ${task.title}`);
        showToast("Task moved back to pending");
      }

      fetchTasks();
    } catch (error) {
      showToast("Failed to update task");
    }
  });

  editBtn.addEventListener("click", () => {
    editId = task._id;

    taskTitle.value = task.title;
    taskDescription.value = task.description || "";
    taskDate.value = task.date || "";
    taskPriority.value = task.priority;

    saveTask.textContent = "Update Task";
    taskPopup.style.display = "flex";
  });

  return newTask;
}

function renderTasks(list = tasks) {
  taskList.innerHTML = "";

  if (list.length === 0) {
    emptyState.style.display = "block";
  } else {
    emptyState.style.display = "none";
  }

  const sortedTasks = [...list].sort((a, b) => {
    return a.completed - b.completed;
  });

  sortedTasks.forEach((task) => {
    taskList.appendChild(createTaskCard(task));
  });

  updateProgress();
  renderDeadlines();
}

function renderDeadlines() {
  deadlineList.innerHTML = "";

  const upcomingTasks = [...tasks]
    .filter((task) => !task.completed && task.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);

  if (upcomingTasks.length === 0) {
    deadlineList.innerHTML = `<li>No upcoming deadlines</li>`;
    return;
  }

  upcomingTasks.forEach((task) => {
    const li = document.createElement("li");
    li.textContent = `${task.title} - ${getDueText(task.date)}`;
    deadlineList.appendChild(li);
  });
}

function renderActivity() {
  activityList.innerHTML = "";

  if (activities.length === 0) {
    activityList.innerHTML = `<li>No recent activity yet</li>`;
    return;
  }

  activities.forEach((activity) => {
    const li = document.createElement("li");
    li.textContent = activity;
    activityList.appendChild(li);
  });
}

addTaskBtn.addEventListener("click", () => {
  clearForm();
  taskPopup.style.display = "flex";
});

closePopup.addEventListener("click", () => {
  clearForm();
  taskPopup.style.display = "none";
});

saveTask.addEventListener("click", async () => {
  if (taskTitle.value.trim() === "" || taskDate.value === "") {
    showToast("⚠️ Please enter task title and date");
    return;
  }

  const taskData = {
    title: taskTitle.value,
    description: taskDescription.value,
    date: taskDate.value,
    priority: getPriorityValue(taskPriority.value),
  };

  try {
    let response;

    if (editId) {
      response = await fetch(`${API_URL}/${editId}/edit`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify(taskData),
      });
    } else {
      response = await fetch(API_URL, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(taskData),
      });
    }

    const data = await response.json();

    if (!response.ok) {
      showToast(data.message || "Something went wrong");
      return;
    }

    if (editId) {
      addActivity(`✏️ Updated task: ${taskData.title}`);
      showToast("✏️ Task updated successfully!");
    } else {
      addActivity(`➕ Added task: ${taskData.title}`);
      showToast("✅ Task added successfully!");
    }

    clearForm();
    taskPopup.style.display = "none";
    fetchTasks();
  } catch (error) {
    showToast("Failed to save task");
  }
});

todayBtn.addEventListener("click", () => {
  const today = new Date();
  taskDate.value = today.toISOString().split("T")[0];
});

tomorrowBtn.addEventListener("click", () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  taskDate.value = tomorrow.toISOString().split("T")[0];
});

nextWeekBtn.addEventListener("click", () => {
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  taskDate.value = nextWeek.toISOString().split("T")[0];
});

searchTask.addEventListener("input", () => {
  const searchValue = searchTask.value.toLowerCase();

  const filteredTasks = tasks.filter((task) => {
    return (
      task.title.toLowerCase().includes(searchValue) ||
      (task.description || "").toLowerCase().includes(searchValue) ||
      task.priority.toLowerCase().includes(searchValue)
    );
  });

  renderTasks(filteredTasks);
});

profileBtn.addEventListener("click", () => {
  profileModal.style.display = "flex";
});

closeProfile.addEventListener("click", () => {
  profileModal.style.display = "none";
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-mode");

  const isLight = document.body.classList.contains("light-mode");

  localStorage.setItem("theme", isLight ? "light" : "dark");

  themeToggle.textContent = isLight ? "☀️" : "🌙";
});

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "index.html";
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", logout);
}

if (profileLogoutBtn) {
  profileLogoutBtn.addEventListener("click", logout);
}

const savedTheme = localStorage.getItem("theme");

if (savedTheme === "light") {
  document.body.classList.add("light-mode");
  themeToggle.textContent = "☀️";
}

updateGreeting();
fetchTasks();
renderActivity();