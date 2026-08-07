const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const escapeHtml = (value = "") => String(value)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#039;");

const formatDate = (value) => new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit"
}).format(new Date(value));

const statusClass = (status) => String(status || "Open").toLowerCase();

const toast = (message, type = "info") => {
  let stack = $(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }

  const item = document.createElement("div");
  item.className = `toast ${type}`;
  item.textContent = message;
  stack.appendChild(item);
  setTimeout(() => item.remove(), 3900);
};

const playSound = (kind = "tap") => {
  if (localStorage.getItem("cyberctf_sound") === "off") return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "square";
  oscillator.frequency.value = kind === "success" ? 660 : kind === "error" ? 180 : 420;
  gain.gain.value = 0.03;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.06);
};

const confetti = () => {
  for (let index = 0; index < 36; index += 1) {
    const piece = document.createElement("span");
    piece.style.cssText = `
      position:fixed;left:${Math.random() * 100}vw;top:-20px;z-index:70;
      width:12px;height:12px;background:${["#5B6CFF", "#C7F04D", "#FFD65A", "#A855F7", "#FF6B6B"][index % 5]};
      border:2px solid #111;transform:rotate(${Math.random() * 80}deg);
      animation:drop${index} ${700 + Math.random() * 900}ms linear forwards;`;
    const style = document.createElement("style");
    style.textContent = `@keyframes drop${index}{to{transform:translateY(105vh) rotate(520deg);opacity:.8}}`;
    document.head.appendChild(style);
    document.body.appendChild(piece);
    setTimeout(() => {
      piece.remove();
      style.remove();
    }, 1800);
  }
};

const requireAuthPage = () => {
  if (!CyberAPI.getToken()) {
    window.location.href = "/login.html";
    return false;
  }
  return true;
};

const hydrateNav = () => {
  const user = CyberAPI.getUser();
  document.body.classList.toggle("is-auth", Boolean(user));
  document.body.classList.toggle("is-guest", !user);
  document.body.classList.toggle("is-admin", user?.role === "admin");
  document.body.classList.toggle("dark", localStorage.getItem("cyberctf_theme") === "dark");

  const path = window.location.pathname.split("/").pop() || "index.html";
  $$("[data-nav]").forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href").endsWith(path));
  });

  const logout = $("#logoutBtn");
  if (logout) {
    logout.addEventListener("click", () => {
      CyberAPI.clearSession();
      toast("Logged out", "info");
      setTimeout(() => window.location.href = "/index.html", 300);
    });
  }

  const theme = $("#themeToggle");
  if (theme) {
    theme.addEventListener("click", () => {
      const dark = !document.body.classList.contains("dark");
      document.body.classList.toggle("dark", dark);
      localStorage.setItem("cyberctf_theme", dark ? "dark" : "light");
    });
  }

  const sound = $("#soundToggle");
  if (sound) {
    sound.addEventListener("click", () => {
      const off = localStorage.getItem("cyberctf_sound") === "off";
      localStorage.setItem("cyberctf_sound", off ? "on" : "off");
      toast(off ? "Sound on" : "Sound off", "info");
    });
  }

  $$(".btn").forEach((button) => {
    button.addEventListener("click", (event) => {
      playSound("tap");
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      const rect = button.getBoundingClientRect();
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      button.appendChild(ripple);
      setTimeout(() => ripple.remove(), 520);
    });
  });
};

