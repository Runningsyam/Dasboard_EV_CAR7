// Global Dashboard State
const state = {
  // Volume HUD
  volume: 50,
  volumeTimer: null,

  // Screen Sleep State
  isSleep: false,
  clockTimer: null,

  // Music Player State
  isPlaying: false,
  playbackInterval: null,
  currentTrackIndex: 0,
  showLyrics: false,
  tracks: [
    {
      title: "All i ask",
      artist: "Adele Album 21",
      art: "./Album Art.png",
      progress: 0,
      src: "./All-I-Ask-Adele-Lyrics-1.mp4"
    },
    {
      title: "Midnight Drive",
      artist: "Cyber Synthwave",
      art: "./Component 2.png",
      progress: 0,
      src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
    },
    {
      title: "Autopilot Cruise",
      artist: "Electronic Horizon",
      art: "./Charging Icon Background.png",
      progress: 0,
      src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3"
    },
    {
      title: "A Year Ago",
      artist: "James Arthur",
      art: "./A year Ago- James Arthur.png",
      progress: 0,
      src: "./A Year Ago - James Arthur - US-UK.mp3"
    },
    {
      title: "Pillowtalk",
      artist: "ZAYN",
      art: "./spotidwown.App - PILLOWTALK - ZAYN.png",
      progress: 0,
      src: "./SpotiDown.App - PILLOWTALK - ZAYN.mp3"
    }
  ],

  // Climate Control
  driverTemp: 19,
  passengerTemp: 19,
  fanSpeedIndex: 0, // 0 = Off, 1 = Low, 2 = Medium, 3 = High, 4 = Max
  fanSpeeds: ['0s', '4s', '2s', '0.8s', '0.4s'],

  // Autopilot
  autopilotActive: false,

  // Map Controls
  zoomLevel: 1.5,
  mapOffsetX: 0,
  mapOffsetY: 0,
  isDraggingMap: false,
  dragStartX: 0,
  dragStartY: 0,
  ecoMode: false,

  // Tire Pressure State (FL, FR, RL, RR)
  tirePressures: {
    fl: 25,
    fr: 25,
    rl: 25,
    rr: 25
  },

  // Wi-Fi settings state
  wifiEnabled: true,
  connectedWifi: "Samarahan_Highspeed_5G",
  selectedWifiToConnect: "",

  // Bluetooth settings state
  bluetoothEnabled: true,
  bluetoothDevices: [
    { name: "USER's iPhone", type: "phone", connected: true },
    { name: "Sony WH-1000XM4", type: "headphones", connected: false },
    { name: "My Apple Watch", type: "watch", connected: false },
    { name: "Office MacBook Pro", type: "laptop", connected: false },
    { name: "AirPods Pro", type: "headphones", connected: false }
  ],

  // Car Door status state (false = closed/locked, true = open)
  carDoors: {
    fl: false,
    fr: false,
    rl: false,
    rr: false,
    frunk: false,
    trunk: false
  },

  // EV Charge Limit (50% to 100%, default 80% for daily usage)
  chargeLimit: 80,
  batteryPct: 28,
  batteryCharging: false,
  profilePicture: null,

  // Map Navigation State
  navZoomLevel: 1.5,
  navMapOffsetX: 0,
  navMapOffsetY: 0,
  isDraggingNavMap: false,
  navDragStartX: 0,
  navDragStartY: 0,
  navActiveRouteIndex: 0,
  selectedDest: null,
  navSimulationTimer: null,
  navProgressStep: 0,
  isNavigating: false,
  followVehicle: true,
  navPointsArray: [],
  navRemainingTime: 0,
  navRemainingDist: 0,
  navActiveCategory: 'all',
  voiceGuidanceEnabled: true,
  lastSegmentIndex: -1
};

// Initialize Dashboard once DOM is fully loaded
document.addEventListener("DOMContentLoaded", () => {
  // Ensure suggestion routes follow real roads exactly by copying detailed fast paths (unless they have handcrafted distinct alternative routes)
  if (typeof navDestinations !== 'undefined') {
    navDestinations.forEach(dest => {
      if (dest.name === "Shell Recharge Samarahan" || 
          dest.name === "JomCharge - UNIMAS East Gate" || 
          dest.name === "Gentari - Samarahan Golf Club" || 
          dest.name === "JomCharge - Jalan Uni Academia" || 
          dest.name === "Samarahan Lake Park") {
        return; // Keep handcrafted alternative route
      }
      if (dest.pathPointsFast) {
        dest.pathPointsEco = JSON.parse(JSON.stringify(dest.pathPointsFast));
      }
    });
  }

  initClock();
  initMapDrag();
  initNavMapDrag();
  initNavClickHandlers();
  renderMapPins();
  updateTirePressureUI();
  updateGlobalBatteryUI(state.batteryPct);
  
  // Set initial charge limit
  adjustChargeLimit(state.chargeLimit);
  
  // Set initial fan speed css
  document.documentElement.style.setProperty('--fan-speed', state.fanSpeeds[state.fanSpeedIndex]);
  
  // Start the notification system
  initNotifications();
  renderNotificationPanelList();
  updateNotificationBadge();
  
  // Initialize Quick Control Center
  initControlCenter();

  // Background battery drain loop (1% every 15 seconds if not charging and screen is not sleep)
  setInterval(() => {
    if (!state.batteryCharging && !state.isSleep && state.batteryPct > 3) {
      state.batteryPct--;
      updateGlobalBatteryUI(state.batteryPct);
    }
  }, 15000);

  // Initialize Leaflet Interactive Maps
  if (typeof initLeafletMaps === 'function') {
    initLeafletMaps();
  }
});

/* ==========================================================================
   1. SLEEP MODE / POWER ON-OFF
   ========================================================================== */
function toggleScreenSleep() {
  const overlay = document.getElementById("sleep-overlay");
  state.isSleep = !state.isSleep;
  
  if (state.isSleep) {
    overlay.classList.add("active");
    updateClockDisplay();
  } else {
    overlay.classList.remove("active");
  }
}

function updateClockDisplay() {
  const now = new Date();
  let hours = now.getHours();
  let minutes = now.getMinutes();
  
  // Format leading zeros
  hours = hours < 10 ? '0' + hours : hours;
  minutes = minutes < 10 ? '0' + minutes : minutes;
  
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  
  const dayName = days[now.getDay()];
  const monthName = months[now.getMonth()];
  const dateNum = now.getDate();
  
  const clockEl = document.getElementById("sleep-clock");
  const dateEl = document.getElementById("sleep-date");
  const topbarClock = document.getElementById("topbar-clock");
  
  if (clockEl) clockEl.textContent = `${hours}:${minutes}`;
  if (dateEl) dateEl.textContent = `${dayName}, ${monthName} ${dateNum}`;
  if (topbarClock) topbarClock.textContent = `${hours}:${minutes}`;
}

function initClock() {
  updateClockDisplay();
  // Update time every second for active accuracy
  setInterval(updateClockDisplay, 1000);
}

/* ==========================================================================
   2. VOLUME CONTROLS (HUD OVERLAY)
   ========================================================================== */
function adjustVolume(change) {
  state.volume = Math.max(0, Math.min(100, state.volume + change));
  
  const hud = document.getElementById("volume-hud");
  const valText = document.getElementById("volume-hud-val");
  const fillBar = document.getElementById("volume-hud-bar");
  
  if (valText) valText.textContent = state.volume;
  if (fillBar) fillBar.style.width = `${state.volume}%`;
  
  // Sync settings sound volume slider if visible
  const settingsVol = document.getElementById("settings-sound-volume");
  const settingsVolVal = document.getElementById("settings-volume-val");
  if (settingsVol) settingsVol.value = state.volume;
  if (settingsVolVal) settingsVolVal.textContent = state.volume;
  
  // Activate volume HUD
  if (hud) hud.classList.add("active");
  
  // Clear existing timer and set a new one
  if (state.volumeTimer) clearTimeout(state.volumeTimer);
  
  state.volumeTimer = setTimeout(() => {
    if (hud) hud.classList.remove("active");
  }, 2000);
  
  if (state.audio) {
    state.audio.volume = state.volume / 100;
  }
}

/* ==========================================================================
   3. MUSIC PLAYER INTERACTIONS
   ========================================================================== */

// Synced lyrics data for Adele - All I Ask
const allIAskLyrics = [
  { time: 13.74, text: "I will leave my heart at the door" },
  { time: 19.94, text: "I won't say a word" },
  { time: 23.31, text: "They've all been said before, you know" },
  { time: 27.25, text: "So why don't we just play pretend" },
  { time: 32.98, text: "Like we're not scared of what is coming next" },
  { time: 37.13, text: "Or scared of having nothing left" },
  { time: 40.47, text: "Look, don't get me wrong" },
  { time: 43.85, text: "I know there is no tomorrow" },
  { time: 50.79, text: "All I ask is" },
  { time: 54.32, text: "If this is my last night with you" },
  { time: 64.16, text: "Hold me like I'm more than just a friend" },
  { time: 70.27, text: "Give me a memory I can use" },
  { time: 77.65, text: "Take me by the hand while we do what lovers do" },
  { time: 86.16, text: "It matters how this ends" },
  { time: 91.10, text: "Cause what if I never love again?" },
  { time: 108.27, text: "I don't need your honesty" },
  { time: 114.13, text: "It's already in your eyes" },
  { time: 117.90, text: "And I'm sure my eyes, they speak for me" },
  { time: 121.77, text: "No one knows me like you do" },
  { time: 127.65, text: "And since you're the only one that matters" },
  { time: 131.42, text: "Tell me who do I run to?" },
  { time: 135.20, text: "Look, don't get me wrong" },
  { time: 138.55, text: "I know there is no tomorrow" },
  { time: 145.61, text: "All I ask is" },
  { time: 148.97, text: "If this is my last night with you" },
  { time: 158.61, text: "Hold me like I'm more than just a friend" },
  { time: 164.76, text: "Give me a memory I can use" },
  { time: 172.38, text: "Take me by the hand while we do what lovers do" },
  { time: 180.79, text: "It matters how this ends" },
  { time: 185.97, text: "Cause what if I never love again?" },
  { time: 191.60, text: "Let this be our lesson in love" },
  { time: 198.23, text: "Let this be the way we remember us" },
  { time: 204.61, text: "I don't wanna be cruel or vicious" },
  { time: 212.01, text: "And I ain't asking for forgiveness" },
  { time: 216.08, text: "All I ask is" },
  { time: 219.50, text: "If this is my last night with you" },
  { time: 229.05, text: "Hold me like I'm more than just a friend" },
  { time: 235.35, text: "Give me a memory I can use" },
  { time: 242.95, text: "Take me by the hand while we do what lovers do" },
  { time: 251.85, text: "It matters how this ends" },
  { time: 256.98, text: "Cause what if I never love again?" }
];

let lastActiveLyricIndex = -1;

function renderLyrics() {
  const container = document.getElementById("lyrics-scroll-container");
  if (!container) return;
  
  if (container.children.length === 0) {
    container.innerHTML = "";
    allIAskLyrics.forEach((lyric, index) => {
      const lineEl = document.createElement("div");
      lineEl.className = "lyric-line";
      lineEl.id = `lyric-line-${index}`;
      lineEl.textContent = lyric.text;
      
      lineEl.addEventListener("click", (e) => {
        e.stopPropagation();
        const audio = getAudio();
        if (audio.duration) {
          audio.currentTime = lyric.time;
          const progressVal = (lyric.time / audio.duration) * 100;
          seekMusic(progressVal);
        }
      });
      container.appendChild(lineEl);
    });
  }
}

function updateLyricsHighlight(currentTime) {
  if (state.currentTrackIndex !== 0) return;
  
  let activeIndex = -1;
  for (let i = 0; i < allIAskLyrics.length; i++) {
    if (currentTime >= allIAskLyrics[i].time) {
      activeIndex = i;
    } else {
      break;
    }
  }
  
  if (activeIndex !== lastActiveLyricIndex) {
    if (lastActiveLyricIndex !== -1) {
      const oldActive = document.getElementById(`lyric-line-${lastActiveLyricIndex}`);
      if (oldActive) oldActive.classList.remove("active");
    }
    
    if (activeIndex !== -1) {
      const newActive = document.getElementById(`lyric-line-${activeIndex}`);
      if (newActive) {
        newActive.classList.add("active");
        
        const container = document.getElementById("lyrics-scroll-container");
        if (container) {
          const containerHeight = container.clientHeight;
          const lineOffset = newActive.offsetTop;
          const lineHeight = newActive.clientHeight;
          container.scrollTop = lineOffset - (containerHeight / 2) + (lineHeight / 2);
        }
      }
    }
    lastActiveLyricIndex = activeIndex;
  }
}

function toggleMusicLyricsView(event) {
  if (event) event.stopPropagation();
  state.showLyrics = !state.showLyrics;
  updateMusicCardUI();
}
function updateMusicCardUI() {
  const track = state.tracks[state.currentTrackIndex];
  
  document.getElementById("song-title").textContent = track.title;
  document.getElementById("song-artist").textContent = track.artist;
  document.getElementById("album-art").src = track.art;
  document.getElementById("music-slider").value = track.progress;
  
  // Sync topbar music player
  const topbarInfo = document.getElementById("topbar-music-info");
  const topbarSlider = document.getElementById("topbar-music-slider");
  if (topbarInfo) {
    topbarInfo.textContent = `${track.title} • ${track.artist}`;
  }
  if (topbarSlider) {
    topbarSlider.value = track.progress;
  }
  
  // Update blurred background
  const blurBg = document.getElementById("music-blur-bg");
  if (blurBg) {
    blurBg.style.backgroundImage = `url("${track.art}")`;
  }
  
  // Update play/pause icon svg content
  const playPauseSvg = document.getElementById("play-pause-svg");
  if (playPauseSvg) {
    if (state.isPlaying) {
      // Show Pause icon
      playPauseSvg.innerHTML = `
        <rect x="6" y="4" width="4" height="16" rx="1"></rect>
        <rect x="14" y="4" width="4" height="16" rx="1"></rect>
      `;
    } else {
      // Show Play icon
      playPauseSvg.innerHTML = `
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
      `;
    }
  }
  
  // If track art is playing, update classes
  const artImg = document.getElementById("album-art");
  if (state.isPlaying) {
    artImg.classList.add("playing");
  } else {
    artImg.classList.remove("playing");
  }

  // Handle Lyrics view toggles and button visibility
  const hasLyrics = track.title.toLowerCase() === "all i ask";
  const toggleBtn = document.getElementById("music-lyrics-toggle-btn");
  const npView = document.getElementById("music-now-playing-view");
  const lyricsView = document.getElementById("music-lyrics-view");
  
  if (hasLyrics) {
    if (toggleBtn) toggleBtn.style.display = "flex";
    if (state.showLyrics) {
      if (toggleBtn) toggleBtn.classList.add("active");
      if (npView) npView.style.display = "none";
      if (lyricsView) lyricsView.style.display = "block";
      renderLyrics();
      if (state.audio) {
        updateLyricsHighlight(state.audio.currentTime);
      }
    } else {
      if (toggleBtn) toggleBtn.classList.remove("active");
      if (npView) npView.style.display = "block";
      if (lyricsView) lyricsView.style.display = "none";
    }
  } else {
    state.showLyrics = false;
    if (toggleBtn) {
      toggleBtn.style.display = "none";
      toggleBtn.classList.remove("active");
    }
    if (npView) npView.style.display = "block";
    if (lyricsView) lyricsView.style.display = "none";
  }
}

function getAudio() {
  if (!state.audio) {
    const track = state.tracks[state.currentTrackIndex];
    state.audio = new Audio(track.src);
    state.audio.volume = state.volume / 100;
    
    // Handle timeupdate to update progress bar
    state.audio.addEventListener("timeupdate", () => {
      if (state.audio.duration && !state.audio.paused) {
        const track = state.tracks[state.currentTrackIndex];
        track.progress = (state.audio.currentTime / state.audio.duration) * 100;
        
        const mainSlider = document.getElementById("music-slider");
        const topbarSlider = document.getElementById("topbar-music-slider");
        if (mainSlider) mainSlider.value = track.progress;
        if (topbarSlider) topbarSlider.value = track.progress;

        if (state.showLyrics && track.title.toLowerCase() === "all i ask") {
          updateLyricsHighlight(state.audio.currentTime);
        }
      }
    });
    
    // Handle ended event to play next track
    state.audio.addEventListener("ended", () => {
      nextSong();
    });
  }
  return state.audio;
}

function togglePlayPause() {
  state.isPlaying = !state.isPlaying;
  const audio = getAudio();
  const artImg = document.getElementById("album-art");
  
  if (state.isPlaying) {
    artImg.classList.add("playing");
    audio.play().catch(err => {
      console.log("Audio play blocked or failed:", err);
      state.isPlaying = false;
      artImg.classList.remove("playing");
      updateMusicCardUI();
    });
  } else {
    artImg.classList.remove("playing");
    audio.pause();
  }
  updateMusicCardUI();
}

function startPlaybackSimulation() {
  // Driven by HTML5 Audio timeupdate event instead
}

function stopPlaybackSimulation() {
  // Driven by HTML5 Audio instead
}

function seekMusic(val) {
  const audio = getAudio();
  state.tracks[state.currentTrackIndex].progress = parseFloat(val);
  
  if (audio.duration) {
    audio.currentTime = (parseFloat(val) / 100) * audio.duration;
  }
  
  const mainSlider = document.getElementById("music-slider");
  const topbarSlider = document.getElementById("topbar-music-slider");
  if (mainSlider) mainSlider.value = val;
  if (topbarSlider) topbarSlider.value = val;

  if (state.showLyrics && state.tracks[state.currentTrackIndex].title.toLowerCase() === "all i ask") {
    updateLyricsHighlight(audio.currentTime);
  }
}

function nextSong() {
  state.tracks[state.currentTrackIndex].progress = 0;
  state.currentTrackIndex = (state.currentTrackIndex + 1) % state.tracks.length;
  
  lastActiveLyricIndex = -1;
  const container = document.getElementById("lyrics-scroll-container");
  if (container) container.innerHTML = "";

  const audio = getAudio();
  const wasPlaying = state.isPlaying;
  
  audio.src = state.tracks[state.currentTrackIndex].src;
  audio.load();
  
  if (wasPlaying) {
    audio.play().catch(err => console.log("Audio play failed:", err));
  }
  updateMusicCardUI();
}

function prevSong() {
  state.tracks[state.currentTrackIndex].progress = 0;
  state.currentTrackIndex = (state.currentTrackIndex - 1 + state.tracks.length) % state.tracks.length;
  
  lastActiveLyricIndex = -1;
  const container = document.getElementById("lyrics-scroll-container");
  if (container) container.innerHTML = "";

  const audio = getAudio();
  const wasPlaying = state.isPlaying;
  
  audio.src = state.tracks[state.currentTrackIndex].src;
  audio.load();
  
  if (wasPlaying) {
    audio.play().catch(err => console.log("Audio play failed:", err));
  }
  updateMusicCardUI();
}

/* ==========================================================================
   4. CLIMATE SYSTEM
   ========================================================================== */
function adjustTemp(zone, change) {
  // Turn off climate auto mode if temperatures are adjusted manually
  const autoBtn = document.getElementById("btn-climate-auto");
  if (autoBtn && autoBtn.classList.contains("active")) {
    autoBtn.classList.remove("active");
    if (state.climateAutoInterval) {
      clearInterval(state.climateAutoInterval);
      state.climateAutoInterval = null;
    }
  }

  if (zone === 'driver') {
    state.driverTemp = Math.max(15, Math.min(30, state.driverTemp + change));
    document.getElementById("temp-driver").textContent = `${state.driverTemp} °c`;
  } else {
    state.passengerTemp = Math.max(15, Math.min(30, state.passengerTemp + change));
    document.getElementById("temp-passenger").textContent = `${state.passengerTemp} °c`;
  }
}

function cycleFanSpeed() {
  state.fanSpeedIndex = (state.fanSpeedIndex + 1) % state.fanSpeeds.length;
  
  // Set CSS property
  document.documentElement.style.setProperty('--fan-speed', state.fanSpeeds[state.fanSpeedIndex]);
  
  // Visual indicators
  const fanImg = document.getElementById("fan-blades-img");
  if (state.fanSpeedIndex === 0) {
    fanImg.style.opacity = "0.4";
  } else {
    fanImg.style.opacity = "1";
    
    // Pulsate background flash on change
    fanImg.parentNode.style.backgroundColor = "rgba(0, 0, 0, 0.15)";
    setTimeout(() => {
      fanImg.parentNode.style.backgroundColor = "";
    }, 200);
  }
}

/* ==========================================================================
   5. MAP DRAGGING, ECO & ZOOM
   ========================================================================== */
function initMapDrag() {
  const mapBg = document.getElementById("map-bg");
  
  // Set default background position / scale
  updateMapTransform();
  
  mapBg.addEventListener("mousedown", (e) => {
    state.isDraggingMap = true;
    state.dragStartX = e.clientX - state.mapOffsetX;
    state.dragStartY = e.clientY - state.mapOffsetY;
    mapBg.style.transition = "none"; // Disable animation while dragging
  });
  
  window.addEventListener("mousemove", (e) => {
    if (!state.isDraggingMap) return;
    
    const newX = e.clientX - state.dragStartX;
    const newY = e.clientY - state.dragStartY;
    
    const mapCard = document.getElementById("map-card");
    const w = mapCard.clientWidth || 500;
    const h = mapCard.clientHeight || 300;
    
    const maxDragX = Math.max(0, (state.zoomLevel - 1) * w / 2);
    const maxDragY = Math.max(0, (state.zoomLevel - 1) * h / 2);
    
    state.mapOffsetX = Math.max(-maxDragX, Math.min(maxDragX, newX));
    state.mapOffsetY = Math.max(-maxDragY, Math.min(maxDragY, newY));
    
    updateMapTransform();
  });
  
  window.addEventListener("mouseup", () => {
    if (state.isDraggingMap) {
      state.isDraggingMap = false;
      mapBg.style.transition = "transform 0.3s ease-out";
    }
  });
}

function updateMapTransform() {
  const mapBg = document.getElementById("map-bg");
  mapBg.style.transform = `translate(${state.mapOffsetX}px, ${state.mapOffsetY}px) scale(${state.zoomLevel})`;
}

function zoomMap(direction) {
  if (typeof L !== 'undefined' && widgetMap) {
    widgetMap.setZoom(widgetMap.getZoom() + direction);
  } else {
    state.zoomLevel = Math.max(1.3, Math.min(3.0, state.zoomLevel + (direction * 0.25)));
    document.getElementById("map-bg").style.transition = "transform 0.4s cubic-bezier(0.25, 0.8, 0.25, 1)";
    updateMapTransform();
  }
}

function resetMapOrientation() {
  if (typeof L !== 'undefined' && widgetMap) {
    widgetMap.setView(MAP_CENTER, 15);
  } else {
    state.zoomLevel = 1.5;
    state.mapOffsetX = 0;
    state.mapOffsetY = 0;
    document.getElementById("map-bg").style.transition = "transform 0.5s cubic-bezier(0.25, 0.8, 0.25, 1)";
    updateMapTransform();
  }
  
  // Animate compass rotation as feedback
  const compass = document.querySelector(".map-btn img");
  if (compass) {
    compass.style.transform = "rotate(360deg)";
    setTimeout(() => {
      compass.style.transform = "";
    }, 500);
  }
}

function toggleEcoMode() {
  if (state.driveMode === 'ECO') {
    syncDrivingMode('Comfort');
  } else {
    syncDrivingMode('ECO');
  }
}

