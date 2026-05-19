
(function () {
  const BGM_SRC = "./love.mp3"; // Path to your audio file
  const STORAGE_KEY_TIME = "bgm_currentTime";
  const STORAGE_KEY_MUTED = "bgm_muted";
  const STORAGE_KEY_VOL = "bgm_volume";

  // ─── Create Audio Element ───────────────────────────────────────────────────
  const audio = new Audio(BGM_SRC);
  audio.loop = true;
  audio.volume = parseFloat(sessionStorage.getItem(STORAGE_KEY_VOL) ?? "0.5");
  audio.muted = sessionStorage.getItem(STORAGE_KEY_MUTED) === "true";

  // ─── Restore Playback Position ──────────────────────────────────────────────
  const savedTime = parseFloat(sessionStorage.getItem(STORAGE_KEY_TIME) ?? "0");

  // ─── Save position before navigating away ──────────────────────────────────
  window.addEventListener("beforeunload", () => {
    sessionStorage.setItem(STORAGE_KEY_TIME, audio.currentTime);
    sessionStorage.setItem(STORAGE_KEY_MUTED, audio.muted);
    sessionStorage.setItem(STORAGE_KEY_VOL, audio.volume);
  });

  // ─── Inject Player UI ───────────────────────────────────────────────────────
  const style = document.createElement("style");
  style.textContent = `
    #bgm-player {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 99999;
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(15, 10, 30, 0.72);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(255,255,255,0.10);
      border-radius: 999px;
      padding: 8px 16px 8px 10px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.04) inset;
      font-family: 'Segoe UI', system-ui, sans-serif;
      transition: opacity 0.3s ease, transform 0.3s ease;
      user-select: none;
    }
    #bgm-player:hover { opacity: 1 !important; }
    #bgm-player.bgm-idle {
      opacity: 0.45;
    }

    /* Vinyl / waveform icon */
    #bgm-icon {
      width: 32px;
      height: 32px;
      flex-shrink: 0;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #bgm-disc {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: conic-gradient(
        #e040fb, #7c4dff, #40c4ff, #69f0ae, #ffeb3b, #e040fb
      );
      animation: bgm-spin 4s linear infinite;
      animation-play-state: paused;
      position: relative;
      box-shadow: 0 0 10px rgba(180,80,255,0.5);
    }
    #bgm-disc::after {
      content: '';
      position: absolute;
      inset: 30%;
      border-radius: 50%;
      background: rgba(15, 10, 30, 0.9);
      box-shadow: 0 0 0 1.5px rgba(255,255,255,0.15) inset;
    }
    #bgm-disc.bgm-playing {
      animation-play-state: running;
    }
    @keyframes bgm-spin {
      to { transform: rotate(360deg); }
    }

    /* Waveform bars */
    #bgm-bars {
      display: flex;
      align-items: center;
      gap: 2px;
      height: 18px;
    }
    #bgm-bars span {
      display: block;
      width: 3px;
      border-radius: 2px;
      background: #e040fb;
      height: 4px;
      transition: height 0.2s ease;
    }
    #bgm-bars.bgm-playing span:nth-child(1) { animation: bgm-bar 0.8s ease-in-out infinite alternate; }
    #bgm-bars.bgm-playing span:nth-child(2) { animation: bgm-bar 0.6s ease-in-out 0.1s infinite alternate; }
    #bgm-bars.bgm-playing span:nth-child(3) { animation: bgm-bar 0.9s ease-in-out 0.2s infinite alternate; }
    #bgm-bars.bgm-playing span:nth-child(4) { animation: bgm-bar 0.5s ease-in-out 0.05s infinite alternate; }
    #bgm-bars.bgm-playing span:nth-child(5) { animation: bgm-bar 0.7s ease-in-out 0.15s infinite alternate; }
    @keyframes bgm-bar {
      from { height: 3px; }
      to   { height: 16px; }
    }

    /* Buttons */
    #bgm-mute-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 0;
      width: 26px;
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      transition: background 0.2s;
      color: rgba(255,255,255,0.75);
    }
    #bgm-mute-btn:hover {
      background: rgba(255,255,255,0.12);
      color: #fff;
    }
    #bgm-mute-btn svg { pointer-events: none; }

    /* Volume slider */
    #bgm-vol {
      -webkit-appearance: none;
      appearance: none;
      width: 64px;
      height: 3px;
      border-radius: 2px;
      background: rgba(255,255,255,0.2);
      outline: none;
      cursor: pointer;
      accent-color: #e040fb;
    }
    #bgm-vol::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #e040fb;
      box-shadow: 0 0 6px rgba(224,64,251,0.7);
      cursor: pointer;
    }

    /* Label */
    #bgm-label {
      font-size: 10px;
      letter-spacing: 0.08em;
      color: rgba(255,255,255,0.45);
      text-transform: uppercase;
      white-space: nowrap;
    }
  `;
  document.head.appendChild(style);

  const player = document.createElement("div");
  player.id = "bgm-player";
  player.className = "bgm-idle";
  player.innerHTML = `
    <div id="bgm-icon">
      <div id="bgm-disc"></div>
    </div>
    <div id="bgm-bars">
      <span></span><span></span><span></span><span></span><span></span>
    </div>
    <button id="bgm-mute-btn" title="Toggle mute">
      <svg id="bgm-icon-sound" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
      </svg>
      <svg id="bgm-icon-mute" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
        <line x1="23" y1="9" x2="17" y2="15"/>
        <line x1="17" y1="9" x2="23" y2="15"/>
      </svg>
    </button>
    <input id="bgm-vol" type="range" min="0" max="1" step="0.01" value="${audio.volume}" title="Volume">
    <span id="bgm-label">BGM</span>
  `;
  document.body.appendChild(player);

  const disc = document.getElementById("bgm-disc");
  const bars = document.getElementById("bgm-bars");
  const muteBtn = document.getElementById("bgm-mute-btn");
  const iconSound = document.getElementById("bgm-icon-sound");
  const iconMute = document.getElementById("bgm-icon-mute");
  const volSlider = document.getElementById("bgm-vol");

  function setPlayingUI(playing) {
    if (playing && !audio.muted) {
      disc.classList.add("bgm-playing");
      bars.classList.add("bgm-playing");
    } else {
      disc.classList.remove("bgm-playing");
      bars.classList.remove("bgm-playing");
    }
  }

  function updateMuteUI() {
    iconSound.style.display = audio.muted ? "none" : "";
    iconMute.style.display = audio.muted ? "" : "none";
    setPlayingUI(!audio.paused);
  }

  muteBtn.addEventListener("click", () => {
    audio.muted = !audio.muted;
    sessionStorage.setItem(STORAGE_KEY_MUTED, audio.muted);
    updateMuteUI();
  });

  volSlider.addEventListener("input", (e) => {
    audio.volume = e.target.value;
    if (audio.muted && audio.volume > 0) {
      audio.muted = false;
      updateMuteUI();
    }
    sessionStorage.setItem(STORAGE_KEY_VOL, audio.volume);
  });

  // Fade idle after 3s of no hover
  let idleTimer;
  player.addEventListener("mouseenter", () => {
    clearTimeout(idleTimer);
    player.classList.remove("bgm-idle");
  });
  player.addEventListener("mouseleave", () => {
    idleTimer = setTimeout(() => player.classList.add("bgm-idle"), 2000);
  });

  // ─── Autoplay with resume ───────────────────────────────────────────────────
  function startPlayback() {
    audio.currentTime = savedTime;
    audio.play().then(() => {
      setPlayingUI(true);
      updateMuteUI();
    }).catch(() => {
      // Autoplay blocked — wait for first user interaction
      const unlock = () => {
        audio.currentTime = savedTime;
        audio.play().then(() => {
          setPlayingUI(true);
          updateMuteUI();
        });
        document.removeEventListener("click", unlock);
        document.removeEventListener("keydown", unlock);
        document.removeEventListener("touchstart", unlock);
      };
      document.addEventListener("click", unlock);
      document.addEventListener("keydown", unlock);
      document.addEventListener("touchstart", unlock);
    });
  }

  updateMuteUI();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startPlayback);
  } else {
    startPlayback();
  }
})();