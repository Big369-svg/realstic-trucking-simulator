// GLOBAL GAME STATE
const state = {
  part: 1,
  trailerType: 'box',
  weight: 42000,
  fatigue: 10,
  bac: 0.00,
  cash: 1200,
  milesDriven: 0
};

function updateHUD() {
  document.getElementById('hud-trailer').textContent = state.trailerType === 'box' ? "53' Dry Van Box" : "Heavy Haul Lowboy";
  document.getElementById('hud-weight').textContent = state.weight.toLocaleString() + " lbs";
  document.getElementById('hud-fatigue').textContent = Math.round(state.fatigue) + "%";
  const statusEl = document.getElementById('hud-status');
  statusEl.textContent = `${state.bac.toFixed(2)}% (${state.bac > 0 ? 'IMPAIRED - DO NOT DRIVE' : 'DOT Legal'})`;
  statusEl.style.color = state.bac > 0 ? 'var(--danger)' : 'var(--ok)';
  document.getElementById('hud-cash').textContent = "$" + state.cash;
}

function switchPart(partNum) {
  if (partNum === 2 || partNum === 4) {
    if (state.bac > 0.001) {
      alert("DOT VIOLATION BLOCKED: Your BAC is " + state.bac.toFixed(2) + "%. Sleep in your cab at the Rest Stop (Part 3) until BAC returns to 0.00%!");
      partNum = 3;
    }
  }
  state.part = partNum;
  document.querySelectorAll('.stage').forEach(el => el.classList.add('hidden'));
  document.getElementById('part-' + partNum).classList.remove('hidden');
  document.querySelectorAll('.tab-btn').forEach((btn, idx) => {
    btn.classList.toggle('active', idx + 1 === partNum);
  });
  if (partNum === 4) resetDock();
}

// PART 1: PRE-TRIP & TRAILER LOGIC
function selectTrailer(type) {
  state.trailerType = type;
  if (type === 'box') {
    state.weight = 42000;
    document.getElementById('trailer-desc').textContent = "Standard 53-foot enclosed box trailer. Agile handling, moderate braking distance.";
    document.getElementById('log-1').textContent = "Hitched to 53' Dry Van Box Trailer (42,000 lbs).";
  } else {
    state.weight = 118000;
    document.getElementById('trailer-desc').textContent = "Multi-axle Heavy Haul Lowboy carrying a 75,000 lb excavator. Slow acceleration, heavy braking inertia.";
    document.getElementById('log-1').textContent = "Hitched to Oversize Heavy Haul Lowboy (118,000 lbs). Wide load banners attached.";
  }
  updateHUD();
}

function completeInspection() {
  const checks = document.querySelectorAll('.insp');
  const allChecked = Array.from(checks).every(c => c.checked);
  if (!allChecked) {
    document.getElementById('log-1').textContent = "DOT Warning: Check all 4 inspection boxes before departing!";
    return;
  }
  document.getElementById('log-1').textContent = "Pre-trip passed! Rolling onto I-80...";
  switchPart(2);
}
// PART 2: HIGHWAY DRIVING & DIESEL SMOKE SIMULATION
const hCanvas = document.getElementById('highwayCanvas');
const hCtx = hCanvas.getContext('2d');
const keys = {};

window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'j' && state.part === 2) toggleJake();
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

const highway = {
  speed: 0,
  rpm: 650,
  truckY: 210,
  roadOffset: 0,
  jakeBrake: false,
  traffic: [
    { x: 600, y: 145, speed: 42, color: '#3b82f6' },
    { x: 950, y: 215, speed: 48, color: '#eab308' }
  ],
  exhaust: []
};

function toggleJake() {
  highway.jakeBrake = !highway.jakeBrake;
  document.getElementById('log-2').textContent = highway.jakeBrake
    ? "Jake Brake ENGAGED: Engine compression slowing rig down."
    : "Jake Brake OFF.";
}