function syncDrivingMode(mode) {
  state.driveMode = mode;
  
  // Set ecoMode boolean in state to sync map features
  state.ecoMode = (mode === 'ECO');
  
  // Update map badge button (#eco-badge-btn) text & styles
  const ecoBadge = document.getElementById("eco-badge-btn");
  if (ecoBadge) {
    ecoBadge.textContent = mode.toUpperCase();
    if (mode === 'ECO') {
      ecoBadge.style.backgroundColor = "#00e676";
      ecoBadge.style.color = "white";
      ecoBadge.style.fontWeight = "bold";
      ecoBadge.style.boxShadow = "0 0 12px rgba(0,230,118,0.5)";
    } else if (mode === 'Comfort') {
      ecoBadge.style.backgroundColor = "#1a73e8";
      ecoBadge.style.color = "white";
      ecoBadge.style.fontWeight = "bold";
      ecoBadge.style.boxShadow = "0 0 12px rgba(26,115,232,0.5)";
    } else if (mode === 'Sport') {
      ecoBadge.style.backgroundColor = "#ff1744";
      ecoBadge.style.color = "white";
      ecoBadge.style.fontWeight = "bold";
      ecoBadge.style.boxShadow = "0 0 12px rgba(255,23,68,0.5)";
    } else {
      ecoBadge.style.backgroundColor = "";
      ecoBadge.style.color = "";
      ecoBadge.style.fontWeight = "";
      ecoBadge.style.boxShadow = "";
    }
  }

  // Update Climate eco toggle sync if applicable
  const climateEcoBtn = document.getElementById("climate-eco-btn");
  if (climateEcoBtn) {
    if (mode === 'ECO') {
      climateEcoBtn.classList.add("active");
    } else {
      climateEcoBtn.classList.remove("active");
    }
  }

  // Sync Control Center drive mode buttons highlight
  const ccModes = ['eco', 'comfort', 'sport'];
  ccModes.forEach(m => {
    const el = document.getElementById(`cc-mode-${m}`);
    if (el) {
      if (m === mode.toLowerCase()) {
        el.classList.add("active");
      } else {
        el.classList.remove("active");
      }
    }
  });

  // Sync Settings Panel Driving Tab mode buttons highlight
  const settingsPanel = document.getElementById("settings-tab-driving");
  if (settingsPanel) {
    const cards = settingsPanel.querySelectorAll(".mode-card");
    cards.forEach(card => {
      if (card.textContent.trim().toUpperCase() === mode.toUpperCase()) {
        card.classList.add("active");
      } else {
        card.classList.remove("active");
      }
    });
  }

  // Sync settings checkbox if it exists
  const settingsEcoChk = document.getElementById("settings-eco-checkbox");
  if (settingsEcoChk) {
    settingsEcoChk.checked = (mode === 'ECO');
  }

  // Show a notification
  showNotification("🚗", "Driving Mode: " + mode);
}

function cycleDrivingMode() {
  let nextMode = 'ECO';
  if (state.driveMode === 'ECO') {
    nextMode = 'Comfort';
  } else if (state.driveMode === 'Comfort') {
    nextMode = 'Sport';
  } else if (state.driveMode === 'Sport') {
    nextMode = 'ECO';
  }
  syncDrivingMode(nextMode);
}

function triggerMapSearch() {
  const query = prompt("Search for destination:", "Jalan Kota Samarahan");
  if (query) {
    document.getElementById("nav-street-text").textContent = query;
    document.getElementById("nav-distance-text").textContent = (Math.floor(Math.random() * 15) + 1) + "km";
    
    // Simulate navigation route recalculate animation
    const navPanel = document.getElementById("nav-panel");
    navPanel.style.transform = "scale(0.95)";
    setTimeout(() => {
      navPanel.style.transform = "scale(1)";
    }, 200);
  }
}

function simulateNavigation() {
  openNavigationModal();
}

/* ==========================================================================
   6. BATTERY & CHARGING STATES
   ========================================================================== */
let batteryChargeInterval = null;

function updateChargingSpecs(pct) {
  const specsContainer = document.getElementById("battery-charging-specs");
  const subText = document.getElementById("battery-details-sub");
  
  if (!specsContainer || !subText) return;
  
  if (state.batteryCharging) {
    // 1. Calculate tapering charging power (kW)
    let rate;
    if (pct < 40) {
      rate = 250 - Math.round((pct / 40) * 30); // 250 to 220 kW
    } else if (pct < 70) {
      rate = 220 - Math.round(((pct - 40) / 30) * 100); // 220 to 120 kW
    } else if (pct < 85) {
      rate = 120 - Math.round(((pct - 70) / 15) * 70); // 120 to 50 kW
    } else {
      rate = Math.max(12, 50 - Math.round(((pct - 85) / 15) * 38)); // 50 to 12 kW
    }
    
    // 2. Calculate remaining time
    let timeText = "";
    if (pct < state.chargeLimit) {
      const mins = Math.max(1, Math.round((state.chargeLimit - pct) * (1.1 - (pct / 200))));
      timeText = `${mins}m to ${state.chargeLimit}%`;
    } else if (pct < 100) {
      const mins = Math.max(1, Math.round((100 - pct) * (1.8 + (pct - 80) * 0.08)));
      timeText = `${mins}m to full`;
    } else {
      timeText = "Fully Charged";
    }
    
    // 3. Update the specs container HTML
    specsContainer.innerHTML = `
      <span class="charging-rate">⚡ ${rate} kW</span>
      <span class="charging-time-left">${timeText}</span>
    `;
    
    // Show specs container
    specsContainer.style.display = "flex";
    
    // 4. Update battery details subtext with charging status and dynamic temp
    const temp = Math.min(42, 28 + Math.round((pct / 100) * 8));
    subText.innerHTML = `Supercharging • ${temp}°C`;
  } else {
    // Hide specs container
    specsContainer.style.display = "none";
    // Restore normal subtext
    subText.innerHTML = `Limit: ${state.chargeLimit}% • Temp: 28°C`;
  }
}

function toggleChargingState() {
  state.batteryCharging = !state.batteryCharging;
  const fill = document.getElementById("battery-fill");
  const card = document.getElementById("battery-card");
  
  if (card) card.classList.toggle("charging", state.batteryCharging);
  
  if (state.batteryCharging) {
    if (fill) fill.classList.add("charging");
    
    // Update immediately on toggle
    updateChargingSpecs(state.batteryPct);
    
    // Start charging increment simulation
    batteryChargeInterval = setInterval(() => {
      const targetLimit = state.batteryPct < state.chargeLimit ? state.chargeLimit : 100;
      
      if (state.batteryPct < targetLimit) {
        state.batteryPct++;
        updateGlobalBatteryUI(state.batteryPct);
        updateChargingSpecs(state.batteryPct);
      } else {
        toggleChargingState(); // Reached target!
      }
    }, 1000);
  } else {
    if (fill) fill.classList.remove("charging");
    clearInterval(batteryChargeInterval);
    batteryChargeInterval = null;
    
    updateChargingSpecs(state.batteryPct);
  }
}

function updateGlobalBatteryUI(pctVal) {
  // Update main dashboard percentage text
  const pctTextEl = document.getElementById("battery-pct-text");
  if (pctTextEl) {
    pctTextEl.innerHTML = `${pctVal}<span>%</span>`;
  }
  
  // Update sidebar battery badge
  const sidebarBatEl = document.getElementById("nav-bat-val");
  if (sidebarBatEl) {
    sidebarBatEl.textContent = `${pctVal}%`;
  }
  
  // Update remaining range
  const remainingEl = document.getElementById("battery-remaining-text");
  if (remainingEl) {
    remainingEl.textContent = `${Math.round(pctVal * 3.23)} km Remaining`;
  }
  
  // Update fill bar
  updateBatteryFill(pctVal);
  
  // Handle battery under 30% warning and ev-charger card update
  const fill = document.getElementById("battery-fill");
  const subText = document.getElementById("battery-details-sub");
  const batteryCard = document.getElementById("battery-card");
  
  const chargerCard = document.querySelector(".ev-charger-card");
  const chargerBadge = document.querySelector(".charger-badge");
  const chargerStatus = document.querySelector(".charger-status-text");
  
  if (pctVal < 30) {
    if (fill) fill.classList.add("low");
    if (batteryCard) batteryCard.classList.add("low");
    if (subText) {
      if (state.batteryCharging) {
        updateChargingSpecs(pctVal);
      } else {
        subText.innerHTML = `<span style="color: #ff5252; font-weight: 700; animation: blink 1.2s infinite alternate;">⚠️ Low Battery - Please Charge!</span>`;
      }
    }
    
    // Low battery charger card warning state
    if (chargerCard) chargerCard.classList.add("low-battery");
    if (chargerBadge) {
      chargerBadge.textContent = "⚠️ LOW BATTERY";
    }
    if (chargerStatus) {
      chargerStatus.textContent = "Looking for nearby charging...";
    }
  } else {
    if (fill) fill.classList.remove("low");
    if (batteryCard) batteryCard.classList.remove("low");
    if (subText) {
      if (state.batteryCharging) {
        updateChargingSpecs(pctVal);
      } else {
        subText.innerHTML = `Limit: ${state.chargeLimit}% • Temp: 28°C`;
      }
    }
    
    // Normal charger card state
    if (chargerCard) chargerCard.classList.remove("low-battery");
    if (chargerBadge) {
      chargerBadge.textContent = "EV CHARGING";
    }
    if (chargerStatus) {
      chargerStatus.textContent = "Available Now";
    }
  }
  
  // Update sleep overlay battery indicator
  const sleepPctEl = document.getElementById("sleep-battery-pct");
  const sleepStatusEl = document.getElementById("sleep-battery-status-text");
  const sleepFillEl = document.getElementById("sleep-battery-fill");
  
  if (sleepPctEl) {
    sleepPctEl.textContent = `${pctVal}%`;
  }
  
  if (sleepFillEl) {
    sleepFillEl.style.width = `${pctVal}%`;
    
    // Manage sleep fill color classes
    if (pctVal < 30) {
      sleepFillEl.classList.add("low");
    } else {
      sleepFillEl.classList.remove("low");
    }
    
    if (state.batteryCharging) {
      sleepFillEl.classList.add("charging");
    } else {
      sleepFillEl.classList.remove("charging");
    }
  }
  
  if (sleepStatusEl) {
    if (state.batteryCharging) {
      if (pctVal < state.chargeLimit) {
        const mins = Math.max(1, Math.round((state.chargeLimit - pctVal) * (1.1 - (pctVal / 200))));
        sleepStatusEl.textContent = `Supercharging • ${mins}m to ${state.chargeLimit}%`;
      } else if (pctVal < 100) {
        const mins = Math.max(1, Math.round((100 - pctVal) * (1.8 + (pctVal - 80) * 0.08)));
        sleepStatusEl.textContent = `Supercharging • ${mins}m to full`;
      } else {
        sleepStatusEl.textContent = `Fully Charged`;
      }
    } else {
      if (pctVal < 30) {
        sleepStatusEl.innerHTML = `<span style="color: #ff5252; font-weight: 600;">⚠️ Low Battery - Plug in to Charge</span>`;
      } else {
        sleepStatusEl.textContent = `${Math.round(pctVal * 3.23)} km Remaining`;
      }
    }
  }
}

function updateBatteryFill(pctVal) {
  const fill = document.getElementById("battery-fill");
  if (fill) {
    fill.style.height = `${pctVal}%`;
  }
}

function adjustChargeLimit(val) {
  state.chargeLimit = parseInt(val);
  
  // Update settings label and slider input value
  const label = document.getElementById("settings-charge-limit-value");
  if (label) label.textContent = `${val}%`;
  
  const slider = document.getElementById("charge-limit-slider");
  if (slider) slider.value = val;
  
  // Update battery limit line height
  const limitLine = document.querySelector(".battery-limit-line");
  if (limitLine) {
    limitLine.style.bottom = `${val}%`;
  }
  
  // Update battery details subtext
  const subText = document.getElementById("battery-details-sub");
  if (subText) {
    if (state.batteryCharging) {
      const pctVal = parseInt(document.getElementById("battery-pct-text").textContent);
      updateChargingSpecs(pctVal);
    } else {
      subText.innerHTML = `Limit: ${val}% • Temp: 28°C`;
    }
  }
}

/* ==========================================================================
   7. AUTOPILOT CONTROL
   ========================================================================== */
function toggleAutopilot() {
  state.autopilotActive = !state.autopilotActive;
  const btn = document.getElementById("autopilot-btn");
  
  if (state.autopilotActive) {
    btn.classList.add("active");
    
    // Flash autopilot toggle sound indicator visual
    const notification = document.createElement("div");
    notification.style.position = "absolute";
    notification.style.top = "20px";
    notification.style.left = "50%";
    notification.style.transform = "translateX(-50%)";
    notification.style.backgroundColor = "#1a73e8";
    notification.style.color = "white";
    notification.style.padding = "10px 24px";
    notification.style.borderRadius = "30px";
    notification.style.fontWeight = "bold";
    notification.style.zIndex = "100";
    notification.style.boxShadow = "0 4px 15px rgba(0,0,0,0.2)";
    notification.textContent = "Autopilot System Activated";
    notification.style.pointerEvents = "none";
    notification.style.transition = "opacity 0.5s";
    
    document.getElementById("dashboard").appendChild(notification);
    
    setTimeout(() => {
      notification.style.opacity = "0";
      setTimeout(() => notification.remove(), 500);
    }, 1500);
    
  } else {
    btn.classList.remove("active");
  }
}

/* ==========================================================================
   8. TIRE PRESSURE INTERACTIVITY
   ========================================================================== */
function updateTirePressureUI() {
  const tires = ['fl', 'fr', 'rl', 'rr'];
  
  tires.forEach(tire => {
    const psiVal = state.tirePressures[tire];
    const el = document.getElementById(`tp-${tire}`);
    const displayEl = document.getElementById(`tire-val-${tire}`);
    const settingsDisplayEl = document.getElementById(`tire-val-${tire}-settings`);
    
    if (el) el.textContent = `${psiVal} psi`;
    if (displayEl) displayEl.textContent = psiVal;
    if (settingsDisplayEl) settingsDisplayEl.textContent = psiVal;
    
    // Low pressure < 20 or Over pressure > 35 alert
    if (psiVal < 20 || psiVal > 35) {
      if (el) el.classList.add("warning");
    } else {
      if (el) el.classList.remove("warning");
    }
  });
}

function adjustTirePressure(tire) {
  // Focus settings and open My Vehicle tab
  toggleSettingsModal();
  setTimeout(() => {
    const tabBtn = document.querySelector(".settings-tab[onclick*='myvehicle']");
    if (tabBtn) tabBtn.click();
  }, 100);
}

function modifyTireVal(tire, change) {
  state.tirePressures[tire] = Math.max(10, Math.min(45, state.tirePressures[tire] + change));
  updateTirePressureUI();
}

/* ==========================================================================
   9. WEATHER SYSTEM
   ========================================================================== */
let isCelsius = true;

function toggleWeatherUnit() {
  isCelsius = !isCelsius;
  
  const tempEl = document.getElementById("weather-temp-text");
  const windEl = document.getElementById("weather-wind-text");
  
  if (isCelsius) {
    tempEl.innerHTML = `30<span class="weather-unit" id="weather-unit-text">°C</span>`;
    windEl.textContent = "36 km / h";
  } else {
    tempEl.innerHTML = `86<span class="weather-unit" id="weather-unit-text">°F</span>`;
    windEl.textContent = "22.4 mph";
  }
}

/* ==========================================================================
   10. APP GRID & VEHICLE SETTINGS MODALS
   ========================================================================== */
function toggleAppLauncherPage() {
  const page = document.getElementById("app-launcher-page");
  const launcherBtn = document.getElementById("app-launcher-btn");
  if (!page) return;
  
  const isActive = page.classList.contains("active");
  
  // Close all other overlays/modals
  closeAllModals();
  
  if (!isActive) {
    page.classList.add("active");
    if (launcherBtn) launcherBtn.classList.add("active");
  }
}

function toggleSettingsModal() {
  closeAllModals();
  const modal = document.getElementById("settings-modal");
  
  modal.classList.toggle("active");
}

function closeAllModals(closeNav = false, keepLauncher = false) {
  if (!keepLauncher) {
    const appLauncherPage = document.getElementById("app-launcher-page");
    if (appLauncherPage) appLauncherPage.classList.remove("active");
    const launcherBtn = document.getElementById("app-launcher-btn");
    if (launcherBtn) launcherBtn.classList.remove("active");
  }

  const settingsModal = document.getElementById("settings-modal");
  if (settingsModal) settingsModal.classList.remove("active");
  const wifiModal = document.getElementById("wifi-modal");
  if (wifiModal) wifiModal.classList.remove("active");
  const bluetoothModal = document.getElementById("bluetooth-modal");
  if (bluetoothModal) bluetoothModal.classList.remove("active");
  const profileModal = document.getElementById("profile-modal");
  if (profileModal) profileModal.classList.remove("active");
  
  if (closeNav) {
    const navModal = document.getElementById("navigation-modal");
    if (navModal) navModal.classList.remove("active");
    const dashboard = document.getElementById("dashboard");
    if (dashboard) {
      dashboard.classList.remove("nav-active-brightness-override");
    }
  }
  
  document.getElementById("modal-backdrop").classList.remove("active");
  
  // Close Climate Overlay and reset active fan button
  const climateOverlay = document.getElementById("climate-overlay");
  if (climateOverlay) climateOverlay.classList.remove("active");
  const fanBtn = document.querySelector(".fan-icon-btn");
  if (fanBtn) fanBtn.classList.remove("active");

  // Close Notification Panel
  const notifPanel = document.getElementById("notification-panel");
  if (notifPanel) notifPanel.classList.remove("active");

  // Close Control Center
  const cc = document.getElementById("control-center");
  if (cc) cc.classList.remove("active");
  const trigger = document.getElementById("topbar-slide-trigger");
  if (trigger) trigger.classList.remove("active");
}

function returnToHome() {
  closeAllModals(true);
  // Animate grid dashboard reset as verification
  const elements = document.querySelectorAll(".top-row section, .bottom-row section");
  elements.forEach((el, index) => {
    el.style.transform = "scale(0.95)";
    setTimeout(() => {
      el.style.transform = "";
    }, 150 + index * 50);
  });
}

function triggerBackButton() {
  // Simply go back by closing active overlays or resetting
  closeAllModals();
}

function openLauncherApp(appName) {
  if (appName === 'Phone') {
    // Preserve launcher background!
    toggleBluetoothModal();
  } else {
    closeAllModals(true);
    
    if (appName === 'Settings') {
      toggleSettingsModal();
    } else if (appName === 'Climate') {
      toggleClimateOverlay();
    } else if (appName === 'Charging') {
      routeToNearestCharger();
    } else if (appName === 'Navigation') {
      openNavigationModal();
    } else {
    // Show a premium in-app visual feedback instead of raw alert
    const notification = document.createElement("div");
    notification.style.position = "absolute";
    notification.style.top = "20px";
    notification.style.left = "50%";
    notification.style.transform = "translateX(-50%)";
    notification.style.backgroundColor = "rgba(14, 18, 54, 0.95)";
    notification.style.border = "1px solid rgba(255, 255, 255, 0.12)";
    notification.style.color = "white";
    notification.style.padding = "12px 28px";
    notification.style.borderRadius = "30px";
    notification.style.fontWeight = "bold";
    notification.style.zIndex = "100";
    notification.style.boxShadow = "0 4px 15px rgba(0,0,0,0.3)";
    notification.innerHTML = `Loading <strong>${appName}</strong> Application...`;
    notification.style.pointerEvents = "none";
    notification.style.transition = "opacity 0.5s";
    
    document.getElementById("dashboard").appendChild(notification);
    
    setTimeout(() => {
      notification.style.opacity = "0";
      setTimeout(() => notification.remove(), 500);
    }, 1500);
  }
}
}

/* Modal Inner Navigation Controls (New Fullscreen Sidebar) */
function switchSettingsTabNew(event, tabId) {
  // Deactivate all tabs
  const tabs = document.querySelectorAll(".settings-sidebar .settings-tab");
  tabs.forEach(tab => tab.classList.remove("active"));
  
  // Deactivate all panels
  const panels = document.querySelectorAll(".settings-panel");
  panels.forEach(panel => panel.classList.remove("active"));
  
  // Activate target tab (handle clicks on SVGs or text safely)
  const clickedTab = event.currentTarget || event.target.closest('.settings-tab');
  if (clickedTab) clickedTab.classList.add("active");
  
  // Activate target panel
  const targetPanel = document.getElementById(`settings-tab-${tabId}`);
  if (targetPanel) targetPanel.classList.add("active");
  
  // Synchronize driving tab eco toggle state
  if (tabId === 'driving') {
    const ecoCheckbox = document.getElementById("settings-eco-checkbox");
    if (ecoCheckbox) ecoCheckbox.checked = state.ecoMode;
  }
}

