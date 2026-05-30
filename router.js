// SPA Routing Controller for Vehicle Dashboard

// Determine the base path of the application (handles running in subdirectories or local file systems)
let basePath = window.location.pathname;
if (basePath.endsWith('index.html')) {
  basePath = basePath.substring(0, basePath.length - 10);
} else if (basePath.endsWith('/')) {
  basePath = basePath.substring(0, basePath.length - 1);
} else {
  // Strip any of our known route suffixes from the pathname to determine the base
  const suffixes = [
    '/settings/shortcuts', '/settings/controls', '/settings/driving',
    '/settings/lights', '/settings/assist', '/settings/voice',
    '/settings/display', '/settings/sound', '/settings/connect',
    '/settings/myvehicle', '/menu', '/climate', '/navigation',
    '/settings', '/drive', '/media', '/battery'
  ];
  for (const suffix of suffixes) {
    if (basePath.endsWith(suffix)) {
      basePath = basePath.substring(0, basePath.length - suffix.length);
      break;
    }
  }
}
if (basePath === '') basePath = '/';

// Keep track of the active settings tab ID (default is shortcuts)
let activeSettingsTabId = 'shortcut';

// Helper to construct full URL path including base
function getFullUrlPath(route) {
  const base = basePath.endsWith('/') ? basePath.substring(0, basePath.length - 1) : basePath;
  return base + route;
}

// Extract our logical route from the pathname (mapping legacy routes to new settings tabs as well)
function getRouteFromPath(path) {
  if (path.endsWith('/settings/shortcuts')) return '/settings/shortcuts';
  if (path.endsWith('/settings/controls')) return '/settings/controls';
  if (path.endsWith('/settings/driving')) return '/settings/driving';
  if (path.endsWith('/settings/lights')) return '/settings/lights';
  if (path.endsWith('/settings/assist')) return '/settings/assist';
  if (path.endsWith('/settings/voice')) return '/settings/voice';
  if (path.endsWith('/settings/display')) return '/settings/display';
  if (path.endsWith('/settings/sound')) return '/settings/sound';
  if (path.endsWith('/settings/connect')) return '/settings/connect';
  if (path.endsWith('/settings/myvehicle')) return '/settings/myvehicle';
  
  if (path.endsWith('/menu')) return '/menu';
  if (path.endsWith('/climate')) return '/climate';
  if (path.endsWith('/navigation')) return '/navigation';
  
  // Legacy Aliases
  if (path.endsWith('/settings')) return '/settings/shortcuts';
  if (path.endsWith('/drive')) return '/settings/driving';
  if (path.endsWith('/media')) return '/settings/sound';
  if (path.endsWith('/battery')) return '/settings/myvehicle';
  
  return '/';
}

// Main routing navigation trigger
function navigate(route, push = true) {
  if (push) {
    const fullPath = getFullUrlPath(route);
    try {
      history.pushState({ route }, "", fullPath);
    } catch (e) {
      console.warn("History pushState failed (falling back to hash-based routing):", e);
      window.location.hash = route;
    }
  }
  handleRoute(route);
}

// Route transition handler
function handleRoute(route, triggerAnimation = true) {
  updateUIForRoute(route);
  
  // Trigger home page widget scale reset animation if returning home
  if (route === '/' && triggerAnimation) {
    const elements = document.querySelectorAll(".top-row section, .bottom-row section");
    elements.forEach((el, index) => {
      el.style.transform = "scale(0.95)";
      setTimeout(() => {
        el.style.transform = "";
      }, 150 + index * 50);
    });
  }
}