const renderStats = async () => {
  const homeStats = $("#homeStats");
  const topPlayers = $("#topPlayers");
  if (!homeStats && !topPlayers) return;

  try {
    const leaderboard = await CyberAPI.leaderboard();
    const players = leaderboard.leaderboard || [];
    const totalScore = players.reduce((sum, player) => sum + player.score, 0);

    if (homeStats) {
      homeStats.innerHTML = [
        ["10", "paper-cut challenges"],
        [String(players.length), "active solvers"],
        [String(totalScore), "points captured"],
        ["1000", "maximum score"]
      ].map(([value, label], index) => `
        <article class="paper-card stat" style="--tilt:${index % 2 ? "1deg" : "-1deg"}">
          <span class="stat-value">${escapeHtml(value)}</span>
          <strong>${escapeHtml(label)}</strong>
        </article>
      `).join("");
    }

    if (topPlayers) {
      topPlayers.innerHTML = players.slice(0, 3).map((player) => `
        <article class="paper-card">
          <div class="challenge-meta">
            <strong>#${player.rank} ${escapeHtml(player.username)}</strong>
            <span class="tag yellow">${player.score} XP</span>
          </div>
          <p class="small">${player.solved} solves · ${player.hintsUsed} hints · ${player.wrongAttempts} misses</p>
        </article>
      `).join("") || `<article class="paper-card"><strong>No scores yet.</strong></article>`;
    }
  } catch (error) {
    if (homeStats) homeStats.innerHTML = `<article class="paper-card">Stats wake up when the API is online.</article>`;
  }
};

const handleAuthForms = () => {
  const loginForm = $("#loginForm");
  const registerForm = $("#registerForm");
  const forgotForm = $("#forgotForm");
  const resetForm = $("#resetForm");
  const verifyForm = $("#verifyForm");

  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const data = Object.fromEntries(new FormData(loginForm));
        const response = await CyberAPI.login(data);
        CyberAPI.setSession(response);
        toast("Welcome back", "success");
        window.location.href = response.user.role === "admin" ? "/pages/admin.html" : "/dashboard.html";
      } catch (error) {
        toast(error.message, "error");
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const data = Object.fromEntries(new FormData(registerForm));
        const response = await CyberAPI.register(data);
        CyberAPI.setSession(response);
        toast(response.devOtp ? `Verification code: ${response.devOtp}` : "Registered", "success");
        window.location.href = "/dashboard.html";
      } catch (error) {
        toast(error.message, "error");
      }
    });
  }

  if (forgotForm) {
    forgotForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const response = await CyberAPI.forgotPassword(new FormData(forgotForm).get("email"));
        toast(response.devOtp ? `Reset code: ${response.devOtp}` : response.message, "info");
      } catch (error) {
        toast(error.message, "error");
      }
    });
  }

  if (resetForm) {
    resetForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        await CyberAPI.resetPassword(Object.fromEntries(new FormData(resetForm)));
        toast("Password updated", "success");
      } catch (error) {
        toast(error.message, "error");
      }
    });
  }

  if (verifyForm) {
    verifyForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        await CyberAPI.verifyEmail(new FormData(verifyForm).get("otp"));
        toast("Email verified", "success");
      } catch (error) {
        toast(error.message, "error");
      }
    });
  }
};

const renderDashboard = async () => {
  const target = $("#dashboardView");
  if (!target) return;
  if (!requireAuthPage()) return;

  try {
    const { user } = await CyberAPI.profile();
    CyberAPI.setSession({ user });
    target.innerHTML = `
      <section class="paper-card">
        <div class="profile-head">
          <img class="avatar" src="${escapeHtml(user.avatar)}" alt="${escapeHtml(user.username)} avatar">
          <div>
            <h1 class="page-title">${escapeHtml(user.username)}</h1>
            <p class="subtitle">${escapeHtml(user.email)} · Rank #${user.rank || "new"} · ${escapeHtml(user.xp.title)}</p>
          </div>
        </div>
        <div class="grid four section" style="padding-bottom:0">
          ${[
            [user.score, "Current Score"],
            [user.solvedCount, "Solved"],
            [user.wrongAttempts, "Wrong Attempts"],
            [user.hintsUsed, "Hints Used"]
          ].map(([value, label]) => `<div><span class="stat-value">${value}</span><strong>${label}</strong></div>`).join("")}
        </div>
        <div class="field" style="margin-top:24px">
          <label>XP Level</label>
          <div class="progress" style="--value:${user.xp.progress}%"><span></span></div>
        </div>
      </section>
      <section class="grid two section">
        <article class="paper-card">
          <h2>Achievements</h2>
          <div class="tag-row">${(user.achievements.length ? user.achievements : ["Fresh Notebook"]).map((item) => `<span class="tag green">${escapeHtml(item)}</span>`).join("")}</div>
        </article>
        <article class="paper-card">
          <h2>Recent Activity</h2>
          <div class="activity-list">
            ${(user.recentActivity || []).map((item) => `
              <div class="list-item">
                <span>${escapeHtml(item.questionId?.title || "Challenge")}</span>
                <span class="tag ${item.correct ? "green" : "red"}">${item.scoreDelta}</span>
              </div>
            `).join("") || `<div class="list-item">No submissions yet</div>`}
          </div>
        </article>
      </section>
    `;
  } catch (error) {
    toast(error.message, "error");
  }
};