/* Interactive Car Door Hotspots */
function updateHotspotUI(part) {
  const btn = document.getElementById(`hotspot-door-${part}`) || document.getElementById(`hotspot-${part}`);
  if (!btn) return;
  
  const isOpen = state.carDoors[part];
  if (isOpen) {
    btn.classList.add("active-open");
    if (part === 'frunk') {
      btn.innerHTML = `<svg class="hotspot-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 20l8-16 8 16H4z"></path></svg>`;
    } else if (part === 'trunk') {
      btn.innerHTML = `<svg class="hotspot-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 20H4v-8l8-4 8 4v8z"></path></svg>`;
    } else {
      // Open / Unlocked padlock icon
      btn.innerHTML = `<svg class="hotspot-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>`;
    }
  } else {
    btn.classList.remove("active-open");
    if (part === 'frunk') {
      btn.innerHTML = `<svg class="hotspot-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 20l8-16 8 16H4z"></path></svg>`;
    } else if (part === 'trunk') {
      btn.innerHTML = `<svg class="hotspot-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 20H4v-8l8-4 8 4v8z"></path></svg>`;
    } else {
      // Closed / Locked padlock icon
      btn.innerHTML = `<svg class="hotspot-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;
    }
  }
}

function toggleCarPart(part) {
  state.carDoors[part] = !state.carDoors[part];
  updateHotspotUI(part);
  
  // Visual feedback: scale the car image slightly when doors are open
  const carImg = document.getElementById("settings-car-image");
  if (carImg) {
    const anyOpen = Object.keys(state.carDoors).some(k => state.carDoors[k]);
    if (anyOpen) {
      carImg.style.transform = "scale(1.02)";
    } else {
      carImg.style.transform = "scale(1)";
    }
  }
  
  updateCarStatusIndicator();
}

function updateCarStatusIndicator() {
  const parts = ['fl', 'fr', 'rl', 'rr', 'frunk', 'trunk'];
  const openParts = parts.filter(p => state.carDoors[p]);
  const statusEl = document.getElementById("settings-car-status");
  
  if (statusEl) {
    if (openParts.length === 0) {
      statusEl.textContent = "Vehicle doors secured";
      statusEl.style.color = "";
      
      const lockAllBtn = document.getElementById("lock-all-btn");
      if (lockAllBtn) lockAllBtn.textContent = "Lock Doors";
    } else {
      const names = {
        fl: "FL Door",
        fr: "FR Door",
        rl: "RL Door",
        rr: "RR Door",
        frunk: "Frunk",
        trunk: "Trunk"
      };
      const namesText = openParts.map(p => names[p]).join(", ");
      statusEl.textContent = `${namesText} Open`;
      statusEl.style.color = "#d32f2f";
      
      const lockAllBtn = document.getElementById("lock-all-btn");
      if (lockAllBtn) lockAllBtn.textContent = "Close & Lock";
    }
  }
}

function toggleAllDoors() {
  const parts = ['fl', 'fr', 'rl', 'rr', 'frunk', 'trunk'];
  const anyOpen = parts.some(p => state.carDoors[p]);
  
  parts.forEach(p => {
    // If any open, close all. If all closed, open passenger doors (fl, fr, rl, rr)
    if (anyOpen) {
      state.carDoors[p] = false;
    } else {
      if (p !== 'frunk' && p !== 'trunk') {
        state.carDoors[p] = true;
      }
    }
    updateHotspotUI(p);
  });
  
  updateCarStatusIndicator();
}

/* Settings Options Selector Triggers */
function selectSteering(mode, btnEl) {
  deactivateSiblings(btnEl);
  btnEl.classList.add("active");
  console.log("Steering mode updated to:", mode);
}

function selectHeadlights(mode, btnEl) {
  deactivateSiblings(btnEl);
  btnEl.classList.add("active");
  console.log("Headlight state updated to:", mode);
  
  // Headlight visual glow feedback on settings car
  const carImg = document.getElementById("settings-car-image");
  if (carImg) {
    if (mode === "On" || mode === "Auto") {
      carImg.style.filter = "drop-shadow(0 0 15px rgba(255, 235, 59, 0.45))";
    } else {
      carImg.style.filter = "";
    }
  }
}

function selectSpeedLimit(mode, btnEl) {
  deactivateSiblings(btnEl);
  btnEl.classList.add("active");
  console.log("Speed Limit state updated to:", mode);
}

function deactivateSiblings(el) {
  const options = el.parentNode.querySelectorAll(".selector-option");
  options.forEach(opt => opt.classList.remove("active"));
}

function toggleAmbientLighting(checked) {
  console.log("Ambient Lighting:", checked ? "ON" : "OFF");
  const dashboard = document.getElementById("dashboard");
  if (checked) {
    dashboard.style.boxShadow = "0 25px 60px rgba(26, 115, 232, 0.4)";
  } else {
    dashboard.style.boxShadow = "0 25px 60px rgba(0,0,0,0.3)";
  }
}

function toggleAmbientLightingSettings(checked) {
  toggleAmbientLighting(checked);
  // Keep the other ambient light toggle in sync if it exists
  const toggle = document.getElementById("ambient-light-toggle");
  if (toggle) toggle.checked = checked;
}

function toggleEcoModeSettings(checked) {
  syncDrivingMode(checked ? 'ECO' : 'Comfort');
}

function toggleAutosteerConfig(checked) {
  console.log("Autosteer System Configured:", checked);
}

function toggleAutosteerSettings(checked) {
  toggleAutosteerConfig(checked);
  // Keep the autosteer configuration toggle in sync
  const toggle = document.getElementById("autosteer-toggle");
  if (toggle) toggle.checked = checked;
}

/* Premium Light/Dark Theme Switcher */
function setDashboardTheme(theme) {
  const dashboard = document.getElementById("dashboard");
  const autoPill = document.getElementById("display-theme-auto");
  const lightPill = document.getElementById("display-theme-light");
  const darkPill = document.getElementById("display-theme-dark");
  
  if (theme === 'dark') {
    dashboard.classList.add("dark-theme");
    if (darkPill) {
      deactivateSiblingsWithClass(darkPill, "pill-option");
      darkPill.classList.add("active");
    }
    if (typeof L !== 'undefined' && state.mapStyle !== 'satellite') {
      setMapStyle('dark');
    }
  } else {
    dashboard.classList.remove("dark-theme");
    if (lightPill) {
      deactivateSiblingsWithClass(lightPill, "pill-option");
      lightPill.classList.add("active");
    }
    if (typeof L !== 'undefined' && state.mapStyle !== 'satellite') {
      setMapStyle('light');
    }
  }
  console.log("Theme switched to:", theme);
}

/* Mockup-Specific Interactive Controls (HCI Optimized) */
function selectSearchMode(mode, btnEl) {
  deactivateSiblingsWithClass(btnEl, "pill-option");
  btnEl.classList.add("active");
  console.log("Search Mode:", mode);
}

function toggleProximityUnlock(checked) {
  console.log("Proximity Unlock toggle:", checked);
}

function toggleProximityLock(checked) {
  console.log("Proximity Lock toggle:", checked);
}

function triggerPowerOff() {
  toggleScreenSleep();
}

function selectDrivingMode(mode, btnEl) {
  syncDrivingMode(mode);
}

function selectEnergyRegen(mode, btnEl) {
  deactivateSiblingsWithClass(btnEl, "pill-option");
  btnEl.classList.add("active");
  console.log("Energy Regen Mode:", mode);
}

function toggleFogLight() {
  const btn = document.getElementById("fog-light-btn");
  if (btn) {
    btn.classList.toggle("active");
    if (btn.classList.contains("active")) {
      btn.style.backgroundColor = "#1a73e8";
      btn.style.color = "#ffffff";
    } else {
      btn.style.backgroundColor = "";
      btn.style.color = "";
    }
  }
}

function updateSliderLabel(labelId, val, options) {
  console.log(`Slider ${labelId} updated to value: ${options[val]}`);
}

function triggerReadingLights(status) {
  console.log("Reading lights:", status ? "ON" : "OFF");
  alert(`Reading lights turned ${status ? 'ON' : 'OFF'}`);
}

function selectThemePill(theme, btnEl) {
  deactivateSiblingsWithClass(btnEl, "pill-option");
  btnEl.classList.add("active");
  if (theme !== 'auto') {
    setDashboardTheme(theme);
  }
}

function selectTempUnit(unit, btnEl) {
  deactivateSiblingsWithClass(btnEl, "pill-option");
  btnEl.classList.add("active");
  console.log("Temp Unit:", unit);
}

function selectDistanceUnit(unit, btnEl) {
  deactivateSiblingsWithClass(btnEl, "pill-option");
  btnEl.classList.add("active");
  console.log("Distance Unit:", unit);
}

function selectTimeUnit(unit, btnEl) {
  deactivateSiblingsWithClass(btnEl, "pill-option");
  btnEl.classList.add("active");
  console.log("Time Unit:", unit);
}

function deactivateSiblingsWithClass(el, className) {
  const options = el.parentNode.querySelectorAll(`.${className}`);
  options.forEach(opt => opt.classList.remove("active"));
}


function routeToNearestCharger() {
  // Open the fullscreen map navigation overlay
  openNavigationModal();
  
  // Trigger destination search and routing simulation
  setTimeout(() => {
    triggerDestinationNav("Shell Recharge Samarahan");
  }, 500);
  
  // Simulate slots checking animation on the home screen widget card
  const slotsText = document.getElementById("charger-slots-text");
  const bar = document.getElementById("charger-progress-bar");
  
  if (slotsText && bar) {
    slotsText.textContent = "Checking...";
    bar.style.strokeDashoffset = "201.06"; // Empty state
    
    setTimeout(() => {
      // Complete animation with 5/6 available slots (offset = 33.51)
      slotsText.textContent = "5/6";
      bar.style.strokeDashoffset = "33.51";
    }, 800);
  }

  console.log("Routing to nearest EV Charger...");
}

/* ==========================================================================
   11. WI-FI MODAL SYSTEM & CONNECTIVITY
   ========================================================================== */

// Wi-Fi network definitions
state.wifiNetworks = [
  { ssid: "Samarahan_Highspeed_5G", secure: true, connected: true, signal: 4 },
  { ssid: "Shell_Recharge_WiFi", secure: true, connected: false, signal: 4 },
  { ssid: "UNIMAS_Campus_Net", secure: true, connected: false, signal: 3 },
  { ssid: "Tesla_Supercharger_Free", secure: false, connected: false, signal: 4 },
  { ssid: "Guest_Network", secure: false, connected: false, signal: 2 }
];
state.connectingSsid = "";

function toggleWifiModal() {
  const modal = document.getElementById("wifi-modal");
  const backdrop = document.getElementById("modal-backdrop");
  
  if (modal && backdrop) {
    const wasActive = modal.classList.contains("active");
    
    // Check if App Launcher page is active in background
    const launcherPage = document.getElementById("app-launcher-page");
    const keepLauncher = launcherPage && launcherPage.classList.contains("active");
    
    closeAllModals(false, keepLauncher);
    
    if (!wasActive) {
      modal.classList.add("active");
      backdrop.classList.add("active");
      renderWifiList();
    }
  }
}

function renderWifiList() {
  const connectedStatus = document.getElementById("wifi-connected-status");
  const connectedBox = document.getElementById("wifi-net-connected");
  const availableList = document.getElementById("wifi-available-list");
  const listWrapper = document.getElementById("wifi-networks-list");
  const disabledScreen = document.getElementById("wifi-disabled-screen");
  const wifiToggle = document.getElementById("wifi-toggle-checkbox");
  const topbarWifi = document.getElementById("topbar-wifi-icon");
  const topbarMsg = document.getElementById("topbar-center-msg");
  
  // Update toggle UI to match state
  if (wifiToggle) wifiToggle.checked = state.wifiEnabled;
  
  if (!state.wifiEnabled) {
    // Wi-Fi is disabled
    if (listWrapper) listWrapper.style.display = "none";
    if (disabledScreen) disabledScreen.style.display = "flex";
    if (connectedStatus) connectedStatus.textContent = "Wi-Fi is turned off";
    if (topbarWifi) {
      topbarWifi.classList.remove("active");
      topbarWifi.classList.add("inactive");
    }
    if (topbarMsg) topbarMsg.textContent = "Wi-Fi Off";
    return;
  }
  
  // Wi-Fi is enabled
  if (listWrapper) listWrapper.style.display = "block";
  if (disabledScreen) disabledScreen.style.display = "none";
  if (topbarWifi) {
    topbarWifi.classList.add("active");
    topbarWifi.classList.remove("inactive");
  }
  
  // Find connected network
  const connectedNet = state.wifiNetworks.find(n => n.connected);
  
  if (connectedNet) {
    state.connectedWifi = connectedNet.ssid;
    if (connectedStatus) connectedStatus.textContent = `Connected to ${connectedNet.ssid}`;
    if (topbarMsg) topbarMsg.textContent = "They are very"; // Restore center message
    
    // Render connected box
    if (connectedBox) {
      connectedBox.style.display = "flex";
      connectedBox.innerHTML = `
        <div class="wifi-net-info">
          <span class="wifi-net-icon-glyph">📶</span>
          <div class="wifi-net-name-group">
            <span class="wifi-net-name">${connectedNet.ssid}</span>
            <span class="wifi-net-status">Connected</span>
          </div>
        </div>
        <button class="wifi-connect-btn disconnect" onclick="disconnectWifi()">Disconnect</button>
      `;
    }
  } else {
    state.connectedWifi = null;
    if (connectedStatus) connectedStatus.textContent = "Not connected";
    if (topbarMsg) topbarMsg.textContent = "No Wi-Fi Connection";
    if (connectedBox) connectedBox.style.display = "none";
  }
  
  // Render available networks list
  if (availableList) {
    availableList.innerHTML = "";
    
    const availableNets = state.wifiNetworks.filter(n => !n.connected);
    
    availableNets.forEach(net => {
      const isConnecting = state.connectingSsid === net.ssid;
      const buttonText = isConnecting ? "Connecting..." : "Connect";
      const buttonDisabled = isConnecting ? "disabled style='opacity: 0.6;'" : "";
      
      const lockIcon = net.secure ? `<span class="wifi-lock-glyph">🔒</span>` : `<span class="wifi-badge-open">OPEN</span>`;
      
      const item = document.createElement("div");
      item.className = "wifi-network-item";
      item.onclick = isConnecting ? null : () => connectWifiNetwork(net.ssid, net.secure);
      
      item.innerHTML = `
        <div class="wifi-net-info">
          <span class="wifi-net-icon-glyph" style="color: ${net.signal > 2 ? '#1a73e8' : '#888'};">📶</span>
          <span class="wifi-net-name">${net.ssid}</span>
        </div>
        <div class="wifi-net-actions">
          ${lockIcon}
          <button class="wifi-connect-btn" ${buttonDisabled}>${buttonText}</button>
        </div>
      `;
      availableList.appendChild(item);
    });
  }
}

function toggleWifiState(checked) {
  state.wifiEnabled = checked;
  if (!checked) {
    // Disconnect active
    state.wifiNetworks.forEach(n => n.connected = false);
    state.connectedWifi = null;
    showNotification("📡", "Connection lost. Switched to offline navigation.");
  }
  renderWifiList();
  updateOfflineNavStatus();
}

function disconnectWifi() {
  state.wifiNetworks.forEach(n => n.connected = false);
  state.connectedWifi = null;
  showNotification("📡", "Connection lost. Switched to offline navigation.");
  renderWifiList();
  updateOfflineNavStatus();
}

function connectWifiNetwork(ssid, isSecure) {
  if (state.connectingSsid) return; // Wait for active connection
  
  if (isSecure) {
    // Open password prompt overlay inside WiFi Modal
    state.selectedWifiToConnect = ssid;
    const overlay = document.getElementById("wifi-password-overlay");
    const promptText = document.getElementById("password-prompt-ssid");
    const pwInput = document.getElementById("wifi-pw-input");
    
    if (overlay && promptText && pwInput) {
      promptText.textContent = `Network: ${ssid}`;
      pwInput.value = "";
      overlay.style.display = "flex";
      pwInput.focus();
    }
  } else {
    // Open/unsecure networks connect immediately
    triggerWifiConnection(ssid);
  }
}

function cancelWifiPassword() {
  const overlay = document.getElementById("wifi-password-overlay");
  if (overlay) overlay.style.display = "none";
  state.selectedWifiToConnect = "";
}

function submitWifiPassword() {
  const pwInput = document.getElementById("wifi-pw-input");
  const overlay = document.getElementById("wifi-password-overlay");
  
  if (pwInput && overlay) {
    const password = pwInput.value.trim();
    overlay.style.display = "none";
    
    if (password.length >= 4) {
      triggerWifiConnection(state.selectedWifiToConnect);
    } else {
      alert("Password must be at least 4 characters.");
    }
  }
}

function triggerWifiConnection(ssid) {
  state.connectingSsid = ssid;
  renderWifiList();
  
  // Simulate 1.2-second network joining handshakes
  setTimeout(() => {
    // Set all networks to unconnected
    state.wifiNetworks.forEach(n => n.connected = false);
    
    // Set target network to connected
    const targetNet = state.wifiNetworks.find(n => n.ssid === ssid);
    if (targetNet) {
      targetNet.connected = true;
      state.connectedWifi = ssid;
      showNotification("🌐", "Connection restored. Online maps synced.");
    }
    
    state.connectingSsid = "";
    renderWifiList();
    updateOfflineNavStatus();
  }, 1200);
}

/* ==========================================================================
   12. CLIMATE OVERLAY INTERACTIONS (Tesla-Cabin Mockup)
   ========================================================================== */
function toggleClimateOverlay() {
  const overlay = document.getElementById("climate-overlay");
  const fanBtn = document.querySelector(".fan-icon-btn");
  if (!overlay) return;
  
  const isActive = overlay.classList.contains("active");
  
  // Close all other modal menus/overlays
  closeAllModals();
  
  if (!isActive) {
    overlay.classList.add("active");
    if (fanBtn) fanBtn.classList.add("active");
  }
}

function toggleClimateEco() {
  const btn = document.getElementById("climate-eco-btn");
  if (!btn) return;
  
  btn.classList.toggle("active");
  const isEco = btn.classList.contains("active");
  syncDrivingMode(isEco ? 'ECO' : 'Comfort');
}

function triggerRapidCooling() {
  const coolBtn = document.getElementById("btn-rapid-cooling");
  const warmBtn = document.getElementById("btn-rapid-warming");
  if (!coolBtn) return;
  
  const isActive = coolBtn.classList.toggle("active");
  if (warmBtn) warmBtn.classList.remove("active");
  
  if (isActive) {
    // Clear auto mode
    const autoBtn = document.getElementById("btn-climate-auto");
    if (autoBtn && autoBtn.classList.contains("active")) {
      autoBtn.classList.remove("active");
      if (state.climateAutoInterval) {
        clearInterval(state.climateAutoInterval);
        state.climateAutoInterval = null;
      }
    }

    // Set temp to LO (16)
    state.driverTemp = 16;
    state.passengerTemp = 16;
    document.getElementById("temp-driver").textContent = "16 °c";
    document.getElementById("temp-passenger").textContent = "16 °c";
    
    // Set fan speed to Max (index 4)
    state.fanSpeedIndex = 4;
    document.documentElement.style.setProperty('--fan-speed', state.fanSpeeds[4]);
    const fanImg = document.getElementById("fan-blades-img");
    if (fanImg) fanImg.style.opacity = "1";
    
    // Ensure climate A/C button and power button are active
    const acBtn = document.getElementById("btn-climate-ac");
    if (acBtn) acBtn.classList.add("active");
    
    const powerBtn = document.getElementById("btn-climate-power");
    if (powerBtn) powerBtn.classList.add("active");
  }
}

function triggerRapidWarming() {
  const coolBtn = document.getElementById("btn-rapid-cooling");
  const warmBtn = document.getElementById("btn-rapid-warming");
  if (!warmBtn) return;
  
  const isActive = warmBtn.classList.toggle("active");
  if (coolBtn) coolBtn.classList.remove("active");
  
  if (isActive) {
    // Clear auto mode
    const autoBtn = document.getElementById("btn-climate-auto");
    if (autoBtn && autoBtn.classList.contains("active")) {
      autoBtn.classList.remove("active");
      if (state.climateAutoInterval) {
        clearInterval(state.climateAutoInterval);
        state.climateAutoInterval = null;
      }
    }

    // Set temp to HI (28)
    state.driverTemp = 28;
    state.passengerTemp = 28;
    document.getElementById("temp-driver").textContent = "28 °c";
    document.getElementById("temp-passenger").textContent = "28 °c";
    
    // Set fan speed to Max (index 4)
    state.fanSpeedIndex = 4;
    document.documentElement.style.setProperty('--fan-speed', state.fanSpeeds[4]);
    const fanImg = document.getElementById("fan-blades-img");
    if (fanImg) fanImg.style.opacity = "1";
    
    // Turn off A/C for heating efficiency
    const acBtn = document.getElementById("btn-climate-ac");
    if (acBtn) acBtn.classList.remove("active");
    
    const powerBtn = document.getElementById("btn-climate-power");
    if (powerBtn) powerBtn.classList.add("active");
  }
}

function toggleClimateIconBtn(btnEl) {
  if (btnEl) btnEl.classList.toggle("active");
}

function toggleClimateAuto(btnEl) {
  if (!btnEl) return;
  const isActive = btnEl.classList.toggle("active");
  if (isActive) {
    // Auto climate control: reset to standard
    state.driverTemp = 21;
    state.passengerTemp = 21;
    document.getElementById("temp-driver").textContent = "21 °c";
    document.getElementById("temp-passenger").textContent = "21 °c";
    
    // Slow down fan speed to auto level
    state.fanSpeedIndex = 1;
    document.documentElement.style.setProperty('--fan-speed', state.fanSpeeds[1]);
    
    // Turn A/C on
    const acBtn = document.getElementById("btn-climate-ac");
    if (acBtn) acBtn.classList.add("active");
    
    // Deactivate rapid cooling/warming
    const coolBtn = document.getElementById("btn-rapid-cooling");
    if (coolBtn) coolBtn.classList.remove("active");
    const warmBtn = document.getElementById("btn-rapid-warming");
    if (warmBtn) warmBtn.classList.remove("active");

    // Clear previous interval if any
    if (state.climateAutoInterval) {
      clearInterval(state.climateAutoInterval);
    }
    
    // Set a logical fluctuation interval
    state.climateAutoInterval = setInterval(() => {
      // Logic fluctuation: randomly fluctuate driverTemp and passengerTemp by -1, 0, or 1 °C, within the range of 20 to 22 °C
      const dChange = Math.floor(Math.random() * 3) - 1; // -1, 0, 1
      state.driverTemp = Math.max(20, Math.min(22, state.driverTemp + dChange));
      document.getElementById("temp-driver").textContent = `${state.driverTemp} °c`;
      
      const pChange = Math.floor(Math.random() * 3) - 1; // -1, 0, 1
      state.passengerTemp = Math.max(20, Math.min(22, state.passengerTemp + pChange));
      document.getElementById("temp-passenger").textContent = `${state.passengerTemp} °c`;
    }, 6000);
  } else {
    if (state.climateAutoInterval) {
      clearInterval(state.climateAutoInterval);
      state.climateAutoInterval = null;
    }
  }
}

function toggleClimateAC(btnEl) {
  if (btnEl) btnEl.classList.toggle("active");
}

function toggleClimatePower() {
  const btn = document.getElementById("btn-climate-power");
  if (!btn) return;
  
  const isActive = btn.classList.toggle("active");
  const tempDriver = document.getElementById("temp-driver");
  const tempPassenger = document.getElementById("temp-passenger");
  
  if (!isActive) {
    // Turn Climate Control off
    tempDriver.style.opacity = "0.3";
    tempPassenger.style.opacity = "0.3";
    state.fanSpeedIndex = 0;
    document.documentElement.style.setProperty('--fan-speed', state.fanSpeeds[0]);
    const fanImg = document.getElementById("fan-blades-img");
    if (fanImg) fanImg.style.opacity = "0.4";
    
    // Deactivate all overlay buttons
    document.querySelectorAll(".climate-pill-btn").forEach(btnOpt => {
      if (btnOpt.id !== "btn-climate-power") btnOpt.classList.remove("active");
    });
  } else {
    // Turn Climate Control on
    tempDriver.style.opacity = "1";
    tempPassenger.style.opacity = "1";
    state.fanSpeedIndex = 2; // Medium default
    document.documentElement.style.setProperty('--fan-speed', state.fanSpeeds[2]);
    const fanImg = document.getElementById("fan-blades-img");
    if (fanImg) fanImg.style.opacity = "1";
    
    // Default active states
    const acBtn = document.getElementById("btn-climate-ac");
    if (acBtn) acBtn.classList.add("active");
    const autoBtn = document.getElementById("btn-climate-auto");
    if (autoBtn) autoBtn.classList.add("active");
    const faceBtn = document.getElementById("btn-flow-face");
    if (faceBtn) faceBtn.classList.add("active");
    const recircBtn = document.getElementById("btn-climate-recirc");
    if (recircBtn) recircBtn.classList.add("active");
  }
}

function selectAirflow(type, btnEl) {
  if (!btnEl) return;
  
  // Deactivate siblings in airflow group
  const airflowBtns = btnEl.parentNode.querySelectorAll(".climate-pill-btn");
  airflowBtns.forEach(btn => btn.classList.remove("active"));
  
  btnEl.classList.add("active");
  console.log("Airflow set to:", type);
}

function toggleClimateRecirc(btnEl) {
  if (btnEl) btnEl.classList.toggle("active");
}

/* ==========================================================================
   13. SLIDE-DOWN NOTIFICATION SYSTEM & NOTIFICATION CENTER
   ========================================================================== */
state.activeNotifications = [];
state.hasUnreadNotifications = false;

const notificationsList = [
  { icon: "🔌", text: "Software Update: Version 2026.12 is ready to install." },
  { icon: "⚡", text: "Charging Complete: Battery charged to 80% limit." },
  { icon: "🚗", text: "Autopilot: Navigation on Autopilot is now available." },
  { icon: "📱", text: "Bluetooth: Phone connected successfully." },
  { icon: "🌡️", text: "Climate: Cabin temperature has reached 21°C." },
  { icon: "🛡️", text: "Sentry Mode: 0 events detected while you were away." },
  { icon: "🛣️", text: "Navigation: Traffic delay ahead. Faster route found." },
  { icon: "🛑", text: "Safety: Lane Departure Avoidance is active." },
  { icon: "💨", text: "Air Quality: Bioweapon Defense Mode active." },
  { icon: "⚙️", text: "System: Tire pressures calibrated successfully." }
];
let notificationTimeout = null;

function initNotifications() {
  // Trigger first notification after 15s, then every 30s
  setTimeout(() => {
    triggerRandomNotification();
    setInterval(triggerRandomNotification, 30000);
  }, 15000);
}

function triggerRandomNotification() {
  // Don't show if screen is asleep
  if (state.isSleep) return;

  const randomNotif = notificationsList[Math.floor(Math.random() * notificationsList.length)];
  
  // Format current time as HH:MM
  const now = new Date();
  let hr = now.getHours();
  let min = now.getMinutes();
  hr = hr < 10 ? '0' + hr : hr;
  min = min < 10 ? '0' + min : min;
  const timeStr = `${hr}:${min}`;
  
  // Add new notification to state list
  const newNotif = {
    icon: randomNotif.icon,
    text: randomNotif.text,
    time: timeStr
  };
  
  state.activeNotifications.unshift(newNotif);
  if (state.activeNotifications.length > 20) {
    state.activeNotifications.pop(); // keep maximum 20 items
  }
  
  // Set unread flag and update badge/list
  state.hasUnreadNotifications = true;
  updateNotificationBadge();
  renderNotificationPanelList();
  
  // Slide down banner
  showNotification(randomNotif.icon, randomNotif.text);
}

function showNotification(icon, text) {
  const container = document.getElementById("slide-notification");
  const iconEl = document.getElementById("notification-icon");
  const textEl = document.getElementById("notification-text");

  if (!container || !iconEl || !textEl) return;

  // Clear existing timeout
  if (notificationTimeout) {
    clearTimeout(notificationTimeout);
  }

  // Set contents
  iconEl.textContent = icon;
  textEl.textContent = text;

  // Show
  container.classList.add("show");

  // Automatically hide after 6 seconds
  notificationTimeout = setTimeout(() => {
    hideNotification();
  }, 6000);
}

function hideNotification() {
  const container = document.getElementById("slide-notification");
  if (container) {
    container.classList.remove("show");
  }
}

/* Notification Dropdown Panel Controls */
function toggleNotificationPanel(event) {
  if (event) event.stopPropagation(); // prevent immediate close-out click trigger
  
  // Close other active overlay modals
  closeAllModals();
  
  const panel = document.getElementById("notification-panel");
  if (!panel) return;
  
  const isActive = panel.classList.contains("active");
  if (!isActive) {
    panel.classList.add("active");
    // Clear unread red dot when check/view the notifications
    state.hasUnreadNotifications = false;
    updateNotificationBadge();
  } else {
    panel.classList.remove("active");
  }
}

function updateNotificationBadge() {
  const badge = document.getElementById("notification-badge");
  if (badge) {
    badge.style.display = state.hasUnreadNotifications ? "block" : "none";
  }
}

function renderNotificationPanelList() {
  const body = document.getElementById("notification-panel-body");
  if (!body) return;
  
  if (state.activeNotifications.length === 0) {
    body.innerHTML = `
      <div class="notification-empty-state">
        <div class="empty-icon">🔔</div>
        <span>No notifications</span>
      </div>
    `;
    return;
  }
  
  body.innerHTML = "";
  state.activeNotifications.forEach((notif, index) => {
    const item = document.createElement("div");
    item.className = "notification-item";
    item.innerHTML = `
      <div class="notification-item-icon">${notif.icon}</div>
      <div class="notification-item-details">
        <span class="notification-item-text">${notif.text}</span>
        <span class="notification-item-time">${notif.time}</span>
      </div>
      <button class="notification-item-remove-btn" onclick="removeNotification(${index}, event)">&times;</button>
    `;
    body.appendChild(item);
  });
}

function removeNotification(index, event) {
  if (event) event.stopPropagation(); // prevent closing the panel
  state.activeNotifications.splice(index, 1);
  renderNotificationPanelList();
}

function clearAllNotifications(event) {
  if (event) event.stopPropagation();
  state.activeNotifications = [];
  renderNotificationPanelList();
}

// Global click-out dismiss event handler
document.addEventListener("click", (event) => {
  const panel = document.getElementById("notification-panel");
  const btn = document.getElementById("topbar-notification-btn");
  if (panel && panel.classList.contains("active")) {
    if (!panel.contains(event.target) && (!btn || !btn.contains(event.target))) {
      panel.classList.remove("active");
    }
  }
});

/* ==========================================================================
   15. MAP NAVIGATION LOGIC (HCI Premium)
   ========================================================================== */

/* ==========================================================================
   15. MAP NAVIGATION LOGIC (HCI Premium)
   ========================================================================== */

const navDestinations = [
  {
    name: "JomCharge - Jalan Uni Academia",
    distance: 2.5,
    timeFast: 12,
    timeEco: 15,
    icon: "🔌",
    speedLimit: 60,
    address: "Jalan Uni Academia, Kota Samarahan",
    saved: false,
    charger: "🔌 AC 22kW (Type 2)",
    slots: "6/8 slots available",
    price: "RM 0.60/kWh",
    weather: "☀️ 31°C Sunny",
    type: "charger",
    streets: [
        {
              "dist": "1.8km",
              "street": "Jalan Kota Samarahan",
              "arrow": "\u2191",
              "speed": 60
        },
        {
              "dist": "600m",
              "street": "Jalan Uni Entrance Rd",
              "arrow": "\u2196",
              "speed": 45
        },
        {
              "dist": "100m",
              "street": "Uni Academia Way",
              "arrow": "\u2191",
              "speed": 30
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 388, y: 340 },
      { x: 392, y: 351 },
      { x: 394, y: 355 },
      { x: 402, y: 360 },
      { x: 551, y: 387 },
      { x: 579, y: 389 },
      { x: 626, y: 389 },
      { x: 643, y: 387 },
      { x: 652, y: 385 },
      { x: 654, y: 386 },
      { x: 657, y: 388 },
      { x: 657, y: 392 },
      { x: 656, y: 395 },
      { x: 655, y: 396 },
      { x: 651, y: 397 },
      { x: 642, y: 393 },
      { x: 638, y: 393 },
      { x: 558, y: 390 },
      { x: 527, y: 386 },
      { x: 450, y: 371 },
      { x: 446, y: 372 },
      { x: 445, y: 380 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 502, y: 321 },
      { x: 511, y: 325 },
      { x: 526, y: 337 },
      { x: 536, y: 342 },
      { x: 542, y: 343 },
      { x: 553, y: 343 },
      { x: 559, y: 327 },
      { x: 558, y: 322 },
      { x: 559, y: 321 },
      { x: 561, y: 321 },
      { x: 565, y: 322 },
      { x: 570, y: 322 },
      { x: 597, y: 316 },
      { x: 603, y: 313 },
      { x: 613, y: 307 },
      { x: 633, y: 304 },
      { x: 646, y: 299 },
      { x: 657, y: 294 },
      { x: 666, y: 287 },
      { x: 675, y: 295 },
      { x: 685, y: 310 },
      { x: 690, y: 330 },
      { x: 685, y: 350 },
      { x: 685, y: 380 },
      { x: 687, y: 412 },
      { x: 664, y: 390 },
      { x: 657, y: 392 },
      { x: 651, y: 397 },
      { x: 638, y: 393 },
      { x: 558, y: 390 },
      { x: 527, y: 386 },
      { x: 450, y: 371 },
      { x: 446, y: 372 },
      { x: 445, y: 380 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 388, y: 340 },
      { x: 392, y: 351 },
      { x: 394, y: 355 },
      { x: 402, y: 360 },
      { x: 551, y: 387 },
      { x: 579, y: 389 },
      { x: 626, y: 389 },
      { x: 643, y: 387 },
      { x: 652, y: 385 },
      { x: 654, y: 386 },
      { x: 657, y: 388 },
      { x: 657, y: 392 },
      { x: 656, y: 395 },
      { x: 655, y: 396 },
      { x: 651, y: 397 },
      { x: 642, y: 393 },
      { x: 638, y: 393 },
      { x: 558, y: 390 },
      { x: 527, y: 386 },
      { x: 450, y: 371 },
      { x: 446, y: 372 },
      { x: 445, y: 380 }
    ]
  },
  {
    name: "Shell Recharge Samarahan",
    distance: 1.2,
    timeFast: 6,
    timeEco: 8,
    icon: "🔌",
    speedLimit: 60,
    address: "Shell Samarahan, Kota Samarahan",
    saved: false,
    charger: "🔌 DC 50kW (CCS2)",
    slots: "2/4 slots available",
    price: "RM 1.20/min",
    weather: "☀️ 31°C Sunny",
    type: "charger",
    streets: [
        {
              "dist": "1.0km",
              "street": "Jalan Kota Samarahan",
              "arrow": "\u2191",
              "speed": 60
        },
        {
              "dist": "200m",
              "street": "Shell Bypass Link",
              "arrow": "\u2794",
              "speed": 35
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 389, y: 344 },
      { x: 394, y: 355 },
      { x: 402, y: 360 },
      { x: 419, y: 363 },
      { x: 439, y: 361 },
      { x: 496, y: 351 },
      { x: 505, y: 351 },
      { x: 535, y: 362 },
      { x: 537, y: 355 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 502, y: 321 },
      { x: 511, y: 325 },
      { x: 526, y: 337 },
      { x: 536, y: 342 },
      { x: 542, y: 343 },
      { x: 553, y: 343 },
      { x: 559, y: 327 },
      { x: 558, y: 322 },
      { x: 559, y: 321 },
      { x: 561, y: 321 },
      { x: 565, y: 322 },
      { x: 570, y: 322 },
      { x: 597, y: 316 },
      { x: 603, y: 313 },
      { x: 613, y: 307 },
      { x: 633, y: 304 },
      { x: 646, y: 299 },
      { x: 657, y: 294 },
      { x: 666, y: 287 },
      { x: 675, y: 295 },
      { x: 685, y: 310 },
      { x: 690, y: 330 },
      { x: 685, y: 350 },
      { x: 685, y: 380 },
      { x: 687, y: 412 },
      { x: 664, y: 390 },
      { x: 626, y: 389 },
      { x: 579, y: 389 },
      { x: 540, y: 386 },
      { x: 537, y: 355 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 389, y: 344 },
      { x: 394, y: 355 },
      { x: 402, y: 360 },
      { x: 419, y: 363 },
      { x: 439, y: 361 },
      { x: 496, y: 351 },
      { x: 505, y: 351 },
      { x: 535, y: 362 },
      { x: 537, y: 355 }
    ]
  },
  {
    name: "BMW Charging - Lorong Seladah",
    distance: 8.4,
    timeFast: 18,
    timeEco: 22,
    icon: "🔌",
    speedLimit: 70,
    address: "20, Lorong Seladah 1G2, Kuching",
    saved: true,
    charger: "🔌 AC 12kW (Type 2)",
    slots: "2/3 slots available",
    price: "RM 0.80/kWh",
    weather: "☁️ 28°C Cloudy",
    type: "charger",
    streets: [
        {
              "dist": "4.9km",
              "street": "Kuching-Samarahan Expressway",
              "arrow": "\u2191",
              "speed": 70
        },
        {
              "dist": "3.0km",
              "street": "Jalan Stutong",
              "arrow": "\u2190",
              "speed": 60
        },
        {
              "dist": "500m",
              "street": "Lorong Seladah 1",
              "arrow": "\u21b1",
              "speed": 35
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 434, y: 291 },
      { x: 434, y: 290 },
      { x: 435, y: 288 },
      { x: 436, y: 281 },
      { x: 437, y: 275 },
      { x: 443, y: 266 },
      { x: 458, y: 254 },
      { x: 465, y: 250 },
      { x: 466, y: 247 },
      { x: 466, y: 243 },
      { x: 461, y: 226 },
      { x: 462, y: 219 },
      { x: 468, y: 214 },
      { x: 482, y: 210 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 434, y: 291 },
      { x: 437, y: 275 },
      { x: 458, y: 254 },
      { x: 466, y: 247 },
      { x: 461, y: 226 },
      { x: 468, y: 214 },
      { x: 482, y: 210 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 434, y: 291 },
      { x: 434, y: 290 },
      { x: 435, y: 288 },
      { x: 436, y: 281 },
      { x: 437, y: 275 },
      { x: 443, y: 266 },
      { x: 458, y: 254 },
      { x: 465, y: 250 },
      { x: 466, y: 247 },
      { x: 466, y: 243 },
      { x: 461, y: 226 },
      { x: 462, y: 219 },
      { x: 468, y: 214 },
      { x: 482, y: 210 }
    ]
  },
  {
    name: "ChargeSINI - 24, Q5A",
    distance: 4.1,
    timeFast: 10,
    timeEco: 13,
    icon: "🔌",
    speedLimit: 80,
    address: "Lot 24, Q5A Expressway, Samarahan",
    saved: false,
    charger: "🔌 DC 60kW (CCS2)",
    slots: "3/4 slots available",
    price: "RM 0.80/kWh",
    weather: "☀️ 31°C Sunny",
    type: "charger",
    streets: [
        {
              "dist": "3.5km",
              "street": "Q5A Expressway",
              "arrow": "\u2191",
              "speed": 80
        },
        {
              "dist": "600m",
              "street": "Expressway Service Rd",
              "arrow": "\u21b4",
              "speed": 40
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 390, y: 362 },
      { x: 390, y: 364 },
      { x: 388, y: 365 },
      { x: 385, y: 347 },
      { x: 383, y: 310 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 383, y: 295 },
      { x: 390, y: 364 },
      { x: 385, y: 347 },
      { x: 383, y: 310 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 390, y: 362 },
      { x: 390, y: 364 },
      { x: 388, y: 365 },
      { x: 385, y: 347 },
      { x: 383, y: 310 }
    ]
  },
  {
    name: "ChargeSINI - The Podium",
    distance: 9.2,
    timeFast: 18,
    timeEco: 22,
    icon: "🔌",
    speedLimit: 70,
    address: "The Podium, Jalan Keretapi, Kuching",
    saved: false,
    charger: "🔌 DC 120kW (CCS2 Dual)",
    slots: "4/4 slots available",
    price: "RM 1.00/kWh",
    weather: "🌧️ 27°C Heavy Rain",
    type: "charger",
    streets: [
        {
              "dist": "1.2km",
              "street": "Jalan Stutong Bypass",
              "arrow": "\u21b1",
              "speed": 70
        },
        {
              "dist": "7.8km",
              "street": "Jalan Tun Jugah",
              "arrow": "\u2191",
              "speed": 60
        },
        {
              "dist": "200m",
              "street": "The Podium Loop",
              "arrow": "\ud83c\udfc1",
              "speed": 30
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 381, y: 291 },
      { x: 375, y: 227 },
      { x: 371, y: 210 },
      { x: 356, y: 178 },
      { x: 348, y: 171 },
      { x: 343, y: 168 },
      { x: 340, y: 164 },
      { x: 338, y: 159 },
      { x: 339, y: 153 },
      { x: 344, y: 147 },
      { x: 349, y: 146 },
      { x: 356, y: 148 },
      { x: 360, y: 153 },
      { x: 362, y: 160 },
      { x: 359, y: 167 },
      { x: 359, y: 177 },
      { x: 372, y: 205 },
      { x: 376, y: 220 },
      { x: 377, y: 230 },
      { x: 397, y: 229 },
      { x: 401, y: 230 },
      { x: 403, y: 228 },
      { x: 405, y: 218 },
      { x: 407, y: 214 },
      { x: 413, y: 212 },
      { x: 412, y: 208 },
      { x: 413, y: 207 },
      { x: 415, y: 211 },
      { x: 416, y: 210 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 432, y: 290 },
      { x: 375, y: 227 },
      { x: 356, y: 178 },
      { x: 343, y: 168 },
      { x: 338, y: 159 },
      { x: 344, y: 147 },
      { x: 356, y: 148 },
      { x: 362, y: 160 },
      { x: 359, y: 177 },
      { x: 376, y: 220 },
      { x: 397, y: 229 },
      { x: 403, y: 228 },
      { x: 407, y: 214 },
      { x: 412, y: 208 },
      { x: 415, y: 211 },
      { x: 416, y: 210 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 381, y: 291 },
      { x: 375, y: 227 },
      { x: 371, y: 210 },
      { x: 356, y: 178 },
      { x: 348, y: 171 },
      { x: 343, y: 168 },
      { x: 340, y: 164 },
      { x: 338, y: 159 },
      { x: 339, y: 153 },
      { x: 344, y: 147 },
      { x: 349, y: 146 },
      { x: 356, y: 148 },
      { x: 360, y: 153 },
      { x: 362, y: 160 },
      { x: 359, y: 167 },
      { x: 359, y: 177 },
      { x: 372, y: 205 },
      { x: 376, y: 220 },
      { x: 377, y: 230 },
      { x: 397, y: 229 },
      { x: 401, y: 230 },
      { x: 403, y: 228 },
      { x: 405, y: 218 },
      { x: 407, y: 214 },
      { x: 413, y: 212 },
      { x: 412, y: 208 },
      { x: 413, y: 207 },
      { x: 415, y: 211 },
      { x: 416, y: 210 }
    ]
  },
  {
    name: "ChargeSINI - Jalan Petanak",
    distance: 11.5,
    timeFast: 24,
    timeEco: 28,
    icon: "🔌",
    speedLimit: 60,
    address: "Jalan Petanak, Kuching",
    saved: false,
    charger: "🔌 AC 11kW (Type 2)",
    slots: "2/2 slots available",
    price: "RM 0.40/kWh",
    weather: "☀️ 31°C Sunny",
    type: "charger",
    streets: [
        {
              "dist": "8.0km",
              "street": "Jalan Datuk Mohammad Musa",
              "arrow": "\u2191",
              "speed": 60
        },
        {
              "dist": "3.0km",
              "street": "Jalan Padungan",
              "arrow": "\u2190",
              "speed": 50
        },
        {
              "dist": "500m",
              "street": "Jalan Petanak",
              "arrow": "\u2191",
              "speed": 35
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 392, y: 351 },
      { x: 396, y: 357 },
      { x: 402, y: 360 },
      { x: 406, y: 362 },
      { x: 438, y: 366 },
      { x: 551, y: 387 },
      { x: 579, y: 389 },
      { x: 626, y: 389 },
      { x: 653, y: 385 },
      { x: 656, y: 388 },
      { x: 657, y: 392 },
      { x: 650, y: 405 },
      { x: 652, y: 417 },
      { x: 656, y: 432 },
      { x: 666, y: 446 },
      { x: 705, y: 489 },
      { x: 710, y: 488 },
      { x: 732, y: 490 },
      { x: 734, y: 496 },
      { x: 741, y: 502 },
      { x: 746, y: 508 },
      { x: 751, y: 510 },
      { x: 760, y: 510 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 383, y: 295 },
      { x: 392, y: 351 },
      { x: 402, y: 360 },
      { x: 579, y: 389 },
      { x: 653, y: 385 },
      { x: 657, y: 392 },
      { x: 652, y: 417 },
      { x: 666, y: 446 },
      { x: 710, y: 488 },
      { x: 734, y: 496 },
      { x: 746, y: 508 },
      { x: 760, y: 510 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 392, y: 351 },
      { x: 396, y: 357 },
      { x: 402, y: 360 },
      { x: 406, y: 362 },
      { x: 438, y: 366 },
      { x: 551, y: 387 },
      { x: 579, y: 389 },
      { x: 626, y: 389 },
      { x: 653, y: 385 },
      { x: 656, y: 388 },
      { x: 657, y: 392 },
      { x: 650, y: 405 },
      { x: 652, y: 417 },
      { x: 656, y: 432 },
      { x: 666, y: 446 },
      { x: 705, y: 489 },
      { x: 710, y: 488 },
      { x: 732, y: 490 },
      { x: 734, y: 496 },
      { x: 741, y: 502 },
      { x: 746, y: 508 },
      { x: 751, y: 510 },
      { x: 760, y: 510 }
    ]
  },
  {
    name: "BMW Charging - Kuching",
    distance: 7.8,
    timeFast: 15,
    timeEco: 19,
    icon: "🔌",
    speedLimit: 70,
    address: "Regas Premium Auto, Jalan Tun Jugah",
    saved: false,
    charger: "🔌 DC 180kW (CCS2 Dual)",
    slots: "0/2 slots available",
    price: "RM 1.60/min",
    weather: "⛅ 30°C Cloudy",
    type: "charger",
    streets: [
        {
              "dist": "6.0km",
              "street": "Kuching-Samarahan Highway",
              "arrow": "\u2191",
              "speed": 70
        },
        {
              "dist": "1.5km",
              "street": "Jalan Tun Jugah",
              "arrow": "\u2196",
              "speed": 60
        },
        {
              "dist": "300m",
              "street": "BMW Showroom Entrance",
              "arrow": "\ud83c\udfc1",
              "speed": 25
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 434, y: 290 },
      { x: 435, y: 288 },
      { x: 436, y: 281 },
      { x: 437, y: 275 },
      { x: 443, y: 266 },
      { x: 458, y: 254 },
      { x: 465, y: 250 },
      { x: 466, y: 247 },
      { x: 466, y: 243 },
      { x: 461, y: 229 },
      { x: 461, y: 224 },
      { x: 461, y: 221 },
      { x: 464, y: 217 },
      { x: 470, y: 213 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 434, y: 290 },
      { x: 436, y: 281 },
      { x: 443, y: 266 },
      { x: 465, y: 250 },
      { x: 466, y: 243 },
      { x: 461, y: 224 },
      { x: 464, y: 217 },
      { x: 470, y: 213 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 434, y: 290 },
      { x: 435, y: 288 },
      { x: 436, y: 281 },
      { x: 437, y: 275 },
      { x: 443, y: 266 },
      { x: 458, y: 254 },
      { x: 465, y: 250 },
      { x: 466, y: 247 },
      { x: 466, y: 243 },
      { x: 461, y: 229 },
      { x: 461, y: 224 },
      { x: 461, y: 221 },
      { x: 464, y: 217 },
      { x: 470, y: 213 }
    ]
  },
  {
    name: "ChargeSINI - ZUS Coffee DT",
    distance: 5.8,
    timeFast: 12,
    timeEco: 15,
    icon: "🔌",
    speedLimit: 60,
    address: "ZUS Coffee Drive-Thru, Samarahan",
    saved: true,
    charger: "🔌 DC 40kW (CCS2)",
    slots: "1/2 slots available",
    price: "RM 0.90/kWh",
    weather: "☀️ 31°C Sunny",
    type: "charger",
    streets: [
        {
              "dist": "5.0km",
              "street": "Jalan Datuk Mohammad Musa",
              "arrow": "\u2191",
              "speed": 60
        },
        {
              "dist": "800m",
              "street": "Commercial Loop Rd",
              "arrow": "\u21b1",
              "speed": 40
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 389, y: 344 },
      { x: 391, y: 377 },
      { x: 391, y: 389 },
      { x: 389, y: 399 },
      { x: 384, y: 465 },
      { x: 399, y: 465 },
      { x: 408, y: 467 },
      { x: 408, y: 460 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 383, y: 295 },
      { x: 389, y: 344 },
      { x: 391, y: 389 },
      { x: 384, y: 465 },
      { x: 408, y: 467 },
      { x: 408, y: 460 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 389, y: 344 },
      { x: 391, y: 377 },
      { x: 391, y: 389 },
      { x: 389, y: 399 },
      { x: 384, y: 465 },
      { x: 399, y: 465 },
      { x: 408, y: 467 },
      { x: 408, y: 460 }
    ]
  },
  {
    name: "BMW Destination - Jalan Sungai Tapang",
    distance: 10.2,
    timeFast: 22,
    timeEco: 26,
    icon: "🔌",
    speedLimit: 70,
    address: "Jalan Sungai Tapang, Kuching",
    saved: false,
    charger: "🔌 AC 11kW (Type 2)",
    slots: "2/2 slots available",
    price: "RM 0.50/kWh",
    weather: "☀️ 31°C Sunny",
    type: "charger",
    streets: [
        {
              "dist": "7.0km",
              "street": "Expressway Link",
              "arrow": "\u2191",
              "speed": 70
        },
        {
              "dist": "2.8km",
              "street": "Jalan Sungai Tapang",
              "arrow": "\u21b0",
              "speed": 50
        },
        {
              "dist": "400m",
              "street": "Destination Driveway",
              "arrow": "\u2191",
              "speed": 30
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 385, y: 292 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 389, y: 344 },
      { x: 391, y: 377 },
      { x: 391, y: 389 },
      { x: 389, y: 399 },
      { x: 384, y: 460 },
      { x: 382, y: 476 },
      { x: 365, y: 527 },
      { x: 357, y: 524 },
      { x: 354, y: 522 },
      { x: 343, y: 499 },
      { x: 328, y: 507 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 385, y: 292 },
      { x: 387, y: 338 },
      { x: 391, y: 377 },
      { x: 382, y: 476 },
      { x: 357, y: 524 },
      { x: 343, y: 499 },
      { x: 328, y: 507 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 385, y: 292 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 389, y: 344 },
      { x: 391, y: 377 },
      { x: 391, y: 389 },
      { x: 389, y: 399 },
      { x: 384, y: 460 },
      { x: 382, y: 476 },
      { x: 365, y: 527 },
      { x: 357, y: 524 },
      { x: 354, y: 522 },
      { x: 343, y: 499 },
      { x: 328, y: 507 }
    ]
  },
  {
    name: "JomCharge - 15, Jalan Bukit Mata Kuching",
    distance: 12.0,
    timeFast: 25,
    timeEco: 30,
    icon: "🔌",
    speedLimit: 60,
    address: "15, Jalan Bukit Mata Kuching, Kuching",
    saved: false,
    charger: "🔌 DC 100kW (CCS2 Dual)",
    slots: "3/4 slots available",
    price: "RM 1.00/kWh",
    weather: "⛅ 30°C Cloudy",
    type: "charger",
    streets: [
        {
              "dist": "9.0km",
              "street": "Jalan Datuk Mohammad Musa",
              "arrow": "\u2191",
              "speed": 60
        },
        {
              "dist": "2.5km",
              "street": "Jalan Tun Abang Haji Openg",
              "arrow": "\u2196",
              "speed": 50
        },
        {
              "dist": "500m",
              "street": "Jalan Bukit Mata",
              "arrow": "\u2191",
              "speed": 30
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 392, y: 351 },
      { x: 396, y: 357 },
      { x: 402, y: 360 },
      { x: 406, y: 362 },
      { x: 438, y: 366 },
      { x: 551, y: 387 },
      { x: 579, y: 389 },
      { x: 612, y: 389 },
      { x: 630, y: 389 },
      { x: 643, y: 387 },
      { x: 650, y: 385 },
      { x: 654, y: 386 },
      { x: 657, y: 388 },
      { x: 657, y: 393 },
      { x: 652, y: 400 },
      { x: 650, y: 405 },
      { x: 654, y: 426 },
      { x: 656, y: 432 },
      { x: 669, y: 450 },
      { x: 705, y: 489 },
      { x: 710, y: 488 },
      { x: 732, y: 490 },
      { x: 734, y: 496 },
      { x: 741, y: 502 },
      { x: 745, y: 508 },
      { x: 749, y: 510 },
      { x: 756, y: 510 },
      { x: 757, y: 505 },
      { x: 763, y: 500 },
      { x: 792, y: 503 },
      { x: 795, y: 518 },
      { x: 798, y: 521 },
      { x: 796, y: 523 },
      { x: 796, y: 526 },
      { x: 800, y: 529 },
      { x: 800, y: 531 },
      { x: 805, y: 534 },
      { x: 802, y: 539 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 383, y: 295 },
      { x: 392, y: 351 },
      { x: 402, y: 360 },
      { x: 579, y: 389 },
      { x: 630, y: 389 },
      { x: 650, y: 385 },
      { x: 657, y: 388 },
      { x: 652, y: 400 },
      { x: 654, y: 426 },
      { x: 669, y: 450 },
      { x: 710, y: 488 },
      { x: 734, y: 496 },
      { x: 745, y: 508 },
      { x: 756, y: 510 },
      { x: 763, y: 500 },
      { x: 795, y: 518 },
      { x: 796, y: 523 },
      { x: 800, y: 529 },
      { x: 805, y: 534 },
      { x: 802, y: 539 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 392, y: 351 },
      { x: 396, y: 357 },
      { x: 402, y: 360 },
      { x: 406, y: 362 },
      { x: 438, y: 366 },
      { x: 551, y: 387 },
      { x: 579, y: 389 },
      { x: 612, y: 389 },
      { x: 630, y: 389 },
      { x: 643, y: 387 },
      { x: 650, y: 385 },
      { x: 654, y: 386 },
      { x: 657, y: 388 },
      { x: 657, y: 393 },
      { x: 652, y: 400 },
      { x: 650, y: 405 },
      { x: 654, y: 426 },
      { x: 656, y: 432 },
      { x: 669, y: 450 },
      { x: 705, y: 489 },
      { x: 710, y: 488 },
      { x: 732, y: 490 },
      { x: 734, y: 496 },
      { x: 741, y: 502 },
      { x: 745, y: 508 },
      { x: 749, y: 510 },
      { x: 756, y: 510 },
      { x: 757, y: 505 },
      { x: 763, y: 500 },
      { x: 792, y: 503 },
      { x: 795, y: 518 },
      { x: 798, y: 521 },
      { x: 796, y: 523 },
      { x: 796, y: 526 },
      { x: 800, y: 529 },
      { x: 800, y: 531 },
      { x: 805, y: 534 },
      { x: 802, y: 539 }
    ]
  },
  {
    name: "JomCharge - UNIMAS East Gate",
    distance: 3.8,
    timeFast: 8,
    timeEco: 10,
    icon: "🔌",
    speedLimit: 70,
    address: "Jalan Datuk Mohammad Musa, Kota Samarahan",
    saved: false,
    charger: "🔌 DC 60kW (CCS2)",
    slots: "4/4 slots available",
    price: "RM 0.60/kWh",
    weather: "☀️ 31°C Sunny",
    type: "charger",
    streets: [
        {
              "dist": "2.5km",
              "street": "Jalan Datuk Mohammad Musa",
              "arrow": "\u2191",
              "speed": 70
        },
        {
              "dist": "1.0km",
              "street": "Jalan Meranti",
              "arrow": "\u21b1",
              "speed": 45
        },
        {
              "dist": "300m",
              "street": "Campus Loop Rd",
              "arrow": "\u2191",
              "speed": 30
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 389, y: 344 },
      { x: 394, y: 355 },
      { x: 402, y: 360 },
      { x: 406, y: 362 },
      { x: 438, y: 366 },
      { x: 540, y: 386 },
      { x: 579, y: 389 },
      { x: 626, y: 389 },
      { x: 643, y: 387 },
      { x: 652, y: 385 },
      { x: 660, y: 389 },
      { x: 664, y: 390 },
      { x: 796, y: 390 },
      { x: 847, y: 383 },
      { x: 852, y: 382 },
      { x: 855, y: 380 },
      { x: 858, y: 379 },
      { x: 862, y: 380 },
      { x: 865, y: 384 },
      { x: 865, y: 388 },
      { x: 862, y: 393 },
      { x: 859, y: 394 },
      { x: 855, y: 393 },
      { x: 848, y: 389 },
      { x: 841, y: 387 },
      { x: 799, y: 392 },
      { x: 717, y: 393 },
      { x: 717, y: 397 },
      { x: 698, y: 397 },
      { x: 697, y: 412 },
      { x: 687, y: 412 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 502, y: 321 },
      { x: 511, y: 325 },
      { x: 526, y: 337 },
      { x: 536, y: 342 },
      { x: 542, y: 343 },
      { x: 553, y: 343 },
      { x: 559, y: 327 },
      { x: 558, y: 322 },
      { x: 559, y: 321 },
      { x: 561, y: 321 },
      { x: 565, y: 322 },
      { x: 570, y: 322 },
      { x: 597, y: 316 },
      { x: 603, y: 313 },
      { x: 613, y: 307 },
      { x: 633, y: 304 },
      { x: 646, y: 299 },
      { x: 657, y: 294 },
      { x: 666, y: 287 },
      { x: 675, y: 295 },
      { x: 685, y: 310 },
      { x: 690, y: 330 },
      { x: 685, y: 350 },
      { x: 685, y: 380 },
      { x: 687, y: 412 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 389, y: 344 },
      { x: 394, y: 355 },
      { x: 402, y: 360 },
      { x: 406, y: 362 },
      { x: 438, y: 366 },
      { x: 540, y: 386 },
      { x: 579, y: 389 },
      { x: 626, y: 389 },
      { x: 643, y: 387 },
      { x: 652, y: 385 },
      { x: 660, y: 389 },
      { x: 664, y: 390 },
      { x: 796, y: 390 },
      { x: 847, y: 383 },
      { x: 852, y: 382 },
      { x: 855, y: 380 },
      { x: 858, y: 379 },
      { x: 862, y: 380 },
      { x: 865, y: 384 },
      { x: 865, y: 388 },
      { x: 862, y: 393 },
      { x: 859, y: 394 },
      { x: 855, y: 393 },
      { x: 848, y: 389 },
      { x: 841, y: 387 },
      { x: 799, y: 392 },
      { x: 717, y: 393 },
      { x: 717, y: 397 },
      { x: 698, y: 397 },
      { x: 697, y: 412 },
      { x: 687, y: 412 }
    ]
  },
  {
    name: "Gentari - Samarahan Golf Club",
    distance: 5.2,
    timeFast: 11,
    timeEco: 14,
    icon: "🔌",
    speedLimit: 60,
    address: "Samarahan Country Club, Kota Samarahan",
    saved: false,
    charger: "🔌 DC 120kW (CCS2 Dual)",
    slots: "2/4 slots available",
    price: "RM 0.80/kWh",
    weather: "☀️ 31°C Sunny",
    type: "charger",
    streets: [
        {
              "dist": "3.5km",
              "street": "Jalan Tualang",
              "arrow": "\u2191",
              "speed": 60
        },
        {
              "dist": "1.5km",
              "street": "Jalan Detar",
              "arrow": "\u21b0",
              "speed": 50
        },
        {
              "dist": "200m",
              "street": "Clubhouse Way",
              "arrow": "\ud83c\udfc1",
              "speed": 20
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 486, y: 313 },
      { x: 485, y: 315 },
      { x: 485, y: 318 },
      { x: 494, y: 318 },
      { x: 502, y: 321 },
      { x: 511, y: 325 },
      { x: 526, y: 337 },
      { x: 536, y: 342 },
      { x: 542, y: 343 },
      { x: 553, y: 343 },
      { x: 557, y: 339 },
      { x: 559, y: 327 },
      { x: 558, y: 322 },
      { x: 559, y: 321 },
      { x: 561, y: 321 },
      { x: 565, y: 322 },
      { x: 570, y: 322 },
      { x: 597, y: 316 },
      { x: 603, y: 313 },
      { x: 613, y: 307 },
      { x: 633, y: 304 },
      { x: 646, y: 299 },
      { x: 657, y: 294 },
      { x: 666, y: 287 },
      { x: 685, y: 264 },
      { x: 689, y: 255 },
      { x: 690, y: 251 },
      { x: 688, y: 248 },
      { x: 681, y: 244 },
      { x: 676, y: 244 },
      { x: 663, y: 245 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 387, y: 291 },
      { x: 383, y: 295 },
      { x: 387, y: 338 },
      { x: 389, y: 344 },
      { x: 394, y: 355 },
      { x: 402, y: 360 },
      { x: 406, y: 362 },
      { x: 438, y: 366 },
      { x: 540, y: 386 },
      { x: 579, y: 389 },
      { x: 626, y: 389 },
      { x: 643, y: 387 },
      { x: 652, y: 385 },
      { x: 660, y: 389 },
      { x: 664, y: 390 },
      { x: 796, y: 390 },
      { x: 847, y: 383 },
      { x: 852, y: 382 },
      { x: 855, y: 380 },
      { x: 858, y: 379 },
      { x: 862, y: 380 },
      { x: 865, y: 384 },
      { x: 865, y: 388 },
      { x: 862, y: 393 },
      { x: 859, y: 394 },
      { x: 855, y: 393 },
      { x: 848, y: 389 },
      { x: 841, y: 387 },
      { x: 799, y: 392 },
      { x: 717, y: 393 },
      { x: 717, y: 397 },
      { x: 698, y: 397 },
      { x: 697, y: 412 },
      { x: 687, y: 412 },
      { x: 685, y: 380 },
      { x: 685, y: 350 },
      { x: 690, y: 330 },
      { x: 685, y: 310 },
      { x: 675, y: 295 },
      { x: 666, y: 287 },
      { x: 685, y: 264 },
      { x: 689, y: 255 },
      { x: 690, y: 251 },
      { x: 688, y: 248 },
      { x: 681, y: 244 },
      { x: 676, y: 244 },
      { x: 663, y: 245 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 486, y: 313 },
      { x: 485, y: 315 },
      { x: 485, y: 318 },
      { x: 494, y: 318 },
      { x: 502, y: 321 },
      { x: 511, y: 325 },
      { x: 526, y: 337 },
      { x: 536, y: 342 },
      { x: 542, y: 343 },
      { x: 553, y: 343 },
      { x: 557, y: 339 },
      { x: 559, y: 327 },
      { x: 558, y: 322 },
      { x: 559, y: 321 },
      { x: 561, y: 321 },
      { x: 565, y: 322 },
      { x: 570, y: 322 },
      { x: 597, y: 316 },
      { x: 603, y: 313 },
      { x: 613, y: 307 },
      { x: 633, y: 304 },
      { x: 646, y: 299 },
      { x: 657, y: 294 },
      { x: 666, y: 287 },
      { x: 685, y: 264 },
      { x: 689, y: 255 },
      { x: 690, y: 251 },
      { x: 688, y: 248 },
      { x: 681, y: 244 },
      { x: 676, y: 244 },
      { x: 663, y: 245 }
    ]
  },
  {
    name: "UNIMAS PeTARY Library",
    distance: 0.8,
    timeFast: 3,
    timeEco: 4,
    icon: "📖",
    speedLimit: 40,
    address: "Jalan Tualang, UNIMAS Campus, Samarahan",
    saved: false,
    category: "Education & Library",
    rating: "4.8 (1,200 reviews)",
    hours: "8:00 AM - 10:00 PM",
    popularity: "Very Busy (Exams)",
    type: "poi",
    streets: [
        {
              "dist": "600m",
              "street": "Jalan Tualang",
              "arrow": "\u2191",
              "speed": 40
        },
        {
              "dist": "200m",
              "street": "Library Campus Way",
              "arrow": "\u21b0",
              "speed": 25
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 413, y: 290 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 413, y: 290 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 413, y: 290 }
    ]
  },
  {
    name: "Samarahan Lake Park",
    distance: 2.2,
    timeFast: 6,
    timeEco: 7,
    icon: "🌳",
    speedLimit: 60,
    address: "Jalan Datuk Mohammad Musa, Samarahan",
    saved: false,
    category: "Recreation & Parks",
    rating: "4.5 (450 reviews)",
    hours: "6:00 AM - 8:00 PM",
    popularity: "Moderate (Jogging)",
    type: "poi",
    streets: [
        {
              "dist": "1.8km",
              "street": "Jalan Datuk Mohammad Musa",
              "arrow": "\u2191",
              "speed": 60
        },
        {
              "dist": "400m",
              "street": "Lake Park Driveway",
              "arrow": "\u21b1",
              "speed": 35
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 434, y: 291 },
      { x: 434, y: 290 },
      { x: 435, y: 288 },
      { x: 436, y: 281 },
      { x: 437, y: 275 },
      { x: 443, y: 266 },
      { x: 458, y: 254 },
      { x: 465, y: 250 },
      { x: 466, y: 247 },
      { x: 466, y: 243 },
      { x: 461, y: 226 },
      { x: 462, y: 219 },
      { x: 468, y: 214 },
      { x: 478, y: 211 },
      { x: 489, y: 208 },
      { x: 495, y: 204 },
      { x: 498, y: 201 },
      { x: 499, y: 199 },
      { x: 498, y: 197 },
      { x: 500, y: 196 },
      { x: 504, y: 187 },
      { x: 507, y: 182 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 502, y: 321 },
      { x: 511, y: 325 },
      { x: 526, y: 337 },
      { x: 536, y: 342 },
      { x: 542, y: 343 },
      { x: 553, y: 343 },
      { x: 559, y: 327 },
      { x: 570, y: 322 },
      { x: 597, y: 316 },
      { x: 603, y: 313 },
      { x: 613, y: 307 },
      { x: 633, y: 304 },
      { x: 646, y: 299 },
      { x: 657, y: 294 },
      { x: 666, y: 287 },
      { x: 613, y: 307 },
      { x: 570, y: 322 },
      { x: 492, y: 290 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 434, y: 291 },
      { x: 434, y: 290 },
      { x: 435, y: 288 },
      { x: 436, y: 281 },
      { x: 437, y: 275 },
      { x: 443, y: 266 },
      { x: 458, y: 254 },
      { x: 465, y: 250 },
      { x: 466, y: 247 },
      { x: 466, y: 243 },
      { x: 461, y: 226 },
      { x: 462, y: 219 },
      { x: 468, y: 214 },
      { x: 478, y: 211 },
      { x: 489, y: 208 },
      { x: 495, y: 204 },
      { x: 498, y: 201 },
      { x: 499, y: 199 },
      { x: 498, y: 197 },
      { x: 500, y: 196 },
      { x: 504, y: 187 },
      { x: 507, y: 182 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 434, y: 291 },
      { x: 434, y: 290 },
      { x: 435, y: 288 },
      { x: 436, y: 281 },
      { x: 437, y: 275 },
      { x: 443, y: 266 },
      { x: 458, y: 254 },
      { x: 465, y: 250 },
      { x: 466, y: 247 },
      { x: 466, y: 243 },
      { x: 461, y: 226 },
      { x: 462, y: 219 },
      { x: 468, y: 214 },
      { x: 478, y: 211 },
      { x: 489, y: 208 },
      { x: 495, y: 204 },
      { x: 498, y: 201 },
      { x: 499, y: 199 },
      { x: 498, y: 197 },
      { x: 500, y: 196 },
      { x: 504, y: 187 },
      { x: 507, y: 182 }
    ]
  },
  {
    name: "The Spring Shopping Mall",
    distance: 8.8,
    timeFast: 16,
    timeEco: 20,
    icon: "🛍️",
    speedLimit: 70,
    address: "Jalan Tun Jugah, Kuching",
    saved: true,
    category: "Shopping & Mall",
    rating: "4.6 (12.4k reviews)",
    hours: "10:00 AM - 10:00 PM",
    popularity: "Very Crowded",
    type: "poi",
    streets: [
        {
              "dist": "5.5km",
              "street": "Kuching-Samarahan Highway",
              "arrow": "\u2191",
              "speed": 70
        },
        {
              "dist": "3.0km",
              "street": "Jalan Tun Jugah",
              "arrow": "\u2196",
              "speed": 60
        },
        {
              "dist": "300m",
              "street": "The Spring Loop",
              "arrow": "\ud83c\udfc1",
              "speed": 30
        }
  ],
    pathPointsFast: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 381, y: 291 },
      { x: 375, y: 227 },
      { x: 371, y: 210 },
      { x: 356, y: 178 },
      { x: 327, y: 104 },
      { x: 316, y: 83 },
      { x: 307, y: 72 },
      { x: 265, y: 27 },
      { x: 244, y: 6 },
      { x: 220, y: -21 },
      { x: 189, y: -65 },
      { x: 179, y: -77 },
      { x: 162, y: -93 },
      { x: 83, y: -154 },
      { x: 74, y: -160 },
      { x: 65, y: -170 },
      { x: 60, y: -177 },
      { x: 55, y: -187 },
      { x: 31, y: -255 },
      { x: 25, y: -267 },
      { x: -26, y: -338 },
      { x: -50, y: -371 },
      { x: -64, y: -392 },
      { x: -76, y: -408 },
      { x: -87, y: -416 },
      { x: -93, y: -425 },
      { x: -109, y: -441 },
      { x: -130, y: -461 },
      { x: -138, y: -467 },
      { x: -145, y: -471 },
      { x: -161, y: -476 },
      { x: -178, y: -478 },
      { x: -185, y: -479 },
      { x: -201, y: -489 },
      { x: -210, y: -491 },
      { x: -246, y: -495 },
      { x: -265, y: -499 },
      { x: -295, y: -508 },
      { x: -341, y: -514 },
      { x: -352, y: -518 },
      { x: -363, y: -518 },
      { x: -369, y: -521 },
      { x: -371, y: -525 },
      { x: -371, y: -527 },
      { x: -371, y: -533 },
      { x: -368, y: -542 },
      { x: -369, y: -547 },
      { x: -375, y: -562 },
      { x: -409, y: -631 },
      { x: -410, y: -641 },
      { x: -408, y: -665 },
      { x: -412, y: -672 },
      { x: -411, y: -673 },
      { x: -407, y: -665 },
      { x: -409, y: -637 },
      { x: -406, y: -629 },
      { x: -382, y: -580 },
      { x: -379, y: -581 },
      { x: -380, y: -584 },
      { x: -379, y: -586 },
      { x: -377, y: -588 },
      { x: -375, y: -588 }
    ],
    pathPointsEco: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 485, y: 315 },
      { x: 438, y: 291 },
      { x: 432, y: 290 },
      { x: 375, y: 227 },
      { x: 356, y: 178 },
      { x: 316, y: 83 },
      { x: 220, y: -21 },
      { x: 179, y: -77 },
      { x: 83, y: -154 },
      { x: 65, y: -170 },
      { x: 55, y: -187 },
      { x: 25, y: -267 },
      { x: -50, y: -371 },
      { x: -76, y: -408 },
      { x: -130, y: -461 },
      { x: -145, y: -471 },
      { x: -178, y: -478 },
      { x: -201, y: -489 },
      { x: -246, y: -495 },
      { x: -295, y: -508 },
      { x: -369, y: -521 },
      { x: -371, y: -527 },
      { x: -368, y: -542 },
      { x: -375, y: -562 },
      { x: -410, y: -641 },
      { x: -412, y: -672 },
      { x: -407, y: -665 },
      { x: -406, y: -629 },
      { x: -379, y: -581 },
      { x: -379, y: -586 },
      { x: -375, y: -588 }
    ],
    pathPoints: [
      { x: 493, y: 306 },
      { x: 493, y: 307 },
      { x: 492, y: 307 },
      { x: 485, y: 315 },
      { x: 460, y: 290 },
      { x: 438, y: 291 },
      { x: 436, y: 292 },
      { x: 432, y: 290 },
      { x: 381, y: 291 },
      { x: 375, y: 227 },
      { x: 371, y: 210 },
      { x: 356, y: 178 },
      { x: 327, y: 104 },
      { x: 316, y: 83 },
      { x: 307, y: 72 },
      { x: 265, y: 27 },
      { x: 244, y: 6 },
      { x: 220, y: -21 },
      { x: 189, y: -65 },
      { x: 179, y: -77 },
      { x: 162, y: -93 },
      { x: 83, y: -154 },
      { x: 74, y: -160 },
      { x: 65, y: -170 },
      { x: 60, y: -177 },
      { x: 55, y: -187 },
      { x: 31, y: -255 },
      { x: 25, y: -267 },
      { x: -26, y: -338 },
      { x: -50, y: -371 },
      { x: -64, y: -392 },
      { x: -76, y: -408 },
      { x: -87, y: -416 },
      { x: -93, y: -425 },
      { x: -109, y: -441 },
      { x: -130, y: -461 },
      { x: -138, y: -467 },
      { x: -145, y: -471 },
      { x: -161, y: -476 },
      { x: -178, y: -478 },
      { x: -185, y: -479 },
      { x: -201, y: -489 },
      { x: -210, y: -491 },
      { x: -246, y: -495 },
      { x: -265, y: -499 },
      { x: -295, y: -508 },
      { x: -341, y: -514 },
      { x: -352, y: -518 },
      { x: -363, y: -518 },
      { x: -369, y: -521 },
      { x: -371, y: -525 },
      { x: -371, y: -527 },
      { x: -371, y: -533 },
      { x: -368, y: -542 },
      { x: -369, y: -547 },
      { x: -375, y: -562 },
      { x: -409, y: -631 },
      { x: -410, y: -641 },
      { x: -408, y: -665 },
      { x: -412, y: -672 },
      { x: -411, y: -673 },
      { x: -407, y: -665 },
      { x: -409, y: -637 },
      { x: -406, y: -629 },
      { x: -382, y: -580 },
      { x: -379, y: -581 },
      { x: -380, y: -584 },
      { x: -379, y: -586 },
      { x: -377, y: -588 },
      { x: -375, y: -588 }
    ]
  }
];

function initNavClickHandlers() {
  const mapCard = document.getElementById("map-card");
  if (mapCard) {
    let startX = 0, startY = 0, startTime = 0;
    mapCard.addEventListener("mousedown", (e) => {
      startX = e.clientX;
      startY = e.clientY;
      startTime = Date.now();
    });
    
    mapCard.addEventListener("click", (e) => {
      if (e.target.closest("button") || e.target.closest(".nav-panel")) {
        return;
      }
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);
      const elapsed = Date.now() - startTime;
      
      if (dx < 6 && dy < 6 && elapsed < 250) {
        openNavigationModal();
      }
    });
  }
}

function openNavigationModal() {
  closeAllModals();
  const modal = document.getElementById("navigation-modal");
  const backdrop = document.getElementById("modal-backdrop");
  if (modal && backdrop) {
    modal.classList.add("active");
    
    const dashboard = document.getElementById("dashboard");
    if (dashboard) {
      dashboard.classList.add("nav-active-brightness-override");
    }
    
    clearNavSearch();
    resetNavMapOrientation();
    
    if (state.isNavigating) {
      document.getElementById("nav-search-sidebar").style.display = "none";
      document.getElementById("nav-instructions-container").style.display = "flex";
      document.getElementById("nav-speed-hud").style.display = "flex";
      document.getElementById("nav-trip-bar").style.display = "flex";
    } else {
      document.getElementById("nav-search-sidebar").style.display = "flex";
      document.getElementById("nav-instructions-container").style.display = "none";
      document.getElementById("nav-speed-hud").style.display = "none";
      document.getElementById("nav-trip-bar").style.display = "none";
    }
    
    updateOfflineNavStatus();
  }
}

function handleNavBackClick() {
  if (state.selectedDest) {
    clearNavSearch();
  } else {
    closeAllModals(true);
  }
}

function initNavMapDrag() {
  const mapBg = document.getElementById("nav-map-bg");
  if (!mapBg) return;

  mapBg.addEventListener("mousedown", (e) => {
    state.isDraggingNavMap = true;
    state.navDragStartX = e.clientX - state.navMapOffsetX;
    state.navDragStartY = e.clientY - state.navMapOffsetY;
    mapBg.style.transition = "none";
    
    // Disable vehicle tracking and show recenter button
    state.followVehicle = false;
    const btn = document.getElementById("nav-recenter-btn");
    if (btn) btn.style.display = "flex";
  });

  window.addEventListener("mousemove", (e) => {
    if (!state.isDraggingNavMap) return;
    const newX = e.clientX - state.navDragStartX;
    const newY = e.clientY - state.navDragStartY;
    
    const modal = document.getElementById("navigation-modal");
    const w = modal.clientWidth || 1000;
    const h = modal.clientHeight || 600;
    
    const maxDragX = Math.max(0, (state.navZoomLevel - 1) * w / 2);
    const maxDragY = Math.max(0, (state.navZoomLevel - 1) * h / 2);
    
    state.navMapOffsetX = Math.max(-maxDragX, Math.min(maxDragX, newX));
    state.navMapOffsetY = Math.max(-maxDragY, Math.min(maxDragY, newY));
    updateNavMapTransform();
  });

  window.addEventListener("mouseup", () => {
    if (state.isDraggingNavMap) {
      state.isDraggingNavMap = false;
      mapBg.style.transition = "transform 0.3s ease-out";
    }
  });
}

function updateNavMapTransform() {
  const mapBg = document.getElementById("nav-map-bg");
  if (mapBg) {
    mapBg.style.transform = `translate(${state.navMapOffsetX}px, ${state.navMapOffsetY}px) scale(${state.navZoomLevel})`;
  }
}

function zoomNavMap(direction) {
  if (typeof L !== 'undefined' && navMap) {
    navMap.setZoom(navMap.getZoom() + direction);
  } else {
    state.navZoomLevel = Math.max(1.4, Math.min(3.0, state.navZoomLevel + (direction * 0.25)));
    const mapBg = document.getElementById("nav-map-bg");
    if (mapBg) {
      mapBg.style.transition = "transform 0.4s cubic-bezier(0.25, 0.8, 0.25, 1)";
      updateNavMapTransform();
    }
  }
}

function resetNavMapOrientation() {
  if (typeof L !== 'undefined' && navMap) {
    navMap.invalidateSize();
    if (state.isNavigating && state.navPointsArray && state.navPointsArray.length > 0) {
      const currentPoint = state.navPointsArray[state.navProgressStep] || state.navPointsArray[0];
      if (currentPoint) {
        navMap.setView(projectPixelToLatLng(currentPoint.x, currentPoint.y), 15);
      } else {
        navMap.setView(MAP_CENTER, 15);
      }
    } else {
      navMap.setView(MAP_CENTER, 15);
    }
  } else {
    state.navZoomLevel = 1.5;
    state.navMapOffsetX = 0;
    state.navMapOffsetY = 0;
    const mapBg = document.getElementById("nav-map-bg");
    if (mapBg) {
      mapBg.style.transition = "transform 0.5s cubic-bezier(0.25, 0.8, 0.25, 1)";
      updateNavMapTransform();
    }
  }
  const compass = document.querySelector(".nav-map-controls .map-btn img");
  if (compass) {
    compass.style.transform = "rotate(360deg)";
    setTimeout(() => { compass.style.transform = ""; }, 500);
  }
}

/* Redesigned card list rendering logic */
function renderStationCards(list = navDestinations) {
  const suggestionsList = document.getElementById("nav-suggestions-list");
  if (!suggestionsList) return;
  
  suggestionsList.innerHTML = "";
  
  // Sort list strictly by distance (nearest first) to arrange by nearby
  const sortedList = [...list].sort((a, b) => a.distance - b.distance);

  // If a destination is selected, only render that card
  const listToRender = state.selectedDest 
    ? sortedList.filter(d => d.name === state.selectedDest.name)
    : sortedList;

  listToRender.forEach(dest => {
    const originalIndex = navDestinations.indexOf(dest);
    const isExpanded = state.selectedDest && state.selectedDest.name === dest.name;
    const activeRoute = state.navActiveRouteIndex || 0;
    
    const card = document.createElement("div");
    card.className = `nav-station-card ${isExpanded ? 'expanded' : 'collapsed'}`;
    card.id = `station-card-${originalIndex}`;
    
    card.innerHTML = `
      <div class="nav-station-header" onclick="toggleStationCard(${originalIndex})">
        <div class="station-header-main">
          <div class="suggest-icon">${dest.icon}</div>
          <div class="suggest-details">
            <span class="suggest-name">${dest.name}</span>
            <span class="suggest-distance">${dest.distance} km</span>
          </div>
        </div>
        <button class="nav-fav-btn ${dest.saved ? 'saved' : ''}" onclick="toggleSaveStation(${originalIndex}, event)" title="${dest.saved ? 'Unsave' : 'Save'}">
          <svg class="bookmark-svg" width="20" height="20" viewBox="0 0 24 24" fill="${dest.saved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
        </button>
      </div>
      
      <div class="nav-station-body">
        <div class="nav-station-details">
          <div class="station-detail-item address">
            <span>📍</span>
            <span class="detail-text">${dest.address}</span>
          </div>
          
          <div class="station-detail-grid">
            ${dest.type === 'poi' ? `
              <div class="station-detail-item" title="Category">
                <span>🏷️</span>
                <span class="detail-text">${dest.category || 'Point of Interest'}</span>
              </div>
              <div class="station-detail-item" title="Rating">
                <span>⭐</span>
                <span class="detail-text">${dest.rating || '4.5 Rating'}</span>
              </div>
            ` : `
              <div class="station-detail-item" title="Weather">
                <span>☀️</span>
                <span class="detail-text">${dest.weather}</span>
              </div>
              <div class="station-detail-item" title="Charger Type">
                <span>🔌</span>
                <span class="detail-text">${dest.charger}</span>
              </div>
            `}
          </div>
          
          <div class="station-detail-grid">
            ${dest.type === 'poi' ? `
              <div class="station-detail-item" title="Hours">
                <span>🕒</span>
                <span class="detail-text">${dest.hours || 'Open 24 Hours'}</span>
              </div>
              <div class="station-detail-item" title="Popularity">
                <span>🔥</span>
                <span class="detail-text">${dest.popularity || 'Highly Visited'}</span>
              </div>
            ` : `
              <div class="station-detail-item" title="Slots Availability">
                <span>🔋</span>
                <span class="detail-text">${dest.slots}</span>
              </div>
              <div class="station-detail-item" title="Rates">
                <span>💰</span>
                <span class="detail-text">${dest.price}</span>
              </div>
            `}
          </div>
          
          <div class="nav-card-routes">
            <div class="nav-card-route-option ${activeRoute === 0 ? 'active' : ''}" onclick="selectCardRoute(${originalIndex}, 0, event)">
              <span class="route-opt-name">Fastest Route</span>
              <span class="route-opt-time">${dest.timeFast} min</span>
            </div>
            <div class="nav-card-route-option ${activeRoute === 1 ? 'active' : ''}" onclick="selectCardRoute(${originalIndex}, 1, event)">
              <span class="route-opt-name">Eco Route</span>
              <span class="route-opt-time">${dest.timeEco} min</span>
            </div>
          </div>
          
          <button class="nav-card-start-btn" onclick="startCardNavigation(${originalIndex}, event)">Start Navigation</button>
        </div>
      </div>
    `;
    suggestionsList.appendChild(card);
  });
}

function toggleStationCard(index) {
  const dest = navDestinations[index];
  const card = document.getElementById(`station-card-${index}`);
  const wasExpanded = card && card.classList.contains("expanded");
  
  if (wasExpanded) {
    state.selectedDest = null;
    clearNavSearch();
  } else {
    state.selectedDest = dest;
    state.navActiveRouteIndex = 0; // Default to Fastest
    
    const points = dest.pathPointsFast;
    const altPoints = dest.pathPointsEco;
    drawRouteLine(points, altPoints);
    renderStationCards();
    
    // Highlight pin on map
    updateActivePinUI(index);
    
    // Fit map bounds to show route
    let sumX = 0, sumY = 0;
    points.forEach(p => { sumX += p.x; sumY += p.y; });
    const avgX = sumX / points.length;
    const avgY = sumY / points.length;
    
    const modal = document.getElementById("navigation-modal");
    const w = modal.clientWidth || 1000;
    const h = modal.clientHeight || 600;
    
    state.navMapOffsetX = (w / 2) - ((avgX / 1000) * w);
    state.navMapOffsetY = (h / 2) - ((avgY / 600) * h);
    state.navZoomLevel = 1.4;
    updateNavMapTransform();
  }
}

function toggleSaveStation(index, event) {
  if (event) event.stopPropagation(); // prevent card toggle expansion
  
  const dest = navDestinations[index];
  dest.saved = !dest.saved;
  renderStationCards();
}

function selectCardRoute(index, routeIndex, event) {
  if (event) event.stopPropagation();
  
  const dest = navDestinations[index];
  state.selectedDest = dest;
  state.navActiveRouteIndex = routeIndex;
  
  const points = routeIndex === 0 ? dest.pathPointsFast : dest.pathPointsEco;
  const altPoints = routeIndex === 0 ? dest.pathPointsEco : dest.pathPointsFast;
  drawRouteLine(points, altPoints);
  
  // Highlight selected route pill in UI
  const cards = document.querySelectorAll(`#station-card-${index} .nav-card-route-option`);
  cards.forEach((card, idx) => {
    if (idx === routeIndex) card.classList.add("active");
    else card.classList.remove("active");
  });
}

function startCardNavigation(index, event) {
  if (event) event.stopPropagation();
  
  const dest = navDestinations[index];
  state.selectedDest = dest;
  startNavSimulation();
}

function filterNavSuggestions(query) {
  const suggestionsList = document.getElementById("nav-suggestions-list");
  const clearBtn = document.getElementById("nav-search-clear-btn");
  
  if (!suggestionsList) return;
  
  if (query.trim() === "") {
    if (clearBtn) clearBtn.style.display = "none";
    renderDefaultSuggestions();
    return;
  }
  
  if (clearBtn) clearBtn.style.display = "block";
  
  const category = state.navActiveCategory || 'all';
  let baseList = navDestinations;
  if (category === 'charger') {
    baseList = navDestinations.filter(d => d.type === 'charger');
  } else if (category === 'poi') {
    baseList = navDestinations.filter(d => d.type === 'poi');
  } else if (category === 'saved') {
    baseList = navDestinations.filter(d => d.saved === true);
  }
  
  const filtered = baseList.filter(d => 
    d.name.toLowerCase().includes(query.toLowerCase()) ||
    (d.category && d.category.toLowerCase().includes(query.toLowerCase())) ||
    (d.address && d.address.toLowerCase().includes(query.toLowerCase()))
  );
  
  if (filtered.length === 0) {
    suggestionsList.innerHTML = `
      <div style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 14px; width: 100%; box-sizing: border-box;">
        No results found
      </div>
    `;
    return;
  }
  
  renderStationCards(filtered);
}

function renderDefaultSuggestions() {
  const category = state.navActiveCategory || 'all';
  let list = navDestinations;
  if (category === 'charger') {
    list = navDestinations.filter(d => d.type === 'charger');
  } else if (category === 'poi') {
    list = navDestinations.filter(d => d.type === 'poi');
  } else if (category === 'saved') {
    list = navDestinations.filter(d => d.saved === true);
  }
  
  const suggestionsList = document.getElementById("nav-suggestions-list");
  if (category === 'saved' && list.length === 0) {
    if (suggestionsList) {
      suggestionsList.innerHTML = `
        <div style="padding: 30px 20px; text-align: center; color: var(--text-muted); font-size: 14px; display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity: 0.5; color: var(--text-muted);">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
          <span>No saved locations yet.<br>Tap the bookmark icon on any destination to save it.</span>
        </div>
      `;
      return;
    }
  }
  
  renderStationCards(list);
}

function filterNavCategory(category) {
  state.navActiveCategory = category;
  
  const tabIds = {
    all: 'nav-tab-all',
    charger: 'nav-tab-charger',
    poi: 'nav-tab-poi',
    saved: 'nav-tab-saved'
  };
  
  Object.keys(tabIds).forEach(cat => {
    const btn = document.getElementById(tabIds[cat]);
    if (btn) {
      if (cat === category) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    }
  });
  
  const input = document.getElementById("nav-search-input");
  if (input && input.value.trim() !== "") {
    filterNavSuggestions(input.value);
  } else {
    renderDefaultSuggestions();
  }
}

function clearNavSearch() {
  state.selectedDest = null;
  const input = document.getElementById("nav-search-input");
  const clearBtn = document.getElementById("nav-search-clear-btn");
  
  if (input) input.value = "";
  if (clearBtn) clearBtn.style.display = "none";
  
  const path = document.getElementById("nav-route-path");
  if (path) path.setAttribute("d", "");
  
  const pointer = document.getElementById("nav-vehicle-pointer");
  if (pointer) {
    pointer.removeAttribute("style");
  }
  
  renderDefaultSuggestions();
  
  const listEl = document.getElementById("nav-suggestions-list");
  if (listEl) listEl.style.display = "flex";
  
  // Reset map pins active state
  updateActivePinUI(-1);
}

function selectDestination(dest) {
  state.selectedDest = dest;
  state.navActiveRouteIndex = 0;
  
  const input = document.getElementById("nav-search-input");
  if (input) input.value = dest.name;
  
  const clearBtn = document.getElementById("nav-search-clear-btn");
  if (clearBtn) clearBtn.style.display = "block";
  
  const points = dest.pathPointsFast;
  const altPoints = dest.pathPointsEco;
  drawRouteLine(points, altPoints);
  renderStationCards();
  
  // Highlight pin on map
  const destIndex = navDestinations.findIndex(d => d.name === dest.name);
  updateActivePinUI(destIndex);
  
  let sumX = 0, sumY = 0;
  points.forEach(p => { sumX += p.x; sumY += p.y; });
  const avgX = sumX / points.length;
  const avgY = sumY / points.length;
  
  const modal = document.getElementById("navigation-modal");
  const w = modal.clientWidth || 1000;
  const h = modal.clientHeight || 600;
  
  state.navMapOffsetX = (w / 2) - ((avgX / 1000) * w);
  state.navMapOffsetY = (h / 2) - ((avgY / 600) * h);
  state.navZoomLevel = 1.4;
  updateNavMapTransform();
}

function selectNavRoute(routeIndex) {
  state.navActiveRouteIndex = routeIndex;
  
  const points = routeIndex === 0 ? state.selectedDest.pathPointsFast : state.selectedDest.pathPointsEco;
  const altPoints = routeIndex === 0 ? state.selectedDest.pathPointsEco : state.selectedDest.pathPointsFast;
  drawRouteLine(points, altPoints);
}

function drawRouteLine(points, altPoints = null) {
  const path = document.getElementById("nav-route-path");
  if (path && points && points.length > 0) {
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x} ${points[i].y}`;
    }
    path.setAttribute("d", d);
  }
  
  const altPath = document.getElementById("nav-route-path-alt");
  if (altPath) {
    if (altPoints && altPoints.length > 0) {
      // No offset needed since they are on completely different roads
      let d = `M ${altPoints[0].x} ${altPoints[0].y}`;
      for (let i = 1; i < altPoints.length; i++) {
        d += ` L ${altPoints[i].x} ${altPoints[i].y}`;
      }
      altPath.setAttribute("d", d);
      altPath.style.display = "block";
    } else {
      altPath.style.display = "none";
    }
  }
  
  if (typeof L !== 'undefined') {
    drawLeafletRoute(points, altPoints);
  }
}

function interpolatePath(points, stepsPerSegment = 20) {
  const path = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i+1];
    for (let step = 0; step < stepsPerSegment; step++) {
      const t = step / stepsPerSegment;
      const x = p1.x + (p2.x - p1.x) * t;
      const y = p1.y + (p2.y - p1.y) * t;
      
      let angle = 0;
      if (i < points.length - 1) {
        angle = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
      }
      path.push({ x, y, angle: angle + 90 });
    }
  }
  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  const angle = Math.atan2(last.y - prev.y, last.x - prev.x) * 180 / Math.PI;
  path.push({ x: last.x, y: last.y, angle: angle + 90 });
  return path;
}

function startNavSimulation() {
  if (!state.selectedDest) return;
  
  state.isNavigating = true;
  state.followVehicle = true;
  const recenterBtn = document.getElementById("nav-recenter-btn");
  if (recenterBtn) recenterBtn.style.display = "none";
  
  // Save current map style and force light theme
  state.preNavMapStyle = state.mapStyle || 'light';
  setMapStyle('light');
  
  // Add 3D map tilt class
  const navMapEl = document.getElementById("leaflet-nav-map");
  if (navMapEl) navMapEl.classList.add("nav-map-tilted");
  const navMapBg = document.getElementById("nav-map-bg");
  if (navMapBg) navMapBg.classList.add("nav-map-tilted");
  
  const destName = state.selectedDest.name;
  const isCongestedRoute = destName.includes("Samarahan") || destName.includes("JomCharge") || destName.includes("Podium") || destName.includes("Lorong Seladah");
  state.detourStatus = isCongestedRoute ? 'available' : 'none';
  state.isDetourActive = false;
  
  document.getElementById("nav-search-sidebar").style.display = "none";
  document.getElementById("nav-instructions-container").style.display = "flex";
  document.getElementById("nav-speed-hud").style.display = "flex";
  document.getElementById("nav-trip-bar").style.display = "flex";
  
  document.getElementById("nav-speed-limit-val").textContent = state.selectedDest.speedLimit;
  
  const activeRoute = state.navActiveRouteIndex || 0;
  const basePoints = activeRoute === 0 ? state.selectedDest.pathPointsFast : state.selectedDest.pathPointsEco;
  state.navPointsArray = interpolatePath(basePoints, 8);
  state.navProgressStep = 0;
  
  const totalTime = activeRoute === 0 ? state.selectedDest.timeFast : state.selectedDest.timeEco;
  const totalDist = state.selectedDest.distance;
  
  state.navRemainingTime = totalTime;
  state.navRemainingDist = totalDist;
  
  // Calculate predicted battery percentage on arrival (approx 1.5% SoC consumed per km)
  const energyEstPerKm = 1.5;
  state.navArrivalBatEstimate = Math.max(1, Math.round(state.batteryPct - (totalDist * energyEstPerKm)));
  
  updateTripBarUI(totalTime, totalDist);
  
  if (state.navSimulationTimer) clearInterval(state.navSimulationTimer);
  
  syncHomeScreenNavPanel("↑", `${totalDist}km`, state.selectedDest.streets[0].street);
  
  const isAutopilotActive = state.autopilotActive;
  const isOffline = !state.wifiEnabled || !state.connectedWifi;
  if (isOffline) {
    showNotification("📡", "Offline Navigation: Using cached map database.");
  } else if (isAutopilotActive) {
    showNotification("🛣️", `Autopilot: Navigating to ${state.selectedDest.name}`);
  } else {
    showNotification("🧭", `Navigation: Starting route to ${state.selectedDest.name}`);
  }
  
  updateOfflineNavStatus();
  
  // Show target destination pinpoint on the map during navigation
  const destIndex = navDestinations.findIndex(d => d.name === state.selectedDest.name);
  updateActivePinUI(destIndex);
  
  state.lastSegmentIndex = -1;
  state.navVoiceRepeatCounter = 0;
  
  const routeName = activeRoute === 0 ? "Fastest Route" : "Eco Route";
  const routeNameMalay = activeRoute === 0 ? "Rute Tercepat" : "Rute Ramah Lingkungan";
  const initialStreet = state.selectedDest.streets[0].street;
  
  speakDirection(
    `Starting navigation via ${routeName} to ${state.selectedDest.name}. Head toward ${initialStreet}.`,
    `Memulai navigasi melalui ${routeNameMalay} ke ${state.selectedDest.name}. Menuju ke ${initialStreet}.`
  );
  
  state.navSimulationTimer = setInterval(() => {
    if (!state.isNavigating) return;
    
    state.navProgressStep++;
    
    // Consume battery during driving simulation
    if (state.navProgressStep % 10 === 0) {
      if (state.batteryPct > 3) {
        state.batteryPct--;
        updateGlobalBatteryUI(state.batteryPct);
      }
    }
    
    if (state.navProgressStep >= state.navPointsArray.length) {
      completeNavSimulation();
      return;
    }
    
    const pt = state.navPointsArray[state.navProgressStep];
    const progressPct = state.navProgressStep / state.navPointsArray.length;
    
    const pointer = document.getElementById("nav-vehicle-pointer");
    if (pointer) {
      pointer.style.left = `${(pt.x / 1000) * 100}%`;
      pointer.style.top = `${(pt.y / 600) * 100}%`;
      pointer.style.transform = `translate(-50%, -50%)`;
    }
    
    // Update Leaflet vehicle markers and auto-center
    if (typeof L !== 'undefined') {
      const latlng = projectPixelToLatLng(pt.x, pt.y);
      const vehicleIcon = L.divIcon({
        className: 'leaflet-car-icon',
        html: `
          <div class="gps-pointer-container" style="transform: rotate(${pt.angle}deg); width: 44px; height: 44px; display: flex; align-items: center; justify-content: center;">
            <svg viewBox="0 0 100 100" style="width: 40px; height: 40px; filter: drop-shadow(0 0 5px rgba(0, 229, 255, 0.9));">
              <polygon points="50,15 20,80 50,65 80,80" fill="#00e5ff" />
            </svg>
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 22]
      });
      
      if (!widgetVehicleMarker && widgetMap) {
        widgetVehicleMarker = L.marker(latlng, { icon: vehicleIcon }).addTo(widgetMap);
      } else if (widgetVehicleMarker) {
        widgetVehicleMarker.setLatLng(latlng);
        widgetVehicleMarker.setIcon(vehicleIcon);
      }
      if (widgetMap) {
        widgetMap.panTo(latlng);
      }
      
      if (!navVehicleMarker && navMap) {
        navVehicleMarker = L.marker(latlng, { icon: vehicleIcon }).addTo(navMap);
      } else if (navVehicleMarker) {
        navVehicleMarker.setLatLng(latlng);
        navVehicleMarker.setIcon(vehicleIcon);
      }
      if (navMap && state.followVehicle) {
        navMap.panTo(latlng);
      }
    }
    
    // Hide pinpoint tooltip if the vehicle pointer gets close to the destination pinpoint
    const destPoints = activeRoute === 0 ? state.selectedDest.pathPointsFast : state.selectedDest.pathPointsEco;
    const destPoint = destPoints[destPoints.length - 1];
    if (destPoint) {
      const dx = pt.x - destPoint.x;
      const dy = pt.y - destPoint.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const activePin = document.getElementById(`map-pin-${destIndex}`);
      if (activePin) {
        if (dist < 80) {
          activePin.classList.add("hide-tooltip");
        } else {
          activePin.classList.remove("hide-tooltip");
        }
      }
    }
    
    if (state.followVehicle) {
      const modal = document.getElementById("navigation-modal");
      const modalW = modal.clientWidth || 1000;
      const modalH = modal.clientHeight || 600;
      state.navMapOffsetX = (modalW / 2) - ((pt.x / 1000) * modalW);
      state.navMapOffsetY = (modalH / 2) - ((pt.y / 600) * modalH);
      state.navZoomLevel = 1.6;
      updateNavMapTransform();
    }
    
    state.navRemainingDist = Math.max(0, parseFloat((totalDist * (1 - progressPct)).toFixed(1)));
    state.navRemainingTime = Math.max(0, Math.ceil(totalTime * (1 - progressPct)));
    updateTripBarUI(state.navRemainingTime, state.navRemainingDist);
    
    const segmentCount = basePoints.length - 1;
    const segmentIndex = Math.min(
      segmentCount - 1,
      Math.floor(progressPct * segmentCount)
    );
    let streetDetails = state.selectedDest.streets[segmentIndex] || state.selectedDest.streets[state.selectedDest.streets.length - 1];
    
    if (state.isDetourActive) {
      const activeRoute = state.navActiveRouteIndex || 0;
      const targetRouteName = activeRoute === 0 ? "UNIMAS East Campus Road" : "Kota Samarahan Expressway";
      if (progressPct < 0.75) {
        streetDetails = { dist: "1.2km", street: targetRouteName, arrow: "↱", speed: 70 };
      } else {
        streetDetails = { dist: "200m", street: "Jalan Datuk Mohamad Musa", arrow: "🏁", speed: 60 };
      }
    }
    
    // Voice guidance for turn-by-turn direction on segment changes & auto-repeating
    if (state.lastSegmentIndex !== segmentIndex) {
      state.lastSegmentIndex = segmentIndex;
      state.navVoiceRepeatCounter = 0;
      if (streetDetails.arrow !== "🏁") {
        speakDirection(
          `In ${streetDetails.dist}, follow ${streetDetails.street}.`,
          `Dalam ${streetDetails.dist}, ikuti ${streetDetails.street}.`
        );
      }
    } else {
      if (!state.navVoiceRepeatCounter) state.navVoiceRepeatCounter = 0;
      state.navVoiceRepeatCounter++;
      if (state.navVoiceRepeatCounter >= 15) {
        state.navVoiceRepeatCounter = 0;
        if (streetDetails.arrow !== "🏁") {
          repeatLastVoiceInstruction(true);
        }
      }
    }
    
    const baseSpeed = streetDetails.speed;
    const speedVariation = Math.floor(Math.random() * 9 - 4);
    const simulatedSpeed = Math.max(15, baseSpeed + speedVariation);
    
    document.getElementById("nav-speed-val").textContent = simulatedSpeed;
    
    let nextSegmentIndex = segmentIndex + 1;
    let nextStreetDetails = state.selectedDest.streets[nextSegmentIndex] || { street: "Arrived", dist: "0m", arrow: "🏁" };
    
    if (segmentIndex === segmentCount - 1) {
      nextStreetDetails = { street: state.selectedDest.name, dist: "100m", arrow: "🏁" };
    }
    
    if (state.isDetourActive) {
      if (progressPct < 0.75) {
        nextStreetDetails = { street: "Station Loop", dist: "200m", arrow: "🏁" };
      } else {
        nextStreetDetails = { street: state.selectedDest.name, dist: "50m", arrow: "🏁" };
      }
    }
    
    const segmentStartProgress = segmentIndex / segmentCount;
    const segmentEndProgress = (segmentIndex + 1) / segmentCount;
    const segmentProgress = (progressPct - segmentStartProgress) / (segmentEndProgress - segmentStartProgress);
    
    let distVal = parseFloat(streetDetails.dist);
    let distUnit = "m";
    if (streetDetails.dist.includes("km")) {
      distVal = parseFloat(streetDetails.dist) * 1000;
    }
    const currentDistToTurn = Math.max(50, Math.round(distVal * (1 - segmentProgress)));
    const distStr = currentDistToTurn >= 1000 ? `${(currentDistToTurn/1000).toFixed(1)}km` : `${currentDistToTurn}m`;
    
    document.getElementById("nav-instr-arrow").textContent = streetDetails.arrow;
    document.getElementById("nav-instr-dist").textContent = distStr;
    document.getElementById("nav-instr-road").textContent = streetDetails.street;
    
    // Update next turn card
    const nextArrowEl = document.getElementById("nav-next-arrow");
    const nextRoadEl = document.getElementById("nav-next-road");
    if (nextArrowEl && nextRoadEl) {
      nextArrowEl.textContent = nextStreetDetails.arrow;
      if (nextStreetDetails.arrow === "🏁") {
        nextRoadEl.textContent = `Arrive at Destination`;
      } else {
        nextRoadEl.textContent = `then follow ${nextStreetDetails.street}`;
      }
    }
    
    const topbarMsg = document.getElementById("topbar-center-msg");
    if (topbarMsg && state.navProgressStep % 10 === 0) {
      topbarMsg.textContent = `In ${distStr}, follow ${streetDetails.street}`;
    }
    
    updateAlertsCard(progressPct, segmentIndex, streetDetails);
    
    syncHomeScreenNavPanel(streetDetails.arrow, distStr, streetDetails.street);
    
  }, 1200);
}

