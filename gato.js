/* O gatinho vivo: anda, corre, pula, descansa, reage ao toque e ronrona com carinho. */
const Gato = (() => {
const $ = s => document.querySelector(s);
const calmo = document.documentElement.classList.contains("parado"); // só para quem tocar em "Pausar animações"
const gato = $("#gato"), balao = $("#balao"), corpo = $("#carinho"), rosto = $("#rosto"), brilho = $("#brilho");
const sorteio = (a, b) => a + Math.random() * (b - a), limite = (v, a, b) => Math.max(a, Math.min(b, v));
const classe = (n, liga) => gato.classList.toggle(n, liga);

let L, A, w, h, x = 0, y = 0, alvo = null, rapido = false, pulo = null;
let carinho = false, caca = null, rolando = false, ultimaInteracao = performance.now(), proximaAcao = 0, acao = "", tAcao;

function medir() {
  L = document.documentElement.clientWidth; A = innerHeight; w = L <= 820 || A < 520 ? 78 : 132; h = w * 1.05;
  gato.style.width = w + "px";
}
const chao = () => A - h - 4;
const limites = () => [8, L - w - 8];

/* Procura um lugar para sentar sem tampar botões nem preços */
function livre(px, py) {
  for (const fx of [.15, .5, .85]) for (const fy of [.15, .5, .85]) {
    const e = document.elementsFromPoint(px + w * fx, py + h * fy).find(n => !gato.contains(n));
    if (e && e.closest("a,button:not(.abrir),.valor,.carta,h1,h2")) return false;
  }
  return true;
}
function lugarPerto(px, py = chao()) {
  const [a, b] = limites(); px = limite(px, a, b);
  for (let d = 0; d < L; d += 24) for (const c of [px + d, px - d]) if (c >= a && c <= b && livre(c, py)) return c;
  return px;
}

/* Se ele passar na frente de um botão, o toque vai para o botão */
let ultimaChecagem = 0;
function liberarBotoes(agora) {
  if (carinho || agora - ultimaChecagem < 120) return; ultimaChecagem = agora;
  let tampa = false;
  for (const fx of [.05, .35, .65, .95]) for (const fy of [.05, .5, .95]) {
    const e = document.elementsFromPoint(x + w * fx, y + h * fy).find(n => !gato.contains(n));
    if (e && e.closest("a,button:not(.abrir)")) tampa = true;
  }
  corpo.style.pointerEvents = tampa ? "none" : "";
}

/* Fala */
let tFala;
function falar(t, ms = 5000) { balao.textContent = t; ajeitarBalao(); balao.classList.add("fala"); clearTimeout(tFala); tFala = setTimeout(() => balao.classList.remove("fala"), ms); }
function ajeitarBalao() {
  const bw = balao.offsetWidth, bh = balao.offsetHeight; let bx, by;
  by = h * .12;
  if (x + w + bw + 14 < L) bx = w + 6; else if (x > bw + 14) bx = -bw - 6;
  else { bx = limite(w / 2 - bw / 2, 8 - x, L - bw - 8 - x); by = -bh - 8; }
  balao.style.left = bx + "px"; balao.style.top = by + "px";
}

/* Corações e marcas */
const NS = "http://www.w3.org/2000/svg";
function coracoes(cx, cy, n = 7) {
  if (calmo) return;
  for (let i = 0; i < n; i++) {
    const c = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); c.setAttribute("viewBox", "0 0 24 24"); c.setAttribute("aria-hidden", "true");
    p.setAttribute("d", "M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11Z"); c.append(p); c.classList.add("voa"); c.style.left = cx - 13 + "px"; c.style.top = cy - 13 + "px"; document.body.append(c);
    const dx = sorteio(-85, 85), dy = -sorteio(70, 190);
    c.animate([{ transform: "scale(.3)", opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(1.2) rotate(${dx / 4}deg)`, opacity: 0 }], { duration: sorteio(900, 1400), easing: "ease-out" }).onfinish = () => c.remove();
  }
}
const centro = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* Ronronar: som criado na hora, sem arquivo de áudio */
let ctx, volume;
function ligarSom() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const dur = 2.4, taxa = ctx.sampleRate, b = ctx.createBuffer(1, dur * taxa, taxa), d = b.getChannelData(0); let marrom = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / taxa, sopro = t < dur / 2; // inspira mais grave, expira mais forte
        const f = sopro ? 25 : 27.5, fase = (t * f) % 1, onda = Math.sin(Math.PI * (t % (dur / 2)) / (dur / 2)) ** .6;
        marrom = marrom * .93 + (Math.random() * 2 - 1) * .07;
        d[i] = (marrom * 3 + Math.sin(2 * Math.PI * (sopro ? 105 : 130) * t) * .35) * Math.exp(-fase * 5) * onda * (sopro ? .7 : 1);
      }
      const som = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(); som.buffer = b; som.loop = true;
      filtro.type = "lowpass"; filtro.frequency.value = 900; volume = ctx.createGain(); volume.gain.value = 0;
      som.connect(filtro).connect(volume).connect(ctx.destination); som.start();
    }
    ctx.resume(); volume.gain.cancelScheduledValues(ctx.currentTime); volume.gain.setTargetAtTime(.55, ctx.currentTime, .15);
  } catch {}
}
function desligarSom() { if (ctx) { volume.gain.cancelScheduledValues(ctx.currentTime); volume.gain.setTargetAtTime(0, ctx.currentTime, .25); } }
document.addEventListener("visibilitychange", () => { if (document.hidden) { pararCarinho(); ctx?.suspend(); } });

/* Carinho */
let tCarinho, esfregou = 0, ultimoCoracao = 0;
const RONRONS = ["Prrrr...", "Prrrr... que delícia!", "Prrrr... mais um pouquinho!"]; let nRon = 0;
function fazerCarinho(som) {
  clearTimeout(tCarinho); interagiu();
  if (som) { ligarSom(); }
  if (carinho) return;
  carinho = true; alvo = null; caca = null; encerrarAcao(); classe("ronrona", true); falar(RONRONS[nRon++ % RONRONS.length], 2600);
}
function pararCarinho(espera = 0) {
  clearTimeout(tCarinho);
  tCarinho = setTimeout(() => { if (!carinho) return; carinho = false; classe("ronrona", false); desligarSom(); rosto.removeAttribute("transform"); proximaAcao = performance.now() + 2500; }, espera);
}
corpo.addEventListener("pointerdown", e => { corpo.setPointerCapture(e.pointerId); fazerCarinho(true); navigator.vibrate?.([18, 40, 18, 40, 18, 40, 18]); const [cx, cy] = centro(corpo); coracoes(cx, cy - h * .3, 3); });
corpo.addEventListener("pointermove", e => {
  const apertado = e.buttons > 0; if (!apertado && e.pointerType !== "mouse") return;
  esfregou += Math.abs(e.movementX) + Math.abs(e.movementY);
  if (!apertado && esfregou < 60) return; // com o mouse, basta passar por cima dele algumas vezes
  fazerCarinho(apertado); if (!apertado) pararCarinho(900);
  const agora = performance.now();
  if (esfregou > 90 && agora - ultimoCoracao > 260) { esfregou = 0; ultimoCoracao = agora; coracoes(e.clientX, e.clientY - 20, 1); if (apertado) navigator.vibrate?.(22); }
});
for (const ev of ["pointerup", "pointercancel"]) corpo.addEventListener(ev, () => pararCarinho(1100));
corpo.addEventListener("pointerleave", () => esfregou = 0);
corpo.addEventListener("contextmenu", e => e.preventDefault());
corpo.addEventListener("click", e => { if (e.detail === 0) { fazerCarinho(true); pararCarinho(2200); } }); // teclado

/* Reações */
let tFeliz, tAtento, dedo = null;
function interagiu() { ultimaInteracao = performance.now(); if (acao === "dorme") { encerrarAcao(); proximaAcao = ultimaInteracao + 2500; } }
function alegrar() { interagiu(); encerrarAcao(); classe("feliz", false); void gato.offsetWidth; classe("feliz", true); clearTimeout(tFeliz); tFeliz = setTimeout(() => classe("feliz", false), 1300); }
function acenar() { iniciarAcao("acena", 2000); }
function olhar(cx, cy) {
  const [gx, gy] = [x + w / 2, y + h * .4], a = Math.atan2(cy - gy, cx - gx), f = Math.min(1, Math.hypot(cx - gx, cy - gy) / 160);
  brilho.setAttribute("transform", `translate(${Math.cos(a) * 3 * f} ${Math.sin(a) * 3.5 * f})`);
  rosto.setAttribute("transform", `translate(${Math.cos(a) * (carinho ? 9 : 5) * f} ${Math.sin(a) * 4 * f})`);
}
addEventListener("pointermove", e => olhar(e.clientX, e.clientY), { passive: true });
addEventListener("pointerdown", e => {
  if (gato.contains(e.target)) return;
  interagiu(); olhar(e.clientX, e.clientY); dedo = { x: e.clientX, y: e.clientY };
  if (acao) encerrarAcao();
  classe("atento", true); clearTimeout(tAtento); tAtento = setTimeout(() => classe("atento", false), 900);
}, { passive: true });
addEventListener("pointercancel", () => dedo = null);
addEventListener("pointerup", e => {
  if (!dedo || gato.contains(e.target)) return;
  const parado = Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y) < 10; dedo = null;
  if (!parado || calmo || carinho || e.target.closest("a,button,dialog,.carta,.produto")) return;
  // Toque num espaço vazio: ele corre até lá e dá um bote
  const [a, b] = limites(); caca = { x: e.clientX, y: e.clientY }; alvo = limite(e.clientX - w / 2, a, b); rapido = true;
});

/* Comportamentos quando ninguém mexe nele */
function encerrarAcao() { clearTimeout(tAcao); if (acao) classe(acao, false); acao = ""; }
function iniciarAcao(n, ms) { encerrarAcao(); acao = n; classe(n, true); if (ms) tAcao = setTimeout(encerrarAcao, ms); }
function decidir(agora) {
  proximaAcao = agora + sorteio(2200, 4200);
  if (agora - ultimaInteracao > 45000) { proximaAcao = agora + 12000; if (acao !== "dorme") iniciarAcao("dorme"); return; }
  const r = Math.random();
  if (r < .64) { const [a, b] = limites(); alvo = lugarPerto(limite(x + sorteio(.25, .8) * L * (Math.random() < .5 ? -1 : 1), a, b)); rapido = false; }
  else if (r < .75) iniciarAcao("lambe", 2900);
  else if (r < .83) iniciarAcao("boceja", 1700);
  else if (r < .92) iniciarAcao("espreguica", 1900);
  else iniciarAcao("curioso", 1800);
}

/* Rolagem: ele caminha junto, indo e voltando pela tela */
let tRola, rolagemAnterior = scrollY;
addEventListener("scroll", () => {
  const passo = scrollY - rolagemAnterior; rolagemAnterior = scrollY; if (!passo) return;
  interagiu(); clearTimeout(tRola); tRola = setTimeout(sossegar, 260);
  if (calmo || carinho) return;
  if (acao) encerrarAcao();
  rolando = true; caca = null; rapido = true;
  const vao = L - w - 16, volta = 2 * vao, t = ((inicioTrilha + scrollY * .75) % volta + volta) % volta;
  alvo = 8 + (t < vao ? t : volta - t);
}, { passive: true });
let inicioTrilha = 0;
function sossegar() {
  rolando = false; if (carinho) return;
  if (calmo) { x = lugarPerto(x); y = chao(); return pintar(); }
  if (!pulo) alvo = lugarPerto(alvo ?? x);
}

/* Movimento */
function pular(px, destino, alto, fim) { pulo = { x0: x, y0: y, px, destino, alto, fim, t: 0, dur: limite(Math.hypot(px - x, destino() - y) / 620, .45, .8) }; alvo = null; if (acao) encerrarAcao(); }
let virado = 1, pose = "";
function posar(p) { if (p === pose) return; pose = p; classe("lado", p !== "senta"); classe("anda", p === "anda"); classe("corre", p === "corre"); classe("pula", p === "pula"); }
function pintar() { gato.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; gato.style.setProperty("--lado", virado); if (balao.classList.contains("fala")) ajeitarBalao(); }
let antes = performance.now();
function quadro(agora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, (agora - antes) / 1000); antes = agora; const xa = x, ya = y;
  if (pulo) {
    const p = pulo; p.t = Math.min(1, p.t + dt / p.dur); const yf = p.destino();
    x = p.x0 + (p.px - p.x0) * p.t; y = p.y0 + (yf - p.y0) * p.t - Math.sin(Math.PI * p.t) * h * p.alto;
    if (Math.abs(p.px - p.x0) > 4) virado = Math.sign(p.px - p.x0);
    gato.style.setProperty("--giro", (limite((y - ya) / dt / 28, -24, 24)).toFixed(1) + "deg"); posar("pula");
    if (p.t === 1) { pulo = null; gato.style.setProperty("--giro", "0deg"); posar("senta"); proximaAcao = agora + 3000; p.fim?.(); }
  } else {
      y = chao();
      if (!carinho && alvo !== null) {
        const dx = alvo - x, longe = Math.abs(dx), v = rapido ? limite(longe * 3, 190, 760) : 85;
        if (longe <= v * dt + 1) {
          x = alvo; alvo = null; proximaAcao = agora + sorteio(900, 2600);
          if (caca) bote(); else if (!rolando) posar("senta");
        } else { virado = Math.sign(dx); x += virado * v * dt; posar(v > 230 ? "corre" : "anda"); }
      } else if (!rolando || carinho) { posar("senta"); if (!carinho && agora > proximaAcao && !document.querySelector("dialog[open]")) decidir(agora); }
  }
  liberarBotoes(agora);
  if (x !== xa || y !== ya || !gato.style.transform) pintar();
}
function bote() {
  const c = caca, alto = limite((y + h * .3 - c.y) / h, .5, 2.6); caca = null;
  pular(x, chao, alto, () => { alegrar(); alvo = lugarPerto(x); rapido = false; });
  pulo.dur = .45 + alto * .16; setTimeout(() => coracoes(c.x, c.y, 3), pulo.dur * 480);
}

medir();
y = chao(); inicioTrilha = L > 820 ? Math.max(40, (L - 1240) / 2 + 80) : 20;
x = calmo ? inicioTrilha : -w; if (!calmo) { alvo = inicioTrilha; rapido = true; }
pintar(); proximaAcao = antes + 5000;
addEventListener("resize", () => { medir(); const [a, b] = limites(); x = limite(x, a, b); alvo = null; pulo = null; y = chao(); pintar(); });
if (!calmo) requestAnimationFrame(quadro); else document.fonts?.ready.then(sossegar);
return { falar, alegrar, acenar, coracoes, centro };
})();
