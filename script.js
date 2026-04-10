const STORAGE_KEYS = {
  settings: "alt.settings.v1",
  chats: "alt.chats.v1",
  activeChatId: "alt.activeChatId.v1",
  personas: "alt.personas.v1",
};

const DEFAULT_SYSTEM_PROMPT =
  "You are ALT-K, a smart and reliable AI assistant. Respond clearly, helpfully, and accurately.";

const state = {
  settings: {
    apiKey: "",
    model: "openai/gpt-4o-mini",
    theme: "dark",
    systemPrompt: "",
    activePersonaId: "",
  },
  personas: [],
  chats: [],
  activeChatId: null,
};

const el = {
  body: document.body,
  appName: document.getElementById("appName"),
  welcomeName: document.getElementById("welcomeName"),
  modeTitle: document.getElementById("modeTitle"),
  modeSubtitle: document.getElementById("modeSubtitle"),
  chatWindow: document.getElementById("chatWindow"),
  emptyState: document.getElementById("emptyState"),
  chatHistoryList: document.getElementById("chatHistoryList"),
  newChatBtn: document.getElementById("newChatBtn"),
  chatForm: document.getElementById("chatForm"),
  messageInput: document.getElementById("messageInput"),
  sendBtn: document.getElementById("sendBtn"),
  settingsBtn: document.getElementById("settingsBtn"),
  settingsModal: document.getElementById("settingsModal"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),
  resetSettingsBtn: document.getElementById("resetSettingsBtn"),
  apiKeyInput: document.getElementById("apiKeyInput"),
  modelInput: document.getElementById("modelInput"),
  systemPromptInput: document.getElementById("systemPromptInput"),
  themeSelect: document.getElementById("themeSelect"),
  personaList: document.getElementById("personaList"),
  personaNameInput: document.getElementById("personaNameInput"),
  personaPromptInput: document.getElementById("personaPromptInput"),
  createPersonaBtn: document.getElementById("createPersonaBtn"),
  personaStatusText: document.getElementById("personaStatusText"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  sidebar: document.getElementById("sidebar"),
  openSidebarBtn: document.getElementById("openSidebarBtn"),
  closeSidebarBtn: document.getElementById("closeSidebarBtn"),
};

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function slugifyName(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function getActivePersona() {
  return state.personas.find((p) => p.id === state.settings.activePersonaId) || null;
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
  localStorage.setItem(STORAGE_KEYS.personas, JSON.stringify(state.personas));
  localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(state.chats));
  localStorage.setItem(STORAGE_KEYS.activeChatId, state.activeChatId || "");
}

function loadState() {
  try {
    const savedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || "{}");
    const savedPersonas = JSON.parse(localStorage.getItem(STORAGE_KEYS.personas) || "[]");
    const savedChats = JSON.parse(localStorage.getItem(STORAGE_KEYS.chats) || "[]");
    const savedChatId = localStorage.getItem(STORAGE_KEYS.activeChatId);
    state.settings = { ...state.settings, ...savedSettings };
    state.personas = Array.isArray(savedPersonas) ? savedPersonas : [];
    if (!state.personas.some((p) => p.id === state.settings.activePersonaId)) {
      state.settings.activePersonaId = state.personas[0]?.id || "";
    }
    state.chats = Array.isArray(savedChats) ? savedChats : [];
    state.activeChatId = savedChatId || state.chats[0]?.id || null;
  } catch (err) {
    console.error("Failed to load saved data:", err);
  }
}

function getActiveChat() {
  return state.chats.find((chat) => chat.id === state.activeChatId) || null;
}

function createChat() {
  const persona = getActivePersona();
  const chat = {
    id: uid(),
    title: persona ? `New ${persona.name} Chat` : "New ALT-K Chat",
    createdAt: new Date().toISOString(),
    messages: [],
  };
  state.chats.unshift(chat);
  state.activeChatId = chat.id;
  saveState();
  renderAll();
}

function deleteChat(chatId) {
  state.chats = state.chats.filter((chat) => chat.id !== chatId);
  if (state.activeChatId === chatId) {
    state.activeChatId = state.chats[0]?.id || null;
  }
  if (!state.activeChatId) createChat();
  saveState();
  renderAll();
}

