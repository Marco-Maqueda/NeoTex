// Robust Firefox-like zoom (pointer-anchored) with Windows/4K fixes
const viewer   = document.getElementById('viewer');
const scroller = document.getElementById('scroller');
const content  = document.getElementById('content');

const btnIn    = document.getElementById('zoomIn');
const btnOut   = document.getElementById('zoomOut');
const btn100   = document.getElementById('zoomReset');
const btnFitW  = document.getElementById('fitWidth');

const MIN_SCALE   = 0.1;
const MAX_SCALE   = 10.0;
const BUTTON_STEP = 1.1;   // 10% via buttons / kb

// Platform-adaptive wheel zoom settings
const isMac = /Mac|iPad|iPhone|iPod/.test(navigator.platform) || 
              /Mac|iPad|iPhone|iPod/.test(navigator.userAgent);

// Base wheel step - will be dynamically adjusted
let WHEEL_STEP = isMac ? 1.08 : 1.02;  // 8% for Mac trackpad, 2% for Windows mouse
const MAX_TICKS = 3;     // cap per wheel event to avoid huge jumps

// Trackpad detection variables
let wheelEventCount = 0;
let wheelTimeStart = 0;
const TRACKPAD_DETECTION_TIME = 200; // ms

let scale = 1;
let baseWidth = 0;
let baseHeight = 0;

/* ---------- DPI helpers ---------- */

function getEffectiveDPR() {
  return window.devicePixelRatio || 1;
}

function normalizeMouseCoords(clientX, clientY) {
  // Round mouse coordinates to avoid sub-pixel positioning issues on fractional DPR
  return {
    x: Math.round(clientX),
    y: Math.round(clientY)
  };
}

/* ---------- Trackpad/Mouse Detection ---------- */

function detectInputDevice(evt) {
  const now = Date.now();
  
  // Reset counter if enough time has passed
  if (now - wheelTimeStart > TRACKPAD_DETECTION_TIME) {
    wheelEventCount = 0;
    wheelTimeStart = now;
  }
  
  wheelEventCount++;
  
  // Trackpads typically generate many rapid, small delta events
  // Mice generate fewer, larger delta events
  const isLikelyTrackpad = wheelEventCount > 5 && Math.abs(evt.deltaY) < 50;
  
  // Adjust wheel step based on detected input
  if (isLikelyTrackpad) {
    WHEEL_STEP = 1.12; // 12% for trackpad (more aggressive)
  } else {
    WHEEL_STEP = isMac ? 1.06 : 1.02; // 6% for Mac mouse, 2% for Windows mouse
  }
}

/* ---------- sizing ---------- */

function measureBaseSize() {
  const prev = content.style.transform;
  content.style.transform = 'scale(1)';
  content.style.transformOrigin = 'top left';
  
  content.offsetHeight; // Force layout recalculation
  const rect = content.getBoundingClientRect();
  
  baseWidth = Math.round(rect.width);
  baseHeight = Math.round(rect.height);
  
  // Fallback to offset values if rect seems wrong
  if (baseWidth <= 0 || baseHeight <= 0) {
    baseWidth = content.offsetWidth || 794;
    baseHeight = content.offsetHeight || 1123;
  }
  
  content.style.transform = prev || '';
}

function applyScale(newScale) {
  scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, newScale));
  
  const dpr = getEffectiveDPR();
  
  // For fractional DPR, be more careful with rounding
  let scaledW, scaledH;
  if (dpr !== Math.floor(dpr)) {
    scaledW = Math.max(1, Math.round(baseWidth * scale));
    scaledH = Math.max(1, Math.round(baseHeight * scale));
  } else {
    scaledW = Math.max(1, Math.ceil(baseWidth * scale));
    scaledH = Math.max(1, Math.ceil(baseHeight * scale));
  }
  
  scroller.style.width = scaledW + 'px';
  scroller.style.height = scaledH + 'px';

  content.style.transformOrigin = 'top left';
  content.style.transform = `scale(${scale})`;
}

/* ---------- helpers ---------- */

function getViewerPadding() {
  const cs = getComputedStyle(viewer);
  return {
    left: parseFloat(cs.paddingLeft) || 0,
    top: parseFloat(cs.paddingTop) || 0,
    right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0,
  };
}

function getGaps() {
  const vRect = viewer.getBoundingClientRect();
  const sRect = scroller.getBoundingClientRect();
  const pad = getViewerPadding();
  
  let leftGap = (sRect.left - vRect.left) - pad.left;
  let topGap = (sRect.top - vRect.top) - pad.top;
  
  // Round gaps for fractional DPR to avoid accumulating errors
  const dpr = getEffectiveDPR();
  if (dpr !== Math.floor(dpr)) {
    leftGap = Math.round(leftGap);
    topGap = Math.round(topGap);
  }
  
  return { leftGap, topGap };
}

function clampScroll(left, top) {
  const maxSL = Math.max(0, scroller.scrollWidth - viewer.clientWidth);
  const maxST = Math.max(0, scroller.scrollHeight - viewer.clientHeight);
  return {
    left: Math.min(Math.max(left, 0), maxSL),
    top: Math.min(Math.max(top, 0), maxST),
  };
}

/* ---------- zoom logic ---------- */