function loopHighway() {
  requestAnimationFrame(loopHighway);
  if (state.part !== 2) return;

  const massFactor = state.trailerType === 'heavy' ? 0.55 : 1.0;
  const maxSpeed = state.trailerType === 'heavy' ? 58 : 70;

  if (keys['w'] || keys['arrowup']) {
    highway.speed = Math.min(maxSpeed, highway.speed + 0.22 * massFactor);
    highway.rpm = Math.min(2100, highway.rpm + 25);
    for (let i = 0; i < (state.trailerType === 'heavy' ? 3 : 2); i++) {
      highway.exhaust.push({
        x: 235,
        y: 158 + (highway.truckY - 210),
        vx: -3 - Math.random() * 2,
        vy: -1.5 - Math.random(),
        size: 6 + Math.random() * 6,
        alpha: 0.75
      });
    }
  } else {
    highway.rpm = Math.max(650, highway.rpm - 20);
    highway.speed = Math.max(0, highway.speed - (highway.jakeBrake ? 0.35 : 0.06));
  }

  if (keys['s'] || keys['arrowdown']) {
    highway.speed = Math.max(0, highway.speed - 0.45 * massFactor);
  }
  if ((keys['a'] || keys['arrowleft']) && highway.speed > 1) {
    highway.truckY = Math.max(130, highway.truckY - 2.2);
  }
  if ((keys['d'] || keys['arrowright']) && highway.speed > 1) {
    highway.truckY = Math.min(255, highway.truckY + 2.2);
  }

  state.milesDriven += (highway.speed / 3600);
  state.fatigue = Math.min(100, state.fatigue + highway.speed * 0.00012);
  if (Math.random() < 0.1) updateHUD();

  document.getElementById('drive-telemetry').textContent =
    `Speed: ${Math.round(highway.speed)} MPH | RPM: ${Math.round(highway.rpm)} | Distance: ${state.milesDriven.toFixed(2)} / 5.00 mi`;

  hCtx.clearRect(0, 0, hCanvas.width, hCanvas.height);
  hCtx.fillStyle = '#182232';
  hCtx.fillRect(0, 0, 900, 110);
  hCtx.fillStyle = '#262930';
  hCtx.fillRect(0, 110, 900, 190);
  hCtx.fillStyle = '#3b3228';
  hCtx.fillRect(0, 300, 900, 40);

  highway.roadOffset = (highway.roadOffset - highway.speed * 0.35) % 80;
  hCtx.strokeStyle = '#d4af37';
  hCtx.lineWidth = 4;
  hCtx.setLineDash([40, 40]);
  hCtx.lineDashOffset = -highway.roadOffset;
  hCtx.beginPath();
  hCtx.moveTo(0, 200);
  hCtx.lineTo(900, 200);
  hCtx.stroke();
  hCtx.setLineDash([]);

  highway.traffic.forEach(car => {
    car.x -= (highway.speed - car.speed) * 0.25;
    if (car.x < -100) car.x = 980;
    if (car.x > 1050) car.x = -80;
    hCtx.fillStyle = car.color;
    hCtx.fillRect(car.x, car.y, 54, 24);
    if (Math.abs(car.x - 180) < 90 && Math.abs(car.y - highway.truckY) < 28) {
      highway.speed = 5;
      document.getElementById('log-2').textContent = "WARNING: Traffic side-swipe! Watch your lane clearance.";
    }
  });

  const ty = highway.truckY;
  if (state.trailerType === 'box') {
    hCtx.fillStyle = '#e2e8f0';
    hCtx.fillRect(30, ty - 28, 165, 44);
    hCtx.fillStyle = '#cbd5e1';
    hCtx.fillRect(35, ty - 23, 155, 10);
  } else {
    hCtx.fillStyle = '#d97706';
    hCtx.fillRect(25, ty + 4, 175, 12);
    hCtx.fillStyle = '#eab308';
    hCtx.fillRect(65, ty - 22, 75, 26);
    hCtx.strokeStyle = '#eab308';
    hCtx.lineWidth = 6;
    hCtx.beginPath();
    hCtx.moveTo(135, ty - 14);
    hCtx.lineTo(175, ty - 34);
    hCtx.lineTo(190, ty - 10);
    hCtx.stroke();
  }

  hCtx.fillStyle = '#dc2626';
  hCtx.fillRect(195, ty - 24, 58, 40);
  hCtx.fillStyle = '#93c5fd';
  hCtx.fillRect(232, ty - 18, 18, 16);
  hCtx.fillStyle = '#94a3b8';
  hCtx.fillRect(232, ty - 42, 6, 20);

  hCtx.fillStyle = '#0f172a';
  [48, 72, 175, 205, 238].forEach(wx => {
    hCtx.beginPath();
    hCtx.arc(wx, ty + 18, 9, 0, Math.PI * 2);
    hCtx.fill();
  });

  for (let i = highway.exhaust.length - 1; i >= 0; i--) {
    const p = highway.exhaust[i];
    p.x += p.vx;
    p.y += p.vy;
    p.size += 0.35;
    p.alpha -= 0.015;
    if (p.alpha <= 0) {
      highway.exhaust.splice(i, 1);
      continue;
    }
    hCtx.fillStyle = `rgba(55, 60, 68, ${p.alpha})`;
    hCtx.beginPath();
    hCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    hCtx.fill();
  }
}
loopHighway();
// PART 3: REST STOP, SMOKING & BAR LOGIC
const rCanvas = document.getElementById('restCanvas');
const rCtx = rCanvas.getContext('2d');
let cigaretteSmoke = [];