function addMessage(role, content) {
  const chat = getActiveChat();
  if (!chat) return;
  chat.messages.push({ role, content, at: Date.now() });
  if (role === "user" && chat.messages.length === 1) {
    chat.title = content.slice(0, 32) || "New Chat";
  }
  saveState();
  renderMessages();
  renderHistory();
}

function renderHistory() {
  el.chatHistoryList.innerHTML = "";
  for (const chat of state.chats) {
    const li = document.createElement("li");
    li.className = "history-item";

    const openBtn = document.createElement("button");
    openBtn.innerHTML = `<div>${escapeHtml(chat.title)}</div><small>${new Date(
      chat.createdAt
    ).toLocaleDateString()}</small>`;
    openBtn.addEventListener("click", () => {
      state.activeChatId = chat.id;
      saveState();
      renderAll();
      closeSidebar();
    });

    const delBtn = document.createElement("button");
    delBtn.className = "delete-chat";
    delBtn.title = "Delete chat";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteChat(chat.id);
    });

    li.append(openBtn, delBtn);
    el.chatHistoryList.appendChild(li);
  }
}

function renderMessages() {
  const chat = getActiveChat();
  el.chatWindow.querySelectorAll(".message").forEach((node) => node.remove());
  if (!chat || chat.messages.length === 0) {
    el.emptyState.classList.remove("hidden");
    return;
  }
  el.emptyState.classList.add("hidden");
  for (const msg of chat.messages) {
    const div = document.createElement("div");
    div.className = `message ${msg.role === "assistant" ? "ai" : "user"}`;
    div.textContent = msg.content;
    el.chatWindow.appendChild(div);
  }
  el.chatWindow.scrollTop = el.chatWindow.scrollHeight;
}

function applyTheme() {
  const allowedThemes = ["dark", "light", "neon", "blue"];
  const theme = allowedThemes.includes(state.settings.theme) ? state.settings.theme : "dark";

  const persona = getActivePersona();
  const personaName = persona?.name ? ` ${persona.name.toUpperCase()}` : "";
  el.body.dataset.theme = theme;
  document.title = `ALT-K${personaName} - Universal AI Chat`;
  el.appName.textContent = `ALT-K${personaName}`;
  el.welcomeName.textContent = `ALT-K${personaName}`;
  el.modeTitle.textContent = `ALT-K${personaName}`;
  el.modeSubtitle.textContent = persona ? "Custom persona active" : "Universal assistant mode active";
}

function renderPersonas() {
  el.personaList.innerHTML = "";
  if (!state.personas.length) {
    const empty = document.createElement("small");
    empty.textContent = "No personas yet. Create one below.";
    empty.style.color = "var(--muted)";
    el.personaList.appendChild(empty);
    return;
  }

  for (const persona of state.personas) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `mode-card ${persona.id === state.settings.activePersonaId ? "active" : ""}`;
    card.innerHTML = `
      <div class="mode-card-head">
        <strong>${escapeHtml(persona.name)}</strong>
        <button type="button" data-delete-persona="${persona.id}" title="Delete persona">✕</button>
      </div>
      <small>${escapeHtml(persona.systemPrompt.slice(0, 70))}${persona.systemPrompt.length > 70 ? "..." : ""}</small>
    `;

    card.addEventListener("click", (event) => {
      if (event.target.closest("[data-delete-persona]")) return;
      state.settings.activePersonaId = persona.id;
      saveState();
      renderAll();
      openSettings();
    });

    const delBtn = card.querySelector("[data-delete-persona]");
    delBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      deletePersona(persona.id);
    });

    el.personaList.appendChild(card);
  }
}

function createPersona() {
  const name = el.personaNameInput.value.trim();
  const prompt = el.personaPromptInput.value.trim();
  if (!name || !prompt) {
    el.personaStatusText.textContent = "Enter persona name and prompt.";
    return;
  }

  const base = slugifyName(name) || "persona";
  let id = base;
  let count = 2;
  while (state.personas.some((p) => p.id === id)) {
    id = `${base}-${count}`;
    count += 1;
  }

  state.personas.push({ id, name, systemPrompt: prompt });
  state.settings.activePersonaId = id;
  el.personaNameInput.value = "";
  el.personaPromptInput.value = "";
  el.personaStatusText.textContent = `Created: ${name}`;
  saveState();
  renderAll();
  openSettings();
}

