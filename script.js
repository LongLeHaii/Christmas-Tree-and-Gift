'use strict';

const $ = (selector) => document.querySelector(selector);
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function svgEl(tag, attrs, parent) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  if (parent) parent.append(el);
  return el;
}

// localStorage có thể bị trình duyệt chặn, khi đó trang vẫn chạy bình thường
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* bỏ qua */ }
  },
};

/* ==================== 1. Vẽ cây thông ==================== */
const CENTER = 200;
// Các tầng lá, từ dưới lên trên: đỉnh, đáy, nửa bề rộng
const TIERS = [
  { top: 270, bottom: 490, half: 172, color: '#12402f' },
  { top: 185, bottom: 385, half: 138, color: '#174d38' },
  { top: 112, bottom: 280, half: 104, color: '#1c5a41' },
  { top: 50, bottom: 178, half: 70, color: '#22684b' },
];

// Điểm trên mép của một tầng; t chạy từ 0 (đỉnh) đến 1 (đáy)
function edgePoint(tier, t) {
  const bend = 2 * t * (1 - t);
  const height = tier.bottom - tier.top;
  return {
    offset: tier.half * (bend * 0.35 + t * t),
    y: tier.top + height * (bend * 0.65 + t * t),
  };
}

function drawTree() {
  for (const tier of TIERS) {
    const { top, bottom, half, color } = tier;
    const controlY = top + (bottom - top) * 0.65;
    const scallops = Math.round(half / 17);
    const step = (half * 2) / scallops;
    let hem = '';
    for (let i = 0; i < scallops; i++) hem += `q${step / 2} 20 ${step} 0`;

    const group = svgEl('g', {}, $('#tiers'));
    svgEl('path', {
      d: `M${CENTER} ${top}Q${CENTER - half * 0.35} ${controlY} ${CENTER - half} ${bottom}${hem}`
        + `Q${CENTER + half * 0.35} ${controlY} ${CENTER} ${top}Z`,
      fill: color,
    }, group);

    // Lá kim: nhiều nét ngắn xòe ra ngoài
    for (let i = 0; i < half * 2.2; i++) {
      const p = edgePoint(tier, Math.sqrt(rand(0.03, 0.96)));
      const side = rand(-0.92, 0.92);
      const x = CENTER + p.offset * side;
      svgEl('path', {
        d: `M${x} ${p.y}l${side * 11} ${rand(8, 14)}`,
        stroke: pick(['#2f7d59', '#0d3326', '#3f936a']),
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
        opacity: 0.75,
      }, group);
    }
    // Tuyết đọng ở mép lá
    svgEl('path', {
      d: `M${CENTER - half} ${bottom}${hem}`,
      fill: 'none', stroke: '#e6eff5', 'stroke-width': 5, 'stroke-linecap': 'round',
    }, group);
  }

  let star = '';
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? 11 : 27;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    star += `${i ? 'L' : 'M'}${CENTER + radius * Math.cos(angle)} ${50 + radius * Math.sin(angle)}`;
  }
  $('#star-shape').setAttribute('d', star + 'Z');
}

const bulbGroups = []; // 3 nhóm bóng xen kẽ, thay phiên sáng theo nhịp nhạc

function drawLights() {
  const wires = svgEl('g', {}, $('#lights'));
  for (let i = 0; i < 3; i++) bulbGroups.push(svgEl('g', {}, $('#lights')));
  const colors = ['#ff5a4f', '#ffd76a', '#6fe08d', '#6cc4ff', '#ff9de0'];
  let n = 0;
  for (const tier of TIERS) {
    const a = edgePoint(tier, 0.7);
    const b = edgePoint(tier, 0.88);
    const x1 = CENTER - a.offset, x2 = CENTER + b.offset;
    const cx = CENTER, cy = Math.max(a.y, b.y) + 22;
    svgEl('path', {
      d: `M${x1} ${a.y}Q${cx} ${cy} ${x2} ${b.y}`,
      fill: 'none', stroke: '#0a241b', 'stroke-width': 2,
    }, wires);

    const count = Math.round(tier.half / 14);
    for (let i = 0; i <= count; i++) {
      const t = i / count, u = 1 - t;
      const bulb = svgEl('circle', {
        class: 'bulb',
        cx: u * u * x1 + 2 * u * t * cx + t * t * x2,
        cy: u * u * a.y + 2 * u * t * cy + t * t * b.y + 3,
        r: 4.5,
      }, bulbGroups[n % 3]);
      bulb.style.setProperty('--c', colors[n % colors.length]);
      bulb.style.setProperty('--d', `${-(n * 0.37) % 2.4}s`);
      n++;
    }
  }
}