function smokeCigarette() {
  state.fatigue = Math.max(0, state.fatigue - 10);
  document.getElementById('log-3').textContent = "Stepped out to the designated smoking bench by the diesel pumps. Took a 10-minute smoke break (-10% fatigue).";
  for (let i = 0; i < 18; i++) {
    cigaretteSmoke.push({
      x: 310 + Math.random() * 10,
      y: 105,
      vx: (Math.random() - 0.3) * 0.8,
      vy: -0.6 - Math.random() * 0.8,
      alpha: 0.85,
      r: 3
    });
  }
  updateHUD();
}

function drinkCoffee() {
  if (state.cash < 4) return;
  state.cash -= 4;
  state.fatigue = Math.max(0, state.fatigue - 20);
  document.getElementById('log-3').textContent = "Grabbed a hot black coffee at the truck stop counter ($4). Fatigue reduced by 20%.";
  updateHUD();
}

function orderBeer() {
  if (state.cash < 8) return;
  state.cash -= 8;
  state.bac = +(state.bac + 0.03).toFixed(2);
  state.fatigue = Math.max(0, state.fatigue - 15);
  document.getElementById('log-3').textContent =
    `Ordered a cold draft beer at The Rusty Axle Bar ($8). Current BAC: ${state.bac.toFixed(2)}%. You MUST sleep in your cab before driving!`;
  updateHUD();
}

function orderBurger() {
  if (state.cash < 14) return;
  state.cash -= 14;
  state.bac = Math.max(0, +(state.bac - 0.01).toFixed(2));
  state.fatigue = Math.max(0, state.fatigue - 10);
  document.getElementById('log-3').textContent = "Ate a hot roadside cheeseburger ($14). Feeling steady.";
  updateHUD();
}

function sleepCab() {
  state.fatigue = 0;
  state.bac = 0.00;
  document.getElementById('log-3').textContent = "Completed 10-hour DOT sleeper berth rest. Fatigue is 0% and BAC is 0.00% — cleared to drive!";
  updateHUD();
}

function attemptLeaveRestStop() {
  if (state.bac > 0) {
    document.getElementById('log-3').textContent =
      `DOT BREATHALYZER ALERT: You cannot operate a commercial vehicle with ${state.bac.toFixed(2)}% BAC. Click 'Sleep 10 Hours in Sleeper Berth' first!`;
    return;
  }
  switchPart(4);
}

function loopRestStop() {
  requestAnimationFrame(loopRestStop);
  if (state.part !== 3) return;
  rCtx.clearRect(0, 0, 900, 160);
  rCtx.fillStyle = '#12161d';
  rCtx.fillRect(0, 0, 900, 160);
  rCtx.fillStyle = '#1e2530';
  rCtx.fillRect(520, 25, 260, 115);
  rCtx.strokeStyle = '#f59e0b';
  rCtx.lineWidth = 2;
  rCtx.strokeRect(545, 38, 210, 32);
  rCtx.fillStyle = '#fbbf24';
  rCtx.font = 'bold 14px sans-serif';
  rCtx.fillText("RUSTY AXLE BAR & GRILL", 562, 59);

  rCtx.fillStyle = '#64748b';
  rCtx.fillRect(280, 118, 60, 12);
  rCtx.fillStyle = '#e2e8f0';
  rCtx.beginPath();
  rCtx.arc(305, 95, 7, 0, Math.PI * 2);
  rCtx.fill();
  rCtx.fillRect(300, 103, 10, 22);

  rCtx.fillStyle = '#ef4444';
  rCtx.fillRect(313, 105, 3, 2);
  for (let i = cigaretteSmoke.length - 1; i >= 0; i--) {
    const s = cigaretteSmoke[i];
    s.x += s.vx;
    s.y += s.vy;
    s.r += 0.12;
    s.alpha -= 0.012;
    if (s.alpha <= 0) { cigaretteSmoke.splice(i, 1); continue; }
    rCtx.fillStyle = `rgba(203, 213, 225, ${s.alpha})`;
    rCtx.beginPath();
    rCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    rCtx.fill();
  }
}
loopRestStop();