// Synchronize UI elements with the active route path
function updateUIForRoute(route) {
  // Retrieve DOM elements
  const appLauncherPage = document.getElementById("app-launcher-page");
  const launcherBtn = document.getElementById("app-launcher-btn");
  const settingsModal = document.getElementById("settings-modal");
  const wifiModal = document.getElementById("wifi-modal");
  const bluetoothModal = document.getElementById("bluetooth-modal");
  const profileModal = document.getElementById("profile-modal");
  const navModal = document.getElementById("navigation-modal");
  const dashboard = document.getElementById("dashboard");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const climateOverlay = document.getElementById("climate-overlay");
  const fanBtn = document.querySelector(".fan-icon-btn");
  const notifPanel = document.getElementById("notification-panel");
  const cc = document.getElementById("control-center");
  const ccTrigger = document.getElementById("topbar-slide-trigger");

  // Deactivate all overlays/modals by default
  if (appLauncherPage) appLauncherPage.classList.remove("active");
  if (launcherBtn) launcherBtn.classList.remove("active");
  if (settingsModal) settingsModal.classList.remove("active");
  if (wifiModal) wifiModal.classList.remove("active");
  if (bluetoothModal) bluetoothModal.classList.remove("active");
  if (profileModal) profileModal.classList.remove("active");
  if (navModal) navModal.classList.remove("active");
  if (dashboard) dashboard.classList.remove("nav-active-brightness-override");
  if (modalBackdrop) modalBackdrop.classList.remove("active");
  if (climateOverlay) climateOverlay.classList.remove("active");
  if (fanBtn) fanBtn.classList.remove("active");
  if (notifPanel) notifPanel.classList.remove("active");
  if (cc) cc.classList.remove("active");
  if (ccTrigger) ccTrigger.classList.remove("active");

  // Helper to switch settings tab panel
  function activateSettingsTab(tabId) {
    const tabs = document.querySelectorAll(".settings-sidebar .settings-tab");
    tabs.forEach(tab => tab.classList.remove("active"));
    
    const panels = document.querySelectorAll(".settings-panel");
    panels.forEach(panel => panel.classList.remove("active"));
    
    const targetTab = Array.from(tabs).find(tab => {
      const attr = tab.getAttribute("onclick");
      return attr && attr.includes(`'${tabId}'`);
    });
    if (targetTab) targetTab.classList.add("active");
    
    const targetPanel = document.getElementById(`settings-tab-${tabId}`);
    if (targetPanel) targetPanel.classList.add("active");
    
    // Sync driving tab eco state
    if (tabId === 'driving' && typeof state !== 'undefined') {
      const ecoCheckbox = document.getElementById("settings-eco-checkbox");
      if (ecoCheckbox) ecoCheckbox.checked = state.ecoMode;
    }
  }

  // Open active view according to route
  switch (route) {
    case '/menu':
      if (appLauncherPage) appLauncherPage.classList.add("active");
      if (launcherBtn) launcherBtn.classList.add("active");
      break;

    case '/settings':
    case '/settings/shortcuts':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'shortcut';
      activateSettingsTab('shortcut');
      break;
      
    case '/settings/controls':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'control';
      activateSettingsTab('control');
      break;
      
    case '/drive':
    case '/settings/driving':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'driving';
      activateSettingsTab('driving');
      break;
      
    case '/settings/lights':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'light';
      activateSettingsTab('light');
      break;
      
    case '/settings/assist':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'assist';
      activateSettingsTab('assist');
      break;
      
    case '/settings/voice':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'voice';
      activateSettingsTab('voice');
      break;
      
    case '/settings/display':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'display';
      activateSettingsTab('display');
      break;
      
    case '/media':
    case '/settings/sound':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'sound';
      activateSettingsTab('sound');
      break;
      
    case '/settings/connect':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'connect';
      activateSettingsTab('connect');
      break;
      
    case '/battery':
    case '/settings/myvehicle':
      if (settingsModal) settingsModal.classList.add("active");
      activeSettingsTabId = 'myvehicle';
      activateSettingsTab('myvehicle');
      break;
      
    case '/climate':
      if (climateOverlay) climateOverlay.classList.add("active");
      if (fanBtn) fanBtn.classList.add("active");
      break;
      
    case '/navigation':
      if (navModal) navModal.classList.add("active");
      if (dashboard) dashboard.classList.add("nav-active-brightness-override");
      
      // Call core navigation initialization functions to render list of cards
      if (typeof clearNavSearch === 'function') clearNavSearch();
      if (typeof resetNavMapOrientation === 'function') resetNavMapOrientation();
      if (typeof updateOfflineNavStatus === 'function') updateOfflineNavStatus();
      
      // Sync active navigation state panels
      if (typeof state !== 'undefined') {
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
      }
      break;
      
    case '/':
    default:
      // Default home state
      break;
  }
}

// Store the original closeAllModals from app.js to hook and synchronize with the Home route
const originalCloseAllModals = window.closeAllModals;

window.closeAllModals = function(closeNav = false, keepLauncher = false) {
  if (originalCloseAllModals) {
    originalCloseAllModals(closeNav, keepLauncher);
  }
  
  // If the settings, climate, launcher, and navigation views are closed, transition route to '/'
  const settingsActive = document.getElementById("settings-modal")?.classList.contains("active");
  const climateActive = document.getElementById("climate-overlay")?.classList.contains("active");
  const navActive = document.getElementById("navigation-modal")?.classList.contains("active");
  const launcherActive = document.getElementById("app-launcher-page")?.classList.contains("active");
  
  if (!settingsActive && !climateActive && !navActive && !launcherActive) {
    const currentRoute = getRouteFromPath(window.location.protocol === 'file:' ? window.location.hash.substring(1) || '/' : window.location.pathname);
    if (currentRoute !== '/') {
      navigate('/', true);
    }
  }
};