function updateTripBarUI(minsLeft, kmsLeft) {
  const now = new Date();
  now.setMinutes(now.getMinutes() + minsLeft);
  let hr = now.getHours();
  let min = now.getMinutes();
  hr = hr < 10 ? '0' + hr : hr;
  min = min < 10 ? '0' + min : min;
  
  document.getElementById("nav-trip-eta").textContent = `${hr}:${min}`;
  document.getElementById("nav-trip-time").textContent = minsLeft;
  document.getElementById("nav-trip-distance").textContent = kmsLeft;
  
  // Update trip battery tracking (Current SoC ➔ Predicted arrival SoC)
  const batEl = document.getElementById("nav-trip-battery");
  if (batEl) {
    const arrivalEstimate = state.navArrivalBatEstimate || Math.max(1, state.batteryPct - 2);
    batEl.innerHTML = `${state.batteryPct}%<span class="trip-battery-arrow">➔</span>${arrivalEstimate}%`;
  }
}

function syncHomeScreenNavPanel(arrow = "↑", distance = "---", street = "Select Destination") {
  const arrowEl = document.getElementById("nav-arrow-symbol");
  const distEl = document.getElementById("nav-distance-text");
  const streetEl = document.getElementById("nav-street-text");
  
  if (arrowEl) arrowEl.textContent = arrow;
  if (distEl) distEl.textContent = distance;
  if (streetEl) streetEl.textContent = street;
}