/* ==================== 2. Treo đồ trang trí ==================== */
const ORNAMENTS = {
  red: 'Quả châu đỏ',
  gold: 'Quả châu vàng',
  bell: 'Chuông',
  cane: 'Kẹo gậy',
  flake: 'Bông tuyết',
  ginger: 'Bánh gừng',
};
const SIZE = 38;
let selected = 'red';
let placed = store.get('noel-ornaments', []);
if (!Array.isArray(placed)) placed = [];
placed = placed.filter((o) => o && Object.hasOwn(ORNAMENTS, o.type) && Number.isFinite(o.x) && Number.isFinite(o.y));

function drawOrnament(item) {
  const group = svgEl('g', { class: 'ornament', transform: `translate(${item.x} ${item.y})` }, $('#ornaments'));
  svgEl('use', {
    href: `#o-${item.type}`,
    x: -SIZE / 2, y: -SIZE / 2, width: SIZE, height: SIZE,
  }, group);
  group.addEventListener('click', (event) => {
    event.stopPropagation();
    placed = placed.filter((other) => other !== item);
    group.remove();
    store.set('noel-ornaments', placed);
  });
}

function hang(type, x, y) {
  const item = { type, x: Math.round(x), y: Math.round(y) };
  placed.push(item);
  drawOrnament(item);
  store.set('noel-ornaments', placed);
}

function setupOrnaments() {
  for (const [type, label] of Object.entries(ORNAMENTS)) {
    const el = document.createElement('label');
    el.title = label;
    el.innerHTML = `<input type="radio" name="ornament" value="${type}" aria-label="${label}">`
      + `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#o-${type}" width="40" height="40"/></svg>`;
    const input = el.querySelector('input');
    input.checked = type === selected;
    input.addEventListener('change', () => { selected = type; });
    $('#palette').append(el);
  }

  $('#tiers').addEventListener('click', (event) => {
    const point = new DOMPoint(event.clientX, event.clientY)
      .matrixTransform($('#tree').getScreenCTM().inverse());
    hang(selected, point.x, point.y);
  });

  $('#btn-random').addEventListener('click', () => {
    for (let i = 0; i < 6; i++) {
      // Thử vài vị trí, chọn chỗ xa các món đã treo nhất
      let best = null;
      for (let k = 0; k < 15; k++) {
        const p = edgePoint(pick(TIERS), rand(0.5, 0.95));
        const spot = { x: CENTER + p.offset * rand(-0.8, 0.8), y: p.y };
        spot.gap = Math.min(...placed.map((o) => Math.hypot(o.x - spot.x, o.y - spot.y)));
        if (!best || spot.gap > best.gap) best = spot;
      }
      hang(pick(Object.keys(ORNAMENTS)), best.x, best.y);
    }
  });

  $('#btn-clear').addEventListener('click', () => {
    placed = [];
    $('#ornaments').replaceChildren();
    store.set('noel-ornaments', placed);
  });

  placed.forEach(drawOrnament);
}

/* ==================== 3. Đèn ==================== */
function setLights(on) {
  document.body.classList.toggle('lights-on', on);
  $('#btn-lights').setAttribute('aria-pressed', on);
  $('#btn-lights').textContent = `Đèn: ${on ? 'bật' : 'tắt'}`;
}

/* ==================== 4. Hộp quà và lời chúc ==================== */
// Nội dung hộp quà và danh sách lời chúc nằm ở loi-chuc.js
const GIFTS = window.GIFTS ?? [];
const WISHES = window.WISHES ?? [];
const GIFT_COLORS = [
  { box: '#c62b2f', ribbon: '#ffd76a' },
  { box: '#e3b04b', ribbon: '#a51f25' },
  { box: '#2f7d8c', ribbon: '#fbf3e0' },
];
let lastWish = '';

function openCard({ ten: name, anh: image, loiChuc: wish }) {
  if (!wish) {
    const others = WISHES.filter((w) => w !== lastWish);
    wish = pick(others.length ? others : WISHES) ?? 'Chúc bạn Giáng sinh an lành!';
    lastWish = wish;
  }
  $('#card-title').textContent = name ? `Gửi ${name},` : 'Giáng sinh vui vẻ!';
  $('#card-text').textContent = wish;

  const img = $('#card-image');
  const missing = $('#card-missing');
  missing.hidden = true;
  img.hidden = !image;
  img.onerror = () => {
    img.hidden = true;
    missing.hidden = false;
    missing.textContent = `Không tìm thấy ảnh "${image}" trong folder Picture.`;
  };
  if (image) img.src = `Picture/${encodeURIComponent(image)}`;
  $('#card').showModal();
}