function deletePersona(personaId) {
  const removed = state.personas.find((p) => p.id === personaId);
  if (!removed) return;
  state.personas = state.personas.filter((p) => p.id !== personaId);
  if (state.settings.activePersonaId === personaId) {
    state.settings.activePersonaId = state.personas[0]?.id || "";
  }
  el.personaStatusText.textContent = `Deleted: ${removed.name}`;
  saveState();
  renderAll();
  openSettings();
}

function renderAll() {
  applyTheme();
  renderPersonas();
  renderHistory();
  renderMessages();
}

function openSettings() {
  el.apiKeyInput.value = state.settings.apiKey || "";
  el.modelInput.value = state.settings.model || "";
  el.systemPromptInput.value = state.settings.systemPrompt || "";
  el.themeSelect.value = state.settings.theme || "dark";
  el.personaStatusText.textContent = "";
  renderPersonas();
  applyTheme();
  el.settingsModal.classList.remove("hidden");
}

function closeSettings() {
  el.settingsModal.classList.add("hidden");
}

function resetSettings() {
  state.settings = {
    apiKey: "",
    model: "openai/gpt-4o-mini",
    theme: "dark",
    systemPrompt: "",
    activePersonaId: "",
  };
  state.personas = [];
  saveState();
  renderAll();
  openSettings();
}

function escapeHtml(text) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
}

async function fetchAssistantReply() {
  if (!state.settings.apiKey) {
    addMessage(
      "assistant",
      "Open settings and add your OpenRouter API key to start chatting with live models."
    );
    return;
  }
  const chat = getActiveChat();
  if (!chat) return;

  const payload = {
    model: state.settings.model || "openai/gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          state.settings.systemPrompt?.trim() ||
          getActivePersona()?.systemPrompt ||
          DEFAULT_SYSTEM_PROMPT,
      },
      ...chat.messages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      })),
    ],
  };

  el.sendBtn.disabled = true;
  el.sendBtn.textContent = "...";

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${state.settings.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost",
        "X-Title": "ALT-K Universal AI Chat Interface",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`OpenRouter error: ${res.status} ${text}`);
    }
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content || "No reply received.";
    addMessage("assistant", reply.trim());
  } catch (err) {
    console.error(err);
    addMessage("assistant", `Error: ${err.message}`);
  } finally {
    el.sendBtn.disabled = false;
    el.sendBtn.textContent = "Send";
  }
}

function openSidebar() {
  el.sidebar.classList.add("open");
}

function closeSidebar() {
  el.sidebar.classList.remove("open");
}

function bindEvents() {
  el.newChatBtn.addEventListener("click", () => createChat());
  el.settingsBtn.addEventListener("click", openSettings);
  el.closeSettingsBtn.addEventListener("click", closeSettings);
  el.resetSettingsBtn.addEventListener("click", resetSettings);
  el.themeToggleBtn.addEventListener("click", () => {
    const themes = ["dark", "light", "neon", "blue"];
    const index = themes.indexOf(state.settings.theme);
    state.settings.theme = themes[(index + 1) % themes.length];
    saveState();
    renderAll();
  });
  el.createPersonaBtn.addEventListener("click", createPersona);

  el.saveSettingsBtn.addEventListener("click", () => {
    state.settings.apiKey = el.apiKeyInput.value.trim();
    state.settings.model = el.modelInput.value.trim() || "openai/gpt-4o-mini";
    state.settings.systemPrompt = el.systemPromptInput.value.trim();
    state.settings.theme = el.themeSelect.value;
    saveState();
    renderAll();
    closeSettings();
  });

  el.chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const content = el.messageInput.value.trim();
    if (!content) return;
    addMessage("user", content);
    el.messageInput.value = "";
    el.messageInput.style.height = "auto";
    await fetchAssistantReply();
  });

  el.messageInput.addEventListener("input", () => {
    el.messageInput.style.height = "auto";
    el.messageInput.style.height = `${Math.min(el.messageInput.scrollHeight, 180)}px`;
  });

  el.settingsModal.addEventListener("click", (e) => {
    if (e.target === el.settingsModal) closeSettings();
  });

  el.openSidebarBtn.addEventListener("click", openSidebar);
  el.closeSidebarBtn.addEventListener("click", closeSidebar);
}

function init() {
  loadState();
  if (!state.chats.length) createChat();
  bindEvents();
  renderAll();
}

init();