function cancelNavSimulation(isCompleted = false) {
  state.isNavigating = false;
  if (state.navSimulationTimer) {
    clearInterval(state.navSimulationTimer);
    state.navSimulationTimer = null;
  }
  
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  
  // Remove 3D map tilt class
  const navMapEl = document.getElementById("leaflet-nav-map");
  if (navMapEl) navMapEl.classList.remove("nav-map-tilted");
  const navMapBg = document.getElementById("nav-map-bg");
  if (navMapBg) navMapBg.classList.remove("nav-map-tilted");
  
  // Restore pre-navigation map style
  const dashboard = document.getElementById("dashboard");
  const isDark = dashboard ? dashboard.classList.contains("dark-theme") : false;
  setMapStyle(state.preNavMapStyle || (isDark ? 'dark' : 'light'));
  
  state.detourStatus = 'none';
  state.isDetourActive = false;
  
  document.getElementById("nav-instructions-container").style.display = "none";
  document.getElementById("nav-speed-hud").style.display = "none";
  document.getElementById("nav-trip-bar").style.display = "none";
  
  document.getElementById("nav-search-sidebar").style.display = "flex";
  
  const alertsCard = document.getElementById("nav-alerts-card");
  if (alertsCard) alertsCard.style.display = "none";
  
  if (!isCompleted) {
    clearNavSearch();
    resetNavMapOrientation();
    syncHomeScreenNavPanel("↑", "4km", "Jalan Kota Samarahan");
  } else {
    renderDefaultSuggestions();
  }
  
  const topbarMsg = document.getElementById("topbar-center-msg");
  if (topbarMsg) topbarMsg.textContent = "They are very";
  
  const recenterBtn = document.getElementById("nav-recenter-btn");
  if (recenterBtn) recenterBtn.style.display = "none";
  
  if (typeof L !== 'undefined') {
    clearLeafletRoute();
    const staticIcon = L.divIcon({
      className: 'leaflet-car-icon',
      html: `
        <div class="gps-pointer-container" style="transform: rotate(0deg); width: 44px; height: 44px; display: flex; align-items: center; justify-content: center;">
          <svg viewBox="0 0 100 100" style="width: 40px; height: 40px; filter: drop-shadow(0 0 5px rgba(0, 229, 255, 0.9));">
            <polygon points="50,15 20,80 50,65 80,80" fill="#00e5ff" />
          </svg>
        </div>
      `,
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });
    if (widgetVehicleMarker) {
      widgetVehicleMarker.setLatLng(MAP_CENTER);
      widgetVehicleMarker.setIcon(staticIcon);
    } else if (widgetMap) {
      widgetVehicleMarker = L.marker(MAP_CENTER, { icon: staticIcon }).addTo(widgetMap);
    }
    if (navVehicleMarker) {
      navVehicleMarker.setLatLng(MAP_CENTER);
      navVehicleMarker.setIcon(staticIcon);
    } else if (navMap) {
      navVehicleMarker = L.marker(MAP_CENTER, { icon: staticIcon }).addTo(navMap);
    }
    updateLeafletDestMarkers(-1);
  }
}