function setupGifts() {
  if (!GIFTS.length) {
    $('#gifts').textContent = 'Không đọc được hộp quà. Kiểm tra lại dấu ` và dấu phẩy trong loi-chuc.js.';
    return;
  }
  GIFTS.forEach((gift, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gift';
    const { box, ribbon } = GIFT_COLORS[i % GIFT_COLORS.length];
    button.setAttribute('aria-label', `Mở hộp quà ${i + 1}`);
    button.innerHTML = `<svg viewBox="0 0 80 78" aria-hidden="true">
      <rect x="6" y="32" width="68" height="44" rx="3" fill="${box}"/>
      <rect x="6" y="32" width="68" height="7" fill="#000" opacity=".2"/>
      <rect x="34" y="32" width="12" height="44" fill="${ribbon}"/>
      <g class="lid">
        <path d="M40 19Q20-4 15 9T40 19Q60-4 65 9T40 19" fill="none" stroke="${ribbon}" stroke-width="6" stroke-linejoin="round"/>
        <rect x="2" y="19" width="76" height="15" rx="3" fill="${box}"/>
        <rect x="34" y="19" width="12" height="15" fill="${ribbon}"/>
      </g></svg>`;
    button.addEventListener('click', () => {
      const r = button.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top);
      openCard(gift);
    });
    $('#gifts').append(button);
  });
}

/* ==================== 5. Đếm ngược ==================== */
function updateCountdown() {
  const now = new Date();
  const el = $('#countdown');
  if (now.getMonth() === 11 && now.getDate() === 25) {
    el.innerHTML = '<strong>Hôm nay là Giáng sinh!</strong> Chúc bạn một ngày an lành.';
    return;
  }
  let target = new Date(now.getFullYear(), 11, 25);
  if (now > target) target = new Date(now.getFullYear() + 1, 11, 25);
  const s = Math.ceil((target - now) / 1000);
  const two = (n) => String(n).padStart(2, '0');
  const days = Math.floor(s / 86400);
  const clock = [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map(two).join(':');
  el.innerHTML = `Còn <strong>${days ? `${days} ngày ` : ''}${clock}</strong> nữa là đến Giáng sinh`;
}

/* ==================== 6. Nhạc từ folder Music ==================== */
// Danh sách bài nằm ở data/songs.js, do cap-nhat-nhac.bat tạo ra từ folder Music
const SONGS = window.SONGS ?? [];
const player = new Audio();
let audioCtx = null;
let analyser = null;
let current = -1; // -1: tắt nhạc

function loadSong(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => {
      const bytes = Uint8Array.from(atob(window.SONG_DATA), (c) => c.charCodeAt(0));
      window.SONG_DATA = null;
      script.remove();
      resolve(new Blob([bytes], { type: 'audio/mpeg' }));
    };
    script.onerror = () => { script.remove(); reject(new Error(`Không tải được ${src}`)); };
    document.head.append(script);
  });
}

function showMusicState(text) {
  $('#btn-music').textContent = `Nhạc: ${text}`;
  $('#btn-music').title = $('#btn-music').textContent;
  $('#btn-music').setAttribute('aria-pressed', current >= 0);
  $('#song-menu').querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-pressed', Number(b.dataset.index) === current);
  });
}

function stopMusic() {
  current = -1;
  player.pause();
  showMusicState('tắt');
}

async function playSong(index) {
  current = index;
  player.pause();
  showMusicState('đang tải…');
  if (!audioCtx) {
    audioCtx = new AudioContext();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.3;
    audioCtx.createMediaElementSource(player).connect(analyser).connect(audioCtx.destination);
  }
  audioCtx.resume();
  try {
    const blob = await loadSong(SONGS[index].src);
    if (current !== index) return; // người dùng đã chọn bài khác trong lúc tải
    URL.revokeObjectURL(player.src);
    player.src = URL.createObjectURL(blob);
    await player.play();
    if (current === index) showMusicState(SONGS[index].title);
  } catch (error) {
    if (current !== index) return;
    console.error(error);
    current = -1;
    showMusicState('không phát được');
  }
}

function setupMusic() {
  const menu = $('#song-menu');
  const button = $('#btn-music');
  const toggle = (open) => {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', open);
  };
  const addItem = (label, index, action) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = label;
    item.dataset.index = index;
    item.addEventListener('click', () => { action(); toggle(false); button.focus(); });
    menu.append(item);
  };

  if (SONGS.length) {
    addItem('Tắt nhạc', -1, stopMusic);
    SONGS.forEach((song, i) => addItem(song.title, i, () => playSong(i)));
  } else {
    menu.innerHTML = '<p>Chưa có bài nào. Chép file MP3 vào folder Music rồi chạy cap-nhat-nhac.bat.</p>';
  }
  showMusicState('tắt');

  button.addEventListener('click', () => toggle(menu.hidden));
  document.addEventListener('click', (e) => { if (!e.target.closest('.music')) toggle(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { toggle(false); button.focus(); }
  });
  // Hết bài thì chuyển sang bài kế tiếp
  player.addEventListener('ended', () => playSong((current + 1) % SONGS.length));
}

