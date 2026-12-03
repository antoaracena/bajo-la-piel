// Bajo la piel — pieza interactiva para "Chile Re-Descubre"
// MediaPipe Hand Landmarker (gestos) + Three.js (escena 3D) + Web Audio (sonido)
import * as THREE from 'three';

const MP_VERSION = '0.10.14';
const MP_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MODELO_MANO = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

// =====================================================================
// 1. GUION: capítulos de la narrativa
// =====================================================================
const CAPITULOS = [
  {
    epoca: 'Hecho en Chile',
    titulo: 'Bajo la piel',
    texto: 'Una varilla más pequeña que un fósforo puede evitar un embarazo durante años. Esta es la historia del implante anticonceptivo subdérmico y del equipo chileno que ayudó a crearlo.',
    pistaMano: 'Abre la mano <b>✋</b> y mantenla para avanzar',
    pistaTeclado: 'Presiona <b>→</b> para avanzar',
    n: 0, emision: 0
  },
  {
    epoca: 'Fines de los años 60 · Santiago',
    titulo: 'Una idea en microcantidades',
    texto: 'El médico chileno Horacio Croxatto y su equipo probaron cápsulas de silicona colocadas bajo la piel del brazo. Las cápsulas liberaban una hormona en dosis mínimas y continuas.',
    pistaMano: 'Mueve la mano para girar la cápsula · <b>✋</b> para seguir',
    pistaTeclado: 'Arrastra para girar · <b>→</b> para seguir',
    n: 1, emision: 0.35
  },
  {
    epoca: 'Cómo funciona',
    titulo: 'Liberación lenta y constante',
    texto: 'La hormona (un progestágeno) atraviesa poco a poco la pared de silicona y pasa al cuerpo en dosis pequeñas y estables. Entre otros efectos, espesa el moco cervical y así impide el paso de los espermatozoides.',
    pistaMano: '<b>Pellizca 🤏</b> para ver la liberación · <b>✋</b> para seguir',
    pistaTeclado: 'Mantén <b>Espacio</b> para ver la liberación · <b>→</b> para seguir',
    n: 1, emision: 0.6, pellizco: 'liberar'
  },
  {
    epoca: 'Años 70–80 · Ensayos internacionales',
    titulo: 'Norplant: seis cápsulas',
    texto: 'El primer sistema, Norplant, usaba seis cápsulas flexibles de 3 cm con 36 mg de levonorgestrel cada una. El Population Council lo desarrolló con ensayos clínicos en varios países, y Chile fue uno de los centros clave.',
    pistaMano: '<b>Pellizca 🤏</b> para abrir el abanico · <b>✋</b> para seguir',
    pistaTeclado: 'Mantén <b>Espacio</b> para abrir el abanico · <b>→</b> para seguir',
    n: 6, emision: 1.4, pellizco: 'abanico'
  },
  {
    epoca: 'Del laboratorio al mundo',
    titulo: 'De seis a una',
    texto: 'Finlandia lo aprobó primero, en 1983; Chile lo hizo en 1988 y Estados Unidos en 1990. Después llegaron sistemas de 2 varillas (Jadelle) y luego implantes de una sola varilla, más simples de poner y de sacar.',
    pistaMano: '<b>Pellizca 🤏</b> para cambiar de generación · <b>✋</b> para seguir',
    pistaTeclado: '<b>Espacio</b> cambia de generación · <b>→</b> para seguir',
    n: 6, emision: 1.4, pellizco: 'generacion'
  },
  {
    epoca: 'Hoy',
    titulo: 'Años de protección, reversible',
    texto: 'Es uno de los métodos reversibles más eficaces: falla en menos del 1% de los casos al año y protege por varios años. Al retirarlo, la fertilidad vuelve pronto. No protege contra infecciones de transmisión sexual.',
    pistaMano: 'Mueve la mano <b>→</b> para avanzar los años · <b>✋</b> para seguir',
    pistaTeclado: 'Mantén <b>Espacio</b> para avanzar los años · <b>→</b> para seguir',
    n: 1, emision: 1, pellizco: 'anios'
  },
  {
    epoca: 'Chile Re-Descubre',
    titulo: 'Ciencia hecha en Chile',
    texto: 'Horacio Croxatto, cofundador del Instituto Chileno de Medicina Reproductiva (ICMER), recibió el Premio Nacional de Ciencias Aplicadas y Tecnológicas en 2016. Un aporte chileno que cabe bajo la piel.',
    pistaMano: 'Cierra el puño <b>✊</b> para volver atrás',
    pistaTeclado: '<b>←</b> para volver atrás',
    n: 1, emision: 0.5
  }
];