function completeNavSimulation() {
  state.isNavigating = false;
  if (state.navSimulationTimer) {
    clearInterval(state.navSimulationTimer);
    state.navSimulationTimer = null;
  }
  
  showNotification("🏁", `Arrived: You have reached ${state.selectedDest.name}!`);
  
  speakDirection(
    `You have arrived at your destination, ${state.selectedDest.name}.`,
    `Anda telah tiba di destinasi anda, ${state.selectedDest.name}.`
  );
  
  // Update homescreen panel to show where the car stopped
  syncHomeScreenNavPanel("🏁", "0m", `Stopped at ${state.selectedDest.name}`);
  
  setTimeout(() => {
    cancelNavSimulation(true);
  }, 3000);
}

function triggerDestinationNav(destName) {
  const dest = navDestinations.find(d => d.name === destName);
  if (dest) {
    selectDestination(dest);
    startNavSimulation();
  }
}

/* Global Quick Theme Switcher from Bottom Control Bar */
function toggleGlobalTheme() {
  const dashboard = document.getElementById("dashboard");
  if (dashboard.classList.contains("dark-theme")) {
    setDashboardTheme("light");
  } else {
    setDashboardTheme("dark");
  }
}

/* Dynamically render interactive red pin points for each station on the navigation map */
function renderMapPins() {
  const mapBg = document.getElementById("nav-map-bg");
  if (!mapBg) return;

  // Clear any existing pins to prevent duplication
  const existingPins = mapBg.querySelectorAll(".nav-map-pin");
  existingPins.forEach(p => p.remove());

  navDestinations.forEach((dest, index) => {
    const points = dest.pathPointsFast || dest.pathPoints;
    if (!points || points.length === 0) return;
    const destPoint = points[points.length - 1];

    const pin = document.createElement("div");
    pin.className = "nav-map-pin";
    pin.id = `map-pin-${index}`;
    // Position absolute relative to the 1000x600 nav-map-bg coordinate space
    pin.style.left = `${(destPoint.x / 1000) * 100}%`;
    pin.style.top = `${(destPoint.y / 600) * 100}%`;

    pin.innerHTML = `
      <div class="pin-pulse-ring"></div>
      <div class="pin-marker">
        <svg class="pin-svg-icon" viewBox="0 0 24 24" width="14" height="14" fill="currentColor" style="color: white; display: block;">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
        </svg>
      </div>
      <div class="pin-tooltip">${dest.name}</div>
    `;

    // Click event to trigger selected destination card expansion and route highlights
    pin.addEventListener("click", (e) => {
      e.stopPropagation();
      selectDestination(dest);
    });

    mapBg.appendChild(pin);
  });
}

