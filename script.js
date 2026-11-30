// Ganti dengan API Key Google Gemini Anda dari Google AI Studio
const GEMINI_API_KEY = "AQ.Ab8RN6Kxat0ZFrRpbK0sOkdogqtWVauqG2koRSqaGjYVTiMfFA";

// Daftar model dengan fallback otomatis jika salah satu sedang padat
const MODELS = [
  "gemini-3.8-flash",
  "gemini-2.5-flash",
  "gemini-2.0-flash"
];

// Konfigurasi Mode Asisten & Ide Cepat
const MODES = {
  umum: {
    title: "🌟 Asisten Umum",
    systemPrompt: "Anda adalah NusantaraAI, asisten virtual yang ramah, cerdas, dan praktis dalam bahasa Indonesia untuk membantu kebutuhan sehari-hari.",
    prompts: [
      "Buatkan daftar barang bawaan liburan 3 hari ke pantai",
      "Berikan 5 tips mengatur keuangan bulanan untuk pemula",
      "Jelaskan cara kerja panel surya dengan bahasa sederhana",
      "Rekomendasikan aktivitas akhir pekan yang hemat biaya"
    ]
  },
  produktivitas: {
    title: "📅 Jadwal & Produktivitas",
    systemPrompt: "Anda adalah pakar manajemen waktu dan produktivitas. Bantu pengguna menyusun jadwal harian, prioritas tugas, dan kebiasaan efektif dalam bahasa Indonesia.",
    prompts: [
      "Susun jadwal harian kerja dari jam 08.00 sampai 17.00",
      "Bantu saya menerapkan metode Eisenhower Matrix untuk tugas",
      "Tips mengatasi rasa malas dan menunda pekerjaan",
      "Buat checklist rutinitas pagi selama 45 menit"
    ]
  },
  masak: {
    title: "🍳 Ide Masak & Resep",
    systemPrompt: "Anda adalah koki rumahan kreatif. Berikan resep masakan Indonesia maupun praktis lengkap dengan bahan, takaran, dan langkah mudah.",
    prompts: [
      "Saya punya telur, tahu, dan kecap. Enaknya masak apa?",
      "Resep ayam goreng mentega praktis untuk makan malam",
      "Ide menu bekal kantor sehat selama 5 hari",
      "Cara membuat sambal bawang yang pedas dan tahan lama"
    ]
  },
  penulis: {
    title: "✉️ Penulis Email & Pesan",
    systemPrompt: "Anda adalah editor dan penulis komunikasi profesional. Bantu menyusun email kerja, pesan WhatsApp sopan, atau caption media sosial.",
    prompts: [
      "Tulis email izin tidak masuk kerja karena sakit dengan sopan",
      "Buatkan pesan follow-up lamaran kerja ke HRD",
      "Buat 3 variasi caption Instagram untuk foto kopi pagi",
      "Tulis pesan penolakan tawaran secara halus dan profesional"
    ]
  },
  tutor: {
    title: "📚 Tutor & Ringkasan",
    systemPrompt: "Anda adalah tutor sabar yang mampu menjelaskan konsep sulit menjadi mudah dipahami serta merangkum teks panjang menjadi poin-poin inti.",
    prompts: [
      "Jelaskan perbedaan investasi saham, reksa dana, dan obligasi",
      "Latih saya percakapan bahasa Inggris dasar untuk wawancara",
      "Apa itu inflasi dan bagaimana dampaknya ke harga barang?",
      "Berikan teknik mencatat efektif saat kuliah atau rapat"
    ]
  }
};

// State Aplikasi
let currentMode = "umum";
let sessions = [];
let activeSessionId = null;

// Elemen DOM
const messagesContainer = document.getElementById("messages-container");
const welcomeScreen = document.getElementById("welcome-screen");
const quickPromptsEl = document.getElementById("quick-prompts");
const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const modeButtons = document.querySelectorAll(".mode-btn");
const currentModeTitle = document.getElementById("current-mode-title");
const historyListEl = document.getElementById("history-list");
const themeToggleBtn = document.getElementById("theme-toggle");
const sidebar = document.getElementById("sidebar");

// Inisialisasi
function init() {
  renderQuickPrompts();
  createNewSession(false);
}

// Render Kartu Ide Cepat
function renderQuickPrompts() {
  quickPromptsEl.innerHTML = "";
  MODES[currentMode].prompts.forEach((text) => {
    const btn = document.createElement("button");
    btn.className = "prompt-card";
    btn.textContent = text;
    btn.onclick = () => {
      userInput.value = text;
      handleSendMessage(new Event("submit"));
    };
    quickPromptsEl.appendChild(btn);
  });
}

// Manajemen Sesi Obrolan
function createNewSession(render = true) {
  const newSession = {
    id: Date.now().toString(),
    title: "Obrolan Baru",
    mode: currentMode,
    messages: []
  };
  sessions.unshift(newSession);
  activeSessionId = newSession.id;
  if (render) renderMessages();
  renderHistory();
}

function getActiveSession() {
  return sessions.find((s) => s.id === activeSessionId);
}