let cachedQuestions = [];

const renderProblemCards = (questions) => {
  const list = $("#problemList");
  if (!list) return;

  list.innerHTML = questions.map((question, index) => `
    <article class="paper-card challenge-card" data-difficulty="${escapeHtml(question.difficulty)}" style="--tilt:${index % 2 ? "0.7deg" : "-0.8deg"}">
      <div>
        <div class="challenge-meta">
          <span class="tag blue">${escapeHtml(question.category)}</span>
          <span class="status-pill ${statusClass(question.status)}">${escapeHtml(question.status)}</span>
        </div>
        <h2 class="challenge-title">${escapeHtml(question.title)}</h2>
        <p class="small">${escapeHtml(question.description).slice(0, 130)}...</p>
      </div>
      <div>
        <div class="tag-row">
          <span class="tag purple">${escapeHtml(question.difficulty)}</span>
          <span class="tag yellow">${question.points} pts</span>
        </div>
        <a class="btn primary" style="margin-top:16px" href="/challenge.html?id=${question.id}">Solve</a>
      </div>
    </article>
  `).join("") || `<article class="paper-card">No challenges match those filters.</article>`;
};

const filterProblems = () => {
  const search = ($("#searchInput")?.value || "").toLowerCase();
  const category = $("#categoryFilter")?.value || "";
  const difficulty = $("#difficultyFilter")?.value || "";
  const solved = $("#solvedFilter")?.value || "";

  const filtered = cachedQuestions.filter((question) => {
    const searchable = `${question.title} ${question.category} ${question.description}`.toLowerCase();
    return (!search || searchable.includes(search))
      && (!category || question.category === category)
      && (!difficulty || question.difficulty === difficulty)
      && (!solved || question.status === solved);
  });

  renderProblemCards(filtered);
};

const renderProblems = async () => {
  const list = $("#problemList");
  if (!list) return;
  if (!requireAuthPage()) return;

  try {
    const response = await CyberAPI.questions();
    cachedQuestions = response.questions;
    renderProblemCards(cachedQuestions);
    ["searchInput", "categoryFilter", "difficultyFilter", "solvedFilter"].forEach((id) => {
      const field = $(`#${id}`);
      if (field) field.addEventListener("input", filterProblems);
    });
  } catch (error) {
    toast(error.message, "error");
  }
};

