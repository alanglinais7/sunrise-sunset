/**
 * DAYLIGHT — Sun Tracker
 * Beautiful, minimal sun tracking experience
 */

(function() {
  'use strict';

  // ============================================
  // STATE
  // ============================================
  const state = {
    lat: null,
    lng: null,
    locationName: 'Unknown Location',
    sunTimes: null,
    sunPosition: null,
    currentPhase: 'day',
    initialized: false
  };

  // ============================================
  // DOM ELEMENTS
  // ============================================
  const elements = {
    sky: document.getElementById('sky'),
    sun: document.getElementById('sun'),
    sunArcTraced: document.getElementById('sunArcTraced'),
    sunArcFull: document.getElementById('sunArcFull'),
    locationText: document.getElementById('locationText'),
    currentTime: document.getElementById('currentTime'),
    heroLabel: document.getElementById('heroLabel'),
    heroTitle: document.getElementById('heroTitle'),
    heroSubtitle: document.getElementById('heroSubtitle'),
    progressFill: document.getElementById('progressFill'),
    progressMarker: document.getElementById('progressMarker'),
    progressPercent: document.getElementById('progressPercent'),
    sunriseTime: document.getElementById('sunriseTime'),
    sunsetTime: document.getElementById('sunsetTime'),
    cardSunrise: document.getElementById('cardSunrise'),
    cardNoon: document.getElementById('cardNoon'),
    cardSunset: document.getElementById('cardSunset'),
    cardDayLength: document.getElementById('cardDayLength'),
    goldenMorning: document.getElementById('goldenMorning'),
    goldenEvening: document.getElementById('goldenEvening'),
    civilTwilight: document.getElementById('civilTwilight'),
    nauticalTwilight: document.getElementById('nauticalTwilight'),
    astroTwilight: document.getElementById('astroTwilight')
  };

  // ============================================
  // UTILITIES
  // ============================================

  /**
   * Format time to HH:MM
   */
  function formatTime(date) {
    if (!date || isNaN(date.getTime())) return '--:--';
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  /**
   * Format time to 12-hour format
   */
  function formatTime12(date) {
    if (!date || isNaN(date.getTime())) return '--:--';
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).toLowerCase();
  }

  /**
   * Format duration in hours and minutes
   */
  function formatDuration(ms) {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  }

  /**
   * Format time range
   */
  function formatTimeRange(start, end) {
    return `${formatTime(start)} – ${formatTime(end)}`;
  }

  /**
   * Get phase description
   */
  function getPhaseDescription(phase) {
    const descriptions = {
      'night': 'The stars illuminate the sky',
      'astronomical-twilight': 'The faintest stars begin to fade',
      'nautical-twilight': 'The horizon becomes visible',
      'civil-twilight': 'There\'s enough light to see clearly',
      'sunrise': 'The sun breaks the horizon',
      'golden-hour-morning': 'Perfect warm light for photographs',
      'day': 'The sun shines bright above',
      'golden-hour-evening': 'Golden light paints the world',
      'sunset': 'The sun descends below the horizon'
    };
    return descriptions[phase] || 'Tracking the sun\'s journey';
  }

  /**
   * Get phase title
   */
  function getPhaseTitle(phase) {
    const titles = {
      'night': 'Night',
      'astronomical-twilight': 'Astronomical Twilight',
      'nautical-twilight': 'Nautical Twilight',
      'civil-twilight': 'Civil Twilight',
      'sunrise': 'Sunrise',
      'golden-hour-morning': 'Golden Hour',
      'day': 'Daylight',
      'golden-hour-evening': 'Golden Hour',
      'sunset': 'Sunset'
    };
    return titles[phase] || 'Daylight';
  }

  // ============================================
  // GEOLOCATION
  // ============================================

  async function getLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          state.lat = position.coords.latitude;
          state.lng = position.coords.longitude;

          // Try to get location name via reverse geocoding
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?lat=${state.lat}&lon=${state.lng}&format=json`
            );
            const data = await response.json();
            state.locationName = data.address?.city ||
                                 data.address?.town ||
                                 data.address?.village ||
                                 data.address?.county ||
                                 'Your Location';
          } catch (e) {
            state.locationName = 'Your Location';
          }

          resolve({ lat: state.lat, lng: state.lng });
        },
        (error) => {
          // Fallback to a default location (New York)
          state.lat = 40.7128;
          state.lng = -74.0060;
          state.locationName = 'New York (default)';
          resolve({ lat: state.lat, lng: state.lng });
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000
        }
      );
    });
  }

  // ============================================
  // SUN CALCULATIONS
  // ============================================

  function calculateSunData() {
    const now = new Date();

    // Get sun times using SunCalc
    state.sunTimes = SunCalc.getTimes(now, state.lat, state.lng);
    state.sunPosition = SunCalc.getPosition(now, state.lat, state.lng);

    // Calculate additional times
    // Golden hour is roughly the first/last hour after sunrise/before sunset
    const goldenHourDuration = 60 * 60 * 1000; // 1 hour in ms

    state.goldenHourMorningStart = state.sunTimes.sunrise;
    state.goldenHourMorningEnd = new Date(state.sunTimes.sunrise.getTime() + goldenHourDuration);

    state.goldenHourEveningStart = new Date(state.sunTimes.sunset.getTime() - goldenHourDuration);
    state.goldenHourEveningEnd = state.sunTimes.sunset;

    return state.sunTimes;
  }

  /**
   * Determine current phase of the day
   */
  function getCurrentPhase() {
    const now = new Date();
    const times = state.sunTimes;

    if (!times) return 'day';

    const nowTime = now.getTime();

    // Check phases in order
    if (nowTime < times.nightEnd?.getTime()) return 'night';
    if (nowTime < times.nauticalDawn?.getTime()) return 'astronomical-twilight';
    if (nowTime < times.dawn?.getTime()) return 'nautical-twilight';
    if (nowTime < times.sunrise?.getTime()) return 'civil-twilight';
    if (nowTime < times.sunriseEnd?.getTime()) return 'sunrise';
    if (nowTime < state.goldenHourMorningEnd?.getTime()) return 'golden-hour-morning';
    if (nowTime < state.goldenHourEveningStart?.getTime()) return 'day';
    if (nowTime < times.sunsetStart?.getTime()) return 'golden-hour-evening';
    if (nowTime < times.sunset?.getTime()) return 'sunset';
    if (nowTime < times.dusk?.getTime()) return 'civil-twilight';
    if (nowTime < times.nauticalDusk?.getTime()) return 'nautical-twilight';
    if (nowTime < times.night?.getTime()) return 'astronomical-twilight';

    return 'night';
  }

  /**
   * Calculate day progress (0 to 1)
   */
  function getDayProgress() {
    const now = new Date();
    const times = state.sunTimes;

    if (!times || !times.sunrise || !times.sunset) return 0;

    const sunrise = times.sunrise.getTime();
    const sunset = times.sunset.getTime();
    const nowTime = now.getTime();

    if (nowTime < sunrise) return 0;
    if (nowTime > sunset) return 1;

    return (nowTime - sunrise) / (sunset - sunrise);
  }

  // ============================================
  // SUN POSITION & PATH
  // ============================================

  /**
   * Calculate sun's visual position on the arc
   * Uses the same bezier curve as the arc path for perfect alignment
   */
  function getSunVisualPosition() {
    const progress = getDayProgress();
    const times = state.sunTimes;
    const now = new Date();

    // These MUST match updateSunPath exactly
    const P0x = 5, P0y = 92;      // Start point (sunrise)
    const P1x = 50, P1y = 0;       // Control point
    const P2x = 95, P2y = 92;      // End point (sunset)

    const t = progress;

    // Position on quadratic bezier: B(t) = (1-t)²P0 + 2(1-t)tP1 + t²P2
    const x = (1-t)*(1-t)*P0x + 2*(1-t)*t*P1x + t*t*P2x;
    const y = (1-t)*(1-t)*P0y + 2*(1-t)*t*P1y + t*t*P2y;

    // x and y are now percentages of the sun-container (which uses viewBox 0-100)
    // The sun is positioned within sun-container, so these map directly

    // Check if sun is below horizon
    const isNight = now < times.sunrise || now > times.sunset;

    return { x, y, isNight };
  }

  /**
   * Generate SVG arc path that matches sun position
   * Uses percentage coordinates (0-100) to match viewport positioning
   */
  function generateArcPath(progress = 1, sunY = null) {
    // These match the sun positioning constants
    const startX = 5;
    const endX = 95;
    const arcTopY = 20;   // Highest point (percentage of 60vh container)
    const horizonY = 92;  // Horizon line (percentage of 60vh container)

    // Calculate the arc using quadratic bezier
    const midX = 50;
    const controlY = arcTopY - 20; // Control point above the peak

    if (progress >= 1) {
      return `M ${startX},${horizonY} Q ${midX},${controlY} ${endX},${horizonY}`;
    }

    // For partial arc, we need to trace to where the sun currently is
    const currentX = startX + (endX - startX) * progress;

    // Calculate Y on the quadratic bezier at this progress
    // B(t) = (1-t)²P0 + 2(1-t)tP1 + t²P2
    const t = progress;
    const currentY = (1-t)*(1-t)*horizonY + 2*(1-t)*t*controlY + t*t*horizonY;

    // For a partial arc, we need to draw from start to current point
    // We'll use the same curve but only draw the portion up to t
    const partialControlX = startX + (midX - startX) * Math.min(progress * 2, 1);
    const partialControlY = horizonY + (controlY - horizonY) * Math.min(progress * 2, 1);

    return `M ${startX},${horizonY} Q ${partialControlX},${partialControlY} ${currentX},${currentY}`;
  }

  // ============================================
  // UI UPDATES
  // ============================================

  function updateUI() {
    const now = new Date();
    const times = state.sunTimes;
    const phase = getCurrentPhase();
    const progress = getDayProgress();

    // Update current time
    elements.currentTime.textContent = formatTime(now);

    // Update location
    elements.locationText.textContent = state.locationName;

    // Update hero section
    elements.heroLabel.textContent = 'Current Phase';
    elements.heroTitle.textContent = getPhaseTitle(phase);
    elements.heroSubtitle.textContent = getPhaseDescription(phase);

    // Update progress bar
    const progressPercent = Math.round(progress * 100);
    elements.progressFill.style.width = `${progressPercent}%`;
    elements.progressMarker.style.left = `${progressPercent}%`;
    elements.progressPercent.textContent = `${progressPercent}%`;
    elements.sunriseTime.textContent = formatTime12(times.sunrise);
    elements.sunsetTime.textContent = formatTime12(times.sunset);

    // Update time cards
    elements.cardSunrise.textContent = formatTime12(times.sunrise);
    elements.cardNoon.textContent = formatTime12(times.solarNoon);
    elements.cardSunset.textContent = formatTime12(times.sunset);

    // Calculate day length
    if (times.sunrise && times.sunset) {
      const dayLength = times.sunset.getTime() - times.sunrise.getTime();
      elements.cardDayLength.textContent = formatDuration(dayLength);
    }

    // Update twilight times
    elements.goldenMorning.textContent = formatTimeRange(
      state.goldenHourMorningStart,
      state.goldenHourMorningEnd
    );
    elements.goldenEvening.textContent = formatTimeRange(
      state.goldenHourEveningStart,
      state.goldenHourEveningEnd
    );
    elements.civilTwilight.textContent = formatTimeRange(times.dawn, times.dusk);
    elements.nauticalTwilight.textContent = formatTimeRange(times.nauticalDawn, times.nauticalDusk);
    elements.astroTwilight.textContent = formatTimeRange(times.nightEnd, times.night);

    // Update sky
    updateSky(phase);

    // Update sun position
    updateSunPosition();

    // Update sun path
    updateSunPath(progress);
  }

  function updateSky(phase) {
    // Remove all phase classes
    const phases = [
      'night', 'astronomical-twilight', 'nautical-twilight',
      'civil-twilight', 'sunrise', 'sunset',
      'golden-hour-morning', 'golden-hour-evening', 'day'
    ];

    phases.forEach(p => elements.sky.classList.remove(p));

    // Add current phase class
    elements.sky.classList.add(phase);

    // Update sun appearance based on phase
    elements.sun.classList.remove('sunrise-sun', 'sunset-sun');
    if (phase === 'sunrise' || phase === 'golden-hour-morning') {
      elements.sun.classList.add('sunrise-sun');
    } else if (phase === 'sunset' || phase === 'golden-hour-evening') {
      elements.sun.classList.add('sunset-sun');
    }
  }

  function updateSunPosition() {
    const pos = getSunVisualPosition();

    elements.sun.style.left = `${pos.x}%`;
    elements.sun.style.top = `${pos.y}%`;

    // Hide sun when below horizon
    if (pos.isNight) {
      elements.sun.classList.add('below-horizon');
    } else {
      elements.sun.classList.remove('below-horizon');
    }
  }

  function updateSunPath(progress) {
    // Arc parameters (must match getSunVisualPosition)
    const P0x = 5, P0y = 92;      // Start point (sunrise, at horizon)
    const P1x = 50, P1y = 0;       // Control point (above midpoint)
    const P2x = 95, P2y = 92;      // End point (sunset, at horizon)

    // Full arc (faint guide)
    elements.sunArcFull.setAttribute('d', `M ${P0x},${P0y} Q ${P1x},${P1y} ${P2x},${P2y}`);

    // Traced arc - use De Casteljau's algorithm to split bezier at t
    if (progress <= 0) {
      elements.sunArcTraced.setAttribute('d', '');
    } else {
      const t = progress;

      // De Casteljau: find the control point for sub-curve [0, t]
      // New control point = (1-t)*P0 + t*P1
      const newCtrlX = (1 - t) * P0x + t * P1x;
      const newCtrlY = (1 - t) * P0y + t * P1y;

      // End point is the point at t on original curve
      const endX = (1-t)*(1-t)*P0x + 2*(1-t)*t*P1x + t*t*P2x;
      const endY = (1-t)*(1-t)*P0y + 2*(1-t)*t*P1y + t*t*P2y;

      elements.sunArcTraced.setAttribute('d', `M ${P0x},${P0y} Q ${newCtrlX},${newCtrlY} ${endX},${endY}`);
    }
  }

  // ============================================
  // INITIALIZATION
  // ============================================

  async function init() {
    try {
      // Get user's location
      await getLocation();

      // Calculate initial sun data
      calculateSunData();

      // Initial UI update
      updateUI();

      // Set up real-time updates
      setInterval(() => {
        calculateSunData();
        updateUI();
      }, 1000); // Update every second

      state.initialized = true;

    } catch (error) {
      console.error('Initialization error:', error);
      elements.heroTitle.textContent = 'Unable to load';
      elements.heroSubtitle.textContent = 'Please enable location access and refresh';
    }
  }

  // Start the application
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
