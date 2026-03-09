// Get references to DOM elements
const audio = document.getElementById("waterfallAudio");
const playPauseBtn = document.getElementById("playPauseBtn");
const volumeSlider = document.getElementById("volumeSlider");
const timerDisplay = document.getElementById("timerDisplay");

// Track playback time
let isPlaying = false;
let playbackStartTimestamp = null; // When the current continuous play started
let accumulatedPlayTime = 0; // Total time already played before current segment (ms)
let timerIntervalId = null;

// Format milliseconds as HH:MM:SS
function formatDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(
    2,
    "0"
  );
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

// Update timer display based on accumulated time and current segment
function updateTimer() {
  if (!isPlaying || playbackStartTimestamp === null) {
    timerDisplay.textContent = formatDuration(accumulatedPlayTime);
    return;
  }

  const now = performance.now();
  const currentSegment = now - playbackStartTimestamp;
  const total = accumulatedPlayTime + currentSegment;
  timerDisplay.textContent = formatDuration(total);
}

// Start timer loop
function startTimer() {
  if (timerIntervalId !== null) return;
  timerIntervalId = window.setInterval(updateTimer, 500);
}

// Stop timer loop
function stopTimer() {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

// Begin playback and timer tracking
function handlePlay() {
  // Attempt to start audio playback
  audio
    .play()
    .then(() => {
      if (!isPlaying) {
        isPlaying = true;
        playbackStartTimestamp = performance.now();
        startTimer();
        playPauseBtn.textContent = "Pause";
      }
    })
    .catch((err) => {
      // Playback can fail due to browser policies; keep UI consistent
      console.error("Audio playback failed:", err);
    });
}

// Pause playback and freeze timer
function handlePause() {
  if (!isPlaying) return;
  audio.pause();

  const now = performance.now();
  if (playbackStartTimestamp !== null) {
    accumulatedPlayTime += now - playbackStartTimestamp;
  }

  isPlaying = false;
  playbackStartTimestamp = null;
  stopTimer();
  updateTimer();
  playPauseBtn.textContent = "Play";
}

// Toggle when user presses Play/Pause button
playPauseBtn.addEventListener("click", () => {
  if (!isPlaying) {
    handlePlay();
  } else {
    handlePause();
  }
});

// Volume control
volumeSlider.addEventListener("input", (event) => {
  const value = parseFloat(event.target.value);
  audio.volume = isNaN(value) ? 0.6 : value;
});

// Initialize volume to match slider on load
audio.volume = parseFloat(volumeSlider.value);

// Ensure the audio loops reliably across browsers
// 1) Use the built-in loop attribute
audio.loop = true;

// 2) As a fallback, listen for the ended event and restart playback
audio.addEventListener("ended", () => {
  // Some browsers may still fire 'ended' even when loop is true;
  // ensure seamless restart.
  audio.currentTime = 0;
  audio.play().catch((err) => {
    console.error("Error restarting audio loop:", err);
  });
});

// When page becomes hidden/visible, keep timer aligned with actual playback
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    // If page is hidden and audio is paused by the browser or user,
    // snapshot current time into accumulatedPlayTime.
    if (isPlaying && audio.paused) {
      const now = performance.now();
      if (playbackStartTimestamp !== null) {
        accumulatedPlayTime += now - playbackStartTimestamp;
      }
      playbackStartTimestamp = null;
      isPlaying = false;
      stopTimer();
      updateTimer();
      playPauseBtn.textContent = "Play";
    }
  } else {
    // When visible again, nothing special is required;
    // user can press Play to resume and timer will continue.
  }
});

// Initial timer display
updateTimer();