const renderChallenge = async () => {
  const view = $("#challengeView");
  if (!view) return;
  if (!requireAuthPage()) return;

  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) {
    view.innerHTML = `<article class="paper-card">Challenge id missing.</article>`;
    return;
  }

  const load = async () => {
    const { question } = await CyberAPI.question(id);
    view.innerHTML = `
      <section class="challenge-layout">
        <article class="paper-card">
          <div class="challenge-meta">
            <span class="tag blue">${escapeHtml(question.category)}</span>
            <span class="status-pill ${statusClass(question.status)}">${escapeHtml(question.status)}</span>
          </div>
          <h1 class="page-title">${escapeHtml(question.title)}</h1>
          <p class="subtitle">${escapeHtml(question.description)}</p>
          <div class="tag-row" style="margin:20px 0">
            <span class="tag purple">${escapeHtml(question.difficulty)}</span>
            <span class="tag yellow">${question.points} points</span>
            <span class="tag green" id="timer">00:00</span>
          </div>
          <div class="tag-row">
            ${question.attachments.map((file) => `<a class="btn ghost" href="${escapeHtml(file.url)}" target="_blank" rel="noreferrer">${escapeHtml(file.label)}</a>`).join("")}
          </div>
          <form id="flagForm" class="field" style="margin-top:24px">
            <label for="flagInput">Flag</label>
            <input id="flagInput" name="flag" autocomplete="off" placeholder="flag{capture_this}">
            <button class="btn primary" type="submit">Submit Flag</button>
          </form>
        </article>
        <aside class="paper-card">
          <h2>Attempts</h2>
          <div class="attempt-list">
            ${question.attempts.map((attempt) => `
              <div class="list-item">
                <span>${attempt.correct ? "Correct flag" : "Incorrect flag"}</span>
                <span class="tag ${attempt.correct ? "green" : "red"}">${attempt.scoreDelta}</span>
              </div>
            `).join("") || `<div class="list-item">No attempts yet</div>`}
          </div>
        </aside>
      </section>
      <button id="hintButton" class="hint-button" title="Open hint">?</button>
      <div id="hintModal" class="modal-backdrop">
        <article class="paper-card modal">
          <h2>Hint</h2>
          <p id="hintText" class="subtitle">Loading...</p>
          <button id="closeHint" class="btn yellow">Close</button>
        </article>
      </div>
    `;

    let seconds = Number(sessionStorage.getItem(`timer_${id}`) || "0");
    setInterval(() => {
      seconds += 1;
      sessionStorage.setItem(`timer_${id}`, String(seconds));
      const timer = $("#timer");
      if (timer) timer.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    }, 1000);

    $("#flagForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const response = await CyberAPI.submit(id, $("#flagInput").value);
        toast(response.message, response.correct ? "success" : "error");
        playSound(response.correct ? "success" : "error");
        if (response.correct) confetti();
        await load();
      } catch (error) {
        toast(error.message, "error");
      }
    });

    $("#hintButton").addEventListener("click", async () => {
      $("#hintModal").classList.add("open");
      try {
        const response = await CyberAPI.hint(id);
        $("#hintText").textContent = `${response.hint}${response.firstUse ? " (-5)" : ""}`;
      } catch (error) {
        $("#hintText").textContent = error.message;
      }
    });

    $("#closeHint").addEventListener("click", () => $("#hintModal").classList.remove("open"));
  };

  try {
    await load();
  } catch (error) {
    toast(error.message, "error");
  }
};

const renderLeaderboard = async () => {
  const target = $("#leaderboardView");
  if (!target) return;

  try {
    const { leaderboard } = await CyberAPI.leaderboard();
    const podium = leaderboard.slice(0, 3);
    target.innerHTML = `
      <div class="podium">
        ${podium.map((player, index) => `
          <article class="podium-step ${["first", "second", "third"][index]}">
            <span class="stat-value">#${player.rank}</span>
            <strong>${escapeHtml(player.username)}</strong>
            <p>${player.score} points</p>
          </article>
        `).join("")}
      </div>
      <table class="leaderboard">
        <thead><tr><th>Rank</th><th>Avatar</th><th>Username</th><th>Score</th><th>Solved</th><th>Wrong</th><th>Hints</th><th>Submission Time</th></tr></thead>
        <tbody>
          ${leaderboard.map((player) => `
            <tr class="rank-${player.rank}">
              <td>#${player.rank}</td>
              <td><img class="avatar" style="width:44px;height:44px;border-radius:10px" src="${escapeHtml(player.avatar)}" alt=""></td>
              <td>${escapeHtml(player.username)}</td>
              <td>${player.score}</td>
              <td>${player.solved}</td>
              <td>${player.wrongAttempts}</td>
              <td>${player.hintsUsed}</td>
              <td>${formatDate(player.submissionTime)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
    setTimeout(renderLeaderboard, 12000);
  } catch (error) {
    toast(error.message, "error");
  }
};

const renderProfile = async () => {
  const target = $("#profileView");
  if (!target) return;
  if (!requireAuthPage()) return;

  try {
    const { user } = await CyberAPI.profile();
    target.innerHTML = `
      <article class="paper-card">
        <div class="profile-head">
          <img class="avatar" src="${escapeHtml(user.avatar)}" alt="">
          <div>
            <h1 class="page-title">${escapeHtml(user.username)}</h1>
            <p class="subtitle">${user.completionPercentage}% complete · ${user.solvedCount}/10 solved · ${escapeHtml(user.xp.title)}</p>
          </div>
        </div>
        <div class="section" style="padding-bottom:0">
          <div class="progress" style="--value:${user.completionPercentage}%"><span></span></div>
        </div>
      </article>
      <section class="grid two section">
        <article class="paper-card">
          <h2>Badges</h2>
          <div class="tag-row">${(user.achievements.length ? user.achievements : ["New Solver"]).map((badge) => `<span class="tag purple">${escapeHtml(badge)}</span>`).join("")}</div>
        </article>
        <article class="paper-card">
          <h2>Customize</h2>
          <form id="profileForm" class="field">
            <label>Username</label>
            <input name="username" value="${escapeHtml(user.username)}">
            <label>Avatar URL</label>
            <input name="avatar" value="${escapeHtml(user.avatar)}">
            <button class="btn green" type="submit">Save Profile</button>
          </form>
        </article>
      </section>
    `;
    $("#profileForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const response = await CyberAPI.updateProfile(Object.fromEntries(new FormData(event.currentTarget)));
        CyberAPI.setSession({ user: response.user });
        toast("Profile saved", "success");
      } catch (error) {
        toast(error.message, "error");
      }
    });
  } catch (error) {
    toast(error.message, "error");
  }
};

