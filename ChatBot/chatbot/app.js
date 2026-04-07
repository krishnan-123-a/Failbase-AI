// ── Config ──────────────────────────────────────────────
const API_KEY    = "YOUR_GROQ_API_KEY_HERE";  // Add your Groq API key
const API_URL    = "https://api.groq.com/openai/v1/chat/completions";
const MODEL      = "openai/gpt-oss-120b";
const SYSTEM_MSG = "You are a helpful assistant named Thala AI.";
// ────────────────────────────────────────────────────────

const messagesEl = document.getElementById("messages");
const userInput  = document.getElementById("userInput");
const sendBtn    = document.getElementById("sendBtn");
const micBtn     = document.getElementById("micBtn");
const newChatBtn = document.getElementById("newChatBtn");
const menuBtn    = document.getElementById("menuBtn");
const sidebar    = document.getElementById("sidebar");
const chatHistory= document.getElementById("chatHistory");

const wakeStatus = document.getElementById("wakeStatus");

function setWakeStatus(msg, active) {
  if (!wakeStatus) return;
  wakeStatus.textContent = msg;
  wakeStatus.classList.toggle("active", !!active);
}
let welcomeEl    = document.getElementById("welcome");
const history    = [{ role: "system", content: SYSTEM_MSG }];
let chatSessions = [];

let currentTitle = null;
const overlay = document.createElement("div");
overlay.className = "overlay";
document.body.appendChild(overlay);

menuBtn.addEventListener("click", () => {
  sidebar.classList.toggle("open");
  overlay.classList.toggle("show");
});
overlay.addEventListener("click", () => {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
});

// ── New chat ─────────────────────────────────────────────
newChatBtn.addEventListener("click", () => {
  if (currentTitle) saveSession();
  resetChat();
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
});

function saveSession() {
  if (!currentTitle) return;
  const existing = chatSessions.find(s => s.title === currentTitle);
  if (!existing) {
    chatSessions.unshift({ title: currentTitle });
    renderHistory();
  }
}

function renderHistory() {
  chatHistory.innerHTML = "";
  chatSessions.forEach(s => {
    const item = document.createElement("div");
    item.className = "history-item";
    item.textContent = s.title;
    chatHistory.appendChild(item);
  });
}

function resetChat() {
  history.length = 1; // keep system message
  messagesEl.innerHTML = "";
  currentTitle = null;
  welcomeEl = document.createElement("div");
  welcomeEl.className = "welcome";
  welcomeEl.id = "welcome";
  welcomeEl.innerHTML = `
    <div class="welcome-logo">✦</div>
    <h1>How can I help you today?</h1>
    <div class="suggestions">
      <button class="suggestion" data-text="Explain quantum computing in simple terms">Explain quantum computing</button>
      <button class="suggestion" data-text="Write a Python function to reverse a string">Write a Python function</button>
      <button class="suggestion" data-text="What are the best practices for REST APIs?">REST API best practices</button>
      <button class="suggestion" data-text="Give me 5 ideas for a mobile app">Mobile app ideas</button>
    </div>`;
  messagesEl.appendChild(welcomeEl);
  bindSuggestions();
}

function bindSuggestions() {
  document.querySelectorAll(".suggestion").forEach(btn => {
    btn.addEventListener("click", () => sendMessage(btn.dataset.text));
  });
}
bindSuggestions();

// ── Auto-resize textarea ─────────────────────────────────
userInput.addEventListener("input", () => {
  userInput.style.height = "auto";
  userInput.style.height = Math.min(userInput.scrollHeight, 180) + "px";
});

// ── Text-to-Speech ───────────────────────────────────────
function speak(text) {
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1; utter.pitch = 1;
  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find(v => v.lang.startsWith("en") && v.localService);
  if (preferred) utter.voice = preferred;
  window.speechSynthesis.speak(utter);
}

// ── Speech-to-Text ───────────────────────────────────────
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const WAKE_WORDS = ["hey thala","hey tala","thala","tala","hey dalla","hey talla","a thala","hey tala","etala","e thala"];

let isAwake = false, wakeStarted = false, wakeInst = null, queryInst = null;
let wakeRestarting = false;  // guard against overlapping restarts

function startWakeListener() {
  if (!SpeechRecognition || isAwake || wakeRestarting) return;
  wakeRestarting = true;

  // always create a fresh instance
  if (wakeInst) { try { wakeInst.onend = null; wakeInst.abort(); } catch(_){} wakeInst = null; }

  wakeInst = new SpeechRecognition();
  wakeInst.lang = "en-US";
  wakeInst.continuous = false;
  wakeInst.interimResults = false;
  wakeInst.maxAlternatives = 5;  // check multiple alternatives

  wakeInst.onstart = () => {
    wakeRestarting = false;
    if (!wakeStarted) {
      wakeStarted = true;
      console.log("[wake] started");
    }
    setWakeStatus('🎤 Say "Hey Thala"');
  };

  wakeInst.onresult = (e) => {
    // check all alternatives for wake word
    const result = e.results[0];
    for (let i = 0; i < result.length; i++) {
      const said = result[i].transcript.trim().toLowerCase();
      console.log("[wake alt" + i + "]", said);
      if (WAKE_WORDS.some(w => said.includes(w))) {
        isAwake = true;
        activateMic();
        return;
      }
    }
    // not a wake word — restart
    wakeRestarting = false;
    startWakeListener();
  };

  wakeInst.onerror = (e) => {
    wakeRestarting = false;
    if (e.error === "aborted") return;
    if (e.error === "not-allowed") { showPermissionHint(); return; }
    console.warn("[wake error]", e.error);
    if (!isAwake) setTimeout(startWakeListener, 800);
  };

  wakeInst.onend = () => {
    wakeRestarting = false;
    if (!isAwake) setTimeout(startWakeListener, 100);
  };

  try { wakeInst.start(); }
  catch(err) {
    wakeRestarting = false;
    console.warn("[wake] start failed:", err);
    setTimeout(startWakeListener, 800);
  }
}