function zoomAt(newScale, clientX, clientY) {
  const prev = scale;

  // Normalize mouse coordinates first
  const normalizedCoords = normalizeMouseCoords(
    clientX ?? viewer.getBoundingClientRect().left + viewer.getBoundingClientRect().width / 2,
    clientY ?? viewer.getBoundingClientRect().top + viewer.getBoundingClientRect().height / 2
  );

  const vRect = viewer.getBoundingClientRect();
  const pad = getViewerPadding();
  
  const offsetX = normalizedCoords.x - vRect.left - pad.left;
  const offsetY = normalizedCoords.y - vRect.top - pad.top;

  const { leftGap, topGap } = getGaps();

  // Content-space coordinates of the focal point before scaling
  const contentX = (viewer.scrollLeft - leftGap + offsetX) / prev;
  const contentY = (viewer.scrollTop - topGap + offsetY) / prev;

  applyScale(newScale);

  // Re-read gaps after scaling
  const g2 = getGaps();

  // Desired scroll so the same content point remains under the same screen pixel
  let targetLeft = g2.leftGap + contentX * scale - offsetX;
  let targetTop = g2.topGap + contentY * scale - offsetY;

  // More aggressive rounding for fractional DPR
  const dpr = getEffectiveDPR();
  if (dpr !== Math.floor(dpr)) {
    targetLeft = Math.round(targetLeft);
    targetTop = Math.round(targetTop);
  }

  ({ left: targetLeft, top: targetTop } = clampScroll(targetLeft + 0.5, targetTop + 0.5));

  viewer.scrollLeft = targetLeft;
  viewer.scrollTop = targetTop;

  // If content fits vertically, ensure we're at the real top
  if (scroller.scrollHeight <= viewer.clientHeight) viewer.scrollTop = 0;
}

/* ---------- controls ---------- */

btnIn.addEventListener('click', () => zoomAt(scale * BUTTON_STEP));
btnOut.addEventListener('click', () => zoomAt(scale / BUTTON_STEP));
btn100.addEventListener('click', () => {
  zoomAt(1.0);
  setTimeout(() => viewer.scrollTo(0, 0), 10);
});
btnFitW.addEventListener('click', () => {
  const availableWidth = viewer.clientWidth;
  const fitScale = availableWidth / baseWidth;
  const actualScale = Math.min(fitScale, 1.0);
  
  zoomAt(actualScale);
  setTimeout(() => viewer.scrollTo(0, 0), 10);
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  if (e.key === '=' || e.key === '+') { e.preventDefault(); zoomAt(scale * BUTTON_STEP); }
  else if (e.key === '-') { e.preventDefault(); zoomAt(scale / BUTTON_STEP); }
  else if (e.key === '0') { e.preventDefault(); zoomAt(1); }
});

/* ---------- wheel zoom ---------- */

function normalizeWheelTicks(evt) {
  let delta = evt.deltaY;
  if (evt.deltaMode === WheelEvent.DOM_DELTA_PIXEL) {
    delta /= 40; // ~40px ≈ 1 line on most platforms/browsers
  } else if (evt.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    delta *= 3; // treat a page as a few lines
  }
  
  // Additional normalization for very small deltas (common on trackpads)
  if (Math.abs(delta) < 0.1) {
    delta = delta < 0 ? -0.5 : 0.5;
  }
  
  return delta;
}

viewer.addEventListener('wheel', (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  e.preventDefault();

  // Detect input device and adjust sensitivity
  detectInputDevice(e);

  let ticks = normalizeWheelTicks(e);
  
  // For very small movements (trackpad), ensure minimum effective tick
  if (Math.abs(ticks) < 0.2) {
    ticks = ticks < 0 ? -0.5 : 0.5;
  }
  
  if (ticks > MAX_TICKS) ticks = MAX_TICKS;
  if (ticks < -MAX_TICKS) ticks = -MAX_TICKS;

  const factor = Math.pow(WHEEL_STEP, -ticks);
  const coords = normalizeMouseCoords(e.clientX, e.clientY);
  zoomAt(scale * factor, coords.x, coords.y);
}, { passive: false });

/* ---------- initialization ---------- */

function initializeViewer() {
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(setupViewer);
  } else {
    setupViewer();
  }
}

function setupViewer() {
  setTimeout(() => {
    measureBaseSize();
    
    if (baseWidth === 0 || baseHeight === 0) {
      setTimeout(() => {
        measureBaseSize();
        proceedWithSetup();
      }, 100);
    } else {
      proceedWithSetup();
    }
  }, 50);
}

function proceedWithSetup() {
  const availableWidth = viewer.clientWidth;
  const fitWidthScale = availableWidth / baseWidth;
  
  let initialScale;
  if (fitWidthScale > 1.5) {
    initialScale = 0.8; // 80% for large screens
  } else if (fitWidthScale < 0.3) {
    initialScale = 0.5; // 50% minimum
  } else {
    initialScale = Math.min(fitWidthScale, 1.0);
  }
  
  applyScale(initialScale);
  
  requestAnimationFrame(() => {
    viewer.scrollTo(0, 0);
    
    requestAnimationFrame(() => {
      if (viewer.scrollTop !== 0) {
        viewer.scrollTop = 0;
        viewer.scrollLeft = 0;
      }
    });
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeViewer);
} else {
  initializeViewer();
}

// Handle window resize
let resizeTimeout;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    const oldScale = scale;
    measureBaseSize();
    applyScale(oldScale);
  }, 150);
});