const renderAdmin = async () => {
  const target = $("#adminView");
  if (!target) return;
  if (!requireAuthPage()) return;
  const user = CyberAPI.getUser();
  if (user?.role !== "admin") {
    target.innerHTML = `<article class="paper-card">Admin access required.</article>`;
    return;
  }

  const refresh = async () => {
    const [dashboard, questions, users, submissions] = await Promise.all([
      CyberAPI.adminDashboard(),
      CyberAPI.adminQuestions(),
      CyberAPI.adminUsers(),
      CyberAPI.adminSubmissions()
    ]);

    target.innerHTML = `
      <section class="admin-shell">
        <article class="paper-card">
          <h2>Create Challenge</h2>
          <form id="adminQuestionForm" class="field">
            <input type="hidden" name="questionId">
            <label>Title</label><input name="title" required>
            <label>Description</label><textarea name="description" required></textarea>
            <label>Category</label><select name="category">${["Web", "Linux", "OSINT", "Cryptography", "Networking", "Reverse Engineering", "Forensics", "Steganography", "JavaScript", "Miscellaneous"].map((c) => `<option>${c}</option>`).join("")}</select>
            <label>Difficulty</label><select name="difficulty"><option>Easy</option><option>Medium</option><option>Hard</option></select>
            <label>Flag</label><input name="flag" placeholder="Leave blank to keep the protected flag">
            <label>Hint</label><textarea name="hint" required></textarea>
            <label><input type="checkbox" name="isDaily" value="true"> Daily challenge</label>
            <button id="questionSaveButton" class="btn primary" type="submit">Create</button>
            <button id="clearQuestionForm" class="btn yellow" type="button">Clear</button>
          </form>
          <form id="uploadForm" class="field" style="margin-top:24px">
            <label>Upload Files</label>
            <select name="questionId" required>${questions.questions.map((question) => `<option value="${question._id}">${escapeHtml(question.title)}</option>`).join("")}</select>
            <input name="label" placeholder="Attachment label">
            <input name="file" type="file" required>
            <button class="btn green" type="submit">Upload File</button>
          </form>
          <button id="resetScores" class="btn red" style="margin-top:18px">Reset Scores</button>
        </article>
        <div class="grid">
          <article class="paper-card">
            <h2>Analytics</h2>
            <div class="grid four">
              ${[
                [dashboard.analytics.totalUsers, "Users"],
                [dashboard.analytics.activeUsers, "Active"],
                [dashboard.analytics.totalSubmissions, "Submissions"],
                [dashboard.analytics.averageScore, "Avg Score"]
              ].map(([value, label]) => `<div><span class="stat-value">${value}</span><strong>${label}</strong></div>`).join("")}
            </div>
          </article>
          <article class="paper-card">
            <h2>Challenges</h2>
            <div class="admin-list">
              ${questions.questions.map((question) => `
                <div class="list-item">
                  <span>${escapeHtml(question.title)} · ${escapeHtml(question.category)} · flag protected</span>
                  <span class="row-actions" style="margin-top:0">
                    <button class="btn yellow edit-question" data-payload="${encodeURIComponent(JSON.stringify(question))}">Edit</button>
                    <button class="btn red delete-question" data-id="${question._id}">Delete</button>
                  </span>
                </div>
              `).join("")}
            </div>
          </article>
          <article class="paper-card">
            <h2>Users</h2>
            <div class="admin-list">
              ${users.users.map((item) => `<div class="list-item"><span>${escapeHtml(item.username)} · ${escapeHtml(item.role)}</span><span class="tag yellow">${item.score}</span></div>`).join("")}
            </div>
          </article>
          <article class="paper-card">
            <h2>Submissions</h2>
            <div class="admin-list">
              ${submissions.submissions.slice(0, 12).map((item) => `<div class="list-item"><span>${escapeHtml(item.userId?.username || "user")} → ${escapeHtml(item.questionId?.title || "challenge")}</span><span class="tag ${item.correct ? "green" : "red"}">${item.scoreDelta}</span></div>`).join("")}
            </div>
          </article>
        </div>
      </section>
    `;

    $("#adminQuestionForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const form = event.currentTarget;
        const formData = new FormData(form);
        const id = formData.get("questionId");
        const payload = Object.fromEntries(formData);
        payload.isDaily = formData.get("isDaily") === "true";
        delete payload.questionId;

        if (id) {
          await CyberAPI.adminUpdateQuestion(id, payload);
          toast("Challenge updated", "success");
        } else {
          await CyberAPI.adminCreateQuestion(payload);
          toast("Challenge created", "success");
        }
        await refresh();
      } catch (error) {
        toast(error.message, "error");
      }
    });

    $("#clearQuestionForm").addEventListener("click", () => {
      const form = $("#adminQuestionForm");
      form.reset();
      form.elements.questionId.value = "";
      $("#questionSaveButton").textContent = "Create";
    });

    $("#uploadForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const formData = new FormData(event.currentTarget);
        const id = formData.get("questionId");
        formData.delete("questionId");
        await CyberAPI.adminUploadAttachment(id, formData);
        toast("File uploaded", "success");
        await refresh();
      } catch (error) {
        toast(error.message, "error");
      }
    });

    $("#resetScores").addEventListener("click", async () => {
      if (!confirm("Reset all scores and submissions?")) return;
      await CyberAPI.adminResetScores();
      toast("Scores reset", "success");
      await refresh();
    });

    $$(".delete-question").forEach((button) => {
      button.addEventListener("click", async () => {
        if (!confirm("Delete this challenge?")) return;
        await CyberAPI.adminDeleteQuestion(button.dataset.id);
        toast("Challenge deleted", "success");
        await refresh();
      });
    });

    $$(".edit-question").forEach((button) => {
      button.addEventListener("click", () => {
        const question = JSON.parse(decodeURIComponent(button.dataset.payload));
        const form = $("#adminQuestionForm");
        form.elements.questionId.value = question._id;
        form.elements.title.value = question.title;
        form.elements.description.value = question.description;
        form.elements.category.value = question.category;
        form.elements.difficulty.value = question.difficulty;
        form.elements.flag.value = "";
        form.elements.hint.value = question.hint;
        form.elements.isDaily.checked = Boolean(question.isDaily);
        $("#questionSaveButton").textContent = "Update";
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  };

  try {
    await refresh();
  } catch (error) {
    toast(error.message, "error");
  }
};

document.addEventListener("DOMContentLoaded", () => {
  hydrateNav();
  renderStats();
  handleAuthForms();
  renderDashboard();
  renderProblems();
  renderChallenge();
  renderLeaderboard();
  renderProfile();
  renderAdmin();
});