const GENERACIONES = [
  { n: 6, largo: 1.0,  etiqueta: '6 cápsulas', nota: 'Norplant · 1983' },
  { n: 2, largo: 1.45, etiqueta: '2 varillas', nota: 'Jadelle' },
  { n: 1, largo: 1.35, etiqueta: '1 varilla',  nota: 'implantes actuales' }
];

// =====================================================================
// 2. ESCENA THREE.JS
// =====================================================================
const canvas = document.getElementById('escena');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x120b10);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x120b10, 8, 18);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

scene.add(new THREE.AmbientLight(0xffe8e0, 0.55));
const luzKey = new THREE.DirectionalLight(0xffffff, 1.4); luzKey.position.set(3, 6, 4); scene.add(luzKey);
const luzRim = new THREE.PointLight(0x5fe0d0, 3, 10); luzRim.position.set(0, -2, 0); scene.add(luzRim);

const mundo = new THREE.Group();
scene.add(mundo);

// --- capas de piel (superficie animada) ---
function crearCapa(color, opacidad, y, amplitud) {
  const geo = new THREE.PlaneGeometry(10, 7, 90, 60);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color, transparent: true, opacity: opacidad, roughness: 0.55, metalness: 0,
    side: THREE.DoubleSide, depthWrite: false
  });
  const malla = new THREE.Mesh(geo, mat);
  malla.position.y = y;
  malla.userData = { base: geo.attributes.position.array.slice(), amplitud };
  mundo.add(malla);
  return malla;
}
const piel = crearCapa(0xf3b8a5, 0.34, 0.55, 0.08);
const tejido = crearCapa(0x7a2f3a, 0.28, -0.7, 0.12);
const lineasPiel = new THREE.LineSegments(
  new THREE.WireframeGeometry(new THREE.PlaneGeometry(10, 7, 40, 28).rotateX(-Math.PI / 2)),
  new THREE.LineBasicMaterial({ color: 0xf3b8a5, transparent: true, opacity: 0.07 })
);
lineasPiel.position.y = 0.56;
mundo.add(lineasPiel);

function ondularCapa(malla, t) {
  const pos = malla.geometry.attributes.position;
  const base = malla.userData.base, a = malla.userData.amplitud;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3], z = base[i * 3 + 2];
    pos.array[i * 3 + 1] = Math.sin(x * 0.9 + t * 0.6) * a + Math.cos(z * 1.3 + t * 0.4) * a * 0.6;
  }
  pos.needsUpdate = true;
  malla.geometry.computeVertexNormals();
}

// --- cápsulas / varillas ---
const abanico = new THREE.Group();
abanico.position.set(-1.7, 0, 0.2);
abanico.scale.setScalar(1.25);
mundo.add(abanico);

const geoCapsula = new THREE.CapsuleGeometry(0.1, 2.6, 8, 20).rotateZ(Math.PI / 2);
const geoNucleo = new THREE.CapsuleGeometry(0.055, 2.45, 6, 16).rotateZ(Math.PI / 2);
const capsulas = [];
for (let i = 0; i < 6; i++) {
  const pivote = new THREE.Group();
  const cubierta = new THREE.Mesh(geoCapsula, new THREE.MeshPhysicalMaterial({
    color: 0xf4f1ee, transparent: true, opacity: 0.55, roughness: 0.15, clearcoat: 1, depthWrite: false
  }));
  const nucleo = new THREE.Mesh(geoNucleo, new THREE.MeshStandardMaterial({
    color: 0x5fe0d0, emissive: 0x5fe0d0, emissiveIntensity: 0.6
  }));
  cubierta.position.x = nucleo.position.x = 1.45;
  pivote.add(nucleo, cubierta);
  pivote.scale.setScalar(0.0001);
  abanico.add(pivote);
  capsulas.push({ pivote, nucleo, cubierta, angulo: 0, escala: 0, largo: 1 });
}