// PART 4: ARTICULATED LOADING DOCK BACKING
const dCanvas = document.getElementById('dockCanvas');
const dCtx = dCanvas.getContext('2d');
const rig = {
  x: 240,
  y: 120,
  angle: 0,
  trailerAngle: 0,
  speed: 0,
  steer: 0,
  delivered: false
};

function resetDock() {
  rig.x = 240;
  rig.y = 110;
  rig.angle = 0;
  rig.trailerAngle = 0;
  rig.speed = 0;
  rig.steer = 0;
  rig.delivered = false;
  document.getElementById('dock-status').textContent = "Reverse trailer into the green Loading Bay.";
}

function loopDock() {
  requestAnimationFrame(loopDock);
  if (state.part !== 4) return;

  if (!rig.delivered) {
    if (keys['w'] || keys['arrowup']) rig.speed = Math.min(2.2, rig.speed + 0.08);
    else if (keys['s'] || keys['arrowdown']) rig.speed = Math.max(-1.8, rig.speed - 0.08);
    else rig.speed *= 0.92;

    if (keys['a'] || keys['arrowleft']) rig.steer = -0.045;
    else if (keys['d'] || keys['arrowright']) rig.steer = 0.045;
    else rig.steer = 0;

    if (Math.abs(rig.speed) > 0.05) {
      rig.angle += rig.steer * (rig.speed > 0 ? 1 : -1);
      rig.x += Math.cos(rig.angle) * rig.speed;
      rig.y += Math.sin(rig.angle) * rig.speed;

      const diff = rig.angle - rig.trailerAngle;
      rig.trailerAngle += Math.sin(diff) * (rig.speed * 0.022);
    }
  }

  dCtx.clearRect(0, 0, 900, 380);
  dCtx.fillStyle = '#252a34';
  dCtx.fillRect(0, 0, 900, 380);

  dCtx.fillStyle = '#334155';
  dCtx.fillRect(760, 20, 120, 340);

  const bay = { x: 650, y: 210, w: 110, h: 52 };
  dCtx.fillStyle = 'rgba(56, 161, 105, 0.25)';
  dCtx.fillRect(bay.x, bay.y, bay.w, bay.h);
  dCtx.strokeStyle = '#38a169';
  dCtx.lineWidth = 3;
  dCtx.strokeRect(bay.x, bay.y, bay.w, bay.h);
  dCtx.fillStyle = '#68d391';
  dCtx.font = 'bold 12px sans-serif';
  dCtx.fillText("DOCK BAY 4", bay.x + 18, bay.y + 30);

  const trailerLen = state.trailerType === 'heavy' ? 125 : 105;
  const rearX = rig.x - Math.cos(rig.trailerAngle) * trailerLen;
  const rearY = rig.y - Math.sin(rig.trailerAngle) * trailerLen;

  dCtx.save();
  dCtx.translate(rig.x, rig.y);
  dCtx.rotate(rig.trailerAngle);
  dCtx.fillStyle = state.trailerType === 'heavy' ? '#d97706' : '#e2e8f0';
  dCtx.fillRect(-trailerLen, -14, trailerLen, 28);
  dCtx.restore();

  dCtx.save();
  dCtx.translate(rig.x, rig.y);
  dCtx.rotate(rig.angle);
  dCtx.fillStyle = '#dc2626';
  dCtx.fillRect(-10, -13, 46, 26);
  dCtx.restore();

  if (!rig.delivered && rearX > bay.x + 40 && rearY > bay.y && rearY < bay.y + bay.h && Math.abs(rig.speed) < 0.15) {
    rig.delivered = true;
    const payout = state.trailerType === 'heavy' ? 1850 : 950;
    state.cash += payout;
    updateHUD();
    document.getElementById('dock-status').textContent = `DELIVERED! Earned $${payout}.`;
    document.getElementById('log-4').textContent =
      `Load backed into Dock Bay 4 cleanly! Earned $${payout} freight payout.`;
  }
}
loopDock();