/* Update visual highlight class of active pin */
function updateActivePinUI(activeIndex) {
  const pins = document.querySelectorAll(".nav-map-pin");
  pins.forEach((pin, index) => {
    pin.classList.remove("hide-tooltip");
    if (activeIndex === -1) {
      // Show all pins and remove active highlights when selection is cleared
      pin.classList.remove("hidden");
      pin.classList.remove("active");
    } else {
      if (index === activeIndex) {
        // Show only the selected/active destination pin on the map
        pin.classList.remove("hidden");
        pin.classList.add("active");
      } else {
        // Hide all other pin points on the map to focus on the selected station route
        pin.classList.add("hidden");
        pin.classList.remove("active");
      }
    }
  });
  
  if (typeof L !== 'undefined') {
    updateLeafletDestMarkers(activeIndex);
  }
}

/* Update UI display of offline maps banner and badge */
function updateOfflineNavStatus() {
  const isOffline = !state.wifiEnabled || !state.connectedWifi;
  
  const banner = document.getElementById("nav-offline-banner");
  const tripBadge = document.getElementById("nav-trip-offline-badge");
  
  if (banner) {
    banner.style.display = isOffline ? "flex" : "none";
  }
  if (tripBadge) {
    tripBadge.style.display = isOffline ? "block" : "none";
  }
}

/* Update alerts card content dynamically based on route conditions */
function updateAlertsCard(progressPct, segmentIndex, streetDetails) {
  const alertsCard = document.getElementById("nav-alerts-card");
  if (!alertsCard) return;

  const dest = state.selectedDest;
  if (!dest) {
    alertsCard.style.display = "none";
    return;
  }

  const weatherEl = document.getElementById("alert-weather");
  const trafficEl = document.getElementById("alert-traffic");
  const detourEl = document.getElementById("alert-detour");

  let hasAlerts = false;

  // 1. Weather Alert (Heavy Rain Warning)
  const isRainy = dest.weather.toLowerCase().includes("rainy");
  if (isRainy) {
    weatherEl.style.display = "flex";
    const currentRoad = streetDetails ? streetDetails.street : "Expressway";
    weatherEl.querySelector(".alert-text-sub").textContent = `🌧️ Slippery road conditions on ${currentRoad}. Reduce speed limit to 50 km/h.`;
    hasAlerts = true;
  } else {
    weatherEl.style.display = "none";
  }

  // 2. Traffic Alert & Detour (simulated heavy traffic on first segment for specific stations)
  if (state.detourStatus === 'active') {
    const activeRoute = state.navActiveRouteIndex || 0;
    const targetRouteName = activeRoute === 0 ? "UNIMAS Campus East Route" : "Kota Samarahan Expressway";
    if (trafficEl) trafficEl.style.display = "none";
    if (detourEl) {
      detourEl.style.display = "flex";
      detourEl.querySelector(".alert-text-main").textContent = "Detour Active";
      detourEl.querySelector(".alert-text-sub").textContent = `Via ${targetRouteName}`;
      const btn = detourEl.querySelector(".detour-accept-btn");
      if (btn) btn.style.display = "none";
    }
    hasAlerts = true;
  } else if (state.detourStatus === 'available') {
    const activeRoute = state.navActiveRouteIndex || 0;
    const altRouteName = activeRoute === 0 ? "UNIMAS Campus East Route" : "Kota Samarahan Expressway";
    if (trafficEl) {
      trafficEl.style.display = "flex";
      const currentRoad = streetDetails ? streetDetails.street : "Expressway";
      trafficEl.querySelector(".alert-text-sub").textContent = `🚗 Heavy congestion reported on ${currentRoad} (Delay +6 mins).`;
    }
    if (detourEl) {
      detourEl.style.display = "flex";
      detourEl.querySelector(".alert-text-main").textContent = "Alternative Route Available";
      detourEl.querySelector(".alert-text-sub").textContent = `Alternative: Via ${altRouteName} (Save 4 mins).`;
      const btn = detourEl.querySelector(".detour-accept-btn");
      if (btn) btn.style.display = "inline-block";
    }
    hasAlerts = true;
  } else {
    if (trafficEl) trafficEl.style.display = "none";
    if (detourEl) detourEl.style.display = "none";
  }

  // Display alerts card if any alerts are active
  alertsCard.style.display = hasAlerts ? "flex" : "none";
}

/* Accept alternative route detour and update active trip details */
function acceptDetourRoute() {
  state.detourStatus = 'active';
  state.isDetourActive = true;
  
  const activeRoute = state.navActiveRouteIndex || 0;
  const targetRouteName = activeRoute === 0 ? "UNIMAS Campus East Route" : "Kota Samarahan Expressway";
  const targetRouteNameMalay = activeRoute === 0 ? "Rute Timur Kampus UNIMAS" : "Jalan Tol Kota Samarahan";
  
  showNotification("🛣️", `Detour Accepted: Switched to alternative road (${targetRouteName}).`);
  
  speakDirection(
    `Alternative route accepted. Switched to ${targetRouteName}.`,
    `Rute alternatif diterima. Beralih ke ${targetRouteNameMalay}.`
  );
  
  // Reduce remaining time by 4 minutes and recalculate ETA in real time
  state.navRemainingTime = Math.max(1, state.navRemainingTime - 4);
  updateTripBarUI(state.navRemainingTime, state.navRemainingDist);
  
  // Overwrite coordinates in state.navPointsArray to follow the alternative route
  if (state.navPointsArray && state.navPointsArray.length > 0) {
    const currPoint = state.navPointsArray[state.navProgressStep];
    const targetPoints = activeRoute === 0 ? state.selectedDest.pathPointsEco : state.selectedDest.pathPointsFast;
    
    // Find closest point in targetPoints to currPoint to splice into
    let closestIdx = 0;
    let minDist = Infinity;
    for (let i = 0; i < targetPoints.length; i++) {
      const dx = targetPoints[i].x - currPoint.x;
      const dy = targetPoints[i].y - currPoint.y;
      const d = dx * dx + dy * dy;
      if (d < minDist) {
        minDist = d;
        closestIdx = i;
      }
    }
    
    // Slice target points from closestIdx to end
    const remainingTargetPoints = targetPoints.slice(closestIdx);
    
    // Combine current position with remaining target points
    const combinedPoints = [currPoint, ...remainingTargetPoints];
    
    const remainingSteps = state.navPointsArray.length - state.navProgressStep;
    const newDetourPoints = interpolatePath(combinedPoints, 8);
    
    // Splice new detour coordinates into navigation path
    state.navPointsArray.splice(state.navProgressStep, remainingSteps, ...newDetourPoints);
    
    // Redraw the path line on the map using updated coordinates array
    drawRouteLine(state.navPointsArray);
  }
  
  // Update alert card UI immediately
  const detourEl = document.getElementById("alert-detour");
  const trafficEl = document.getElementById("alert-traffic");
  if (detourEl) {
    detourEl.querySelector(".alert-text-main").textContent = "Detour Active";
    detourEl.querySelector(".alert-text-sub").textContent = "Via Jalan Stutong Bypass";
    const btn = detourEl.querySelector(".detour-accept-btn");
    if (btn) btn.style.display = "none";
  }
  if (trafficEl) {
    trafficEl.style.display = "none";
  }
}

function triggerDetourClick() {
  if (!state.isNavigating) return;
  
  if (state.isDetourActive) {
    showNotification("🛣️", "Detour is already active.");
    return;
  }
  
  state.detourStatus = 'available';
  acceptDetourRoute();
}

function toggleBluetoothModal() {
  const modal = document.getElementById("bluetooth-modal");
  const backdrop = document.getElementById("modal-backdrop");
  
  if (modal && backdrop) {
    const wasActive = modal.classList.contains("active");
    
    // Check if App Launcher page is active in background
    const launcherPage = document.getElementById("app-launcher-page");
    const keepLauncher = launcherPage && launcherPage.classList.contains("active");
    
    closeAllModals(false, keepLauncher);
    
    if (!wasActive) {
      modal.classList.add("active");
      backdrop.classList.add("active");
      renderBluetoothList();
    }
  }
}

function toggleBluetoothPowerState(enabled) {
  state.bluetoothEnabled = enabled;
  const btIcon = document.getElementById("topbar-bluetooth-icon");
  
  if (btIcon) {
    if (enabled) {
      btIcon.classList.remove("inactive");
      btIcon.classList.add("active");
      showNotification("📶", "Bluetooth Enabled.");
    } else {
      btIcon.classList.remove("active");
      btIcon.classList.add("inactive");
      showNotification("🔌", "Bluetooth Disabled.");
    }
  }
  
  renderBluetoothList();
}

function renderBluetoothList() {
  const connectedStatus = document.getElementById("bluetooth-connected-status");
  const devicesList = document.getElementById("bluetooth-devices-list");
  const disabledScreen = document.getElementById("bluetooth-disabled-screen");
  const btToggle = document.getElementById("bluetooth-toggle-checkbox");
  
  if (btToggle) btToggle.checked = state.bluetoothEnabled;
  
  if (!state.bluetoothEnabled) {
    if (connectedStatus) connectedStatus.textContent = "Bluetooth Disabled";
    if (devicesList) devicesList.style.display = "none";
    if (disabledScreen) disabledScreen.style.display = "flex";
    return;
  }
  
  if (disabledScreen) disabledScreen.style.display = "none";
  if (devicesList) {
    devicesList.style.display = "block";
    devicesList.innerHTML = "";
    
    // Set status text
    const connectedDev = state.bluetoothDevices.find(d => d.connected);
    if (connectedStatus) {
      connectedStatus.textContent = connectedDev ? `Connected to ${connectedDev.name}` : "Bluetooth Enabled • Searching...";
    }
    
    state.bluetoothDevices.forEach((device, index) => {
      const item = document.createElement("div");
      item.className = `wifi-network-item ${device.connected ? 'connected-net' : ''}`;
      item.style.cursor = "pointer";
      
      // Determine icon based on device type
      let icon = "📱";
      if (device.type === "headphones") icon = "🎧";
      else if (device.type === "watch") icon = "⌚";
      else if (device.type === "laptop") icon = "💻";
      
      item.innerHTML = `
        <div class="wifi-net-info">
          <span class="wifi-net-icon-glyph" style="font-size: 16px; margin-right: 8px;">${icon}</span>
          <div class="wifi-net-name-group">
            <span class="wifi-net-name">${device.name}</span>
            <span class="wifi-net-status" style="font-size: 11px; opacity: 0.7;">
              ${device.connected ? 'Connected' : 'Not Connected'}
            </span>
          </div>
        </div>
        <div class="wifi-net-actions">
          <button class="wifi-connect-btn ${device.connected ? 'disconnect' : ''}">
            ${device.connected ? 'Disconnect' : 'Connect'}
          </button>
        </div>
      `;
      
      // Bind click handler to Connect/Disconnect button or device row
      item.onclick = () => {
        handleBluetoothDeviceClick(index);
      };
      
      devicesList.appendChild(item);
    });
  }
}

function handleBluetoothDeviceClick(index) {
  const device = state.bluetoothDevices[index];
  if (device.isPairing) return; // Prevent double clicks during pairing
  
  if (device.connected) {
    // Disconnect
    device.connected = false;
    showNotification("🔌", `Disconnected from ${device.name}.`);
    renderBluetoothList();
  } else {
    // Connect (simulate pairing delay)
    const btn = document.querySelectorAll("#bluetooth-devices-list .wifi-connect-btn")[index];
    if (btn) {
      device.isPairing = true;
      btn.textContent = "Pairing...";
      btn.disabled = true;
      
      setTimeout(() => {
        device.isPairing = false;
        // Disconnect all other devices first
        state.bluetoothDevices.forEach(d => d.connected = false);
        
        device.connected = true;
        showNotification("📶", `Connected to ${device.name}.`);
        renderBluetoothList();
      }, 1200);
    }
  }
}

function toggleChargingPortState() {
  const portIcon = document.getElementById("topbar-charging-port");
  if (!portIcon) return;
  
  if (portIcon.classList.contains("open")) {
    portIcon.classList.remove("open");
    portIcon.classList.add("closed");
    showNotification("🔒", "Charging Port Closed.");
  } else {
    portIcon.classList.remove("closed");
    portIcon.classList.add("open");
    showNotification("🔌", "Charging Port Opened.");
  }
}

function toggleProfileModal() {
  const modal = document.getElementById("profile-modal");
  const backdrop = document.getElementById("modal-backdrop");
  
  if (modal && backdrop) {
    const wasActive = modal.classList.contains("active");
    closeAllModals(); // Close other active modal layers first
    
    if (!wasActive) {
      modal.classList.add("active");
      backdrop.classList.add("active");
    }
  }
}

function selectProfilePicture(imagePath) {
  state.profilePicture = imagePath;
  
  // Update topbar profile button background image
  const topbarProfileBtn = document.getElementById("topbar-profile-btn");
  const topbarSvg = document.getElementById("topbar-profile-svg");
  if (topbarProfileBtn) {
    topbarProfileBtn.style.backgroundImage = `url('./${imagePath}')`;
    topbarProfileBtn.style.backgroundSize = "cover";
    topbarProfileBtn.style.backgroundPosition = "center";
    if (topbarSvg) {
      topbarSvg.style.display = "none"; // Hide default SVG vector avatar
    }
  }

  // Update settings shortcut profile preview box background image
  const settingsPreview = document.getElementById("settings-profile-preview");
  const settingsSvg = document.getElementById("settings-profile-svg");
  if (settingsPreview) {
    settingsPreview.style.backgroundImage = `url('./${imagePath}')`;
    settingsPreview.style.backgroundSize = "cover";
    settingsPreview.style.backgroundPosition = "center";
    if (settingsSvg) {
      settingsSvg.style.display = "none"; // Hide default SVG
    }
  }
  
  // Close the profile choice modal
  toggleProfileModal();
  
  // Show premium dashboard feedback toast notification
  showNotification("👤", "Driver Profile Avatar Updated successfully.");
}

function adjustVolumeFromSettings(val) {
  state.volume = parseInt(val);
  const settingsVal = document.getElementById("settings-volume-val");
  if (settingsVal) settingsVal.textContent = val;
  const volumeSlider = document.getElementById("settings-sound-volume");
  if (volumeSlider) volumeSlider.value = val;
  
  // Sync the master volume HUD overlay bar
  const valText = document.getElementById("volume-hud-val");
  const fillBar = document.getElementById("volume-hud-bar");
  if (valText) valText.textContent = state.volume;
  if (fillBar) fillBar.style.width = `${state.volume}%`;
  
  if (state.audio) {
    state.audio.volume = state.volume / 100;
  }
}

function toggleAVAS(checked) {
  showNotification("🔊", `AVAS Pedestrian Chime: ${checked ? 'Activated' : 'Disabled'}`);
}

function selectAVASProfile(profile, btnEl) {
  deactivateSiblings(btnEl);
  btnEl.classList.add("active");
  showNotification("🔊", `AVAS Pedestrian warning tone set to: ${profile}`);
}

function toggleASD(checked) {
  showNotification("🔊", `Cabin Propulsion Sound Design (ASD): ${checked ? 'ON' : 'OFF'}`);
}

function selectASDSound(sound, btnEl) {
  deactivateSiblings(btnEl);
  btnEl.classList.add("active");
  showNotification("🔊", `ASD simulated cabin engine note set to: ${sound}`);
}

