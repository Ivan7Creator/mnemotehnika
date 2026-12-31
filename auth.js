const SUPABASE_URL = "https://hrmbohnxpfealdogrwwa.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_SMjKErpKD_23mDZPVOgw1Q_zxC9uRSS";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const accountButton = document.getElementById("account-button");
const authDialog = document.getElementById("auth-dialog");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authNameField = document.getElementById("auth-name-field");
const authName = document.getElementById("auth-name");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authMessage = document.getElementById("auth-message");
const authSubmit = document.getElementById("auth-submit");
const authSwitch = document.getElementById("auth-switch");
const authSignout = document.getElementById("auth-signout");
const authClose = document.getElementById("auth-close");
const authAdmin = document.getElementById("auth-admin");
const adminDialog = document.getElementById("admin-dialog");
const adminClose = document.getElementById("admin-close");
const adminMessage = document.getElementById("admin-message");
const adminUsers = document.getElementById("admin-users");
const adminDeleteDialog = document.getElementById("admin-delete-dialog");
const adminDeleteDescription = document.getElementById("admin-delete-description");
const adminDeleteMessage = document.getElementById("admin-delete-message");
const adminDeleteConfirm = document.getElementById("admin-delete-confirm");

let authMode = "login";
let currentUser = null;
let currentRole = "user";
let pendingDeleteUserId = null;

window.mnemonicAuth = {
  client: supabaseClient,
  getUser: () => currentUser,
  openRegistration: () => {
    authMode = "register";
    authMessage.textContent = "";
    openAuthDialog();
  },
};

function openAuthDialog() {
  renderAuthState();
  authDialog.showModal();
}

accountButton.addEventListener("click", openAuthDialog);
authClose.addEventListener("click", () => authDialog.close());
adminClose.addEventListener("click", () => adminDialog.close());
document.getElementById("admin-delete-close").addEventListener("click", () => adminDeleteDialog.close());
document.getElementById("admin-delete-cancel").addEventListener("click", () => adminDeleteDialog.close());
adminDeleteConfirm.addEventListener("click", deleteSelectedAdminUser);
authAdmin.addEventListener("click", () => {
  authDialog.close();
  adminDialog.showModal();
  loadAdminDashboard();
});
authSwitch.addEventListener("click", () => {
  authMode = authMode === "login" ? "register" : "login";
  authMessage.textContent = "";
  renderAuthState();
});

authEmail.addEventListener("input", () => {
  authMessage.textContent = "";
  authMessage.className = "auth-message";
});
authPassword.addEventListener("input", () => {
  authMessage.textContent = "";
  authMessage.className = "auth-message";
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  authMessage.textContent = "";
  authMessage.className = "auth-message";

  const email = authEmail.value.trim();
  if (!email) {
    authMessage.textContent = "Введите ваш e-mail.";
    authEmail.focus();
    return;
  }
  if (authEmail.validity.typeMismatch) {
    authMessage.textContent = "Введите корректный e-mail.";
    authEmail.focus();
    return;
  }
  if (!authPassword.value) {
    authMessage.textContent = "Введите пароль.";
    authPassword.focus();
    return;
  }
  if (authMode === "register") {
    const password = authPassword.value;
    const meetsPasswordRequirements = password.length >= 6
      && /\p{L}/u.test(password)
      && /\p{N}/u.test(password)
      && /[^\p{L}\p{N}\s]/u.test(password);
    if (!meetsPasswordRequirements) {
      authMessage.textContent = "Пароль: минимум 6 символов, одна буква, одна цифра и один спецсимвол.";
      authPassword.focus();
      return;
    }
  }

  authSubmit.disabled = true;

  try {
    if (authMode === "register") {
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password: authPassword.value,
        options: { data: { display_name: authName.value.trim() } },
      });
      if (error) throw error;
      if (data.user?.id) {
        window.dispatchEvent(new CustomEvent("mnemonic-registered", { detail: { userId: data.user.id } }));
      }
      if (!data.session) {
        authMessage.textContent = "Проверь почту и подтверди регистрацию.";
        authMessage.className = "auth-message ok";
      } else {
        authDialog.close();
      }
    } else {
      const { error } = await supabaseClient.auth.signInWithPassword({
        email,
        password: authPassword.value,
      });
      if (error) throw error;
      authDialog.close();
    }
  } catch (error) {
    authMessage.textContent = authErrorText(error);
    authMessage.className = "auth-message";
  } finally {
    authSubmit.disabled = false;
  }
});

authSignout.addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  authDialog.close();
});

supabaseClient.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user || null;
  currentRole = "user";
  renderAuthState();
  window.dispatchEvent(new CustomEvent("mnemonic-auth-changed", { detail: { user: currentUser } }));
  if (currentUser) setTimeout(refreshCurrentRole, 0);
});

supabaseClient.auth.getSession().then(({ data }) => {
  currentUser = data.session?.user || null;
  renderAuthState();
  if (currentUser) refreshCurrentRole();
});

