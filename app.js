const cities = {
  BOM: 'Mumbai', DEL: 'New Delhi', BLR: 'Bengaluru', GOI: 'Goa',
  CCU: 'Kolkata', HYD: 'Hyderabad', MAA: 'Chennai', PNQ: 'Pune'
};

function dateAfter(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

function toISODate(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

const accountStorageKey = 'gather-demo-account-v1';
const groupsStorageKey = 'gather-demo-groups-v1';
function readDemoStorage(key, fallback) {
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}
function writeDemoStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const groups = [
  { id: '01', from: 'BOM', to: 'DEL', members: 12, threshold: 15, fare: 5890, soloFare: 7420, daysOut: 11, tag: 'MOST POPULAR' },
  { id: '02', from: 'BLR', to: 'GOI', members: 8, threshold: 12, fare: 4200, soloFare: 5450, daysOut: 14, tag: 'WEEKEND ESCAPE' },
  { id: '03', from: 'CCU', to: 'BLR', members: 15, threshold: 20, fare: 6450, soloFare: 7960, daysOut: 19, tag: 'CLOSE TO TARGET' },
  { id: '04', from: 'HYD', to: 'BOM', members: 6, threshold: 10, fare: 3990, soloFare: 5300, daysOut: 9, tag: 'LEAVING SOON' }
].map((group) => {
  const departDate = dateAfter(group.daysOut);
  const deadlineDate = dateAfter(group.daysOut - 4);
  return { ...group, departDate, depart: toISODate(departDate), deadline: toISODate(deadlineDate), joined: false };
});
const savedGroups = readDemoStorage(groupsStorageKey, []);
if (Array.isArray(savedGroups)) {
  savedGroups.slice().reverse().forEach((savedGroup) => {
    if (!savedGroup || !/^\d{2,6}$/.test(String(savedGroup.id ?? '')) || !/^[A-Z]{3}$/.test(savedGroup.from) || !Object.prototype.hasOwnProperty.call(cities, savedGroup.from) || !/^[A-Z]{3}$/.test(savedGroup.to) || !Object.prototype.hasOwnProperty.call(cities, savedGroup.to) || savedGroup.from === savedGroup.to || typeof savedGroup.depart !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(savedGroup.depart)) return;
    const savedId = String(savedGroup.id);
    if (groups.some((group) => group.id === savedId)) return;
    const members = Number(savedGroup.members);
    const threshold = Number(savedGroup.threshold);
    const fare = Number(savedGroup.fare);
    const soloFare = Number(savedGroup.soloFare);
    if (!Number.isInteger(members) || members < 1 || !Number.isInteger(threshold) || threshold < 2 || threshold > 40 || members > threshold || !Number.isFinite(fare) || fare < 500 || fare > 100000 || !Number.isFinite(soloFare) || soloFare < 500 || soloFare > 200000) return;
    const [year, month, day] = savedGroup.depart.split('-').map(Number);
    const departDate = new Date(`${savedGroup.depart}T12:00:00`);
    if (Number.isNaN(departDate.getTime()) || departDate.getFullYear() !== year || departDate.getMonth() + 1 !== month || departDate.getDate() !== day) return;
    const defaultDeadline = new Date(departDate);
    defaultDeadline.setDate(defaultDeadline.getDate() - 4);
    groups.unshift({
      id: savedId,
      from: savedGroup.from,
      to: savedGroup.to,
      members,
      threshold,
      fare,
      soloFare,
      departDate,
      depart: savedGroup.depart,
      deadline: toISODate(defaultDeadline),
      joined: Boolean(savedGroup.joined),
      tag: 'COMMUNITY CREATED'
    });
  });
}

const grid = document.querySelector('#group-grid');
const emptyState = document.querySelector('#empty-state');
const countLabel = document.querySelector('#active-groups-count');
const allCount = document.querySelector('#all-count');
const openGroupsNavCount = document.querySelector('#open-groups-nav-count');
const resultNote = document.querySelector('#search-result-note');
const clearSearchButton = document.querySelector('#clear-search');
const dialog = document.querySelector('#group-dialog');
const dialogContent = document.querySelector('#dialog-content');
const toast = document.querySelector('#toast');
let currentFilter = 'all';
let searchCriteria = null;
let activeGroupId = null;
let toastTimer;

const money = (amount) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount);
const dateLabel = (date) => new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(date);
const fullDateLabel = (date) => new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
const daysRemaining = (iso) => Math.max(0, Math.ceil((new Date(`${iso}T12:00:00`) - new Date()) / 86400000));
const progress = (group) => Math.min(100, Math.round((group.members / group.threshold) * 100));
const saved = (group) => group.soloFare - group.fare;

function fitsSearch(group) {
  if (!searchCriteria) return true;
  if (searchCriteria.origin && group.from !== searchCriteria.origin) return false;
  if (searchCriteria.destination && group.to !== searchCriteria.destination) return false;
  if (searchCriteria.travellers > group.threshold - group.members) return false;
  if (searchCriteria.date) {
    const requested = new Date(`${searchCriteria.date}T12:00:00`);
    const difference = Math.abs(Math.round((group.departDate - requested) / 86400000));
    if (difference > 3) return false;
  }
  return true;
}

function fitsFilter(group) {
  if (currentFilter === 'close') return progress(group) >= 70;
  if (currentFilter === 'soon') return daysRemaining(group.depart) <= 14;
  return true;
}

function groupCard(group) {
  const pct = progress(group);
  const left = group.threshold - group.members;
  return `
    <button class="group-card" type="button" data-group-id="${group.id}" aria-label="View ${cities[group.from]} to ${cities[group.to]} group fare details">
      <span class="card-topline"><span class="card-index">G / ${group.id} · ${group.tag}</span><span class="status-pill">${daysRemaining(group.depart)}D TO DEPART</span></span>
      <span class="card-route"><span class="route-code">${group.from}</span><span class="route-arrow" aria-hidden="true"></span><span class="route-code">${group.to}</span></span>
      <span class="card-city-names"><span>${cities[group.from]}</span><span>${cities[group.to]}</span></span>
      <span class="card-divider"></span>
      <span class="card-stats">
        <span><span class="card-stat-label">DEPARTS</span><span class="card-stat-value">${dateLabel(group.departDate)}</span></span>
        <span><span class="card-stat-label">GROUP FARE</span><span class="card-stat-value">₹${money(group.fare)} <span class="per-person">/ person</span></span></span>
      </span>
      <span class="member-row"><span class="member-count">${group.members} / ${group.threshold} travellers</span><span class="member-hint">${left} more to unlock</span></span>
      <span class="progress-track" aria-hidden="true"><span class="progress-fill" style="width:${pct}%"></span></span>
      <span class="card-bottom"><span class="saving-note">Save ₹${money(saved(group))} vs. today</span><span class="card-open">View group <span aria-hidden="true">↗</span></span></span>
    </button>`;
}

function renderGroups() {
  const visible = groups.filter(fitsSearch).filter(fitsFilter);
  grid.innerHTML = visible.map(groupCard).join('');
  grid.hidden = visible.length === 0;
  emptyState.hidden = visible.length !== 0;
  if (openGroupsNavCount) openGroupsNavCount.textContent = String(groups.length).padStart(2, '0');
  countLabel.textContent = `${String(visible.length).padStart(2, '0')} ROUTES ${searchCriteria ? 'FOUND' : 'ACTIVE'}`;
  allCount.textContent = String(groups.filter(fitsSearch).length).padStart(2, '0');
  clearSearchButton.hidden = !searchCriteria;
  if (searchCriteria) {
    const from = searchCriteria.origin ? cities[searchCriteria.origin] : 'any city';
    const to = searchCriteria.destination ? cities[searchCriteria.destination] : 'any city';
    const date = searchCriteria.date ? ` · near ${dateLabel(new Date(`${searchCriteria.date}T12:00:00`))}` : '';
    resultNote.textContent = `Showing groups from ${from} to ${to}${date}. Date matches within 3 days.`;
  } else {
    resultNote.textContent = '';
  }
}

function setActiveFilter(name) {
  currentFilter = name;
  document.querySelectorAll('.filter-chip').forEach((button) => {
    const isActive = button.dataset.filter === name;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
  renderGroups();
}

function detailMarkup(group) {
  const pct = progress(group);
  const left = group.threshold - group.members;
  const targetReached = left === 0;
  let buttonLabel = 'Join this group';
  if (group.joined) buttonLabel = 'You’re in — group joined';
  else if (targetReached) buttonLabel = 'Group target reached';
  return `
    <div class="dialog-route"><span class="dialog-route-code">${group.from}</span><span class="dialog-route-line" aria-hidden="true"></span><span class="dialog-route-code">${group.to}</span></div>
    <div class="dialog-city-row"><span>${cities[group.from]}</span><span>${cities[group.to]}</span></div>
    <h2 class="dialog-title" id="dialog-title">A better fare, together.</h2>
    <p class="dialog-intro">${group.members} travellers are going the same way. Join before the request closes and help unlock the group fare.</p>
    <div class="dialog-price-grid">
      <div class="dialog-price-cell"><span class="dialog-price-label">Group fare target</span><span class="dialog-price-value">₹${money(group.fare)} <small>/ person</small></span></div>
      <div class="dialog-price-cell"><span class="dialog-price-label">Current individual fare</span><span class="dialog-price-value">₹${money(group.soloFare)} <small>/ person</small></span></div>
    </div>
    <div class="dialog-progress-head"><span>${group.members} of ${group.threshold} travellers</span><span>${left ? `${left} more to unlock` : 'Threshold reached'}</span></div>
    <div class="dialog-progress"><div class="progress-track" role="progressbar" aria-label="Group fare threshold progress" aria-valuenow="${group.members}" aria-valuemin="0" aria-valuemax="${group.threshold}"><div class="progress-fill" style="width:${pct}%"></div></div></div>
    <div class="dialog-details">
      <div class="dialog-detail"><span>Travel date</span><span>${fullDateLabel(group.departDate)}</span></div>
      <div class="dialog-detail"><span>Request closes</span><span>${fullDateLabel(new Date(`${group.deadline}T12:00:00`))}</span></div>
      <div class="dialog-detail"><span>Threshold</span><span>${group.threshold} travellers</span></div>
      <div class="dialog-detail"><span>Potential saving</span><span>₹${money(saved(group))} per person</span></div>
    </div>
    <button class="join-button" type="button" data-join-id="${group.id}" ${group.joined || targetReached ? 'disabled' : ''}>${buttonLabel}<span aria-hidden="true">↗</span></button>
    <p class="dialog-footnote">Prototype only: joining updates this demo. No payment or flight booking takes place.</p>`;
}

function openDetails(groupId) {
  const group = groups.find((item) => item.id === groupId);
  if (!group) return;
  activeGroupId = groupId;
  document.querySelector('#dialog-id').textContent = `G / ${group.id}`;
  dialogContent.innerHTML = detailMarkup(group);
  dialog.showModal();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2800);
}

document.querySelector('#flight-search').addEventListener('submit', (event) => {
  event.preventDefault();
  const origin = document.querySelector('#origin').value;
  const destination = document.querySelector('#destination').value;
  if (origin && destination && origin === destination) {
    showToast('Choose two different cities to search.');
    return;
  }
  searchCriteria = {
    origin,
    destination,
    date: document.querySelector('#travel-date').value,
    travellers: Number(document.querySelector('#travellers').value || 1)
  };
  setActiveFilter('all');
  document.querySelector('#groups').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.querySelector('.swap-button').addEventListener('click', () => {
  const origin = document.querySelector('#origin');
  const destination = document.querySelector('#destination');
  [origin.value, destination.value] = [destination.value, origin.value];
});

document.querySelectorAll('.filter-chip').forEach((button) => {
  button.addEventListener('click', () => setActiveFilter(button.dataset.filter));
});

clearSearchButton.addEventListener('click', () => {
  document.querySelector('#flight-search').reset();
  searchCriteria = null;
  setActiveFilter('all');
});

document.querySelector('#reset-search').addEventListener('click', () => {
  document.querySelector('#flight-search').reset();
  searchCriteria = null;
  setActiveFilter('all');
});

grid.addEventListener('click', (event) => {
  const card = event.target.closest('[data-group-id]');
  if (card) openDetails(card.dataset.groupId);
});

dialogContent.addEventListener('click', (event) => {
  const joinButton = event.target.closest('[data-join-id]');
  if (!joinButton || !activeGroupId) return;
  const group = groups.find((item) => item.id === activeGroupId);
  if (!group || group.joined || group.members >= group.threshold) return;
  group.joined = true;
  group.members += 1;
  dialogContent.innerHTML = detailMarkup(group);
  renderGroups();
  showToast(`You joined ${cities[group.from]} → ${cities[group.to]}. Group progress updated.`);
});

document.querySelector('#dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});

const menuToggle = document.querySelector('.menu-toggle');
const primaryNav = document.querySelector('#primary-nav');
menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
  primaryNav.classList.toggle('is-open', !isOpen);
});
primaryNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    primaryNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
  });
});