// --- partículas de hormona ---
const MAX_P = 2400;
const pPos = new Float32Array(MAX_P * 3).fill(-999);
const pCol = new Float32Array(MAX_P * 3);
const pVel = new Float32Array(MAX_P * 3);
const pVida = new Float32Array(MAX_P);
const geoP = new THREE.BufferGeometry();
geoP.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
geoP.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
// textura circular suave para cada partícula (generada en canvas)
function texturaPunto() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.35, 'rgba(255,255,255,.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const particulas = new THREE.Points(geoP, new THREE.PointsMaterial({
  size: 0.18, map: texturaPunto(), vertexColors: true, transparent: true,
  blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false
}));
particulas.renderOrder = 10;
particulas.frustumCulled = false; // las posiciones cambian cada frame
mundo.add(particulas);
let pSiguiente = 0, acumEmision = 0;
const colorHormona = new THREE.Color(0x5fe0d0);
const tmp = new THREE.Vector3();

function emitir(cantidad) {
  const visibles = capsulas.filter(c => c.escala > 0.5);
  if (!visibles.length) return;
  for (let k = 0; k < cantidad; k++) {
    const c = visibles[(Math.random() * visibles.length) | 0];
    tmp.set(-1.25 + Math.random() * 2.5, (Math.random() - .5) * 0.1, (Math.random() - .5) * 0.1);
    c.nucleo.localToWorld(tmp);
    mundo.worldToLocal(tmp);
    const i = pSiguiente; pSiguiente = (pSiguiente + 1) % MAX_P;
    pPos[i * 3] = tmp.x; pPos[i * 3 + 1] = tmp.y; pPos[i * 3 + 2] = tmp.z;
    pVel[i * 3] = (Math.random() - .5) * 0.012;
    pVel[i * 3 + 1] = 0.004 + Math.random() * 0.01;
    pVel[i * 3 + 2] = (Math.random() - .5) * 0.012;
    pVida[i] = 1;
  }
}
function actualizarParticulas() {
  for (let i = 0; i < MAX_P; i++) {
    if (pVida[i] <= 0) continue;
    pVida[i] -= 0.006;
    pPos[i * 3] += pVel[i * 3]; pPos[i * 3 + 1] += pVel[i * 3 + 1]; pPos[i * 3 + 2] += pVel[i * 3 + 2];
    pVel[i * 3 + 1] *= 0.995;
    const v = Math.max(pVida[i], 0);
    pCol[i * 3] = colorHormona.r * v; pCol[i * 3 + 1] = colorHormona.g * v; pCol[i * 3 + 2] = colorHormona.b * v;
    if (v <= 0) pPos[i * 3 + 1] = -999;
  }
  geoP.attributes.position.needsUpdate = true;
  geoP.attributes.color.needsUpdate = true;
}

function ajustarTamano() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const angosto = w < 760;
  // en escritorio la escena se corre a la derecha para dejar espacio al texto
  mundo.position.set(angosto ? 0 : 1.9, angosto ? 0.6 : 0, 0);
  camera.position.set(0, 3.6, angosto ? 9.5 : 7.2);
  camera.lookAt(angosto ? 0 : 0.9, angosto ? 0.3 : -0.2, 0);
}
addEventListener('resize', ajustarTamano);
ajustarTamano();

// =====================================================================
// 3. AUDIO (Web Audio, todo sintetizado)
// =====================================================================
let audio = null;
function iniciarAudio() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(); master.gain.value = 0.0; master.connect(ctx.destination);
    master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2);
    const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 500; filtro.connect(master);
    [[110, 0.05], [164.8, 0.035], [220.5, 0.02]].forEach(([f, g]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + Math.random() * 0.05;
      const lfoG = ctx.createGain(); lfoG.gain.value = 1.5; lfo.connect(lfoG).connect(o.frequency);
      const gn = ctx.createGain(); gn.gain.value = g;
      o.connect(gn).connect(filtro); o.start(); lfo.start();
    });
    audio = { ctx, filtro, master };
  } catch (e) { audio = null; }
}
function sonidoCambio(agudo = 660) {
  if (!audio) return;
  const { ctx, master } = audio;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(agudo, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(agudo * 1.5, ctx.currentTime + 0.25);
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
  o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + 0.65);
}