function renderHistory() {
  historyListEl.innerHTML = "";
  sessions.forEach((session) => {
    const btn = document.createElement("button");
    btn.className = `history-item ${session.id === activeSessionId ? "active" : ""}`;
    btn.textContent = session.title;
    btn.onclick = () => {
      activeSessionId = session.id;
      setMode(session.mode, false);
      renderMessages();
      renderHistory();
      sidebar.classList.remove("open");
    };
    historyListEl.appendChild(btn);
  });
}

// Ganti Mode Asisten
function setMode(modeKey, resetView = true) {
  currentMode = modeKey;
  currentModeTitle.textContent = MODES[modeKey].title;
  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === modeKey);
  });
  renderQuickPrompts();
  if (resetView) {
    const session = getActiveSession();
    if (session && session.messages.length === 0) {
      session.mode = modeKey;
    } else {
      createNewSession();
    }
  }
}

// Format Markdown Sederhana
function formatMarkdown(text) {
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  html = html.replace(/```([\s\S]*?)```/g, (match, code) => {
    return `<pre><button class="copy-code-btn" onclick="copyCode(this)">Salin</button><code>${code.trim()}</code></pre>`;
  });

  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/^\s*[-*]\s+(.*)$/gm, "• $1<br>");
  html = html.replace(/\n/g, "<br>");

  return html;
}

window.copyCode = function (btn) {
  const code = btn.nextElementSibling.innerText;
  navigator.clipboard.writeText(code);
  btn.textContent = "Tersalin!";
  setTimeout(() => (btn.textContent = "Salin"), 1500);
};

// Render Pesan di Layar
function renderMessages() {
  const session = getActiveSession();
  messagesContainer.innerHTML = "";

  if (!session || session.messages.length === 0) {
    messagesContainer.appendChild(welcomeScreen);
    welcomeScreen.style.display = "block";
    return;
  }

  session.messages.forEach((msg) => {
    const div = document.createElement("div");
    div.className = `message ${msg.role}`;
    div.innerHTML = msg.role === "ai" ? formatMarkdown(msg.text) : msg.text.replace(/\n/g, "<br>");
    messagesContainer.appendChild(div);
  });

  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Kirim Pesan ke Gemini API dengan Fallback Model
async function handleSendMessage(e) {
  e.preventDefault();
  const promptText = userInput.value.trim();
  if (!promptText) return;

  const session = getActiveSession();
  if (session.messages.length === 0) {
    session.title = promptText.slice(0, 32) + (promptText.length > 32 ? "..." : "");
    renderHistory();
  }

  session.messages.push({ role: "user", text: promptText });
  userInput.value = "";
  userInput.style.height = "auto";
  renderMessages();

  const loadingDiv = document.createElement("div");
  loadingDiv.className = "message ai";
  loadingDiv.textContent = "Sedang berpikir...";
  messagesContainer.appendChild(loadingDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
  sendBtn.disabled = true;

  try {
    const contents = session.messages.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text }]
    }));

    let aiReply = null;
    let lastError = null;

    for (let i = 0; i < MODELS.length; i++) {
      const modelName = MODELS[i];
      loadingDiv.textContent = i === 0 ? "Sedang berpikir..." : `Model padat, mencoba ${modelName}...`;

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${GEMINI_API_KEY}`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: MODES[currentMode].systemPrompt }]
          },
          contents
        })
      });

      const data = await response.json();

      if (!data.error) {
        aiReply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf, tidak ada respons.";
        break;
      }

      lastError = data.error.message || "Terjadi kesalahan pada API";
      const isTemporaryBusy = /high demand|overloaded|unavailable|quota|rate/i.test(lastError);
      if (!isTemporaryBusy) {
        throw new Error(lastError);
      }

      await wait(1200);
    }

    loadingDiv.remove();

    if (!aiReply) {
      throw new Error(lastError || "Semua model sedang sibuk, coba lagi sebentar.");
    }

    session.messages.push({ role: "ai", text: aiReply });
  } catch (err) {
    loadingDiv.remove();
    session.messages.push({
      role: "ai",
      text: `⚠️ Terjadi kesalahan: ${err.message}. Pastikan API Key Gemini Anda sudah benar.`
    });
  } finally {
    sendBtn.disabled = false;
    renderMessages();
  }
}

// Event Listeners
chatForm.addEventListener("submit", handleSendMessage);

userInput.addEventListener("input", function () {
  this.style.height = "auto";
  this.style.height = this.scrollHeight + "px";
});

userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSendMessage(e);
  }
});

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setMode(btn.dataset.mode);
    sidebar.classList.remove("open");
  });
});

document.getElementById("new-chat-btn").addEventListener("click", () => {
  createNewSession();
  sidebar.classList.remove("open");
});

document.getElementById("clear-history-btn").addEventListener("click", () => {
  sessions = [];
  createNewSession();
});

themeToggleBtn.addEventListener("click", () => {
  const isDark = document.body.getAttribute("data-theme") === "dark";
  document.body.setAttribute("data-theme", isDark ? "light" : "dark");
  themeToggleBtn.textContent = isDark ? "🌙 Mode Gelap" : "☀️ Mode Terang";
});

document.getElementById("menu-toggle").addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

init();