renderGroups();

const globeCanvas = document.querySelector('#globe-canvas');
if (globeCanvas) {
  const globeHost = globeCanvas.parentElement;
  const orbitHost = document.querySelector('.route-graphic');
  const ctx = globeCanvas.getContext('2d', { alpha: true });
  if (ctx) {
    const pointCount = Math.min(300, Math.max(180, Math.round(window.innerWidth / 4.6)));
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const points = Array.from({ length: pointCount }, (_, index) => {
      const y = 1 - (index / (pointCount - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const angle = goldenAngle * index;
      return {
        x: Math.cos(angle) * radius,
        y,
        z: Math.sin(angle) * radius,
        accent: index % 23 === 0,
        warm: index % 11 === 0
      };
    });
    const edges = [];
    for (let a = 0; a < points.length; a += 1) {
      for (let b = a + 1; b < points.length; b += 1) {
        const dx = points[a].x - points[b].x;
        const dy = points[a].y - points[b].y;
        const dz = points[a].z - points[b].z;
        if (dx * dx + dy * dy + dz * dz < 0.115) edges.push([a, b]);
      }
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: -1000, y: -1000, inside: false, down: false, lastX: 0, lastY: 0 };
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let spin = 0;
    let lastScrollY = window.scrollY;
    let tiltX = 0;
    let tiltY = 0;
    let targetTiltX = 0;
    let targetTiltY = 0;
    let visible = true;
    let frameId = 0;

    function drawGlobe() {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const compact = width < 720;
      const centerX = width * (compact ? 0.72 : 0.74);
      const centerY = height * (compact ? 0.4 : 0.48);
      const sphereRadius = compact ? Math.min(width * 0.42, height * 0.25) : Math.min(width * 0.36, height * 0.41);
      const orbitRotation = 0.58 + tiltY * 0.24 + spin * 0.12;
      const cosY = Math.cos(spin + tiltY);
      const sinY = Math.sin(spin + tiltY);
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const projected = points.map((point) => {
        const x = point.x * cosY - point.z * sinY;
        const z = point.x * sinY + point.z * cosY;
        const y = point.y * cosX - z * sinX;
        const depth = point.y * sinX + z * cosX;
        const perspective = 0.86 + ((depth + 1) / 2) * 0.17;
        let px = centerX + x * sphereRadius * perspective;
        let py = centerY + y * sphereRadius * perspective;
        if (pointer.inside) {
          const dx = px - pointer.x;
          const dy = py - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 0 && distance < 68) {
            const force = (1 - distance / 68) * 9;
            px += (dx / distance) * force;
            py += (dy / distance) * force;
          }
        }
        return { x: px, y: py, depth, point };
      });

      const glow = ctx.createRadialGradient(centerX - sphereRadius * 0.24, centerY - sphereRadius * 0.3, sphereRadius * 0.04, centerX, centerY, sphereRadius * 1.08);
      glow.addColorStop(0, 'rgba(198, 139, 83, 0.11)');
      glow.addColorStop(0.62, 'rgba(198, 139, 83, 0.035)');
      glow.addColorStop(1, 'rgba(198, 139, 83, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(centerX, centerY, sphereRadius * 1.08, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(orbitRotation);
      ctx.beginPath();
      ctx.ellipse(0, 0, sphereRadius * 1.19, sphereRadius * 0.36, 0, 0, Math.PI * 2);
      ctx.setLineDash([2, 9]);
      ctx.lineDashOffset = -spin * 3;
      ctx.strokeStyle = 'rgba(223, 64, 47, 0.16)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();

      for (const [a, b] of edges) {
        const first = projected[a];
        const second = projected[b];
        const front = (first.depth + second.depth) / 2;
        if (front < -0.18) continue;
        const color = points[a].accent || points[b].accent ? '223, 64, 47' : '31, 35, 32';
        const alpha = 0.04 + Math.max(0, front) * 0.105;
        ctx.strokeStyle = `rgba(${color}, ${alpha})`;
        ctx.lineWidth = 0.55 + Math.max(0, front) * 0.25;
        ctx.beginPath();
        ctx.moveTo(first.x, first.y);
        ctx.lineTo(second.x, second.y);
        ctx.stroke();
      }

      projected.sort((a, b) => a.depth - b.depth);
      for (const item of projected) {
        const depth = (item.depth + 1) / 2;
        const size = 0.65 + depth * 1.55;
        const alpha = 0.24 + depth * 0.68;
        const color = item.point.accent ? '223, 64, 47' : item.point.warm ? '164, 118, 75' : '31, 35, 32';
        ctx.fillStyle = `rgba(${color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(item.x, item.y, size, 0, Math.PI * 2);
        ctx.fill();
      }

      const satelliteAngle = spin * 0.7 + 0.5;
      const orbitX = Math.cos(satelliteAngle) * sphereRadius * 1.19;
      const orbitY = Math.sin(satelliteAngle) * sphereRadius * 0.36;
      const orbitCos = Math.cos(orbitRotation);
      const orbitSin = Math.sin(orbitRotation);
      const satelliteX = centerX + orbitX * orbitCos - orbitY * orbitSin;
      const satelliteY = centerY + orbitX * orbitSin + orbitY * orbitCos;
      ctx.fillStyle = 'rgba(223, 64, 47, 0.12)';
      ctx.beginPath();
      ctx.arc(satelliteX, satelliteY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(223, 64, 47, 0.82)';
      ctx.beginPath();
      ctx.arc(satelliteX, satelliteY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    function animate() {
      frameId = 0;
      if (!visible || document.hidden) return;
      if (prefersReducedMotion.matches) {
        tiltX = targetTiltX;
        tiltY = targetTiltY;
      } else {
        tiltX += (targetTiltX - tiltX) * 0.08;
        tiltY += (targetTiltY - tiltY) * 0.08;
        spin += 0.001;
      }
      drawGlobe();
      if (!prefersReducedMotion.matches) frameId = requestAnimationFrame(animate);
    }

    function requestDraw() {
      if (!frameId && visible && !document.hidden) frameId = requestAnimationFrame(animate);
    }

    function resizeGlobe() {
      const rect = globeHost.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
      globeCanvas.width = Math.round(width * pixelRatio);
      globeCanvas.height = Math.round(height * pixelRatio);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      requestDraw();
    }

    function updatePointer(event) {
      if (event.pointerType === 'touch') return;
      const rect = globeHost.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.inside = true;
      if (pointer.down) {
        spin += (event.clientX - pointer.lastX) * 0.009;
        targetTiltX = Math.max(-0.45, Math.min(0.45, targetTiltX + (event.clientY - pointer.lastY) * 0.006));
      } else {
        targetTiltY = ((pointer.x / width) - 0.5) * 0.42;
        targetTiltX = ((pointer.y / height) - 0.5) * -0.3;
      }
      pointer.lastX = event.clientX;
      pointer.lastY = event.clientY;
      requestDraw();
    }

    orbitHost.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.pointerType === 'touch') return;
      pointer.down = true;
      pointer.lastX = event.clientX;
      pointer.lastY = event.clientY;
      orbitHost.classList.add('is-dragging');
      orbitHost.setPointerCapture(event.pointerId);
    });
    document.addEventListener('pointermove', updatePointer, { passive: true });
    orbitHost.addEventListener('pointerup', () => {
      pointer.down = false;
      orbitHost.classList.remove('is-dragging');
    });
    orbitHost.addEventListener('pointercancel', () => {
      pointer.down = false;
      orbitHost.classList.remove('is-dragging');
    });
    function resetPointer() {
      if (!pointer.down) {
        pointer.inside = false;
        targetTiltX = 0;
        targetTiltY = 0;
        requestDraw();
      }
    }
    document.addEventListener('mouseleave', resetPointer);
    window.addEventListener('blur', resetPointer);
    window.addEventListener('scroll', () => {
      const currentScrollY = window.scrollY;
      if (!prefersReducedMotion.matches) spin += (currentScrollY - lastScrollY) * 0.00035;
      lastScrollY = currentScrollY;
      requestDraw();
    }, { passive: true });

    if ('ResizeObserver' in window) new ResizeObserver(resizeGlobe).observe(globeHost);
    else window.addEventListener('resize', resizeGlobe);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) requestDraw();
      }).observe(globeHost);
    }
    document.addEventListener('visibilitychange', requestDraw);
    prefersReducedMotion.addEventListener?.('change', requestDraw);
    resizeGlobe();
  }
}

const accountDialog = document.querySelector('#account-dialog');
const createGroupDialog = document.querySelector('#create-group-dialog');
const accountForm = document.querySelector('#account-form');
const createGroupForm = document.querySelector('#create-group-form');
const accountLink = document.querySelector('#account-link');
const createGroupLink = document.querySelector('#create-group-link');
const accountIntro = document.querySelector('#account-dialog-intro');
const accountState = document.querySelector('#account-state');
const createDateInput = document.querySelector('#create-date');
let demoAccount = readDemoStorage(accountStorageKey, null);
if (!demoAccount || typeof demoAccount.name !== 'string' || typeof demoAccount.email !== 'string') demoAccount = null;
let continueToCreateGroup = false;

function syncAccountDialog() {
  const hasAccount = Boolean(demoAccount);
  accountForm.hidden = hasAccount;
  accountState.hidden = !hasAccount;
  accountLink.textContent = hasAccount ? 'My account' : 'Create account';
  document.querySelector('#account-dialog-title').textContent = hasAccount ? 'Your demo account.' : 'Create your account.';
  accountIntro.textContent = hasAccount
    ? 'This profile is stored only in this browser. No password or server account exists.'
    : 'Save a local demo profile to create a group. No password is collected.';
  if (hasAccount) {
    document.querySelector('#account-profile-name').textContent = demoAccount.name;
    document.querySelector('#account-profile-email').textContent = demoAccount.email;
  }
}

function configureCreateDate() {
  const earliestDate = toISODate(dateAfter(5));
  createDateInput.min = earliestDate;
  if (!createDateInput.value || createDateInput.value < earliestDate) createDateInput.value = toISODate(dateAfter(30));
}

function openCreateGroup() {
  if (!demoAccount) {
    continueToCreateGroup = true;
    syncAccountDialog();
    accountIntro.textContent = 'Create a local demo profile first. No password or server account is required.';
    accountDialog.showModal();
    return;
  }
  continueToCreateGroup = false;
  configureCreateDate();
  createGroupDialog.showModal();
}

accountLink.addEventListener('click', (event) => {
  event.preventDefault();
  syncAccountDialog();
  accountDialog.showModal();
});
createGroupLink.addEventListener('click', (event) => {
  event.preventDefault();
  openCreateGroup();
});
document.querySelector('#account-dialog-close').addEventListener('click', () => accountDialog.close());
document.querySelector('#create-group-close').addEventListener('click', () => createGroupDialog.close());

accountForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = document.querySelector('#account-name').value.trim();
  const email = document.querySelector('#account-email').value.trim().toLowerCase();
  if (!name || !email) {
    showToast('Enter your name and email to create a demo profile.');
    return;
  }
  demoAccount = { name, email };
  const saved = writeDemoStorage(accountStorageKey, demoAccount);
  syncAccountDialog();
  accountForm.reset();
  accountDialog.close();
  showToast(saved ? 'Demo profile saved in this browser.' : 'Demo profile active for this session only.');
  if (continueToCreateGroup) {
    continueToCreateGroup = false;
    configureCreateDate();
    createGroupDialog.showModal();
  }
});

document.querySelector('#account-create-group').addEventListener('click', () => {
  accountDialog.close();
  openCreateGroup();
});
document.querySelector('#account-reset').addEventListener('click', () => {
  try { window.localStorage.removeItem(accountStorageKey); } catch { /* Keep the demo usable for this session. */ }
  demoAccount = null;
  accountForm.reset();
  syncAccountDialog();
  showToast('Demo profile cleared.');
});

createGroupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!demoAccount) {
    createGroupDialog.close();
    openCreateGroup();
    return;
  }
  const from = document.querySelector('#create-origin').value;
  const to = document.querySelector('#create-destination').value;
  if (!from || !to || from === to) {
    showToast(from === to ? 'Choose two different cities.' : 'Choose both cities to create a group.');
    return;
  }
  const depart = createDateInput.value;
  const departDate = new Date(`${depart}T12:00:00`);
  if (!depart || Number.isNaN(departDate.getTime()) || depart < createDateInput.min) {
    showToast('Choose a valid future travel date.');
    return;
  }
  const threshold = Number(document.querySelector('#create-threshold').value);
  const fare = Number(document.querySelector('#create-fare').value);
  if (!Number.isInteger(threshold) || threshold < 2 || threshold > 40 || !Number.isFinite(fare) || fare < 500 || fare > 100000) {
    showToast('Check the traveller target and fare amount.');
    return;
  }
  const deadlineDate = new Date(departDate);
  deadlineDate.setDate(deadlineDate.getDate() - 4);
  const nextId = String(groups.reduce((max, group) => Math.max(max, Number(group.id) || 0), 0) + 1).padStart(2, '0');
  const group = {
    id: nextId,
    from,
    to,
    members: 1,
    threshold,
    fare,
    soloFare: Math.ceil((fare * 1.22) / 50) * 50,
    departDate,
    depart,
    deadline: toISODate(deadlineDate),
    joined: true,
    tag: 'COMMUNITY CREATED'
  };
  groups.unshift(group);
  const savedGroups = readDemoStorage(groupsStorageKey, []);
  const storedGroup = {
    id: group.id,
    from: group.from,
    to: group.to,
    members: group.members,
    threshold: group.threshold,
    fare: group.fare,
    soloFare: group.soloFare,
    depart: group.depart,
    deadline: group.deadline,
    joined: group.joined
  };
  const saved = writeDemoStorage(groupsStorageKey, [storedGroup, ...(Array.isArray(savedGroups) ? savedGroups : [])]);
  createGroupForm.reset();
  createGroupDialog.close();
  searchCriteria = null;
  document.querySelector('#flight-search').reset();
  setActiveFilter('all');
  document.querySelector('#groups').scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast(saved ? 'Group request added to Open groups.' : 'Group request added for this session only.');
});

accountDialog.addEventListener('click', (event) => {
  if (event.target === accountDialog) accountDialog.close();
});
createGroupDialog.addEventListener('click', (event) => {
  if (event.target === createGroupDialog) createGroupDialog.close();
});
accountDialog.addEventListener('close', () => {
  if (!demoAccount) continueToCreateGroup = false;
});
syncAccountDialog();
