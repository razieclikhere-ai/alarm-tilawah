(() => {
  const FULL_SHA256 = "472f123c8b459e1a45522c17f2e31956d1b218ee9d2731eb07d7a6c19a7576cc";
  const GITHUB_PAGES_URL = "https://razieclikhere-ai.github.io/alarm-tilawah/";
  const GITHUB_APK_URL = "https://github.com/razieclikhere-ai/alarm-tilawah/releases/download/v1.0.39/AlarmTilawah-v1.0.39.apk";
  const IS_STATIC_HOST = /\.github\.io$/i.test(window.location.hostname);
  let activeSiteUrls = [GITHUB_PAGES_URL];
  let isLocalServer = false;

  // ── Toast ────────────────────────────────────────────────────────────────
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // ── Theme Toggle ─────────────────────────────────────────────────────────
  const root = document.documentElement;
  const themeBtn = document.getElementById("themeToggle");
  const iconMoon = document.getElementById("iconMoon");
  const iconSun = document.getElementById("iconSun");

  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    localStorage.setItem("at_theme", t);
    const dark = t === "dark";
    iconMoon.style.display = dark ? "none" : "block";
    iconSun.style.display = dark ? "block" : "none";
  }
  applyTheme(localStorage.getItem("at_theme") || "light");
  themeBtn.addEventListener("click", () => {
    applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  // ── Mobile Menu ──────────────────────────────────────────────────────────
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");
  menuToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
  navLinks.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => navLinks.classList.remove("open")));

  // ── Copy SHA-256 ─────────────────────────────────────────────────────────
  document.getElementById("copyHashBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(FULL_SHA256); } catch {}
    showToast("Checksum SHA-256 berhasil disalin.");
  });

  // ── Real Audio & Waveform Canvas ─────────────────────────────────────────
  const audioAdzan = document.getElementById("audioAdzan");
  const audioBeep = document.getElementById("audioBeep");
  const audioMurattal = document.getElementById("audioMurattal");
  const waveRing = document.getElementById("audioWaveRing");
  const waveRecite = document.getElementById("audioWaveRecite");

  let soundEnabled = true;
  const soundToggle = document.getElementById("soundToggle");
  const icoVolOn = document.getElementById("icoVolOn");
  const icoVolOff = document.getElementById("icoVolOff");
  const soundLabel = document.getElementById("soundLabel");

  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundToggle.classList.toggle("muted", !soundEnabled);
    icoVolOn.style.display = soundEnabled ? "block" : "none";
    icoVolOff.style.display = soundEnabled ? "none" : "block";
    soundLabel.textContent = soundEnabled ? "Audio Asli" : "Bisu";
    audioAdzan.muted = !soundEnabled;
    audioBeep.muted = !soundEnabled;
    audioMurattal.muted = !soundEnabled;
  });

  function stopAllAudio() {
    [audioAdzan, audioBeep, audioMurattal].forEach((el) => {
      try { el.pause(); el.currentTime = 0; } catch {}
    });
  }

  let waveMode = "idle";
  let micLevel = 0;
  function drawWave(canvas, color, barCount, activeLevel) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const now = performance.now() / 1000;
    const step = w / barCount;
    const bw = Math.max(2, step * 0.52);
    ctx.fillStyle = color;
    for (let i = 0; i < barCount; i++) {
      const env = Math.sin(((i + 0.5) / barCount) * Math.PI);
      const osc = Math.abs(Math.sin(now * 5.2 + i * 0.62) * Math.cos(now * 2.7 - i * 0.31));
      const amp = activeLevel > 0 ? Math.max(0.14, (0.2 + osc * 0.8) * env * activeLevel) : 0.12;
      const bh = Math.max(3, amp * (h - 4));
      const x = i * step + (step - bw) / 2;
      const y = (h - bh) / 2;
      ctx.beginPath();
      ctx.roundRect(x, y, bw, bh, 3);
      ctx.fill();
    }
  }
  function waveTick() {
    const isDark = root.getAttribute("data-theme") === "dark";
    const brass = isDark ? "#DFB874" : "#8F5E14";
    const emerald = isDark ? "#4ADE80" : "#15803D";
    if (waveMode === "ring") drawWave(waveRing, brass, 30, 0.95);
    else if (waveMode === "murattal") drawWave(waveRecite, emerald, 12, 0.92);
    else if (waveMode === "mic") drawWave(waveRecite, emerald, 12, Math.min(1, Math.max(0.18, micLevel / 32)));
    else drawWave(waveRecite, isDark ? "#6B7670" : "#9A958B", 12, 0);
    requestAnimationFrame(waveTick);
  }
  waveTick();

  let fxCtx = null;
  function playUiTone(freq, dur = 0.12, gainVal = 0.04) {
    if (!soundEnabled) return;
    try {
      if (!fxCtx) fxCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (fxCtx.state === "suspended") fxCtx.resume();
      const o = fxCtx.createOscillator();
      const g = fxCtx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, fxCtx.currentTime);
      g.gain.setValueAtTime(0.0001, fxCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(gainVal, fxCtx.currentTime + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, fxCtx.currentTime + dur);
      o.connect(g); g.connect(fxCtx.destination);
      o.start(); o.stop(fxCtx.currentTime + dur + 0.02);
    } catch {}
  }

  // ── Live Smartphone Simulator ────────────────────────────────────────────
  const livePhone = document.getElementById("livePhone");
  const islandDot = document.getElementById("islandMicDot");
  const views = {
    setup: document.getElementById("screenSetup"),
    ringing: document.getElementById("screenRinging"),
    countdown: document.getElementById("screenCountdown"),
    recite: document.getElementById("screenRecite"),
    done: document.getElementById("screenDone"),
  };
  const phaseBtns = document.querySelectorAll(".phase-btn");

  let selectedTime = "04:45";
  let selectedLabel = "Subuh";
  let selectedAyat = 3;
  let selectedTone = "adzan";
  let currentState = "setup";
  let cdTimer = null;
  let autoTimer = null;
  let micStream = null;
  let micRaf = null;
  let micActive = false;
  let lastMicAdvance = 0;

  const VERSES = {
    basmalah: { badge: "Pembuka · Basmalah", words: ["بِسْمِ", "اللَّهِ", "الرَّحْمَٰنِ", "الرَّحِيمِ"], tr: "Dengan nama Allah Yang Maha Pengasih, Maha Penyayang" },
    1: { badge: "Al-Ikhlas · Ayat 1", words: ["قُلْ", "هُوَ", "اللَّهُ", "أَحَدٌ"], tr: "Katakanlah: Dialah Allah, Yang Maha Esa" },
    2: { badge: "Al-Ikhlas · Ayat 2", words: ["اللَّهُ", "الصَّمَدُ"], tr: "Allah tempat meminta segala sesuatu" },
    3: { badge: "Al-Ikhlas · Ayat 3", words: ["لَمْ", "يَلِدْ", "وَلَمْ", "يُولَدْ"], tr: "Dia tidak beranak dan tidak pula diperanakkan" },
  };
  let tokenEls = [];
  let cardEls = [];
  let wordIndex = 0;

  function resetActiveProcesses() {
    stopAllAudio();
    clearInterval(cdTimer); cdTimer = null;
    clearInterval(autoTimer); autoTimer = null;
    if (micRaf) cancelAnimationFrame(micRaf);
    micRaf = null;
    if (micStream) { micStream.getTracks().forEach((tr) => tr.stop()); micStream = null; }
    micActive = false; micLevel = 0; waveMode = "idle";
    islandDot.className = "island-indicator";
    document.getElementById("autoReciteLabel").textContent = "Putar Murattal & Simak AI";
    document.getElementById("btnRealMic").classList.remove("listening");
    document.getElementById("realMicLabel").textContent = "Gunakan Mikrofon Asli";
  }

  function setState(state) {
    resetActiveProcesses();
    currentState = state;
    livePhone.setAttribute("data-state", state);
    livePhone.classList.toggle("is-ringing", state === "ringing");
    Object.entries(views).forEach(([k, el]) => el.classList.toggle("active", k === state));
    phaseBtns.forEach((b) => {
      const target = b.dataset.goto;
      b.classList.toggle("active", target === state || (state === "done" && target === "recite"));
    });
    document.getElementById("lockWarning").classList.remove("show");

    if (state === "ringing") {
      document.getElementById("simClockTop").textContent = selectedTime;
      document.getElementById("ringTime").textContent = selectedTime;
      document.getElementById("ringLabel").textContent = `ALARM ${selectedLabel.toUpperCase()}`;
      document.getElementById("ringToneLabel").textContent = `WIB · Memutar ${selectedTone === "adzan" ? "Adzan Subuh" : "Beep Lembut"}`;
      document.getElementById("ringMissionText").textContent = `Al-Ikhlas · ${selectedAyat} Ayat + Basmalah`;
      waveMode = "ring";
      islandDot.classList.add("alarm-on");
      const media = selectedTone === "adzan" ? audioAdzan : audioBeep;
      media.muted = !soundEnabled; media.volume = 0.65;
      media.play().catch(() => {});
    } else if (state === "countdown") {
      islandDot.classList.add("mic-on");
      runCountdown();
    } else if (state === "recite") {
      islandDot.classList.add("mic-on");
      buildReciteView();
    } else if (state === "done") {
      [523.25, 659.25, 783.99].forEach((f, i) => setTimeout(() => playUiTone(f, 0.35, 0.045), i * 95));
    }
  }

  function runCountdown() {
    let left = 3;
    const numEl = document.getElementById("cdNumber");
    const arcEl = document.getElementById("cdProgress");
    numEl.textContent = "3";
    arcEl.style.strokeDashoffset = "0";
    playUiTone(520, 0.12, 0.045);
    cdTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(cdTimer); cdTimer = null;
        playUiTone(784, 0.2, 0.055);
        setState("recite");
        return;
      }
      numEl.textContent = String(left);
      arcEl.style.strokeDashoffset = String(264 * ((3 - left) / 3));
      playUiTone(520 + (3 - left) * 85, 0.12, 0.045);
    }, 850);
  }

  function buildReciteView() {
    const container = document.getElementById("reciteScroll");
    const list = [VERSES.basmalah];
    for (let i = 1; i <= selectedAyat; i++) list.push(VERSES[i]);
    wordIndex = 0;
    container.innerHTML = list.map((v, cIdx) => {
      const wHtml = v.words.map((w) => `<span class="word-token" data-card="${cIdx}">${w}</span>`).join(" ");
      return `<div class="ayah-card ${cIdx === 0 ? "current" : ""}" data-card-idx="${cIdx}">
        <div class="ayah-head"><span>${v.badge}</span><span class="ayah-state">${cIdx === 0 ? "Disimak" : "Menunggu"}</span></div>
        <div class="ayah-words">${wHtml}</div>
        <div class="ayah-tr">${v.tr}</div>
      </div>`;
    }).join("");
    cardEls = Array.from(container.querySelectorAll(".ayah-card"));
    tokenEls = Array.from(container.querySelectorAll(".word-token"));
    tokenEls.forEach((tok, idx) => tok.addEventListener("click", () => markWord(idx)));
    updateProgress();
    document.getElementById("reciteStatusMsg").textContent = "Putar Murattal asli, pakai mikrofon, atau ketuk kata Arab.";
  }

  function markWord(idx) {
    const tok = tokenEls[idx];
    if (!tok || tok.classList.contains("done")) return;
    tok.classList.add("done");
    while (wordIndex < tokenEls.length && tokenEls[wordIndex].classList.contains("done")) wordIndex++;
    cardEls.forEach((card, cIdx) => {
      const allDone = Array.from(card.querySelectorAll(".word-token")).every((t) => t.classList.contains("done"));
      const stateEl = card.querySelector(".ayah-state");
      if (allDone) { card.classList.remove("current"); card.classList.add("completed"); stateEl.textContent = "Tuntas"; }
      else {
        const isNext = wordIndex < tokenEls.length && Number(tokenEls[wordIndex].dataset.card) === cIdx;
        card.classList.toggle("current", isNext);
        stateEl.textContent = isNext ? "Disimak" : "Menunggu";
      }
    });
    if (wordIndex < tokenEls.length) cardEls[Number(tokenEls[wordIndex].dataset.card)]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    updateProgress();
  }

  function updateProgress() {
    const done = tokenEls.filter((t) => t.classList.contains("done")).length;
    const total = Math.max(1, tokenEls.length);
    const pct = Math.round((done / total) * 100);
    document.getElementById("reciteProgressFill").style.width = `${pct}%`;
    document.getElementById("reciteMeta").textContent = `Progres Kata · ${pct}%`;
    if (done >= total && currentState === "recite") {
      clearInterval(autoTimer); autoTimer = null; waveMode = "idle";
      document.getElementById("reciteStatusMsg").textContent = "Alhamdulillah, seluruh bacaan tuntas.";
      setTimeout(() => { if (currentState === "recite") setState("done"); }, 650);
    }
  }

  document.querySelectorAll(".seg-opt[data-time]").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".seg-opt[data-time]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active"); selectedTime = btn.dataset.time; selectedLabel = btn.dataset.label;
    document.getElementById("simClockTop").textContent = selectedTime;
  }));
  document.querySelectorAll(".seg-opt[data-ayat]").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".seg-opt[data-ayat]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active"); selectedAyat = Number(btn.dataset.ayat);
  }));
  document.querySelectorAll(".seg-opt[data-tone]").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".seg-opt[data-tone]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active"); selectedTone = btn.dataset.tone;
  }));

  document.getElementById("btnRingNow").addEventListener("click", () => setState("ringing"));
  document.getElementById("btnStartRecite").addEventListener("click", () => setState("countdown"));
  document.getElementById("btnSkipCountdown").addEventListener("click", () => setState("recite"));
  document.getElementById("btnRestartSim").addEventListener("click", () => setState("setup"));
  document.getElementById("btnTryForceStop").addEventListener("click", () => {
    const warn = document.getElementById("lockWarning");
    warn.classList.remove("show"); void warn.offsetWidth; warn.classList.add("show");
    playUiTone(210, 0.16, 0.055);
  });

  document.getElementById("btnAutoRecite").addEventListener("click", () => {
    const lbl = document.getElementById("autoReciteLabel");
    if (autoTimer) {
      clearInterval(autoTimer); autoTimer = null; audioMurattal.pause(); waveMode = "idle";
      lbl.textContent = "Putar Murattal & Simak AI";
      document.getElementById("reciteStatusMsg").textContent = "Simulasi dijeda.";
      return;
    }
    waveMode = "murattal"; lbl.textContent = "Jeda Murattal & Simak";
    document.getElementById("reciteStatusMsg").textContent = "Memutar Murattal asli & menyimak kata...";
    audioMurattal.muted = !soundEnabled; audioMurattal.volume = 0.8; audioMurattal.currentTime = 0;
    audioMurattal.play().catch(() => {});
    if (wordIndex < tokenEls.length) markWord(wordIndex);
    autoTimer = setInterval(() => {
      if (wordIndex >= tokenEls.length) { clearInterval(autoTimer); autoTimer = null; return; }
      markWord(wordIndex);
    }, 460);
  });

  document.getElementById("btnRealMic").addEventListener("click", async () => {
    const btn = document.getElementById("btnRealMic");
    const lbl = document.getElementById("realMicLabel");
    if (micActive) { resetActiveProcesses(); document.getElementById("reciteStatusMsg").textContent = "Mikrofon dinonaktifkan."; return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Perangkat tidak mendukung akses mikrofon langsung."); return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStream = stream; micActive = true; waveMode = "mic";
      btn.classList.add("listening"); lbl.textContent = "Hentikan Mikrofon";
      document.getElementById("reciteStatusMsg").textContent = "Silakan melantunkan ayat ke mikrofon...";
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser(); analyser.fftSize = 256; src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        if (!micActive || currentState !== "recite") return;
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        micLevel = avg;
        const now = performance.now();
        if (avg > 22 && now - lastMicAdvance > 420 && wordIndex < tokenEls.length) {
          lastMicAdvance = now; markWord(wordIndex);
        }
        micRaf = requestAnimationFrame(loop);
      };
      micRaf = requestAnimationFrame(loop);
    } catch {
      showToast("Izin mikrofon ditolak. Gunakan tombol Putar Murattal.");
    }
  });

  phaseBtns.forEach((btn) => btn.addEventListener("click", () => setState(btn.dataset.goto)));

  // ── Seksi Edukasi: 90-Second Sleep Inertia Timeline ──────────────────────
  const inertiaSteps = [
    {
      ord: 15, til: 35,
      ordDesc: "Tangan menekan tombol berhenti secara refleks tanpa membuka mata penuh. Otak tetap berada di fase kantuk dan sangat mudah kembali tertidur.",
      tilDesc: "Tombol matikan terkunci oleh Mode Ketat. Perhatian langsung diarahkan untuk menekan Mulai Mengaji agar dering berhenti sementara.",
      insight: "<strong>Fakta Sleep Inertia:</strong> Mematikan alarm hanya dengan satu sentuhan tangan tidak mengaktifkan korteks prefrontal sehingga kesadaran penuh tertunda hingga 15–30 menit.",
    },
    {
      ord: 20, til: 65,
      ordDesc: "Setelah alarm diam, detak jantung turun kembali dan siklus tidur gelombang lambat berlanjut — sering berujung bangun kesiangan.",
      tilDesc: "Hitung mundur 3–2–1 memberi jeda napas tenang sementara mikrofon dan model AI sudah siap 100% di belakang layar (0 ms delay).",
      insight: "<strong>Transisi Sadar Tanpa Kaget:</strong> Jeda 3 detik menurunkan stres kortisol akibat bunyi alarm mendadak sekaligus menyiapkan fokus untuk membaca huruf Al-Qur'an.",
    },
    {
      ord: 25, til: 100,
      ordDesc: "Tanpa tugas kognitif, pengguna sering tertidur 30–60 menit tambahan dan kehilangan waktu terbaik di awal Subuh.",
      tilDesc: "Koordinasi penglihatan (huruf Arab), artikulasi lisan (makhraj), dan pendengaran (verifikasi kata hijau) membawa otak ke kesadaran penuh secara alami.",
      insight: "<strong>Hasil Optimal:</strong> Dalam 90 detik, Anda bukan hanya sudah bangun sadar sepenuhnya, tetapi juga telah mengawali hari dengan lantunan ayat suci Al-Qur'an.",
    },
  ];
  document.querySelectorAll(".edu-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".edu-tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const s = inertiaSteps[Number(btn.dataset.inertia)];
      document.getElementById("ordMeterTxt").textContent = `${s.ord}%`;
      document.getElementById("ordMeterBar").style.width = `${s.ord}%`;
      document.getElementById("ordDesc").textContent = s.ordDesc;
      document.getElementById("tilMeterTxt").textContent = `${s.til}%`;
      document.getElementById("tilMeterBar").style.width = `${s.til}%`;
      document.getElementById("tilDesc").textContent = s.tilDesc;
      document.getElementById("inertiaInsight").querySelector("span").innerHTML = s.insight;
    });
  });

  // ── Seksi Edukasi: 3 Modul Ilmu ──────────────────────────────────────────
  const modulesData = {
    basmalah: `<div class="module-grid-3">
      <div class="mod-card">
        <span class="mod-badge">Khusus Alarm</span>
        <div class="mod-arabic">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
        <strong>Pembuka Otomatis</strong>
        <p>Setiap kali mengaji untuk mematikan alarm, aplikasi otomatis menambahkan pembuka Basmalah di awal bacaan agar pagi dimulai dengan dzikir yang baik.</p>
      </div>
      <div class="mod-card">
        <span class="mod-badge">Pengecualian Syar'i</span>
        <strong>At-Taubah &amp; Al-Fatihah:1</strong>
        <p>Surah At-Taubah (QS. 9) dikecualikan otomatis sesuai kaidah qira'at. Misi yang sudah memuat Al-Fatihah ayat 1 juga tidak diduplikasi Basmalah.</p>
      </div>
      <div class="mod-card">
        <span class="mod-badge">Berbeda dengan Mushaf</span>
        <strong>Mushaf Tetap Natural</strong>
        <p>Saat Anda membuka tab Al-Qur'an untuk membaca harian, susunan ayat tampil murni mengikuti mushaf standar tanpa tambahan kartu Basmalah misi.</p>
      </div>
    </div>`,
    privacy: `<div class="module-grid-4">
      <div class="mod-card">
        <span class="mod-badge">Tahap 01</span>
        <strong>Mikrofon 16 kHz</strong>
        <p>Menangkap getaran suara hanya saat sesi mengaji aktif — tidak pernah aktif di latar belakang.</p>
      </div>
      <div class="mod-card">
        <span class="mod-badge">Tahap 02</span>
        <strong>Model Zipformer Lokal</strong>
        <p>File model AI 69 MB diproses langsung oleh prosesor HP Anda tanpa memerlukan koneksi server.</p>
      </div>
      <div class="mod-card">
        <span class="mod-badge">Tahap 03</span>
        <strong>Verifikasi Kata</strong>
        <p>Suku kata dicocokkan dengan fonem Al-Qur'an secara realtime menggunakan penyelarasan DTW.</p>
      </div>
      <div class="mod-card">
        <span class="mod-badge">Tahap 04</span>
        <strong>0 Byte ke Internet</strong>
        <p>Kata yang benar disorot hijau di layar; suara Anda tidak pernah diunggah ke cloud mana pun.</p>
      </div>
    </div>`,
    permissions: `<div class="module-grid-4">
      <div class="mod-card">
        <span class="mod-badge">Izin 01</span>
        <strong>Mikrofon</strong>
        <p>Hanya dipakai oleh mesin penyimak Al-Qur'an lokal agar bacaan Anda dapat dinilai kata per kata.</p>
      </div>
      <div class="mod-card">
        <span class="mod-badge">Izin 02</span>
        <strong>Alarm Tepat Waktu</strong>
        <p>Menjamin Android membunyikan alarm Subuh tepat pada menitnya walau layar sedang terkunci.</p>
      </div>
      <div class="mod-card">
        <span class="mod-badge">Izin 03</span>
        <strong>Jangan Ganggu (DND)</strong>
        <p>Agar alarm tetap terdengar di malam hari, lalu otomatis pulih ke mode semula setelah selesai.</p>
      </div>
      <div class="mod-card">
        <span class="mod-badge">Izin 04</span>
        <strong>Tanpa Batas Baterai</strong>
        <p>Mencegah sistem operasi membekukan jadwal alarm di latar belakang saat HP tidak dipakai.</p>
      </div>
    </div>`,
  };
  const moduleContent = document.getElementById("moduleContent");
  function renderModule(key) { moduleContent.innerHTML = modulesData[key] || modulesData.basmalah; }
  renderModule("basmalah");
  document.querySelectorAll(".module-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".module-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderModule(btn.dataset.mod);
    });
  });

  // ── Master-Detail Feature Architecture ───────────────────────────────────
  const pillars = [
    { art: "assets/art/dawn_sanctuary.jpg", screen: "assets/screens/ring.jpg", alt: "Gerbang Tilawah", specs: [["Mode Ketat", "Anti-matikan paksa"], ["DND Auto-Pulih", "Persisten di perangkat"], ["Tutup 1 Klik", "Tanpa kunci layar"]] },
    { art: "assets/art/dawn_sanctuary.jpg", screen: "assets/screens/recite.jpg", alt: "AI Penyimak Per Kata", specs: [["Zipformer 69 MB", "Inferensi on-device"], ["Basmalah Otomatis", "Kecuali At-Taubah"], ["0 ms Delay", "Siap usai 3-2-1"]] },
    { art: "assets/art/astrolabe_emerald.jpg", screen: "assets/screens/mushaf_tuntas.jpg", alt: "Mushaf 30 Juz & Simak AI", specs: [["114 Surah", "Arab, Latin & Arti"], ["Sorotan Hijau", "Penanda ayat tuntas"], ["Keep Screen On", "Layar tetap menyala"]] },
    { art: "assets/art/astrolabe_emerald.jpg", screen: "assets/screens/izin.jpg", alt: "Izin 1 Layar & Utilitas Ibadah", specs: [["Izin 1 Layar", "Status hijau real-time"], ["Panduan OEM", "Vivo/iQOO & lainnya"], ["Kemenag & AR", "Shalat & Kiblat offline"]] },
  ];
  const pillarListEl = document.querySelector(".pillar-list");
  const pillarBtns = document.querySelectorAll(".pillar-item");
  const stageArt = document.getElementById("stageArt");
  const stageScreen = document.getElementById("stageScreen");
  const stageSpecs = document.getElementById("stageSpecs");
  let activePillar = 0;
  let pillarInterval = null;

  function renderPillar(idx, manual = false) {
    activePillar = idx;
    const p = pillars[idx];
    pillarBtns.forEach((b, i) => b.classList.toggle("active", i === idx));
    if (manual) { pillarListEl.classList.add("paused"); clearInterval(pillarInterval); }
    stageScreen.style.opacity = "0.25"; stageArt.style.opacity = "0.18";
    setTimeout(() => {
      stageArt.src = p.art; stageScreen.src = p.screen; stageScreen.alt = p.alt;
      stageSpecs.innerHTML = p.specs.map(([k, v]) => `<div class="stage-spec-item"><strong>${k}</strong><span>${v}</span></div>`).join("");
      stageScreen.style.opacity = "1"; stageArt.style.opacity = "0.42";
    }, 120);
  }
  renderPillar(0, false);
  pillarInterval = setInterval(() => renderPillar((activePillar + 1) % pillars.length, false), 6000);
  pillarBtns.forEach((btn) => btn.addEventListener("click", () => renderPillar(Number(btn.dataset.pillar), true)));

  const pillarStage = document.getElementById("pillarStage");
  pillarStage.addEventListener("mousemove", (e) => {
    const rect = pillarStage.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -7;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 7;
    stageScreen.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  });
  pillarStage.addEventListener("mouseleave", () => { stageScreen.style.transform = "rotateX(0deg) rotateY(0deg)"; });

  // ── Video Overlay ────────────────────────────────────────────────────────
  const promoVideo = document.getElementById("promoVideo");
  const videoOverlay = document.getElementById("videoOverlayBtn");
  videoOverlay.addEventListener("click", () => { promoVideo.play().catch(() => {}); videoOverlay.classList.add("hidden"); });
  promoVideo.addEventListener("play", () => videoOverlay.classList.add("hidden"));
  promoVideo.addEventListener("pause", () => { if (promoVideo.currentTime < 0.2) videoOverlay.classList.remove("hidden"); });

  // ── Filmstrip + Educational Screen Inspector (10 Real Device Screenshots) ─
  const shots = [
    { file: "login.jpg", title: "Profil Pribadi & Awal", cat: "alarm", catLabel: "Alur Alarm", desc: "Tangkapan layar asli perangkat: halaman sambutan 100% offline dengan input nama panggilan lokal serta ringkasan fitur Alarm Misi Tilawah, AI Simak Offline, dan Mushaf 30 Juz.", tip: "Tips: Tidak diperlukan pendaftaran akun cloud atau email; nama panggilan tersimpan lokal di ponsel Anda." },
    { file: "create.jpg", title: "Buat Alarm Baru", cat: "alarm", catLabel: "Alur Alarm", desc: "Atur jam bangun, hari pengulangan (Senin–Jumat atau semua hari), serta pilihan cepat misi baca wajib: 1 Ayat, 3 Ayat, 5 Ayat, 1 Halaman, Per Juz, atau Custom Ayat.", tip: "Tips: Pilih opsi 3 Ayat (Rekomendasi) agar ringan dikerjakan namun konsisten setiap fajar." },
    { file: "ring.jpg", title: "Layar Alarm Berdering", cat: "alarm", catLabel: "Alur Alarm", desc: "Tampilan asli saat alarm berbunyi memutar Adzan: menampilkan status Mikrofon Siap, kartu Misi Tilawah Wajib (S 67:7–9), tombol Mulai Mengaji, dan Tunda 5 Menit.", tip: "Tips: Tombol Tunda (Snooze) dibatasi agar pengguna tetap terdorong segera memulai tilawah." },
    { file: "ring_subuh.jpg", title: "Alarm Fajar Subuh", cat: "alarm", catLabel: "Alur Alarm", desc: "Tampilan layar peringatan Mode Ketat saat Alarm Fajar Subuh berdering memutar Beep Lembut — alarm hanya berhenti setelah seluruh ayat target selesai dilantunkan.", tip: "Tips: Gunakan nada Beep Lembut atau Adzan Subuh sesuai preferensi kenyamanan bangun Anda." },
    { file: "recite.jpg", title: "Mengaji Mematikan Alarm", cat: "alarm", catLabel: "Alur Alarm", desc: "Layar fokus bacaan saat mematikan alarm (Al-Fatihah 0/3 Ayat) lengkap dengan teks Arab, transliterasi Latin, terjemahan Indonesia, indikator mikrofon aktif, dan sisa kuota Tunda.", tip: "Tips: Bacalah dengan tartil di jarak wajar dari mikrofon agar AI lokal mengenali setiap ayat secara akurat." },
    { file: "quran_list.jpg", title: "Daftar Surah & Rentang", cat: "quran", catLabel: "Mushaf & AI", desc: "Tab Surah, Juz, dan Riwayat lengkap dengan progres membaca mushaf (0/6236 ayat) dan panel bawah cepat untuk memilih rentang ayat sebelum membuka mushaf.", tip: "Tips: Gunakan tombol minus/plus di panel bawah untuk menentukan target bacaan harian dari ayat tertentu." },
    { file: "mushaf.jpg", title: "Mushaf Al-Fatihah", cat: "quran", catLabel: "Mushaf & AI", desc: "Tampilan bacaan mushaf offline yang bersih dengan pengatur ukuran huruf (Aa), mode layar penuh, kaligrafi nama surah, Arab berharakat jelas, Latin, dan terjemahan.", tip: "Tips: Ketuk tombol Aa di kanan atas untuk menyesuaikan ukuran huruf Arab agar nyaman di mata." },
    { file: "mushaf_simak.jpg", title: "Simak AI · Sedang Dibaca", cat: "quran", catLabel: "Mushaf & AI", desc: "Saat Mode Simak Tilawah aktif, kartu ayat yang sedang dibaca disorot emas lengkap dengan bilah status hijau di atas dan tombol Hentikan Simak berwarna merah di bawah.", tip: "Tips: Anda dapat menekan tombol Ulangi di kanan atas kartu status untuk menyimak ulang ayat saat ini." },
    { file: "mushaf_tuntas.jpg", title: "Simak AI · Ayat Tuntas", cat: "quran", catLabel: "Mushaf & AI", desc: "Ayat yang selesai dilantunkan berubah menjadi hijau lembut berlabel Tuntas dengan progres 4/4 Ayat hingga penanda Akhir Surah Al-Fatihah.", tip: "Tips: Warna hijau memudahkan Anda membedakan ayat yang sudah terbaca dari ayat berikutnya." },
    { file: "izin.jpg", title: "Izin Perangkat & OEM", cat: "sistem", catLabel: "Sistem", desc: "Seluruh izin penting Android (Mikrofon, Alarm tepat waktu, Bebas optimasi baterai, Jangan Ganggu, Layar penuh) terpantau hijau Aktif lengkap dengan panduan khusus Vivo / iQOO.", tip: "Tips: Ikuti 3 langkah Autostart iManager & kunci Recent Apps agar alarm Subuh selalu tepat waktu." },
  ];

  const track = document.getElementById("shotsTrack");
  const lightboxModal = document.getElementById("lightboxModal");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxTitle = document.getElementById("lightboxTitle");
  let currentShot = shots[0];

  function selectShot(shot) {
    currentShot = shot;
    document.getElementById("inspCat").textContent = shot.catLabel;
    document.getElementById("inspTitle").textContent = shot.title;
    document.getElementById("inspDesc").textContent = shot.desc;
    document.getElementById("inspTip").textContent = shot.tip;
    track.querySelectorAll(".film-card").forEach((c) => c.classList.toggle("selected", c.dataset.file === shot.file));
  }

  document.getElementById("inspZoomBtn").addEventListener("click", () => {
    lightboxImg.src = `assets/screens/${currentShot.file}`;
    lightboxImg.alt = currentShot.title;
    lightboxTitle.textContent = currentShot.title;
    lightboxModal.classList.add("open");
  });

  function renderFilmstrip(filter = "all") {
    const list = filter === "all" ? shots : shots.filter((s) => s.cat === filter);
    track.innerHTML = list.map((s) => `<button type="button" class="film-card" data-file="${s.file}"><img src="assets/screens/${s.file}" alt="${s.title}" loading="lazy" /><div class="film-caption">${s.title}</div></button>`).join("");
    track.scrollTo({ left: 0, behavior: "smooth" });
    if (list.length) selectShot(list[0]);
    track.querySelectorAll(".film-card").forEach((c) => {
      c.addEventListener("click", () => {
        if (movedDuringDrag) return;
        const found = shots.find((x) => x.file === c.dataset.file);
        if (found) selectShot(found);
      });
    });
  }

  let isDown = false, startX = 0, scrollLeftStart = 0, movedDuringDrag = false;
  track.addEventListener("mousedown", (e) => { isDown = true; movedDuringDrag = false; startX = e.pageX - track.offsetLeft; scrollLeftStart = track.scrollLeft; track.classList.add("dragging"); });
  window.addEventListener("mouseup", () => { isDown = false; track.classList.remove("dragging"); });
  track.addEventListener("mousemove", (e) => { if (!isDown) return; const walk = (e.pageX - track.offsetLeft) - startX; if (Math.abs(walk) > 6) movedDuringDrag = true; track.scrollLeft = scrollLeftStart - walk; });

  renderFilmstrip("all");
  document.querySelectorAll(".filter-btn").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active"); renderFilmstrip(btn.dataset.filter);
  }));
  document.getElementById("slidePrev").addEventListener("click", () => track.scrollBy({ left: -240, behavior: "smooth" }));
  document.getElementById("slideNext").addEventListener("click", () => track.scrollBy({ left: 240, behavior: "smooth" }));

  // ── OEM Calibration Matrix ───────────────────────────────────────────────
  const oemData = {
    vivo: [
      { t: "Konsumsi Daya Latar Tinggi", crumbs: ["Pengaturan", "Baterai", "Daya Latar Belakang", "Izinkan Tinggi"] },
      { t: "Autostart iManager", crumbs: ["iManager", "Manajemen Izin", "Mulai Otomatis", "Aktifkan"] },
      { t: "Kunci Aplikasi Aktif", crumbs: ["Recent Apps", "Geser Bawah", "Ikon Gembok"] },
    ],
    xiaomi: [
      { t: "Mulai Otomatis", crumbs: ["Setelan", "Aplikasi", "Alarm Tilawah", "Mulai Otomatis"] },
      { t: "Penghemat Baterai", crumbs: ["Info Aplikasi", "Penghemat Baterai", "Tanpa Pembatasan"] },
      { t: "Tampil di Layar Kunci", crumbs: ["Izin Lainnya", "Layar Kunci", "Pop-up Latar"] },
    ],
    samsung: [
      { t: "Baterai Tidak Dibatasi", crumbs: ["Pengaturan", "Aplikasi", "Baterai", "Tidak Dibatasi"] },
      { t: "Pengecualian Tidur", crumbs: ["Perawatan Perangkat", "Batas Penggunaan", "Tidak Pernah Tidur"] },
      { t: "Alarm Tepat Waktu", crumbs: ["Izin Khusus", "Alarm & Pengingat", "Izinkan"] },
    ],
    oppo: [
      { t: "Aktivitas Latar Belakang", crumbs: ["Manajemen Aplikasi", "Baterai", "Izinkan Latar"] },
      { t: "Peluncuran Otomatis", crumbs: ["Info Aplikasi", "Peluncuran Otomatis", "Aktifkan"] },
      { t: "Kunci Recent Apps", crumbs: ["Recent Apps", "Menu Titik Tiga", "Kunci"] },
    ],
  };
  const oemPanel = document.getElementById("oemPanel");
  function renderOem(brand) {
    oemPanel.innerHTML = (oemData[brand] || oemData.vivo)
      .map((item) => `<div class="oem-cell"><strong>${item.t}</strong><div class="oem-crumbs">${item.crumbs.map((c) => `<span class="crumb">${c}</span>`).join("<span>&rsaquo;</span>")}</div></div>`)
      .join("");
  }
  renderOem("vivo");
  document.querySelectorAll(".oem-tab").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".oem-tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active"); renderOem(btn.dataset.oem);
  }));

  // ── Modals (QR/LAN & Lightbox) ───────────────────────────────────────────
  const qrModal = document.getElementById("qrModal");
  const qrModalSub = document.getElementById("qrModalSub");
  const qrModalImg = document.getElementById("qrModalImg");
  const lanUrlList = document.getElementById("lanUrlList");

  function renderQrUrlList() {
    const entries = isLocalServer
      ? activeSiteUrls.map((u) => ({ label: u, value: u }))
      : [
          { label: GITHUB_PAGES_URL, value: GITHUB_PAGES_URL },
          { label: "Unduhan Langsung APK v1.0.39", value: GITHUB_APK_URL },
        ];
    lanUrlList.innerHTML = entries
      .map((item) => `<div class="lan-item"><span>${item.label}</span><button type="button" class="copy-chip" data-copy="${item.value}">Salin</button></div>`)
      .join("");
    lanUrlList.querySelectorAll("[data-copy]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(btn.dataset.copy); } catch {}
        showToast("Alamat disalin: " + btn.dataset.copy);
      })
    );
  }

  // Dual-mode startup probe: skipped on GitHub Pages so no 404 request happens.
  if (!IS_STATIC_HOST) {
    fetch("api/info.json", { cache: "no-store" })
      .then((resp) => (resp.ok ? resp.json() : null))
      .then((info) => {
        if (!info || !info.apk_exists) return;
        isLocalServer = true;
        document.querySelectorAll("[data-apk-link]").forEach((el) => {
          el.setAttribute("href", "downloads/AlarmTilawah-v1.0.39.apk");
        });
        const lanFirst = info.lan_urls && info.lan_urls.length ? info.lan_urls.slice(0, 1) : [];
        activeSiteUrls = [...lanFirst, GITHUB_PAGES_URL];
        if (qrModalImg) {
          qrModalImg.src = "assets/brand/qr-server.svg";
          qrModalImg.alt = `Kode QR menuju ${lanFirst[0] || GITHUB_PAGES_URL}`;
        }
        if (qrModalSub) {
          qrModalSub.innerHTML = `Pindai kode QR ini dengan kamera HP di jaringan Wi-Fi yang sama (<strong>${(lanFirst[0] || "").replace(/^https?:\/\//, "")}</strong>), atau gunakan tautan publik GitHub Pages di bawah.`;
        }
      })
      .catch(() => {});
  }

  document.getElementById("openQrModal").addEventListener("click", () => {
    renderQrUrlList();
    qrModal.classList.add("open");
  });

  document.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", () => document.getElementById(btn.dataset.close)?.classList.remove("open")));
  [qrModal, lightboxModal].forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) m.classList.remove("open"); }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { qrModal.classList.remove("open"); lightboxModal.classList.remove("open"); } });
})();