function renderAuthState() {
  if (!authMessage.textContent) authMessage.className = "auth-message";
  if (currentUser) {
    const name = currentUser.user_metadata?.display_name || currentUser.email || "Аккаунт";
    accountButton.textContent = name;
    authTitle.textContent = name;
    authNameField.hidden = true;
    authEmail.closest("label").hidden = true;
    authPassword.closest("label").hidden = true;
    authSubmit.hidden = true;
    authSwitch.hidden = true;
    authAdmin.hidden = currentRole !== "admin";
    authSignout.hidden = false;
    return;
  }

  accountButton.textContent = "Войти";
  const registering = authMode === "register";
  authTitle.textContent = registering ? "Регистрация" : "Вход";
  authNameField.hidden = !registering;
  document.getElementById("auth-password-hint").hidden = !registering;
  authEmail.closest("label").hidden = false;
  authPassword.closest("label").hidden = false;
  authPassword.autocomplete = registering ? "new-password" : "current-password";
  authSubmit.textContent = registering ? "Зарегистрироваться" : "Войти";
  authSubmit.hidden = false;
  authSwitch.textContent = registering
    ? "Уже есть аккаунт? Войти"
    : "Нет аккаунта? Зарегистрироваться";
  authSwitch.hidden = false;
  authAdmin.hidden = true;
  authSignout.hidden = true;
}

async function refreshCurrentRole() {
  if (!currentUser) return;
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("role")
    .eq("id", currentUser.id)
    .single();
  if (error) {
    console.error("Не удалось проверить роль:", error.message);
    return;
  }
  currentRole = data?.role || "user";
  renderAuthState();
}

async function loadAdminDashboard() {
  adminMessage.textContent = "Загружаю пользователей…";
  adminMessage.className = "auth-message ok";
  adminUsers.innerHTML = "";

  const [profilesResult, attemptsResult] = await Promise.all([
    supabaseClient.from("profiles").select("id, email, display_name, role, created_at").order("created_at"),
    supabaseClient.from("attempts").select("user_id, exercise, success, score, created_at").order("created_at", { ascending: false }),
  ]);

  const error = profilesResult.error || attemptsResult.error;
  if (error) {
    adminMessage.textContent = `Не удалось загрузить данные: ${error.message}`;
    adminMessage.className = "auth-message";
    return;
  }

  const profiles = profilesResult.data || [];
  const attempts = attemptsResult.data || [];
  const statsByUser = new Map();
  attempts.forEach((attempt) => {
    const stats = statsByUser.get(attempt.user_id) || {
      correct: 0,
      incorrect: 0,
      stopped: 0,
      lastAt: null,
      records: new Map(),
    };
    const score = attempt.score && typeof attempt.score === "object" ? attempt.score : {};
    if (score.status === "stopped") {
      stats.stopped += 1;
    } else if (attempt.success) {
      stats.correct += 1;
    } else {
      stats.incorrect += 1;
    }
    if (!stats.lastAt) stats.lastAt = attempt.created_at;
    if (attempt.success && score.status !== "stopped") {
      updateAdminRecord(stats.records, attempt.exercise, score);
    }
    statsByUser.set(attempt.user_id, stats);
  });

  adminMessage.textContent = "";
  profiles.forEach((profile) => {
    const stats = statsByUser.get(profile.id) || {
      correct: 0,
      incorrect: 0,
      stopped: 0,
      lastAt: null,
      records: new Map(),
    };
    const card = document.createElement("article");
    card.className = "admin-user";

    const identity = document.createElement("div");
    identity.className = "admin-user-identity";
    const name = document.createElement("strong");
    name.textContent = profile.display_name || "Без имени";
    const email = document.createElement("span");
    email.textContent = profile.email || "Email не указан";
    identity.append(name, email);
    if (profile.role === "admin") {
      const role = document.createElement("small");
      role.className = "admin-role";
      role.textContent = "Администратор";
      identity.appendChild(role);
    }

    const sectionHeading = document.createElement("strong");
    sectionHeading.className = "admin-section-heading";
    sectionHeading.textContent = "Общая статистика";
    card.append(
      identity,
      sectionHeading,
      adminStat("Верно", stats.correct),
      adminStat("Неверно", stats.incorrect),
      adminStat("Остановлено", stats.stopped),
      adminRecordDetails(stats.records),
    );

    if (profile.role !== "admin") {
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "btn btn-ghost admin-delete-user";
      removeButton.textContent = "Удалить";
      removeButton.addEventListener("click", () => confirmAdminUserDeletion(profile));
      const actions = document.createElement("div");
      actions.className = "admin-user-actions";
      actions.appendChild(removeButton);
      card.appendChild(actions);
    }
    adminUsers.appendChild(card);
  });
}