// =====================================================================
// 4. ESTADO DE LA NARRATIVA Y ENTRADA
// =====================================================================
const $ = id => document.getElementById(id);
const hud = $('hud'), elDato = $('dato'), elPista = $('pista'), anillo = $('anillo');
let modoMano = false;
let capitulo = 0;
let abanicoAbierto = 0;      // 0..1 (capítulo 3)
let generacion = 0;          // índice en GENERACIONES (capítulo 4)
let anio = 0;                // 0..5 (capítulo 5)

const entrada = {
  mano: false, x: 0.5, y: 0.5, pellizco: false, abierta: false, puno: false,
  teclaPellizco: false, arrastrando: false, mouseX: 0.5, mouseY: 0.5
};
const pellizcando = () => entrada.pellizco || entrada.teclaPellizco;

// progreso
$('progreso').innerHTML = CAPITULOS.map(() => '<i></i>').join('');

function mostrarCapitulo(i, conSonido = true) {
  capitulo = Math.max(0, Math.min(CAPITULOS.length - 1, i));
  const c = CAPITULOS[capitulo];
  hud.classList.add('cambio');
  setTimeout(() => {
    $('epoca').textContent = c.epoca;
    $('titulo').textContent = c.titulo;
    $('texto').textContent = c.texto;
    elPista.innerHTML = modoMano ? c.pistaMano : c.pistaTeclado;
    [...$('progreso').children].forEach((d, k) => d.classList.toggle('on', k <= capitulo));
    hud.classList.remove('cambio');
  }, 350);
  abanicoAbierto = 0.12; generacion = 0; anio = 0;
  if (conSonido) sonidoCambio(440 + capitulo * 70);
}

function actualizarDato() {
  let html = '';
  if (capitulo === 3) html = `6 × 3 cm<small>cápsulas de silicona con levonorgestrel</small>`;
  if (capitulo === 4) { const g = GENERACIONES[generacion]; html = `${g.etiqueta}<small>${g.nota}</small>`; }
  if (capitulo === 5) html = `Año ${anio.toFixed(1).replace('.', ',')}<small>${anio < 1.5 ? 'liberación inicial más alta' : 'liberación estable'}</small>`;
  if (elDato.innerHTML !== html) elDato.innerHTML = html;
}

// --- teclado y mouse (respaldo y modo presentación) ---
addEventListener('keydown', e => {
  if ($('inicio').style.display !== 'none') return;
  if (e.key === 'ArrowRight') mostrarCapitulo(capitulo + 1);
  if (e.key === 'ArrowLeft') mostrarCapitulo(capitulo - 1);
  if (e.code === 'Space') { e.preventDefault(); if (!entrada.teclaPellizco) alIniciarPellizco(); entrada.teclaPellizco = true; }
  if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('sin-ayuda');
});
addEventListener('keyup', e => { if (e.code === 'Space') entrada.teclaPellizco = false; });
canvas.addEventListener('pointerdown', () => entrada.arrastrando = true);
addEventListener('pointerup', () => entrada.arrastrando = false);
addEventListener('pointermove', e => {
  if (entrada.arrastrando) { entrada.mouseX = e.clientX / innerWidth; entrada.mouseY = e.clientY / innerHeight; }
});

function alIniciarPellizco() {
  const c = CAPITULOS[capitulo];
  if (c.pellizco === 'generacion') { generacion = (generacion + 1) % GENERACIONES.length; sonidoCambio(880); }
  if (c.pellizco === 'liberar' || c.pellizco === 'abanico') sonidoCambio(990);
}

// --- gestos sostenidos (mano abierta = avanzar, puño = retroceder) ---
const SOSTENER_MS = 900;
let gestoActual = null, gestoInicio = 0, gestoBloqueado = false;
function procesarGestosSostenidos(ahora) {
  const g = entrada.mano ? (entrada.abierta ? 'abierta' : entrada.puno ? 'puno' : null) : null;
  if (g !== gestoActual) { gestoActual = g; gestoInicio = ahora; gestoBloqueado = false; }
  let progreso = 0;
  if (g && !gestoBloqueado) {
    progreso = Math.min((ahora - gestoInicio) / SOSTENER_MS, 1);
    if (progreso >= 1) {
      gestoBloqueado = true;
      mostrarCapitulo(capitulo + (g === 'abierta' ? 1 : -1));
    }
  }
  $('gestoIcono').textContent = g === 'puno' ? '✊' : entrada.pellizco ? '🤏' : '✋';
  anillo.style.strokeDashoffset = 119.4 * (1 - progreso);
  $('gesto').style.opacity = entrada.mano ? 1 : 0.35;
}