/* ---------- Đèn nhảy theo nhịp ---------- */
const spectrum = new Uint8Array(1024);
const previous = new Uint8Array(1024);
const beat = { average: 0, last: 0, count: 0, glow: 0 };

function danceLights(dt, now) {
  const dancing = current >= 0 && !player.paused && document.body.classList.contains('lights-on');
  if (dancing !== document.body.classList.contains('dancing')) {
    document.body.classList.toggle('dancing', dancing);
    if (!dancing) {
      bulbGroups.forEach((g) => { g.style.opacity = ''; });
      $('.star-glow').style.opacity = '';
    }
  }
  if (!dancing) return;

  // Nhịp = lúc âm lượng ở nhiều tần số cùng tăng vọt so với mức trung bình gần đây
  analyser.getByteFrequencyData(spectrum);
  let rise = 0;
  for (let i = 0; i < 400; i++) rise += Math.max(0, spectrum[i] - previous[i]);
  rise /= 400;
  previous.set(spectrum);
  if (rise > 1 && rise > beat.average * 1.7 && now - beat.last > 240) {
    beat.last = now;
    beat.count++;
    beat.glow = 1;
  }
  beat.average += (rise - beat.average) * Math.min(1, dt * 2);
  beat.glow *= Math.exp(-dt * 4);

  bulbGroups.forEach((g, i) => {
    g.style.opacity = i === beat.count % 3 ? 0.45 + 0.55 * beat.glow : 0.22;
  });
  $('.star-glow').style.opacity = 0.25 + 0.6 * beat.glow;
}
/* ==================== 7. Tuyết rơi ==================== */
const canvas = $('#snow');
const pen = canvas.getContext('2d');
let flakes = [];
let sparks = [];
let wind = 0;
let targetWind = 0;

function resizeSnow() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.min(170, Math.round((innerWidth * innerHeight) / 7500));
  flakes = Array.from({ length: count }, () => {
    const depth = rand(0.3, 1); // bông gần thì to, rõ và rơi nhanh hơn
    return { x: rand(0, innerWidth), y: rand(0, innerHeight), depth, phase: rand(0, 6.28) };
  });
  if (reducedMotion) drawSnow(0);
}

function burst(x, y) {
  if (reducedMotion) return;
  for (let i = 0; i < 50; i++) {
    const angle = rand(-Math.PI, 0);
    const speed = rand(120, 420);
    sparks.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: rand(0.8, 1.6), color: pick(['#ffd76a', '#ff6b5e', '#ffffff', '#6fe08d']),
    });
  }
}

function drawSnow(dt) {
  pen.clearRect(0, 0, innerWidth, innerHeight);
  wind += (targetWind - wind) * Math.min(1, dt * 2);
  pen.fillStyle = '#fff';
  for (const f of flakes) {
    f.phase += dt;
    f.y += f.depth * 65 * dt;
    f.x += (Math.sin(f.phase) * 14 + wind * f.depth) * dt;
    if (f.y > innerHeight + 5) { f.y = -5; f.x = rand(0, innerWidth); }
    if (f.x > innerWidth + 5) f.x = -5;
    if (f.x < -5) f.x = innerWidth + 5;
    pen.globalAlpha = f.depth * 0.75;
    pen.beginPath();
    pen.arc(f.x, f.y, f.depth * 3, 0, 6.29);
    pen.fill();
  }
  sparks = sparks.filter((s) => (s.life -= dt) > 0);
  for (const s of sparks) {
    s.vy += 520 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    pen.globalAlpha = Math.min(1, s.life * 2);
    pen.fillStyle = s.color;
    pen.fillRect(s.x - 3, s.y - 3, 6, 6);
  }
  pen.globalAlpha = 1;
}

function startSnow() {
  resizeSnow();
  addEventListener('resize', resizeSnow);
  if (reducedMotion) return;
  // Di chuột sang trái/phải để đổi hướng gió
  addEventListener('pointermove', (e) => { targetWind = (e.clientX / innerWidth - 0.5) * 120; });
  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    drawSnow(dt);
    danceLights(dt, now);
    last = now;
    requestAnimationFrame(frame);
  });
}

/* ==================== Khởi động ==================== */
drawTree();
drawLights();
setupOrnaments();
setupGifts();
setLights(true);
$('#btn-lights').addEventListener('click', () => setLights(!document.body.classList.contains('lights-on')));
setupMusic();
updateCountdown();
setInterval(updateCountdown, 1000);
startSnow();