// Override Global functions in window scope to hook into SPA routing
window.returnToHome = function() {
  navigate('/');
};

window.triggerBackButton = function() {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    navigate('/');
  }
};

window.toggleSettingsModal = function() {
  const modal = document.getElementById("settings-modal");
  const isActive = modal && modal.classList.contains("active");
  if (isActive) {
    navigate('/');
  } else {
    navigate('/settings/shortcuts');
  }
};

window.toggleClimateOverlay = function() {
  const overlay = document.getElementById("climate-overlay");
  const isActive = overlay && overlay.classList.contains("active");
  if (isActive) {
    navigate('/');
  } else {
    navigate('/climate');
  }
};

window.openNavigationModal = function() {
  navigate('/navigation');
};

window.toggleAppLauncherPage = function() {
  const page = document.getElementById("app-launcher-page");
  const isActive = page && page.classList.contains("active");
  if (isActive) {
    navigate('/');
  } else {
    navigate('/menu');
  }
};

window.switchSettingsTabNew = function(event, tabId) {
  if (event) event.preventDefault();
  
  activeSettingsTabId = tabId;
  if (tabId === 'myvehicle') {
    navigate('/settings/myvehicle');
  } else if (tabId === 'driving') {
    navigate('/settings/driving');
  } else if (tabId === 'sound') {
    navigate('/settings/sound');
  } else if (tabId === 'shortcut') {
    navigate('/settings/shortcuts');
  } else if (tabId === 'control') {
    navigate('/settings/controls');
  } else if (tabId === 'light') {
    navigate('/settings/lights');
  } else if (tabId === 'assist') {
    navigate('/settings/assist');
  } else if (tabId === 'voice') {
    navigate('/settings/voice');
  } else if (tabId === 'display') {
    navigate('/settings/display');
  } else if (tabId === 'connect') {
    navigate('/settings/connect');
  } else {
    navigate(`/settings/${tabId}`);
  }
};

window.openLauncherApp = function(appName) {
  if (appName === 'Phone') {
    toggleBluetoothModal();
  } else {
    if (appName === 'Settings') {
      navigate('/settings/shortcuts');
    } else if (appName === 'Climate') {
      navigate('/climate');
    } else if (appName === 'Charging') {
      navigate('/settings/myvehicle');
    } else if (appName === 'Navigation') {
      navigate('/navigation');
    } else if (appName === 'Media') {
      navigate('/settings/sound');
    } else {
      // In-app loading simulation feedback for unimplemented applications
      closeAllModals(true);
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
};

// Event Listeners for browser back/forward buttons
window.addEventListener("popstate", (e) => {
  if (window.location.protocol !== 'file:') {
    const route = getRouteFromPath(window.location.pathname);
    handleRoute(route, false);
  } else {
    const route = (e.state && e.state.route) || getRouteFromPath(window.location.hash.substring(1) || '/');
    handleRoute(route, false);
  }
});

// Event Listener for hashchange fallback on local file systems
window.addEventListener("hashchange", () => {
  if (window.location.protocol === 'file:') {
    const hash = window.location.hash.substring(1) || '/';
    handleRoute(hash, false);
  }
});

// Route handling on initial page load
document.addEventListener("DOMContentLoaded", () => {
  let initialRoute = '/';
  if (window.location.protocol === 'file:') {
    initialRoute = window.location.hash.substring(1) || '/';
  } else {
    initialRoute = getRouteFromPath(window.location.pathname);
  }
  
  // Delayed call to allow app.js layout/initialization to complete first
  setTimeout(() => {
    handleRoute(initialRoute, false);
    
    // Add click event listener to the main screen music card to navigate to /settings/sound
    const musicCard = document.getElementById("music-card");
    if (musicCard) {
      musicCard.addEventListener("click", (e) => {
        // Only navigate if they didn't click inside interactive inputs or buttons
        if (e.target.closest("button") || e.target.closest("input")) {
          return;
        }
        navigate('/settings/sound');
      });
      // Set cursor pointer to the music card to indicate it is clickable
      musicCard.style.cursor = "pointer";
    }
  }, 100);
});