/* ==========================================================================
   18. QUICK CONTROL CENTER DROP-DOWN
   ========================================================================== */

function initControlCenter() {
  // Initialize state properties
  state.autoBrightness = true;
  state.brightness = 80;
  state.driveMode = 'ECO';

  // Apply default screen brightness on load
  setSystemBrightness(state.brightness);

  // Click handler on top bar background to toggle Control Center
  const topBar = document.querySelector(".top-bar");
  const cc = document.getElementById("control-center");
  const trigger = document.getElementById("topbar-slide-trigger");

  if (topBar) {
    topBar.addEventListener("click", function(e) {
      if (e.target.closest(".topbar-icon") || 
          e.target.closest(".topbar-notification-btn") || 
          e.target.closest(".topbar-profile-circle") ||
          e.target.closest("#topbar-slide-trigger") || // Ignore clicks on the trigger to prevent double-toggle bubbling
          e.target.closest("button") ||
          e.target.closest("input")) {
        return;
      }
      toggleControlCenter();
    });
  }

  // Tap backdrop (outside the central control container) to close
  if (cc) {
    cc.addEventListener("click", function(e) {
      if (!e.target.closest(".cc-columns-container") && !e.target.closest(".cc-pull-handle")) {
        if (cc.classList.contains("active")) {
          toggleControlCenter();
        }
      }
    });
  }

  // Scroll down on top-bar or slider trigger to open
  const handleScrollDown = (e) => {
    if (e.deltaY > 0) {
      if (cc && !cc.classList.contains("active")) {
        toggleControlCenter();
      }
    }
  };
  if (topBar) topBar.addEventListener("wheel", handleScrollDown);
  if (trigger) trigger.addEventListener("wheel", handleScrollDown);

  // Swipe down on top-bar or slider trigger to open
  let touchStartY = 0;
  const handleTouchStart = (e) => {
    touchStartY = e.touches[0].clientY;
  };
  const handleTouchMove = (e) => {
    const touchY = e.touches[0].clientY;
    const diffY = touchY - touchStartY;
    if (diffY > 50) {
      if (cc && !cc.classList.contains("active")) {
        toggleControlCenter();
      }
    }
  };
  if (topBar) {
    topBar.addEventListener("touchstart", handleTouchStart, { passive: true });
    topBar.addEventListener("touchmove", handleTouchMove, { passive: true });
  }
  if (trigger) {
    trigger.addEventListener("touchstart", handleTouchStart, { passive: true });
    trigger.addEventListener("touchmove", handleTouchMove, { passive: true });
  }

  // Scroll up on control center overlay to close
  if (cc) {
    cc.addEventListener("wheel", function(e) {
      if (e.deltaY < 0) {
        if (cc.classList.contains("active")) {
          toggleControlCenter();
        }
      }
    });

    // Swipe up on control center overlay to close
    let ccTouchStartY = 0;
    cc.addEventListener("touchstart", function(e) {
      ccTouchStartY = e.touches[0].clientY;
    }, { passive: true });

    cc.addEventListener("touchmove", function(e) {
      const touchY = e.touches[0].clientY;
      const diffY = touchY - ccTouchStartY;
      if (diffY < -50) {
        if (cc.classList.contains("active")) {
          toggleControlCenter();
        }
      }
    }, { passive: true });
  }

  // Pointer drag/click handlers for vertical brightness slider
  const track = document.getElementById("cc-brightness-track");
  const fill = document.getElementById("cc-brightness-fill");
  const thumb = document.getElementById("cc-brightness-thumb");
  
  if (track && fill && thumb) {
    let isDragging = false;
    
    const updateBrightnessFromY = (y) => {
      const rect = track.getBoundingClientRect();
      let pct = (rect.bottom - y) / rect.height;
      pct = Math.max(0.1, Math.min(1, pct)); // Clamp between 10% and 100%
      const val = Math.round(pct * 100);
      
      fill.style.height = `${val}%`;
      thumb.style.bottom = `calc(${val}% - 40px)`;
      
      setSystemBrightness(val);
      
      // If manually adjusting, disable auto-brightness
      const autoCard = document.getElementById("cc-toggle-auto-brightness");
      if (autoCard && autoCard.classList.contains("active")) {
        autoCard.classList.remove("active");
        state.autoBrightness = false;
        const autoChk = document.getElementById("auto-brightness-chk");
        if (autoChk) autoChk.checked = false;
      }
    };
    
    track.addEventListener("pointerdown", function(e) {
      isDragging = true;
      track.setPointerCapture(e.pointerId);
      updateBrightnessFromY(e.clientY);
    });
    
    track.addEventListener("pointermove", function(e) {
      if (isDragging) {
        updateBrightnessFromY(e.clientY);
      }
    });
    
    track.addEventListener("pointerup", function(e) {
      if (isDragging) {
        isDragging = false;
        track.releasePointerCapture(e.pointerId);
      }
    });
  }

  // Set initial driving mode active card UI inside Control Center
  selectDrivingModeCC('ECO');
}

function toggleControlCenter() {
  const cc = document.getElementById("control-center");
  const trigger = document.getElementById("topbar-slide-trigger");
  if (!cc) return;
  
  // Toggle active class
  cc.classList.toggle("active");
  if (trigger) {
    if (cc.classList.contains("active")) {
      trigger.classList.add("active");
    } else {
      trigger.classList.remove("active");
    }
  }

  // Close notifications if open to prevent visual overlap
  const notifPanel = document.getElementById("notification-panel");
  if (notifPanel && notifPanel.classList.contains("active")) {
    notifPanel.classList.remove("active");
  }
}

function selectDrivingModeCC(mode) {
  syncDrivingMode(mode);
}

function setSystemBrightness(val) {
  state.brightness = val;
  
  // Sync sliders in Settings panel if open
  const slider1 = document.getElementById("center-brightness-slider");
  if (slider1) slider1.value = val;
  const slider2 = document.getElementById("instrument-brightness-slider");
  if (slider2) slider2.value = val;
  
  // Apply visual brightness filter overlay to main dashboard content
  const dashboard = document.getElementById("dashboard");
  if (dashboard) {
    const factor = 0.5 + (val / 100) * 0.5; // Bounds brightness scale between 0.5 and 1.0
    dashboard.style.filter = `brightness(${factor})`;
  }
}

function toggleAutoBrightnessCC() {
  const card = document.getElementById("cc-toggle-auto-brightness");
  if (!card) return;
  
  const isActive = card.classList.contains("active");
  if (isActive) {
    card.classList.remove("active");
    state.autoBrightness = false;
    showNotification("☀️", "Auto Brightness: Disabled");
  } else {
    card.classList.add("active");
    state.autoBrightness = true;
    showNotification("☀️", "Auto Brightness: Enabled");
    
    // Auto-brightness adjusts system display to a default 85%
    const track = document.getElementById("cc-brightness-track");
    const fill = document.getElementById("cc-brightness-fill");
    const thumb = document.getElementById("cc-brightness-thumb");
    if (fill && thumb) {
      fill.style.height = "85%";
      thumb.style.bottom = "calc(85% - 40px)";
      setSystemBrightness(85);
    }
  }
  
  // Sync Display Settings Checkbox
  const autoChk = document.getElementById("auto-brightness-chk");
  if (autoChk) autoChk.checked = state.autoBrightness;
}

function toggleTrunkCC() {
  const card = document.getElementById("cc-toggle-back-trunk");
  if (!card) return;
  
  // Toggle door state
  toggleCarPart('trunk');
  
  // Sync CC card active state
  if (state.carDoors.trunk) {
    card.classList.add("active");
    showNotification("🚗", "Back Trunk: Opened");
  } else {
    card.classList.remove("active");
    showNotification("🚗", "Back Trunk: Closed");
  }
}

function toggleFrunkCC() {
  const card = document.getElementById("cc-toggle-front-trunk");
  if (!card) return;
  
  // Toggle door state
  toggleCarPart('frunk');
  
  // Sync CC card active state
  if (state.carDoors.frunk) {
    card.classList.add("active");
    showNotification("🚗", "Front Trunk: Opened");
  } else {
    card.classList.remove("active");
    showNotification("🚗", "Front Trunk: Closed");
  }
}

/* ==========================================================================
   LEAFLET MAP INTEGRATION & REALISTIC SATELLITE TILES
   ========================================================================== */
let widgetMap = null;
let navMap = null;
let widgetTileLayer = null;
let navTileLayer = null;
let widgetVehicleMarker = null;
let navVehicleMarker = null;
let widgetRouteLine = null;
let navRouteLine = null;
let navRouteLineAlt = null;
let widgetDestMarkers = [];
let navDestMarkers = [];
const MAP_CENTER = [1.464, 110.428];

function projectPixelToLatLng(x, y) {
  // Translate custom 1000x600 coordinate system to geographic GPS space centered on Samarahan
  const lng = 110.428 + (x - 500) * 0.00008;
  const lat = 1.464 - (y - 300) * 0.00008;
  return [lat, lng];
}

function projectLatLngToPixel(lat, lng) {
  const x = (lng - 110.428) / 0.00008 + 500;
  const y = 300 - (lat - 1.464) / 0.00008;
  return { x, y };
}

function initLeafletMaps() {
  if (typeof L === 'undefined') {
    console.warn("Leaflet library not loaded.");
    return;
  }
  
  // Show Leaflet map containers
  const widgetContainer = document.getElementById("leaflet-widget-map");
  if (widgetContainer) widgetContainer.style.display = "block";
  const navContainer = document.getElementById("leaflet-nav-map");
  if (navContainer) navContainer.style.display = "block";
  
  // Hide static backgrounds
  const mapBg = document.getElementById("map-bg");
  if (mapBg) mapBg.style.display = "none";
  const staticCarCursors = document.querySelectorAll(".map-card .map-car-cursor");
  staticCarCursors.forEach(el => el.style.display = "none");
  
  const navMapBg = document.getElementById("nav-map-bg");
  if (navMapBg) navMapBg.style.display = "none";
  
  // Determine starting tile style based on dashboard theme
  const dashboard = document.getElementById("dashboard");
  const isDark = dashboard ? dashboard.classList.contains("dark-theme") : false;
  state.mapStyle = isDark ? 'dark' : 'light';
  
  const urls = {
    light: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
  };
  const startUrl = urls[state.mapStyle];
  
  // 1. Initialize Widget Map (homescreen dashboard widget)
  widgetMap = L.map('leaflet-widget-map', {
    zoomControl: false,
    attributionControl: false,
    dragging: true,
    doubleClickZoom: false,
    boxZoom: false,
    keyboard: false
  }).setView(MAP_CENTER, 15);
  
  widgetTileLayer = L.tileLayer(startUrl, {
    maxZoom: 19
  }).addTo(widgetMap);
  
  // 2. Initialize Fullscreen Navigation Map
  navMap = L.map('leaflet-nav-map', {
    zoomControl: false,
    attributionControl: false,
    dragging: true
  }).setView(MAP_CENTER, 15);
  
  navTileLayer = L.tileLayer(startUrl, {
    maxZoom: 19
  }).addTo(navMap);
  
  // Disable snap-back when user drags the map
  navMap.on('dragstart', () => {
    state.followVehicle = false;
    const btn = document.getElementById("nav-recenter-btn");
    if (btn) btn.style.display = "flex";
  });
  
  // Render destination pins
  renderLeafletDestMarkers();

  // Create initial vehicle markers at MAP_CENTER
  const initialVehicleIcon = L.divIcon({
    className: 'leaflet-car-icon',
    html: `
      <div class="gps-pointer-container" style="transform: rotate(0deg); width: 44px; height: 44px; display: flex; align-items: center; justify-content: center;">
        <svg viewBox="0 0 100 100" style="width: 40px; height: 40px; filter: drop-shadow(0 0 5px rgba(0, 229, 255, 0.9));">
          <polygon points="50,15 20,80 50,65 80,80" fill="#00e5ff" />
        </svg>
      </div>
    `,
    iconSize: [44, 44],
    iconAnchor: [22, 22]
  });
  if (widgetMap) {
    widgetVehicleMarker = L.marker(MAP_CENTER, { icon: initialVehicleIcon }).addTo(widgetMap);
  }
  if (navMap) {
    navVehicleMarker = L.marker(MAP_CENTER, { icon: initialVehicleIcon }).addTo(navMap);
  }
}

function createDestPinIcon(destName, isActive = false) {
  const dest = navDestinations.find(d => d.name === destName);
  const isPOI = dest && dest.type === 'poi';
  
  let color = 'var(--accent-blue, #1a73e8)';
  let shadow = 'rgba(26,115,232,0.6)';
  let iconSvg = '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>'; // lightning bolt
  
  if (isPOI) {
    color = '#e040fb'; // vibrant purple/magenta for POIs
    shadow = 'rgba(224,64,251,0.6)';
    iconSvg = '<circle cx="12" cy="10" r="3"></circle><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"></path>'; // pin symbol
  }
  
  if (isActive) {
    color = '#00e5ff'; // cyan for active selection
    shadow = 'rgba(0,229,255,0.8)';
  }
  
  return L.divIcon({
    className: 'leaflet-dest-pin' + (isActive ? ' active' : '') + (isPOI ? ' poi' : ''),
    html: `
      <div class="pin-pulse-ring" style="background-color: ${isPOI ? 'rgba(224,64,251,0.4)' : 'rgba(255,59,48,0.4)'}; box-shadow: 0 0 15px ${isPOI ? 'rgba(224,64,251,0.6)' : 'rgba(255,59,48,0.6)'};"></div>
      <div class="pin-marker" style="background-color: ${color}; box-shadow: 0 0 8px ${shadow}; display: flex; align-items: center; justify-content: center; border-radius: 50%; width: 28px; height: 28px; border: 2px solid white;">
        <svg class="pin-svg-icon" viewBox="0 0 24 24" width="12" height="12" fill="${isPOI ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="2.5" style="color: white; display: block;">
          ${iconSvg}
        </svg>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
}

function renderLeafletDestMarkers() {
  if (typeof L === 'undefined') return;
  
  // Clear existing markers if any
  widgetDestMarkers.forEach(m => { if (m) m.remove(); });
  widgetDestMarkers = [];
  
  navDestMarkers.forEach(m => { if (m) m.remove(); });
  navDestMarkers = [];
  
  navDestinations.forEach((dest, idx) => {
    const points = dest.pathPointsFast || dest.pathPoints;
    if (!points || points.length === 0) {
      widgetDestMarkers.push(null);
      navDestMarkers.push(null);
      return;
    }
    const destPoint = points[points.length - 1];
    const latlng = projectPixelToLatLng(destPoint.x, destPoint.y);
    
    // Add marker to Widget Map (no permanent tooltip to keep widget clean, show on hover)
    const widgetMarker = L.marker(latlng, {
      icon: createDestPinIcon(dest.name, false)
    }).addTo(widgetMap);
    
    widgetMarker.bindTooltip(dest.name, {
      permanent: false,
      direction: 'top',
      className: 'leaflet-dest-tooltip'
    });
    
    widgetMarker.on('click', () => {
      selectDestination(dest);
    });
    widgetDestMarkers.push(widgetMarker);
    
    // Add marker to Nav Map (permanent tooltips like the static mock)
    const navMarker = L.marker(latlng, {
      icon: createDestPinIcon(dest.name, false)
    }).addTo(navMap);
    
    navMarker.bindTooltip(dest.name, {
      permanent: true,
      direction: 'top',
      className: 'leaflet-dest-tooltip',
      offset: [0, -10]
    });
    
    navMarker.on('click', () => {
      selectDestination(dest);
    });
    navDestMarkers.push(navMarker);
  });
}

function updateLeafletDestMarkers(activeIndex) {
  if (typeof L === 'undefined') return;
  
  const showOnlyActive = activeIndex !== -1 && state.isNavigating;
  
  widgetDestMarkers.forEach((m, idx) => {
    if (!m) return;
    const dest = navDestinations[idx];
    if (!dest) return;
    const isActive = idx === activeIndex;
    m.setIcon(createDestPinIcon(dest.name, isActive));
    if (widgetMap) {
      if (showOnlyActive && !isActive) {
        m.remove();
      } else {
        m.addTo(widgetMap);
      }
    }
  });
  
  navDestMarkers.forEach((m, idx) => {
    if (!m) return;
    const dest = navDestinations[idx];
    if (!dest) return;
    const isActive = idx === activeIndex;
    m.setIcon(createDestPinIcon(dest.name, isActive));
    if (navMap) {
      if (showOnlyActive && !isActive) {
        m.remove();
      } else {
        m.addTo(navMap);
      }
    }
  });
}

function drawLeafletRoute(points, altPoints = null) {
  if (typeof L === 'undefined') return;
  if (!points || points.length === 0) return;
  
  const latlngs = points.map(p => projectPixelToLatLng(p.x, p.y));
  
  // Widget Route
  if (widgetMap) {
    if (widgetRouteLine) {
      widgetRouteLine.setLatLngs(latlngs);
    } else {
      widgetRouteLine = L.polyline(latlngs, {
        color: '#00b0ff',
        weight: 5,
        opacity: 0.8,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: '8, 8'
      }).addTo(widgetMap);
    }
  }
  
  // Fullscreen Navigation Route
  if (navMap) {
    if (navRouteLine) {
      navRouteLine.setLatLngs(latlngs);
    } else {
      navRouteLine = L.polyline(latlngs, {
        color: '#00b0ff',
        weight: 7,
        opacity: 0.9,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: '12, 12'
      }).addTo(navMap);
    }

    // Draw alternative route in gray if provided
    if (altPoints && altPoints.length > 0) {
      const altLatlngs = altPoints.map(p => projectPixelToLatLng(p.x, p.y));
      if (navRouteLineAlt) {
        navRouteLineAlt.setLatLngs(altLatlngs);
        navRouteLineAlt.addTo(navMap);
      } else {
        navRouteLineAlt = L.polyline(altLatlngs, {
          color: '#9aa0a6',
          weight: 7,
          opacity: 0.8,
          lineCap: 'round',
          lineJoin: 'round',
          dashArray: '12, 12'
        }).addTo(navMap);
      }
    } else {
      if (navRouteLineAlt) {
        navRouteLineAlt.remove();
        navRouteLineAlt = null;
      }
    }
    
    // Auto-fit route bounds so user can see it
    if (latlngs.length > 0) {
      const allLatlngs = altPoints && altPoints.length > 0 ? latlngs.concat(altPoints.map(p => projectPixelToLatLng(p.x, p.y))) : latlngs;
      navMap.fitBounds(L.polyline(allLatlngs).getBounds(), {
        padding: [60, 60]
      });
    }
  }
}

function clearLeafletRoute() {
  if (typeof L === 'undefined') return;
  if (widgetRouteLine) {
    widgetRouteLine.setLatLngs([]);
  }
  if (navRouteLine) {
    navRouteLine.setLatLngs([]);
  }
  if (navRouteLineAlt) {
    navRouteLineAlt.remove();
    navRouteLineAlt = null;
  }
}

function toggleMapStyle() {
  if (state.mapStyle === 'light') {
    setMapStyle('dark');
  } else if (state.mapStyle === 'dark') {
    setMapStyle('satellite');
  } else {
    setMapStyle('light');
  }
  showNotification("🗺️", `Map Style changed to: ${state.mapStyle.toUpperCase()}`);
}

function setMapStyle(style) {
  state.mapStyle = style;
  const urls = {
    light: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
  };
  const url = urls[style];
  if (widgetTileLayer) widgetTileLayer.setUrl(url);
  
  if (navTileLayer) {
    if (state.isNavigating) {
      navTileLayer.setUrl(urls.light);
    } else {
      navTileLayer.setUrl(url);
    }
  }
}

function recenterMapOnVehicle() {
  state.followVehicle = true;
  const btn = document.getElementById("nav-recenter-btn");
  if (btn) btn.style.display = "none";
  
  if (state.isNavigating && state.navPointsArray && state.navPointsArray.length > 0) {
    const pt = state.navPointsArray[state.navProgressStep];
    if (pt) {
      if (typeof L !== 'undefined' && navMap) {
        const latlng = projectPixelToLatLng(pt.x, pt.y);
        navMap.panTo(latlng);
      } else {
        const modal = document.getElementById("navigation-modal");
        const modalW = modal.clientWidth || 1000;
        const modalH = modal.clientHeight || 600;
        state.navMapOffsetX = (modalW / 2) - ((pt.x / 1000) * modalW);
        state.navMapOffsetY = (modalH / 2) - ((pt.y / 600) * modalH);
        state.navZoomLevel = 1.6;
        updateNavMapTransform();
      }
    }
  }
}

function getVoiceLanguage() {
  const options = document.querySelectorAll('#settings-tab-voice .selector-option');
  let lang = 'en';
  options.forEach(opt => {
    if (opt.classList.contains('active')) {
      if (opt.textContent.trim() === 'Malay') {
        lang = 'ms';
      }
    }
  });
  return lang;
}

function translateToMalay(text) {
  let output = text;
  output = output.replace(/Starting navigation to /gi, "Memulai navigasi ke ");
  output = output.replace(/Head toward /gi, "Menuju ke ");
  output = output.replace(/In /gi, "Dalam ");
  output = output.replace(/follow /gi, "ikuti ");
  output = output.replace(/You have arrived at your destination, /gi, "Anda telah tiba di destinasi anda, ");
  
  // Translate distances
  output = output.replace(/(\d+(\.\d+)?)\s*km/gi, "$1 kilometer");
  output = output.replace(/(\d+)\s*m/gi, "$1 meter");
  return output;
}

function speakDirection(textEnglish, textMalay = null) {
  if (!state.voiceGuidanceEnabled) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  
  const lang = getVoiceLanguage();
  let text = textEnglish;
  let speakLang = 'en-US';
  
  if (lang === 'ms') {
    text = textMalay || translateToMalay(textEnglish);
    speakLang = 'ms-MY';
  }
  
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speakLang;
    utterance.rate = 0.95; // Slightly slower for clear nav guidance
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.warn("Speech synthesis error:", e);
  }
}

function toggleVoiceAssistant() {
  state.voiceGuidanceEnabled = !state.voiceGuidanceEnabled;
  const btn = document.getElementById("nav-voice-toggle-btn");
  const icon = document.getElementById("nav-voice-icon");
  
  if (state.voiceGuidanceEnabled) {
    showNotification("🔊", "Voice guidance: Enabled");
    if (icon) {
      icon.innerHTML = `
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
      `;
    }
    speakDirection("Voice guidance enabled.", "Panduan suara diaktifkan.");
  } else {
    showNotification("🔇", "Voice guidance: Muted");
    if (icon) {
      icon.innerHTML = `
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <line x1="23" y1="9" x2="17" y2="15"></line>
        <line x1="17" y1="9" x2="23" y2="15"></line>
      `;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

function repeatLastVoiceInstruction(isAuto = false) {
  if (!state.isNavigating || !state.selectedDest) return;
  
  const activeRoute = state.navActiveRouteIndex || 0;
  const routeName = activeRoute === 0 ? "Fastest Route" : "Eco Route";
  const routeNameMalay = activeRoute === 0 ? "Rute Tercepat" : "Rute Ramah Lingkungan";
  
  const progressPct = state.navProgressStep / state.navPointsArray.length;
  const basePoints = activeRoute === 0 ? state.selectedDest.pathPointsFast : state.selectedDest.pathPointsEco;
  const segmentCount = basePoints.length - 1;
  const segmentIndex = Math.min(
    segmentCount - 1,
    Math.floor(progressPct * segmentCount)
  );
  
  let streetDetails = state.selectedDest.streets[segmentIndex] || state.selectedDest.streets[state.selectedDest.streets.length - 1];
  
  if (state.isDetourActive) {
    if (progressPct < 0.75) {
      streetDetails = { dist: "1.2km", street: "Jalan Stutong Bypass", arrow: "↱" };
    } else {
      streetDetails = { dist: "200m", street: "Station Loop", arrow: "🏁" };
    }
  }
  
  let textEnglish = `Continuing via ${routeName} to ${state.selectedDest.name}. In ${streetDetails.dist}, follow ${streetDetails.street}.`;
  let textMalay = `Melanjutkan melalui ${routeNameMalay} ke ${state.selectedDest.name}. Dalam ${streetDetails.dist}, ikuti ${streetDetails.street}.`;
  
  if (isAuto) {
    textEnglish = `In ${streetDetails.dist}, follow ${streetDetails.street}.`;
    textMalay = `Dalam ${streetDetails.dist}, ikuti ${streetDetails.street}.`;
  }
  
  speakDirection(textEnglish, textMalay);
  
  if (!isAuto) {
    showNotification("🔊", "Repeating voice direction...");
  }
}