function activateMic() {
  console.log("[wake] ACTIVATED");
  setWakeStatus("🔴 Listening...", true);
  micBtn.classList.add("listening");
  speak("Yes?");

  setTimeout(() => {
    if (queryInst) { try { queryInst.abort(); } catch(_){} }
    queryInst = new SpeechRecognition();
    queryInst.lang = "en-US";
    queryInst.continuous = false;
    queryInst.interimResults = true;

    queryInst.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join("");
      userInput.value = transcript;
      userInput.style.height = "auto";
      userInput.style.height = Math.min(userInput.scrollHeight, 180) + "px";
      if (e.results[e.results.length - 1].isFinal) {
        const finalText = transcript;
        userInput.value = ""; userInput.style.height = "auto";
        resetVoiceState();
        sendMessage(finalText, true);
      }
    };

    queryInst.onerror = (e) => { console.warn("[query error]", e.error); resetVoiceState(); };
    queryInst.onend   = () => { if (isAwake) resetVoiceState(); };

    try { queryInst.start(); }
    catch(err) { console.warn("[query] start failed:", err); resetVoiceState(); }
  }, 1000);
}

function resetVoiceState() {
  isAwake = false;
  micBtn.classList.remove("listening");
  setTimeout(startWakeListener, 600);
}

function showPermissionHint() {
  appendNotice("🎤 Mic permission denied. Allow microphone in browser settings.");
}

if (SpeechRecognition) {
  const startOnce = () => { if (!wakeStarted) startWakeListener(); };
  document.addEventListener("click",   startOnce, { once: true });
  document.addEventListener("keydown", startOnce, { once: true });

  micBtn.addEventListener("click", () => {
    if (!wakeStarted) startWakeListener();
    if (isAwake) {
      if (queryInst) try { queryInst.abort(); } catch(_) {}
      resetVoiceState();
    } else {
      isAwake = true;
      activateMic();
    }
  });
} else {
  micBtn.disabled = true;
  micBtn.title = "Voice not supported — use Chrome";
  if (wakeStatus) wakeStatus.textContent = "Voice not supported";
}

// ── DOM helpers ──────────────────────────────────────────
function removeWelcome() {
  if (welcomeEl) { welcomeEl.remove(); welcomeEl = null; }
}

function appendMessage(role, text) {
  removeWelcome();
  if (!currentTitle && role === "user") {
    currentTitle = text.slice(0, 40);
  }

  const row = document.createElement("div");
  row.className = `message-row ${role}`;

  const inner = document.createElement("div");
  inner.className = "message-inner";

  const avatar = document.createElement("div");
  avatar.className = `msg-avatar ${role === "user" ? "user" : "bot"}`;
  avatar.textContent = role === "user" ? "You" : "T";

  const content = document.createElement("div");
  content.className = "msg-content";
  content.textContent = text;

  inner.appendChild(avatar);
  inner.appendChild(content);
  row.appendChild(inner);
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return { row, content };
}

function appendTyping() {
  removeWelcome();
  const row = document.createElement("div");
  row.className = "message-row assistant";
  const inner = document.createElement("div");
  inner.className = "message-inner";
  const avatar = document.createElement("div");
  avatar.className = "msg-avatar bot";
  avatar.textContent = "T";
  const indicator = document.createElement("div");
  indicator.className = "typing-indicator";
  indicator.innerHTML = "<span></span><span></span><span></span>";
  inner.appendChild(avatar);
  inner.appendChild(indicator);
  row.appendChild(inner);
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return row;
}

function appendNotice(msg, isError) {
  const el = document.createElement("div");
  el.className = "rate-limit-msg";
  el.textContent = msg;
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return el;
}

// ── Send message ─────────────────────────────────────────
async function sendMessage(voiceText, isVoice) {
  const text = (typeof voiceText === "string" ? voiceText : userInput.value).trim();
  if (!text) return;

  userInput.value = "";
  userInput.style.height = "auto";
  sendBtn.disabled = true;

  appendMessage("user", text);
  history.push({ role: "user", content: text });

  const typingRow = appendTyping();
  let noticeEl = null;

  try {
    let data, attempts = 0;
    while (attempts < 3) {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${API_KEY}` },
        body: JSON.stringify({ model: MODEL, messages: [...history.slice(0, 1), ...history.slice(-6)] })
      });

      if (res.status === 429) {
        const err = await res.json();
        const match = err.error?.message?.match(/try again in ([\d.]+)s/i);
        const wait = match ? parseFloat(match[1]) * 1000 + 500 : 5000;
        if (noticeEl) noticeEl.remove();
        noticeEl = appendNotice(`⏳ Rate limited. Retrying in ${Math.ceil(wait / 1000)}s...`);
        await new Promise(r => setTimeout(r, wait));
        attempts++; continue;
      }

      if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message || `HTTP ${res.status}`); }
      data = await res.json();
      break;
    }

    if (!data) throw new Error("Rate limit exceeded. Please wait a moment.");

    const reply = data.choices[0].message.content;
    history.push({ role: "assistant", content: reply });
    if (noticeEl) noticeEl.remove();
    typingRow.remove();
    appendMessage("assistant", reply);
    if (isVoice) speak(reply);

  } catch (err) {
    if (noticeEl) noticeEl.remove();
    typingRow.remove();
    appendMessage("assistant", `⚠️ ${err.message}`);
  } finally {
    sendBtn.disabled = false;
    userInput.focus();
  }
}

sendBtn.addEventListener("click", () => sendMessage());
userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});