// =====================================================================
// 5. MEDIAPIPE: detección de la mano
// =====================================================================
const video = $('video'), lienzoManos = $('manos'), ctxManos = lienzoManos.getContext('2d');
const CONEXIONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
let detector = null, ultimoTiempoVideo = -1, pellizcoPrevio = false;

async function iniciarMediaPipe() {
  $('camara').hidden = false;
  $('camEstado').textContent = 'cargando modelo…';
  const { HandLandmarker, FilesetResolver } = await import(MP_URL);
  const archivos = await FilesetResolver.forVisionTasks(`${MP_URL}/wasm`);
  const opciones = delegate => ({
    baseOptions: { modelAssetPath: MODELO_MANO, delegate },
    runningMode: 'VIDEO', numHands: 1,
    minHandDetectionConfidence: 0.6, minTrackingConfidence: 0.5
  });
  try { detector = await HandLandmarker.createFromOptions(archivos, opciones('GPU')); }
  catch { detector = await HandLandmarker.createFromOptions(archivos, opciones('CPU')); }

  $('camEstado').textContent = 'pidiendo cámara…';
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
  await video.play();
  $('camEstado').textContent = 'muestra tu mano';
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function detectarMano() {
  if (!detector || video.readyState < 2 || video.currentTime === ultimoTiempoVideo) return;
  ultimoTiempoVideo = video.currentTime;
  const r = detector.detectForVideo(video, performance.now());

  const w = lienzoManos.clientWidth * devicePixelRatio, h = lienzoManos.clientHeight * devicePixelRatio;
  if (lienzoManos.width !== w) { lienzoManos.width = w; lienzoManos.height = h; }
  ctxManos.clearRect(0, 0, w, h);

  if (!r.landmarks || !r.landmarks.length) {
    entrada.mano = false; entrada.pellizco = entrada.abierta = entrada.puno = false;
    $('camEstado').textContent = 'muestra tu mano';
    return;
  }
  const lm = r.landmarks[0];
  entrada.mano = true;
  $('camEstado').textContent = 'mano detectada';

  // posición de control: centro de la palma (landmark 9), en espejo
  entrada.x += ((1 - lm[9].x) - entrada.x) * 0.35;
  entrada.y += (lm[9].y - entrada.y) * 0.35;

  // clasificación de gestos
  const tamano = dist(lm[0], lm[9]) || 1e-3;
  const extendidos = [[8, 6], [12, 10], [16, 14], [20, 18]]
    .filter(([punta, art]) => dist(lm[punta], lm[0]) > dist(lm[art], lm[0]) * 1.08).length;
  const razonPellizco = dist(lm[4], lm[8]) / tamano;
  entrada.pellizco = pellizcoPrevio ? razonPellizco < 0.45 : razonPellizco < 0.3;   // histéresis
  entrada.abierta = extendidos === 4 && !entrada.pellizco;
  entrada.puno = extendidos === 0 && !entrada.pellizco;
  if (entrada.pellizco && !pellizcoPrevio) alIniciarPellizco();
  pellizcoPrevio = entrada.pellizco;

  // dibujar esqueleto
  ctxManos.lineWidth = 2 * devicePixelRatio;
  ctxManos.strokeStyle = entrada.pellizco ? '#ffd36b' : '#5fe0d0';
  for (const [a, b] of CONEXIONES) {
    ctxManos.beginPath();
    ctxManos.moveTo(lm[a].x * w, lm[a].y * h);
    ctxManos.lineTo(lm[b].x * w, lm[b].y * h);
    ctxManos.stroke();
  }
  ctxManos.fillStyle = '#fff';
  for (const p of lm) { ctxManos.beginPath(); ctxManos.arc(p.x * w, p.y * h, 2.5 * devicePixelRatio, 0, 7); ctxManos.fill(); }
}

// =====================================================================
// 6. BUCLE PRINCIPAL
// =====================================================================
const reloj = new THREE.Clock();
let rotY = 0, rotX = 0;

function disposicion() {
  // devuelve cuántas cápsulas mostrar, su largo y la apertura del abanico
  const c = CAPITULOS[capitulo];
  if (capitulo === 4) { const g = GENERACIONES[generacion]; return { n: g.n, largo: g.largo, apertura: g.n > 1 ? 0.9 : 0 }; }
  if (capitulo === 3) return { n: 6, largo: 1, apertura: abanicoAbierto };
  return { n: c.n, largo: c.n === 1 && capitulo >= 5 ? 1.35 : 1, apertura: 0 };
}

function animar() {
  const dt = Math.min(reloj.getDelta(), 0.05);
  const t = reloj.elapsedTime;
  const ahora = performance.now();

  if (modoMano) { detectarMano(); procesarGestosSostenidos(ahora); }

  // interacción continua por capítulo
  const c = CAPITULOS[capitulo];
  if (c.pellizco === 'abanico' && pellizcando()) abanicoAbierto = Math.min(1, abanicoAbierto + dt * 0.9);
  if (c.pellizco === 'anios') {
    if (entrada.mano) anio = Math.max(0, Math.min(5, (entrada.x - 0.15) / 0.7 * 5));
    else if (pellizcando()) anio = (anio + dt * 0.8) % 5.0001;
  }
  actualizarDato();

  // rotación del mundo: mano > arrastre > deriva suave
  let objY, objX;
  if (entrada.mano) { objY = (entrada.x - 0.5) * 1.4; objX = (entrada.y - 0.5) * 0.5; }
  else if (entrada.arrastrando) { objY = (entrada.mouseX - 0.5) * 1.6; objX = (entrada.mouseY - 0.5) * 0.5; }
  else { objY = Math.sin(t * 0.15) * 0.25; objX = 0; }
  rotY += (objY - rotY) * 0.06; rotX += (objX - rotX) * 0.06;
  mundo.rotation.set(rotX, rotY, 0);

  // piel
  ondularCapa(piel, t); ondularCapa(tejido, t * 0.7);
  piel.material.opacity += ((capitulo === 0 ? 0.5 : 0.3) - piel.material.opacity) * 0.05;

  // cápsulas
  const d = disposicion();
  const separacion = THREE.MathUtils.degToRad(70) * d.apertura;
  capsulas.forEach((cap, i) => {
    const visible = i < d.n;
    const objetivoAng = d.n > 1 ? (i - (d.n - 1) / 2) * (separacion / (d.n - 1)) : 0;
    cap.angulo += (objetivoAng - cap.angulo) * 0.08;
    cap.escala += ((visible ? 1 : 0) - cap.escala) * 0.08;
    cap.largo += (d.largo - cap.largo) * 0.08;
    cap.pivote.rotation.y = cap.angulo;
    cap.pivote.scale.set(Math.max(cap.escala * cap.largo, 1e-4), Math.max(cap.escala, 1e-4), Math.max(cap.escala, 1e-4));
    cap.pivote.position.y = Math.sin(t * 1.2 + i) * 0.015;
    const brillo = (c.pellizco === 'liberar' && pellizcando()) ? 2.2 : 0.6 + Math.sin(t * 2 + i) * 0.15;
    cap.nucleo.material.emissiveIntensity += (brillo - cap.nucleo.material.emissiveIntensity) * 0.1;
  });

  // emisión de hormona
  let tasa = c.emision;
  if (c.pellizco === 'liberar' && pellizcando()) tasa = 7;
  if (c.pellizco === 'anios') tasa = anio < 1.5 ? 4 : 2;
  acumEmision += tasa;
  const n = Math.floor(acumEmision); acumEmision -= n;
  if (n) emitir(n);
  actualizarParticulas();

  if (audio) audio.filtro.frequency.value += ((pellizcando() ? 1800 : 500) - audio.filtro.frequency.value) * 0.05;

  renderer.render(scene, camera);
  requestAnimationFrame(animar);
}

// =====================================================================
// 7. INICIO
// =====================================================================
function comenzar(conMano) {
  modoMano = conMano;
  iniciarAudio();
  $('inicio').style.display = 'none';
  hud.hidden = false;
  $('teclas').hidden = false;
  if (conMano) {
    $('gesto').hidden = false;
    iniciarMediaPipe().catch(err => {
      console.warn(err);
      modoMano = false;
      $('camEstado').textContent = 'sin cámara: usa el teclado';
      $('gesto').hidden = true;
      mostrarCapitulo(capitulo, false);
    });
  }
  mostrarCapitulo(0, false);
}
$('btnCamara').onclick = () => comenzar(true);
$('btnTeclado').onclick = () => comenzar(false);

animar();
