/* ==========================================================
   A CHRISTMAS WONDERLAND — MAIN INTERACTION CONTROLLER
   Connects content.json, exact user messages, letter-only
   Star Ng Pasko music engine, video auto-pause/resume sync,
   exhibition gallery + lightbox, and the real-time 3D world.
   ========================================================== */

(function () {
  "use strict";

  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IS_MOBILE = window.matchMedia("(max-width: 720px)").matches;

  /* ----------------------------------------------------------
     DEFAULT CONTENT (Matches user's exact words & uploaded media)
     Overridden automatically by ./content.json or Supabase.
     ---------------------------------------------------------- */
  const DEFAULT_CONTENT = {
    opening: {
      line1: "It's Christmas time, and someone has a little surprise for you...",
      line2: "Santa made a special stop to deliver a few gifts and heartfelt messages!",
      title: "Merry Christmas, Sir Denmark! 🎄",
      footnote: "A little Christmas surprise, made especially for you with gratitude."
    },
    santa: {
      kicker: "A Special Christmas Delivery",
      heading: "Ho! Ho! Ho! Santa has something for you, Sir!",
      lead: "Santa brought something for you, Sir!"
    },
    gift: {
      heading: "A Christmas Gift Just for You, Sir!",
      hint: "Go ahead, Sir! Open the gift and see what's waiting inside!",
      revealedMessage:
        "Wishing you a Christmas filled with happy moments, good food, laughter, and some well-deserved rest. Thank you for everything, Sir!"
    },
    greeting: {
      heading: "Merry Christmas, Sir Denmark! 🎄",
      paragraphs: [
        "Since it's Christmas, Sir, I just wanted to send you a little greeting and let you know that you are appreciated.",
        "I hope you get to enjoy this holiday with the people who matter most to you. Take some time to relax, enjoy good food, and forget about all the busy days for a while.",
        "You deserve a peaceful and happy Christmas, Sir. I hope this season gives you plenty of reasons to smile!"
      ]
    },
    letter: {
      heading: "A Little Note of Appreciation",
      salutation: "Dear Sir Denmark,",
      paragraphs: [
        "Before the year ends, Sir, thank you for being part of our journey as students.",
        "We truly appreciate your patience, guidance, and all the effort you put into teaching us.",
        "Thank you for the lessons and memories — I hope you get to rest and enjoy the holidays, Sir!"
      ],
      closing: "With appreciation,",
      signatureName: "Your Student, Emelyn! ♡"
    },
    ornaments: {
      heading: "Little Messages on the Christmas Tree",
      messages: [
        "Thank you for sharing your knowledge with us, Sir!",
        "Wishing you a holiday full of good food and laughter, Sir!",
        "We appreciate all the effort you put into teaching.",
        "May you have more reasons to smile this Christmas, Sir!",
        "Don't forget to take a break and enjoy the holidays, Sir!",
        "Here's to more blessings and good memories in 2027!"
      ]
    },
    photos: {
      heading: "Memories We Made Along the Way",
      items: [
        {
          src: "./assets/aistudio/932418329_17993515863078714_8342195804734742293_n_4e1d638a.jpeg",
          alt: "Thank you sa pag salig sa amo sir to manage the SweetPlay Competition, it means a lot to us bcs a lot of students nga pwede mo guide sa mga actors og maghimo sa script but you trusted us nga kaya na namo,",
          caption: "A proud moment for all of us — Pasundayag 2026, 2nd Place!",
          note: "Thank you sa pag salig sa amo sir to manage the SweetPlay Competition, it means a lot to us bcs a lot of students nga pwede mo guide sa mga actors og maghimo sa script but you trusted us nga kaya na namo."
        },
        {
          src: "./assets/aistudio/934713902_17993515920078714_8501210210369608031_n_6c71215d.jpeg",
          alt: "It's our First Group selfie holding an award with Miss and Mister Pasundayag 2026",
          caption: "A trophy, big smiles, and a memory worth keeping.",
          note: "It's our First Group selfie holding an award with Miss and Mister Pasundayag 2026."
        },
        {
          src: "./assets/aistudio/930588989_17993515887078714_717593494506774271_n_8c581b10.jpeg",
          alt: "Smiling group selfie holding certificates together after the event",
          caption: "All the smiles and little moments that made the experience special."
        },
        {
          src: "./assets/aistudio/933913172_17993515848078714_1403003481265839412_n_ffb08d51.jpeg",
          alt: "Group celebration under bright purple stage lights",
          caption: "One unforgettable experience. Thank you for being part of it, Sir!"
        }
      ]
    },
    videos: {
      heading: "Could you please watch the vid, sir?",
      items: [
        {
          src: "./assets/aistudio/Send_this_to_an_important_teacher_that_needs_to_see_this__xx_21a00209.mp4",
          poster: "./assets/aistudio/teacher-video-poster.jpg",
          title: "",
          caption: "A short video to remind you that your efforts and dedication are appreciated, Sir.",
          orientation: "portrait"
        }
      ]
    },
    wishes: {
      heading: "My Christmas Wish for You, Sir",
      paragraphs: [
        "I hope you get to spend Christmas doing the things you enjoy, surrounded by people who make you happy.",
        "May you have enough time to rest, enjoy your favorite food, and make new memories with your loved ones.",
        "And most importantly, Sir, I hope you always remember that your efforts as a teacher are appreciated. Thank you!"
      ],
      finale: "Have a wonderful Christmas, Sir! 🎄"
    },
    transition: {
      line1: "But wait, Christmas isn't the only thing we're celebrating...",
      heading: "I just wanted to greet you an early Happy New Year, Sir!"
    },
    fireworks: {
      title: "HAPPY NEW YEAR 2027!",
      subtitle: "Here's to another year of new beginnings"
    },
    newyear: {
      heading: "Wishing You a Wonderful 2027, Sir!",
      paragraphs: [
        "I hope this new year brings you good health, happiness, and success in everything you do, Sir.",
        "May you have more opportunities to grow, more moments to be proud of, and more time to enjoy life outside work.",
        "I also hope that all your plans and goals for this year turn out well. You deserve a year filled with good things, Sir!",
        "Cheers to a fresh start and another year of possibilities. Happy New Year, Sir!"
      ]
    },
    closing: {
      paragraphs: [
        "As this year comes to an end, Sir, thank you for being part of our experiences and memories.",
        "We may move on to new lessons, but the things we learn from you po, bisan among first impression nimo, Sir kay isog haha pero dili diay haha and those are something we can carry with us."
      ],
      highlight: "Merry Christmas and an Early Happy New Year, Sir Denmark! 🎄✨",
      signatureLead: "Once again, thank you for everything, Sir!",
      signatureName: "Your Student, Emelyn! ♡"
    },
    music: {
      title: "Star Ng Pasko",
      artist: "Amber Davis",
      src: "./assets/audio/star-ng-pasko.mp3"
    }
  };

  /* ----------------------------------------------------------
     STATE
     ---------------------------------------------------------- */
  let appContent = structuredClone(DEFAULT_CONTENT);
  let sfxEnabled = true;
  let fireworksMuted = false;
  let discoveredOrnaments = new Set();
  let currentLightboxIdx = 0;

  // STRICT MUSIC RULE: Star Ng Pasko ONLY starts when a letter is opened,
  // then continues seamlessly across the entire site (pauses only during video playback).
  let bgmStartedByLetter = false;
  let bgmWasPlayingBeforeVideo = false;
  let activePlayingVideos = new Set();
  let targetVolume = 0.8;
  let fadeRaf = null;
  let lastPhotosKey = "";
  let lastVideosKey = "";
  let lastMusicSrc = "";
  let musicRetryPending = false;

  function resolveMediaUrl(rawPath) {
    if (!rawPath) return "";
    return rawPath.trim();
  }

  function getAlternateAssetUrl(rawPath) {
    if (!rawPath) return "";
    const clean = rawPath.trim();
    if (clean.startsWith("./assets/")) return `./public/${clean.slice(2)}`;
    if (clean.startsWith("assets/")) return `./public/${clean}`;
    if (clean.startsWith("./public/assets/")) return `./${clean.slice(9)}`;
    if (clean.startsWith("public/assets/")) return `./${clean.slice(7)}`;
    return "";
  }

  const $ = (id) => document.getElementById(id);
  const siteHeader = $("site-header");
  const bgmAudio = $("bgm-audio");
  const bgmSource = $("bgm-source");
  const musicPlayer = $("music-player");
  const musicPlayBtn = $("music-play-btn");
  const musicVolume = $("music-volume");
  const musicStatus = $("music-status");
  const musicTrackTitle = $("music-track-title");
  const musicCollapseBtn = $("music-collapse-btn");
  const sfxToggleBtn = $("sfx-toggle");

  /* ----------------------------------------------------------
     WEB AUDIO CHIMES & DISTANT FIREWORK POPS
     ---------------------------------------------------------- */
  let audioCtx = null;

  function ensureAudioCtx() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playChime(notes = [587.33, 880, 1174.66], duration = 0.55) {
    if (!sfxEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.0001, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.048, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + duration + 0.05);
    });
  }

  function playFireworkPop() {
    if (!sfxEnabled || fireworksMuted) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(880, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.26);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  /* ----------------------------------------------------------
     BACKGROUND MUSIC ENGINE ("STAR NG PASKO" — LETTER-ONLY START)
     ---------------------------------------------------------- */
  function updateMusicUI(statusText) {
    const isPlaying = !bgmAudio.paused && !bgmAudio.ended;
    musicPlayer.classList.toggle("is-playing", isPlaying);
    musicPlayBtn.setAttribute("aria-pressed", String(isPlaying));
    musicPlayBtn.setAttribute(
      "aria-label",
      isPlaying ? `Pause ${appContent.music.title}` : `Play ${appContent.music.title}`
    );
    if (statusText) {
      musicStatus.textContent = statusText;
    } else if (activePlayingVideos.size > 0) {
      musicStatus.textContent = "Paused for video · Resumes after";
    } else if (isPlaying) {
      musicStatus.textContent = `${appContent.music.artist} · Playing`;
    } else if (bgmStartedByLetter) {
      musicStatus.textContent = `${appContent.music.artist} · Paused`;
    } else {
      musicStatus.textContent = `${appContent.music.artist} · Tap play or open letter`;
    }
  }

  function cancelVolumeFade() {
    if (fadeRaf !== null) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
  }

  function fadeVolumeTo(dest, ms = 420, onDone) {
    cancelVolumeFade();
    const clampedDest = Math.max(0, Math.min(1, dest));
    const start = Number.isFinite(bgmAudio.volume) ? bgmAudio.volume : clampedDest;
    const startedAt = performance.now();
    const step = (now) => {
      const ratio = Math.min(1, (now - startedAt) / Math.max(1, ms));
      try {
        bgmAudio.volume = Math.max(0, Math.min(1, start + (clampedDest - start) * ratio));
      } catch {
        // iOS Safari keeps volume read-only; finish immediately
        fadeRaf = null;
        if (onDone) onDone();
        return;
      }
      if (ratio >= 1) {
        fadeRaf = null;
        if (onDone) onDone();
      } else {
        fadeRaf = requestAnimationFrame(step);
      }
    };
    fadeRaf = requestAnimationFrame(step);
  }

  let musicTriedFallback = false;

  function syncMusicSource(src) {
    const resolved = resolveMediaUrl(src);
    if (!resolved) return;
    if (lastMusicSrc === resolved) return;

    const currentAttr = bgmAudio.getAttribute("src");
    if (currentAttr === resolved) {
      lastMusicSrc = resolved;
      return;
    }

    lastMusicSrc = resolved;
    musicTriedFallback = false;
    bgmAudio.src = resolved;
    if (bgmSource) bgmSource.setAttribute("src", resolved);
    bgmAudio.load();
  }

  function startMusicFromLetter(fromDirectPlayBtn = false) {
    musicPlayer.classList.remove("is-hidden");
    const desiredSrc = appContent.music && appContent.music.src
      ? appContent.music.src
      : "./assets/audio/star-ng-pasko.mp3";
    syncMusicSource(desiredSrc);

    if (bgmAudio.error) {
      bgmAudio.load();
    }

    bgmStartedByLetter = true;
    if (activePlayingVideos.size > 0 && !fromDirectPlayBtn) {
      updateMusicUI("Paused for video · Resumes after");
      return;
    }

    cancelVolumeFade();
    try {
      bgmAudio.muted = false;
      bgmAudio.volume = targetVolume;
    } catch {
      // Ignore read-only volume on iOS Safari
    }

    const playPromise = bgmAudio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          musicRetryPending = false;
          updateMusicUI(`${appContent.music.artist} · Playing`);
        })
        .catch(() => {
          musicRetryPending = true;
          updateMusicUI("Tap play to start music");
        });
    } else {
      musicRetryPending = false;
      updateMusicUI(`${appContent.music.artist} · Playing`);
    }
  }

  function pauseBgmSoftly(statusText) {
    cancelVolumeFade();
    if (bgmAudio.paused) {
      updateMusicUI(statusText);
      return;
    }
    fadeVolumeTo(0.05, 220, () => {
      bgmAudio.pause();
      try {
        bgmAudio.volume = targetVolume;
      } catch {}
      updateMusicUI(statusText);
    });
  }

  musicPlayBtn.addEventListener("click", () => {
    if (bgmAudio.paused) {
      bgmWasPlayingBeforeVideo = false;
      activePlayingVideos.forEach((v) => v.pause());
      activePlayingVideos.clear();
      if (bgmAudio.error) {
        syncMusicSource(appContent.music.src || "./assets/audio/star-ng-pasko.mp3");
        bgmAudio.load();
      }
      startMusicFromLetter(true);
    } else {
      bgmWasPlayingBeforeVideo = false;
      pauseBgmSoftly(`${appContent.music.artist} · Paused`);
    }
  });

  musicVolume.addEventListener("input", (e) => {
    targetVolume = parseFloat(e.target.value);
    if (!bgmAudio.paused) {
      try { bgmAudio.volume = targetVolume; } catch {}
    }
  });

  musicCollapseBtn.addEventListener("click", () => {
    const collapsed = musicPlayer.classList.toggle("is-collapsed");
    musicCollapseBtn.setAttribute("aria-expanded", String(!collapsed));
    musicCollapseBtn.innerHTML = collapsed ? '<span aria-hidden="true">♪</span>' : '<span aria-hidden="true">×</span>';
  });

  bgmAudio.addEventListener("play", () => updateMusicUI());
  bgmAudio.addEventListener("playing", () => {
    musicRetryPending = false;
    updateMusicUI(`${appContent.music.artist} · Playing`);
  });
  bgmAudio.addEventListener("pause", () => updateMusicUI());
  bgmAudio.addEventListener("error", () => {
    if (!musicTriedFallback) {
      const alt = getAlternateAssetUrl(lastMusicSrc || bgmAudio.getAttribute("src") || "./assets/audio/star-ng-pasko.mp3");
      if (alt) {
        musicTriedFallback = true;
        lastMusicSrc = alt;
        bgmAudio.src = alt;
        bgmAudio.load();
        if (bgmStartedByLetter && activePlayingVideos.size === 0) {
          bgmAudio.play().catch(() => updateMusicUI("Tap play to start music"));
        }
        return;
      }
    }
    updateMusicUI("Tap play to retry music");
  });

  // If a mobile in-app browser blocked the first play attempt, retry cleanly on the next tap
  document.addEventListener(
    "pointerup",
    (e) => {
      if (!musicRetryPending || !bgmStartedByLetter || activePlayingVideos.size > 0) return;
      if (e.target && e.target.closest && e.target.closest("video, #music-play-btn")) return;
      if (bgmAudio.paused) {
        startMusicFromLetter();
      }
    },
    { passive: true }
  );

  /* ----------------------------------------------------------
     SFX TOGGLE
     ---------------------------------------------------------- */
  function syncSfxButtons() {
    sfxToggleBtn.textContent = sfxEnabled ? "Sound Effects On" : "Sound Effects Off";
    sfxToggleBtn.setAttribute("aria-pressed", String(!sfxEnabled));
    const fwMuteBtn = $("fireworks-mute-btn");
    if (fwMuteBtn) {
      const muted = !sfxEnabled || fireworksMuted;
      fwMuteBtn.textContent = muted ? "Unmute Fireworks" : "Mute Fireworks";
      fwMuteBtn.setAttribute("aria-pressed", String(muted));
    }
  }

  sfxToggleBtn.addEventListener("click", () => {
    sfxEnabled = !sfxEnabled;
    if (sfxEnabled) playChime([659.25, 880], 0.35);
    syncSfxButtons();
  });

  /* ----------------------------------------------------------
     LOAD EXTERNAL CONTENT (content.json + optional Supabase)
     ---------------------------------------------------------- */
  function mergeDeep(target, source) {
    if (!source || typeof source !== "object") return target;
    const out = Array.isArray(target) ? target.slice() : { ...target };
    for (const key of Object.keys(source)) {
      const val = source[key];
      if (val !== undefined && val !== null && val !== "") {
        if (Array.isArray(val)) {
          out[key] = val;
        } else if (typeof val === "object" && typeof target[key] === "object" && !Array.isArray(target[key])) {
          out[key] = mergeDeep(target[key], val);
        } else {
          out[key] = val;
        }
      }
    }
    return out;
  }

  async function loadSavedContent() {
    try {
      const res = await fetch("./content.json", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        appContent = mergeDeep(appContent, json);
      }
    } catch {
      // Quiet fallback to DEFAULT_CONTENT
    }

    try {
      const cfgRes = await fetch("./config.json", { cache: "no-store" });
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        if (cfg && cfg.supabaseUrl && cfg.supabaseAnonKey) {
          const table = cfg.contentTable || "wonderland_content";
          const apiRes = await fetch(
            `${cfg.supabaseUrl.replace(/\/$/, "")}/rest/v1/${table}?id=eq.published&select=payload`,
            {
              headers: {
                apikey: cfg.supabaseAnonKey,
                Authorization: `Bearer ${cfg.supabaseAnonKey}`
              }
            }
          );
          if (apiRes.ok) {
            const rows = await apiRes.json();
            if (Array.isArray(rows) && rows[0] && rows[0].payload) {
              appContent = mergeDeep(appContent, rows[0].payload);
            }
          }
        }
      }
    } catch {
      // Ignore if Supabase not configured
    }
  }

  function setTextBySelector(sel, text) {
    const el = document.querySelector(`[data-content="${sel}"]`);
    if (el && typeof text === "string") el.textContent = text;
  }

  function renderParagraphs(containerId, paragraphs) {
    const el = $(containerId);
    if (!el || !Array.isArray(paragraphs)) return;
    el.innerHTML = "";
    paragraphs.forEach((p) => {
      const node = document.createElement("p");
      node.textContent = p;
      el.appendChild(node);
    });
  }

  function applyContentToDOM() {
    setTextBySelector("opening.line1", appContent.opening.line1);
    setTextBySelector("opening.line2", appContent.opening.line2);
    setTextBySelector("opening.title", appContent.opening.title);
    setTextBySelector("opening.footnote", appContent.opening.footnote);

    setTextBySelector("santa.kicker", appContent.santa.kicker);
    setTextBySelector("santa.heading", appContent.santa.heading);
    setTextBySelector("santa.lead", appContent.santa.lead);

    setTextBySelector("gift.heading", appContent.gift.heading);
    setTextBySelector("gift.hint", appContent.gift.hint);
    setTextBySelector("gift.revealedMessage", appContent.gift.revealedMessage);

    setTextBySelector("greeting.heading", appContent.greeting.heading);
    renderParagraphs("greeting-body", appContent.greeting.paragraphs);

    setTextBySelector("letter.heading", appContent.letter.heading);
    const salEl = document.querySelector(".letter-salutation");
    if (salEl) salEl.textContent = appContent.letter.salutation;
    renderParagraphs("letter-body", appContent.letter.paragraphs);
    const letterCloseEl = document.querySelector(".letter-closing");
    if (letterCloseEl) {
      letterCloseEl.innerHTML = "";
      letterCloseEl.appendChild(document.createTextNode(appContent.letter.closing));
      letterCloseEl.appendChild(document.createElement("br"));
      const span = document.createElement("span");
      span.textContent = appContent.letter.signatureName;
      letterCloseEl.appendChild(span);
    }

    setTextBySelector("ornaments.heading", appContent.ornaments.heading);
    setTextBySelector("photos.heading", appContent.photos.heading);
    setTextBySelector("videos.heading", appContent.videos.heading);

    setTextBySelector("wishes.heading", appContent.wishes.heading);
    const wishesBody = $("wishes-body");
    if (wishesBody) {
      wishesBody.innerHTML = "";
      appContent.wishes.paragraphs.forEach((txt) => {
        const p = document.createElement("p");
        p.textContent = txt;
        wishesBody.appendChild(p);
      });
      const fin = document.createElement("p");
      fin.className = "wishes-finale is-in";
      fin.textContent = appContent.wishes.finale;
      wishesBody.appendChild(fin);
      observeWishParagraphs();
    }

    setTextBySelector("transition.line1", appContent.transition.line1);
    setTextBySelector("transition.heading", appContent.transition.heading);
    setTextBySelector("fireworks.title", appContent.fireworks.title);
    setTextBySelector("fireworks.subtitle", appContent.fireworks.subtitle);

    setTextBySelector("newyear.heading", appContent.newyear.heading);
    renderParagraphs("newyear-body", appContent.newyear.paragraphs);

    const closingBody = $("closing-body");
    if (closingBody) {
      closingBody.innerHTML = "";
      appContent.closing.paragraphs.forEach((txt) => {
        const p = document.createElement("p");
        p.textContent = txt;
        closingBody.appendChild(p);
      });
      const hl = document.createElement("p");
      hl.className = "closing-highlight";
      hl.textContent = appContent.closing.highlight;
      closingBody.appendChild(hl);
    }
    const closingSig = $("closing-signature");
    if (closingSig) {
      closingSig.innerHTML = "";
      closingSig.appendChild(document.createTextNode(appContent.closing.signatureLead));
      closingSig.appendChild(document.createElement("br"));
      const sp = document.createElement("span");
      sp.textContent = appContent.closing.signatureName;
      closingSig.appendChild(sp);
    }

    musicTrackTitle.textContent = appContent.music.title;
    syncMusicSource(appContent.music.src || "./assets/audio/star-ng-pasko.mp3");
    updateMusicUI();

    renderOrnaments();
    renderPhotoGallery();
    renderVideoGallery();
  }

  /* ----------------------------------------------------------
     OPENING SCENE & 3 GIFT LETTERS
     (Music stays silent on Enter — only starts when a letter opens!)
     ---------------------------------------------------------- */
  const OPENING_GIFT_LETTERS = [
    {
      kicker: "Santa's Gift 1 of 3 · Joy",
      title: "A Wish of Warmth & Joy",
      paragraphs: [
        "Merry Christmas, Sir Denmark! May your home be filled with laughter, comfort, and peaceful moments with the people you love."
      ],
      sign: "With gratitude, Your Student, Emelyn! ♡"
    },
    {
      kicker: "Santa's Gift 2 of 3 · Gratitude",
      title: "Thank You for Guiding Us",
      paragraphs: [
        "Thank you for your patience, care, and for cheering us on. You truly make every class brighter and more meaningful, Sir!"
      ],
      sign: "With gratitude, Your Student, Emelyn! ♡"
    },
    {
      kicker: "Santa's Gift 3 of 3 · New Year 2027",
      title: "A Bright Year Ahead",
      paragraphs: [
        "Cheers to 2027 — wishing you good health, happy surprises, and success in all your plans this new year!"
      ],
      sign: "Cheers to 2027, Your Student, Emelyn! ♡"
    }
  ];

  const openedOpeningGifts = new Set();
  let currentOpeningGiftIdx = 0;

  function unlockWonderland() {
    document.body.classList.remove("locked-opening");
    siteHeader.classList.add("is-visible");
  }

  function updateOpeningGiftHint() {
    const hint = $("op-gifts-hint");
    if (!hint) return;
    const count = openedOpeningGifts.size;
    hint.textContent =
      count >= 3
        ? "All 3 gift letters opened! Enter the Wonderland for more surprises."
        : `Could you please tap each gift Santa brought to you po and to pop the lid & read its letter · ${count} of 3 opened`;
  }

  function openOpeningGiftModal(index) {
    const modal = $("gift-letter-modal");
    const letter = OPENING_GIFT_LETTERS[index];
    if (!modal || !letter) return;

    // Music ONLY begins when a letter is opened — trigger synchronously first for mobile user gesture
    startMusicFromLetter();
    currentOpeningGiftIdx = index;
    openedOpeningGifts.add(index);

    const btn = document.querySelector(`.op-gift[data-gift-index="${index}"]`);
    if (btn) btn.classList.add("is-opened");
    updateOpeningGiftHint();

    $("gl-kicker").textContent = letter.kicker;
    $("gl-modal-title").textContent = letter.title;
    $("gl-sign").textContent = letter.sign;
    const body = $("gl-body");
    body.innerHTML = "";
    letter.paragraphs.forEach((txt) => {
      const p = document.createElement("p");
      p.textContent = txt;
      body.appendChild(p);
    });

    const nextBtn = $("gl-next-btn");
    nextBtn.textContent = index < OPENING_GIFT_LETTERS.length - 1 ? "Open Next Gift" : "Enter Wonderland";

    const card = $("gift-letter-card");
    if (card) {
      card.style.animation = "none";
      void card.offsetWidth;
      card.style.animation = "";
    }
    modal.hidden = false;
    $("gl-close-btn").focus();
  }

  function closeOpeningGiftModal() {
    const modal = $("gift-letter-modal");
    if (modal) modal.hidden = true;
  }

  document.querySelectorAll(".op-gift").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.getAttribute("data-gift-index") || "0", 10);
      openOpeningGiftModal(idx);
    });
  });

  $("gl-close-btn").addEventListener("click", closeOpeningGiftModal);
  document.querySelectorAll("[data-close-gift-letter]").forEach((el) => {
    el.addEventListener("click", closeOpeningGiftModal);
  });
  $("gl-next-btn").addEventListener("click", () => {
    if (currentOpeningGiftIdx < OPENING_GIFT_LETTERS.length - 1) {
      openOpeningGiftModal(currentOpeningGiftIdx + 1);
    } else {
      closeOpeningGiftModal();
      unlockWonderland();
      $("santa-scene").scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth" });
    }
  });

  $("enter-wonderland-btn").addEventListener("click", () => {
    ensureAudioCtx();
    playChime([523.25, 659.25, 783.99, 1046.5], 0.65);
    unlockWonderland();
    if (window.Wonderland3D && window.Wonderland3D.triggerSantaFlyby) {
      window.Wonderland3D.triggerSantaFlyby();
    }
    $("santa-scene").scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth" });
  });

  $("drop-gifts-btn").addEventListener("click", () => {
    ensureAudioCtx();
    playChime([659.25, 880, 1174.66], 0.55);
    if (window.Wonderland3D && window.Wonderland3D.triggerSantaFlyby) {
      window.Wonderland3D.triggerSantaFlyby();
    }
    const row = $("opening-gifts-row");
    if (row) {
      row.animate(
        [
          { transform: "translateY(0)" },
          { transform: "translateY(-6px)" },
          { transform: "translateY(0)" }
        ],
        { duration: 480, easing: "ease-out" }
      );
    }
  });

  /* ----------------------------------------------------------
     SANTA SCENE: DRAMATIC 3D FLY-BY + NO-SCROLL POPUP GIFT BOX
     ---------------------------------------------------------- */
  const santaPopupModal = $("santa-popup-modal");
  const spGiftBtn = $("sp-gift-btn");
  const spActionBtn = $("sp-action-btn");
  const spContinueBtn = $("sp-continue-btn");
  const spMsgBox = $("sp-message-box");
  const spPrompt = $("sp-prompt");
  const spConfetti = $("sp-confetti");

  function burstPopupConfetti(containerEl, palette) {
    if (REDUCED_MOTION || !containerEl) return;
    containerEl.innerHTML = "";
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.35;
      const dist = 70 + Math.random() * 130;
      piece.style.background = palette[i % palette.length];
      piece.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      piece.style.setProperty("--dy", `${Math.sin(angle) * dist - 60}px`);
      piece.style.setProperty("--rot", `${(Math.random() - 0.5) * 520}deg`);
      containerEl.appendChild(piece);
    }
  }

  function openSantaPopupGift() {
    if (!santaPopupModal || spGiftBtn.classList.contains("is-open")) return;
    spGiftBtn.classList.add("is-open");
    spMsgBox.hidden = false;
    spPrompt.textContent = "A Christmas surprise just for you!";
    spActionBtn.hidden = true;
    spContinueBtn.hidden = false;
    // Keep the user's exact "Hello, Sir Dee! ..." message written inside #sp-message-quote!
    const spSign = $("sp-message-sign");
    if (spSign && appContent.closing && appContent.closing.signatureName) {
      spSign.textContent = `— With gratitude, ${appContent.closing.signatureName}`;
    }
    playChime([523.25, 659.25, 783.99, 1046.5], 0.72);
    burstPopupConfetti(spConfetti, ["#ffd166", "#ff3b64", "#2ee59d", "#4cc9f0", "#ffffff"]);
  }

  function resetSantaPopupModal() {
    spGiftBtn.classList.remove("is-open");
    spMsgBox.hidden = true;
    spPrompt.textContent = "Tap the gift box right here to pop it open!";
    spActionBtn.hidden = false;
    spContinueBtn.hidden = true;
    if (spConfetti) spConfetti.innerHTML = "";
  }

  function closeSantaPopupModal() {
    if (santaPopupModal) santaPopupModal.hidden = true;
  }

  $("see-gift-btn").addEventListener("click", () => {
    ensureAudioCtx();
    playChime([587.33, 783.99, 1046.5], 0.55);
    if (window.Wonderland3D && window.Wonderland3D.triggerSantaFlyby) {
      window.Wonderland3D.triggerSantaFlyby();
    }
    setTimeout(() => {
      resetSantaPopupModal();
      santaPopupModal.hidden = false;
      spGiftBtn.focus();
    }, REDUCED_MOTION ? 40 : 420);
  });

  spGiftBtn.addEventListener("click", openSantaPopupGift);
  spActionBtn.addEventListener("click", openSantaPopupGift);
  spContinueBtn.addEventListener("click", () => {
    closeSantaPopupModal();
    $("gift-scene").scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth" });
  });
  $("sp-close-btn").addEventListener("click", closeSantaPopupModal);
  document.querySelectorAll("[data-close-santa-popup]").forEach((el) => {
    el.addEventListener("click", closeSantaPopupModal);
  });

  /* ----------------------------------------------------------
     INTERACTIVE 3D BURGUNDY VELVET GIFT BOX (NO-SCROLL POPUP!)
     ---------------------------------------------------------- */
  let heroGiftOpen = false;
  const openGiftCta = $("open-gift-cta");
  const bigGiftBoxBtn = $("big-gift-box-btn");
  const bigGiftPopupModal = $("big-gift-popup-modal");
  const bgCloseBtn = $("bg-close-btn");
  const bgContinueBtn = $("bg-continue-btn");
  const bgConfetti = $("bg-confetti");
  const bgMsgQuote = $("bg-message-quote");
  const bgMsgSign = $("bg-message-sign");

  function setHeroGiftOpen(nextOpen) {
    heroGiftOpen = nextOpen;
    if (bigGiftBoxBtn) bigGiftBoxBtn.classList.toggle("is-open", heroGiftOpen);
    if (window.Wonderland3D && window.Wonderland3D.setGiftOpen) {
      window.Wonderland3D.setGiftOpen(heroGiftOpen);
    }
    if (openGiftCta) {
      openGiftCta.textContent = heroGiftOpen ? "Close the Gift Box" : "Open Your Christmas Message";
    }
    if (heroGiftOpen) {
      if (bgMsgQuote && appContent.gift && appContent.gift.revealedMessage) {
        bgMsgQuote.textContent = appContent.gift.revealedMessage;
      }
      if (bgMsgSign && appContent.closing && appContent.closing.signatureName) {
        bgMsgSign.textContent = `— With gratitude, ${appContent.closing.signatureName}`;
      }
      if (bigGiftPopupModal) {
        bigGiftPopupModal.hidden = false;
        const card = $("big-gift-popup-card");
        if (card) {
          card.style.animation = "none";
          void card.offsetWidth;
          card.style.animation = "";
        }
        burstPopupConfetti(bgConfetti, ["#ffd166", "#ff3b64", "#2ee59d", "#4cc9f0", "#ffffff"]);
        if (bgCloseBtn) bgCloseBtn.focus();
      }
      playChime([523.25, 659.25, 783.99, 1046.5], 0.72);
    } else if (bigGiftPopupModal) {
      bigGiftPopupModal.hidden = true;
      if (bgConfetti) bgConfetti.innerHTML = "";
    }
  }

  if (openGiftCta) {
    openGiftCta.addEventListener("click", () => setHeroGiftOpen(true));
  }
  if (bigGiftBoxBtn) {
    bigGiftBoxBtn.addEventListener("click", () => setHeroGiftOpen(true));
  }
  if (bgCloseBtn) {
    bgCloseBtn.addEventListener("click", () => setHeroGiftOpen(false));
  }
  document.querySelectorAll("[data-close-big-gift-popup]").forEach((el) => {
    el.addEventListener("click", () => setHeroGiftOpen(false));
  });
  if (bgContinueBtn) {
    bgContinueBtn.addEventListener("click", () => {
      setHeroGiftOpen(false);
      $("greeting-scene").scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth" });
    });
  }

  /* ----------------------------------------------------------
     WAX-SEALED APPRECIATION LETTER (Starts Star Ng Pasko!)
     ---------------------------------------------------------- */
  const envelope3d = $("envelope-3d");
  const openLetterBtn = $("open-letter-btn");
  const toggleLetterCta = $("toggle-letter-cta");

  function setLetterOpen(open) {
    if (open) {
      startMusicFromLetter();
    }
    envelope3d.classList.toggle("is-open", open);
    openLetterBtn.setAttribute("aria-expanded", String(open));
    toggleLetterCta.textContent = open ? "Close the Letter" : "Open the Letter";
  }

  openLetterBtn.addEventListener("click", () => setLetterOpen(true));
  toggleLetterCta.addEventListener("click", () => {
    setLetterOpen(!envelope3d.classList.contains("is-open"));
  });

  /* ----------------------------------------------------------
     3D CHRISTMAS TREE ORNAMENTS + FLOATING GLASS MODAL
     ---------------------------------------------------------- */
  const ORNAMENT_SPOTS = [
    { color: "#ffd166", dark: "#b87a00", glow: "rgba(255,209,102,0.65)" },
    { color: "#ff3b64", dark: "#9e0b2e", glow: "rgba(255,59,100,0.65)" },
    { color: "#4cc9f0", dark: "#0a6b94", glow: "rgba(76,201,240,0.65)" },
    { color: "#ff75a0", dark: "#a82452", glow: "rgba(255,117,160,0.65)" },
    { color: "#2ee59d", dark: "#087f52", glow: "rgba(46,229,157,0.65)" },
    { color: "#a78bfa", dark: "#4c28a8", glow: "rgba(167,139,250,0.65)" }
  ];

  const ornamentPopupModal = $("ornament-popup-modal");
  const ornamentPopupCard = $("ornament-popup-card");
  const opConfetti = $("op-confetti");
  let currentOrnamentIdx = 0;

  function closeOrnamentPopup() {
    if (ornamentPopupModal) ornamentPopupModal.hidden = true;
  }

  function openOrnamentPopup(index) {
    const messages = appContent.ornaments.messages || [];
    if (!messages.length) return;
    const count = Math.min(ORNAMENT_SPOTS.length, messages.length);
    currentOrnamentIdx = ((index % count) + count) % count;

    const spot = ORNAMENT_SPOTS[currentOrnamentIdx];
    const msg = messages[currentOrnamentIdx];
    discoveredOrnaments.add(currentOrnamentIdx);

    if (window.Wonderland3D && window.Wonderland3D.setOrnamentDiscovered) {
      window.Wonderland3D.setOrnamentDiscovered(currentOrnamentIdx);
    }

    const layer = $("ornaments-layer");
    if (layer) {
      layer.querySelectorAll(".ornament-btn").forEach((n, idx) => {
        n.classList.toggle("is-active", idx === currentOrnamentIdx);
        if (idx === currentOrnamentIdx) n.classList.add("is-discovered");
      });
    }

    const labelText = `Ornament Note ${currentOrnamentIdx + 1} of ${count}`;
    const progressText =
      discoveredOrnaments.size === count
        ? `All ${count} notes discovered`
        : `${discoveredOrnaments.size} of ${count} notes discovered`;

    $("ornament-reveal-label").textContent = labelText;
    $("ornament-reveal-text").textContent = `“${msg}”`;
    $("ornament-progress").textContent = progressText;

    if (ornamentPopupModal && ornamentPopupCard) {
      ornamentPopupCard.style.setProperty("--popup-orb-color", spot.color);
      ornamentPopupCard.style.setProperty("--popup-orb-dark", spot.dark);
      ornamentPopupCard.style.setProperty("--popup-orb-glow", spot.glow);
      $("op-kicker").textContent = labelText;
      $("op-message").textContent = `“${msg}”`;
      $("op-progress").textContent = progressText;

      ornamentPopupCard.style.animation = "none";
      void ornamentPopupCard.offsetWidth;
      ornamentPopupCard.style.animation = "";

      ornamentPopupModal.hidden = false;
      $("op-close-btn").focus();
      burstPopupConfetti(opConfetti, [spot.color, "#f0cc7a", "#ffffff", "#d8bd91"]);
    }

    playChime([783.99 + currentOrnamentIdx * 70, 1174.66], 0.45);
  }

  function renderOrnaments() {
    const layer = $("ornaments-layer");
    if (!layer) return;
    layer.innerHTML = "";
    const messages = appContent.ornaments.messages || [];

    ORNAMENT_SPOTS.forEach((spot, i) => {
      if (!messages[i]) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ornament-btn";
      if (discoveredOrnaments.has(i)) btn.classList.add("is-discovered");
      btn.style.setProperty("--orb-color", spot.color);
      btn.style.setProperty("--orb-dark", spot.dark);
      btn.style.setProperty("--orb-glow", spot.glow);
      btn.setAttribute("aria-label", `Open ornament message ${i + 1}`);
      btn.addEventListener("click", () => openOrnamentPopup(i));
      layer.appendChild(btn);
    });
  }

  $("op-close-btn").addEventListener("click", closeOrnamentPopup);
  $("op-back-btn").addEventListener("click", closeOrnamentPopup);
  $("op-prev-btn").addEventListener("click", () => openOrnamentPopup(currentOrnamentIdx - 1));
  $("op-next-btn").addEventListener("click", () => openOrnamentPopup(currentOrnamentIdx + 1));
  document.querySelectorAll("[data-close-ornament-popup]").forEach((el) => {
    el.addEventListener("click", closeOrnamentPopup);
  });

  /* ----------------------------------------------------------
     EXHIBITION PHOTO GALLERY + LIGHTBOX
     ---------------------------------------------------------- */
  const lightboxModal = $("lightbox-modal");
  const lightboxImg = $("lightbox-img");
  const lightboxCaption = $("lightbox-caption");

  function preloadLightboxNeighbors(index) {
    const items = appContent.photos.items || [];
    if (items.length < 2) return;
    [-1, 1].forEach((offset) => {
      const target = items[(index + offset + items.length) % items.length];
      if (target && target.src) {
        const pre = new Image();
        pre.src = resolveMediaUrl(target.src);
      }
    });
  }

  function openLightbox(index) {
    const items = appContent.photos.items || [];
    if (!items.length) return;
    currentLightboxIdx = (index + items.length) % items.length;
    const item = items[currentLightboxIdx];
    const resolved = resolveMediaUrl(item.src);
    lightboxImg.classList.remove("is-swapping");
    lightboxImg.onerror = () => {
      if (lightboxImg.dataset.triedAlt === resolved) {
        lightboxImg.classList.remove("is-swapping");
        return;
      }
      const alt = getAlternateAssetUrl(item.src);
      if (alt) {
        lightboxImg.dataset.triedAlt = resolved;
        lightboxImg.src = alt;
      }
      lightboxImg.classList.remove("is-swapping");
    };
    lightboxImg.onload = () => lightboxImg.classList.remove("is-swapping");
    lightboxImg.src = resolved;
    lightboxImg.alt = item.alt || item.caption || "Memory photograph";
    lightboxCaption.textContent = item.note ? `${item.caption || ""} — ${item.note}` : item.caption || "";
    lightboxModal.hidden = false;
    document.body.style.overflow = "hidden";
    preloadLightboxNeighbors(currentLightboxIdx);
    $("lightbox-close").focus();
  }

  function closeLightbox() {
    lightboxModal.hidden = true;
    document.body.style.overflow = "";
  }

  // Smooth touch swipe left/right inside the mobile photo viewer
  let lbTouchStartX = 0;
  let lbTouchStartY = 0;
  lightboxModal.addEventListener(
    "touchstart",
    (e) => {
      if (!e.touches || !e.touches[0]) return;
      lbTouchStartX = e.touches[0].clientX;
      lbTouchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );
  lightboxModal.addEventListener(
    "touchend",
    (e) => {
      if (lightboxModal.hidden || !e.changedTouches || !e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - lbTouchStartX;
      const dy = e.changedTouches[0].clientY - lbTouchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) openLightbox(currentLightboxIdx + 1);
        else openLightbox(currentLightboxIdx - 1);
      }
    },
    { passive: true }
  );

  function renderPhotoGallery() {
    const grid = $("photo-grid");
    if (!grid) return;
    const items = appContent.photos.items || [];
    const nextKey = JSON.stringify(items);
    if (nextKey === lastPhotosKey && grid.children.length === items.length) return;
    lastPhotosKey = nextKey;

    grid.innerHTML = "";
    items.forEach((item, idx) => {
      const fig = document.createElement("figure");
      fig.className = "exhibition-card";
      fig.tabIndex = 0;
      fig.setAttribute("role", "button");
      fig.setAttribute("aria-label", `Enlarge photo: ${item.caption}`);

      const wrap = document.createElement("div");
      wrap.className = "exhibition-frame";

      const img = document.createElement("img");
      const resolvedSrc = resolveMediaUrl(item.src);
      img.src = resolvedSrc;
      img.alt = item.alt || item.caption || "Memory photograph";
      img.width = 1080;
      img.height = 1080;
      img.loading = "eager";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("load", () => img.classList.add("is-loaded"));
      if (img.complete && img.naturalWidth > 0) img.classList.add("is-loaded");
      img.addEventListener("error", () => {
        if (img.dataset.retried === "alt") return;
        const alt = getAlternateAssetUrl(item.src);
        if (alt && img.dataset.retried !== "alt") {
          img.dataset.retried = "alt";
          img.src = alt;
          return;
        }
        img.dataset.retried = "alt";
      });
      wrap.appendChild(img);

      const cap = document.createElement("figcaption");
      cap.className = "exhibition-caption";
      cap.textContent = item.caption || "";

      fig.appendChild(wrap);
      fig.appendChild(cap);
      fig.addEventListener("click", () => openLightbox(idx));
      fig.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(idx);
        }
      });

      grid.appendChild(fig);
    });
  }

  $("lightbox-close").addEventListener("click", closeLightbox);
  document.querySelector("[data-close-lightbox]").addEventListener("click", closeLightbox);
  $("lightbox-prev").addEventListener("click", () => openLightbox(currentLightboxIdx - 1));
  $("lightbox-next").addEventListener("click", () => openLightbox(currentLightboxIdx + 1));

  /* ----------------------------------------------------------
     VIDEO GALLERY (Auto-pause Star Ng Pasko on play, resume after)
     ---------------------------------------------------------- */
  function renderVideoGallery() {
    const grid = $("video-grid");
    if (!grid) return;
    const items = appContent.videos.items || [];
    const nextKey = JSON.stringify(items);
    if (nextKey === lastVideosKey && grid.children.length === items.length) return;
    lastVideosKey = nextKey;

    grid.innerHTML = "";
    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = `video-card ${item.orientation === "landscape" ? "is-landscape" : ""}`;

      const video = document.createElement("video");
      const resolvedSrc = resolveMediaUrl(item.src);
      const resolvedPoster = resolveMediaUrl(item.poster);
      if (resolvedPoster) video.poster = resolvedPoster;
      video.src = resolvedSrc;
      video.controls = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.setAttribute("controlsList", "nodownload");
      video.preload = "auto";
      video.width = item.orientation === "landscape" ? 960 : 540;
      video.height = item.orientation === "landscape" ? 540 : 960;

      video.addEventListener("error", () => {
        if (video.dataset.retried === "alt") return;
        const altSrc = getAlternateAssetUrl(item.src);
        const altPoster = getAlternateAssetUrl(item.poster);
        if (altSrc) {
          video.dataset.retried = "alt";
          if (altPoster) video.poster = altPoster;
          video.src = altSrc;
          video.load();
        }
      });

      video.addEventListener("play", () => {
        if (activePlayingVideos.size === 0 && !bgmAudio.paused) {
          bgmWasPlayingBeforeVideo = true;
          pauseBgmSoftly("Paused for video · Resumes after");
        }
        activePlayingVideos.add(video);
        updateMusicUI("Paused for video · Resumes after");
      });

      const handleVideoStop = () => {
        activePlayingVideos.delete(video);
        if (activePlayingVideos.size === 0 && bgmWasPlayingBeforeVideo && bgmStartedByLetter) {
          bgmWasPlayingBeforeVideo = false;
          startMusicFromLetter();
        } else {
          updateMusicUI();
        }
      };
      video.addEventListener("pause", handleVideoStop);
      video.addEventListener("ended", handleVideoStop);

      video.load();
      card.appendChild(video);
      if (item.title && item.title.trim()) {
        const title = document.createElement("h3");
        title.className = "video-card-title";
        title.textContent = item.title;
        card.appendChild(title);
      }
      if (item.caption && item.caption.trim()) {
        const cap = document.createElement("p");
        cap.className = "video-card-caption";
        cap.textContent = item.caption;
        card.appendChild(cap);
      }
      grid.appendChild(card);
    });
  }

  /* ----------------------------------------------------------
     WISHES FADE-AND-RISE REVEAL
     ---------------------------------------------------------- */
  function observeWishParagraphs() {
    const nodes = document.querySelectorAll("#wishes-body p");
    if (!nodes.length) return;
    if (REDUCED_MOTION) {
      nodes.forEach((n) => n.classList.add("is-in"));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Array.from(nodes).indexOf(entry.target);
            setTimeout(() => entry.target.classList.add("is-in"), idx * 180);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    nodes.forEach((n) => obs.observe(n));
  }

  /* ----------------------------------------------------------
     CHRISTMAS -> NEW YEAR 2027 COUNTDOWN & FIREWORKS
     ---------------------------------------------------------- */
  $("launch-celebration-btn").addEventListener("click", () => {
    ensureAudioCtx();
    const cd = $("ny-countdown");
    const btn = $("launch-celebration-btn");
    if (!cd || REDUCED_MOTION) {
      $("fireworks-scene").scrollIntoView({ behavior: "auto" });
      if (window.Wonderland3D && window.Wonderland3D.launchFireworkFinale) {
        window.Wonderland3D.launchFireworkFinale();
      }
      return;
    }
    btn.disabled = true;
    cd.hidden = false;
    let count = 3;
    cd.textContent = String(count);
    playChime([523.25], 0.4);
    const timer = setInterval(() => {
      count -= 1;
      if (count > 0) {
        cd.style.animation = "none";
        void cd.offsetWidth;
        cd.style.animation = "";
        cd.textContent = String(count);
        playChime([count === 2 ? 659.25 : 783.99], 0.4);
      } else {
        clearInterval(timer);
        cd.hidden = true;
        btn.disabled = false;
        $("fireworks-scene").scrollIntoView({ behavior: "smooth" });
        setTimeout(() => {
          if (window.Wonderland3D && window.Wonderland3D.launchFireworkFinale) {
            window.Wonderland3D.launchFireworkFinale();
          }
          launchFallbackFinale();
        }, 420);
      }
    }, 820);
  });

  $("fireworks-finale-btn").addEventListener("click", () => {
    ensureAudioCtx();
    if (window.Wonderland3D && window.Wonderland3D.launchFireworkFinale) {
      window.Wonderland3D.launchFireworkFinale();
    }
    launchFallbackFinale();
  });

  $("fireworks-mute-btn").addEventListener("click", () => {
    fireworksMuted = !fireworksMuted;
    syncSfxButtons();
  });

  $("replay-btn").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? "auto" : "smooth" });
    if (window.Wonderland3D && window.Wonderland3D.setScene) {
      window.Wonderland3D.setScene("opening");
      window.Wonderland3D.triggerSantaFlyby();
    }
  });

  /* ----------------------------------------------------------
     GLOBAL KEYBOARD NAVIGATION (Escape, Prev/Next)
     ---------------------------------------------------------- */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (lightboxModal && !lightboxModal.hidden) closeLightbox();
      else if (ornamentPopupModal && !ornamentPopupModal.hidden) closeOrnamentPopup();
      else if (bigGiftPopupModal && !bigGiftPopupModal.hidden) setHeroGiftOpen(false);
      else if (santaPopupModal && !santaPopupModal.hidden) closeSantaPopupModal();
      else closeOpeningGiftModal();
    }
    if (ornamentPopupModal && !ornamentPopupModal.hidden) {
      if (e.key === "ArrowLeft") openOrnamentPopup(currentOrnamentIdx - 1);
      if (e.key === "ArrowRight") openOrnamentPopup(currentOrnamentIdx + 1);
    }
    if (lightboxModal && !lightboxModal.hidden) {
      if (e.key === "ArrowLeft") openLightbox(currentLightboxIdx - 1);
      if (e.key === "ArrowRight") openLightbox(currentLightboxIdx + 1);
    }
  });

  /* ----------------------------------------------------------
     SCROLL -> 3D SCENE CHOREOGRAPHY OBSERVER
     ---------------------------------------------------------- */
  let currentScene = "opening";

  function initSceneObserver() {
    const sections = document.querySelectorAll("[data-scene]");
    const obs = new IntersectionObserver(
      (entries) => {
        let best = null;
        entries.forEach((entry) => {
          if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) {
            best = entry;
          }
        });
        if (best) {
          currentScene = best.target.getAttribute("data-scene") || "opening";
          if (window.Wonderland3D && window.Wonderland3D.setScene) {
            window.Wonderland3D.setScene(currentScene);
          }
        }
      },
      { threshold: [0.3, 0.55, 0.8] }
    );
    sections.forEach((s) => obs.observe(s));
  }

  function wire3DCallbacks() {
    if (!window.Wonderland3D || !window.Wonderland3D.setCallbacks) return;
    window.Wonderland3D.setCallbacks({
      onOrnamentClick: (idx) => openOrnamentPopup(idx),
      onOrnamentHover: (idx) => {
        const layer = $("ornaments-layer");
        if (!layer) return;
        layer.querySelectorAll(".ornament-btn").forEach((n, i) => {
          n.classList.toggle("is-active", i === idx);
        });
      },
      onGiftClick: () => setHeroGiftOpen(!heroGiftOpen),
      onFireworkPop: () => playFireworkPop()
    });
  }

  /* ----------------------------------------------------------
     GRACEFUL 2D FALLBACK (Runs only if WebGL unavailable)
     ---------------------------------------------------------- */
  let fallbackParticles = [];
  let launchFallbackFinale = () => {};

  function initFallbackCanvas() {
    if (!document.body.classList.contains("webgl-fallback")) return;
    const snowC = $("snow-canvas");
    if (snowC) {
      const ctx = snowC.getContext("2d");
      const resize = () => {
        snowC.width = window.innerWidth;
        snowC.height = window.innerHeight;
      };
      resize();
      window.addEventListener("resize", resize);
      const flakes = Array.from({ length: IS_MOBILE ? 55 : 115 }, () => ({
        x: Math.random() * snowC.width,
        y: Math.random() * snowC.height,
        r: 1.1 + Math.random() * 2.8,
        s: 0.45 + Math.random() * 1.25,
        d: Math.random() * Math.PI * 2
      }));
      let tick = 0;
      const drawSnow = () => {
        tick += 0.015;
        ctx.clearRect(0, 0, snowC.width, snowC.height);
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        flakes.forEach((f) => {
          f.y += f.s;
          f.x += Math.sin(tick + f.d) * 0.45;
          if (f.y > snowC.height + 6) { f.y = -6; f.x = Math.random() * snowC.width; }
          if (f.x > snowC.width + 6) f.x = -6;
          if (f.x < -6) f.x = snowC.width + 6;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        });
        requestAnimationFrame(drawSnow);
      };
      if (!REDUCED_MOTION) drawSnow();
    }

    const fwC = $("fireworks-canvas");
    if (fwC) {
      const ctx = fwC.getContext("2d");
      const resize = () => { fwC.width = fwC.offsetWidth; fwC.height = fwC.offsetHeight; };
      resize();
      window.addEventListener("resize", resize);
      const fwPalettes = [
        ["#ffd166", "#fff3b0"],
        ["#ff3b64", "#4cc9f0"],
        ["#2ee59d", "#ffd166"],
        ["#ff85b3", "#ffffff"]
      ];
      const burst = (tx, ty) => {
        const cx = typeof tx === "number" ? tx : fwC.width * (0.16 + Math.random() * 0.68);
        const cy = typeof ty === "number" ? ty : fwC.height * (0.14 + Math.random() * 0.42);
        const pal = fwPalettes[Math.floor(Math.random() * fwPalettes.length)];
        const count = IS_MOBILE ? 44 : 68;
        for (let i = 0; i < count; i++) {
          const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.1;
          const sp = 1.6 + Math.random() * 4.2;
          fallbackParticles.push({
            x: cx, y: cy,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            a: 1,
            r: 1.8 + Math.random() * 1.8,
            c: i % 2 === 0 ? pal[0] : pal[1]
          });
        }
        playFireworkPop();
      };
      fwC.parentElement.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        const rect = fwC.getBoundingClientRect();
        burst(e.clientX - rect.left, e.clientY - rect.top);
      });
      launchFallbackFinale = () => { for (let i = 0; i < 6; i++) setTimeout(() => burst(), i * 260); };
      let autoTick = 0;
      const drawFw = () => {
        autoTick += 1;
        if (currentScene === "fireworks" && autoTick % 82 === 0) burst();
        ctx.clearRect(0, 0, fwC.width, fwC.height);
        for (let i = fallbackParticles.length - 1; i >= 0; i--) {
          const p = fallbackParticles[i];
          p.x += p.vx; p.y += p.vy; p.vx *= 0.988; p.vy += 0.042; p.a -= 0.013;
          if (p.a <= 0) { fallbackParticles.splice(i, 1); continue; }
          ctx.globalAlpha = p.a;
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        requestAnimationFrame(drawFw);
      };
      drawFw();
    }
  }

  /* ----------------------------------------------------------
     INIT
     ---------------------------------------------------------- */
  async function init() {
    syncSfxButtons();
    applyContentToDOM();
    initSceneObserver();
    wire3DCallbacks();
    window.addEventListener("wonderland3d:ready", wire3DCallbacks);

    await loadSavedContent();
    applyContentToDOM();
    initFallbackCanvas();

    if (window.location.hash && window.location.hash !== "#opening") {
      unlockWonderland();
    }

    document.querySelector("[data-scroll-top]").addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? "auto" : "smooth" });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
