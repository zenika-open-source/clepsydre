// fetch params in url for quick settings
import { updateBackground, updateTimer, parseDuration, resetBackground, getTimerButtonState, TIMER_BUTTON, TIMER_BUTTON_SYMBOLS } from "./utils.mjs";
import { showSettings, hideSettings, submitSettings, resetDefaultSettings, initSettings } from "./settings.mjs";

// Lecture du paramètre "duration" dans l'URL (en secondes)
const params = new URLSearchParams(globalThis.location.search);
const background = document.getElementById('expandingDiv');
const timer = document.getElementById('timer');
const startBtn = document.getElementById('start-pause');
const settingsForm = document.getElementById("settingsForm");
const settingsModal = document.getElementById("settingsModal");
const closeSettingsBtn = document.getElementById("closeSettings");
const resetBtn = document.getElementById("resetBtn");
const submitBtn = document.getElementById("submitBtn");
const showSettingsBtn = document.getElementById("showSettings");
const totalHeight = window.innerHeight;
const totalWidth = window.innerWidth;
let elapsed = 0;
let pause = true;
let finished = false;
let animationFrameId = null;
let hasPlayedEndSound = false;

let wakeLock = null;

// ------------- Animation ----------------
function switchPause(settings) {
  pause = !pause;
  if (pause) {
    displayTimerButton();
    timer.classList.add("blinking");
    timer.classList.add("pause");
    timer.setAttribute('title', "Click to continue");
  } else {
    startAnimation(performance.now() - elapsed, settings)
    timer.classList.remove("blinking");
    timer.classList.remove("pause");
    timer.title = "Click to pause";
  }
}

function displayTimerButton() {
  const state = getTimerButtonState({ finished, isRunning: !pause });
  startBtn.innerHTML = TIMER_BUTTON_SYMBOLS[state];
  startBtn.title = state;
}

function handleStartButtonClick(settings) {
  const state = getTimerButtonState({ finished, isRunning: !pause });
  if (state === TIMER_BUTTON.RESTART) {
    resetTimerState(settings);
  } else {
    switchPause(settings);
  }
}

function resetTimerState(settings) {
  pause = true;
  elapsed = 0;
  finished = false;
  hasPlayedEndSound = false;

  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  timer.classList.remove("blinking", "pause");
  timer.style.opacity = "";
  displayTimerButton();

  resetBackground(background);

  timer.textContent = updateTimer(settings.durationInSeconds);
}

function startAnimation(startTime = performance.now(), settings) {
  requestWakeLock();
  displayTimerButton();
  const { durationInSeconds } = settings;

  function animate(time) {
    elapsed = time - startTime;
    const progress = Math.min(elapsed / (durationInSeconds * 1000), 1); // 0 → 1
    const remaining = durationInSeconds - (elapsed / 1000);
    timer.textContent = updateTimer(remaining);

    updateBackground({ background, totalHeight, totalWidth, progress, settings })

    if (pause) {
      animationFrameId = null;
      return;
    } else if (progress < 1) {
      animationFrameId = requestAnimationFrame(animate);
    } else {
      if (!finished) {
        finished = true;
        displayTimerButton();
      }

      // Play the end sound once, whether overtime display is enabled or not
      if (!hasPlayedEndSound) {
        hasPlayedEndSound = true;
        playEndSound(settings);
      }

      if (settings.overtime) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        animationFrameId = null;
        timer.textContent = "00:00";
        timer.classList.add("blinking"); // démarre le clignotement

        // Arrête le clignotement après 5 secondes
        setTimeout(() => {
          timer.classList.remove("blinking");
          timer.style.opacity = "1";
        }, 5000);
      }
    }
  }
  animationFrameId = requestAnimationFrame(animate);
}

async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      console.log('Wake Lock activé');
      wakeLock.addEventListener('release', () => {
        console.log('Wake Lock relâché');
      });
    }
  } catch (err) {
    console.warn(`Impossible d'activer Wake Lock : ${err}`);
  }
}

const endSound = new Audio("./notification.ogg");

function playEndSound(settings) {
  if (!settings.soundEnabled) return;

  endSound.currentTime = 0;
  endSound.play().catch((error) => {
    console.warn(`Impossible de jouer le son de fin : ${error}`);
  });
}

function applySettings(settings, timer) {
  timer.textContent = updateTimer(settings.durationInSeconds);
  document.documentElement.className = settings.colorScheme;

  if (settings.showTimer === false) {
    // maybe only hide the timer once it's started, but keep it visible until start to show the duration?
    timer.style.display = "none";
  } else {
    timer.style.display = "block";
  }
}


export function init() {
  const settings = initSettings({
    durationInSeconds: parseDuration(params.get("duration")), soundEnabled: params.get("sound") === "true", settingsModalElement: settingsModal, settingsFormElement: settingsForm
  });
  // Wakelock: réactiver si la page revient au premier plan
  document.addEventListener('visibilitychange', () => {
    if (wakeLock !== null && document.visibilityState === 'visible') {
      requestWakeLock();
    }
  });

  showSettingsBtn.addEventListener('click', showSettings);
  closeSettingsBtn.addEventListener('click', hideSettings);
  resetBtn.addEventListener('click', () => {
    resetDefaultSettings(settingsForm);
    resetTimerState(settings);
    applySettings(settings, timer);
  });
  submitBtn.addEventListener('click', () => {
    submitSettings(settingsForm)
    applySettings(settings, timer);
  });
  startBtn.addEventListener('click', () => handleStartButtonClick(settings));

  displayTimerButton();
  applySettings(settings, timer);
}