const adminRecordExercises = [
  { id: "math", label: "Счёт в уме", difficulties: ["easy", "medium", "hard", "expert"] },
  { id: "numbers", label: "Числовой ряд", difficulties: ["easy", "medium", "hard", "expert"] },
  { id: "words", label: "Запоминание слов", difficulties: ["easy", "medium", "hard", "expert"] },
  { id: "guess-word", label: "Угадай слово", difficulties: ["easy", "medium", "hard"] },
  { id: "what-word", label: "Что за слово?", difficulties: ["easy", "medium", "hard"] },
  { id: "balda", label: "Балда", difficulties: ["easy", "medium", "hard"] },
  { id: "attention", label: "Детали на фото", difficulties: ["easy", "medium", "hard"] },
  { id: "schulte", label: "Таблицы Шульте", difficulties: ["easy", "medium", "hard"] },
];
const adminDifficultyLabels = { easy: "Лёгкая", medium: "Средняя", hard: "Сложная", expert: "Экспертная" };

function updateAdminRecord(records, exercise, score) {
  const definition = adminRecordExercises.find((item) => item.id === exercise);
  const difficulty = score.difficulty;
  if (!definition || !definition.difficulties.includes(difficulty)) return;

  const timeSec = Number(score.timeSec);
  if (!Number.isFinite(timeSec) || timeSec <= 0) return;
  const key = `${exercise}:${difficulty}`;
  const previous = records.get(key);
  if (exercise === "attention") {
    const count = Number(score.count) || 0;
    const total = Number(score.total) || 0;
    if (!previous || count > previous.count || (count === previous.count && timeSec < previous.timeSec)) {
      records.set(key, { count, total, timeSec });
    }
  } else if (!previous || timeSec < previous.timeSec) {
    records.set(key, { timeSec });
  }
}

function adminRecordDetails(records) {
  const details = document.createElement("details");
  details.className = "admin-records";
  const summary = document.createElement("summary");
  summary.textContent = "Личные рекорды";
  details.appendChild(summary);

  const list = document.createElement("div");
  list.className = "admin-record-list";
  adminRecordExercises.forEach((exercise) => {
    const row = document.createElement("div");
    row.className = "admin-record-exercise";
    const name = document.createElement("strong");
    name.textContent = exercise.label;
    const levels = document.createElement("div");
    levels.className = "admin-record-levels";
    exercise.difficulties.forEach((difficulty) => {
      const record = records.get(`${exercise.id}:${difficulty}`);
      const value = record
        ? exercise.id === "attention"
          ? `${record.count}/${record.total} · ${formatAdminSeconds(record.timeSec)}`
          : formatAdminSeconds(record.timeSec)
        : "—";
      const level = document.createElement("div");
      level.className = "admin-record-level";
      const label = document.createElement("span");
      label.textContent = adminDifficultyLabels[difficulty];
      const result = document.createElement("strong");
      result.textContent = value;
      level.append(label, result);
      levels.appendChild(level);
    });
    row.append(name, levels);
    list.appendChild(row);
  });
  details.appendChild(list);
  return details;
}

function formatAdminSeconds(value) {
  return `${Number(value).toFixed(1)}с`;
}

function confirmAdminUserDeletion(profile) {
  pendingDeleteUserId = profile.id;
  adminDeleteDescription.textContent = `${profile.display_name || "Без имени"} · ${profile.email || "Email не указан"}. Аккаунт и связанный прогресс будут удалены.`;
  adminDeleteMessage.textContent = "";
  adminDeleteMessage.className = "auth-message";
  adminDeleteConfirm.disabled = false;
  adminDeleteDialog.showModal();
}

async function deleteSelectedAdminUser() {
  if (!pendingDeleteUserId || !currentUser || currentRole !== "admin") return;
  adminDeleteConfirm.disabled = true;
  adminDeleteMessage.textContent = "Удаляю пользователя…";
  adminDeleteMessage.className = "auth-message ok";
  try {
    const { data } = await supabaseClient.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("Сессия истекла. Войдите снова.");
    const response = await fetch("/api/admin-delete-user", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId: pendingDeleteUserId }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Не удалось удалить пользователя.");
    pendingDeleteUserId = null;
    adminDeleteDialog.close();
    await loadAdminDashboard();
  } catch (error) {
    adminDeleteMessage.textContent = error.message || "Не удалось удалить пользователя.";
    adminDeleteMessage.className = "auth-message";
  } finally {
    adminDeleteConfirm.disabled = false;
  }
}

function adminStat(label, value) {
  const item = document.createElement("div");
  item.className = "admin-stat";
  const number = document.createElement("strong");
  number.textContent = value;
  const caption = document.createElement("span");
  caption.textContent = label;
  item.append(number, caption);
  return item;
}

function formatAdminDate(value) {
  return new Date(value).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function authErrorText(error) {
  const message = String(error?.message || "Не удалось выполнить запрос.");
  if (message.includes("Invalid login credentials")) return "Неверный email или пароль.";
  if (message.includes("already registered")) return "Пользователь с таким email уже зарегистрирован.";
  if (message.includes("Password should be")) return "Пароль должен содержать не меньше 6 символов.";
  if (message.toLowerCase().includes("email rate limit") || error?.code === "over_email_send_rate_limit") {
    return "Слишком много писем отправлено. Попробуй снова примерно через час.";
  }
  if (error?.code === "email_address_not_authorized") {
    return "Supabase пока не разрешает отправлять письма на этот адрес. Настрой SMTP или отключи подтверждение email для теста.";
  }
  return message;
}
