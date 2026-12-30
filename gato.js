/* O gatinho vivo: anda, corre, pula, descansa, reage ao toque e ronrona com carinho. */
const Gato = (() => {
const $ = s => document.querySelector(s);
const calmo = document.documentElement.classList.contains("parado"); // só para quem tocar em "Pausar animações"
const gato = $("#gato"), balao = $("#balao"), corpo = $("#carinho"), rosto = $("#rosto"), brilho = $("#brilho");
const sorteio = (a, b) => a + Math.random() * (b - a), limite = (v, a, b) => Math.max(a, Math.min(b, v));
const classe = (n, liga) => gato.classList.toggle(n, liga);

let L, A, w, h, x = 0, y = 0, alvo = null, vel = 0, chegada = null, pulo = null;
// Ritmo em "larguras do gato por segundo": passeio calmo e corrida só para o bote
const PASSEIO = .5, CORRIDA = 4;
let ritmo = PASSEIO;
function irPara(px, r = PASSEIO, aoChegar = null) { alvo = px; ritmo = r; chegada = aoChegar; }
function parar() { alvo = null; chegada = null; }
let carinho = false, rolando = false, ultimaInteracao = performance.now(), proximaAcao = 0, acao = "", tAcao;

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

/* Ronronar: som criado na hora, sem arquivo de áudio.
   Um sopro macio que vibra devagar e sobe e desce como respiração, em tons que o celular consegue tocar. */
let ctx, volume, mudo = false; const sons = {};
try { mudo = localStorage.getItem("mudo") === "true"; } catch {}
function gerarRonronado(taxa) {
  const dur = 3.6, d = new Float32Array(Math.round(dur * taxa)), meio = d.length / 2;
  const tons = [[230, 60, .45], [460, 110, 1], [720, 170, 1.1]].map(([f, larg, v]) => { const r = Math.exp(-Math.PI * larg / taxa); return { c: 2 * r * Math.cos(2 * Math.PI * f / taxa), r2: r * r, v: v * (1 - r), y1: 0, y2: 0 }; });
  let fase = 0, ritmo = 23, macio = 0, macio2 = 0, pico = 0; const alisa = 1 - Math.exp(-2 * Math.PI * 1300 / taxa);
  for (let i = 0; i < d.length; i++) {
    const solta = i >= meio, parte = (i % meio) / meio;
    fase += ritmo / taxa; if (fase >= 1) { fase -= 1; ritmo = (solta ? 21.5 : 24) * (.97 + Math.random() * .06); }
    const vibra = .22 + .78 * Math.pow(.5 - .5 * Math.cos(2 * Math.PI * fase), 1.6); // ondinha arredondada, sem estalo
    const sopro = Math.random() * 2 - 1; let s = 0;
    for (const t of tons) { const y = sopro + t.c * t.y1 - t.r2 * t.y2; t.y2 = t.y1; t.y1 = y; s += y * t.v; }
    macio += (s - macio) * alisa; macio2 += (macio - macio2) * alisa;
    d[i] = macio2 * vibra * Math.pow(Math.sin(Math.PI * parte), .8) * (solta ? 1 : .7); pico = Math.max(pico, Math.abs(d[i]));
  }
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / pico * 2.4) * .9;
  return d;
}
function prepararSom() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const d = gerarRonronado(ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d);
  const som = ctx.createBufferSource(); som.buffer = b; som.loop = true; volume = ctx.createGain(); volume.gain.value = 0;
  som.connect(volume).connect(ctx.destination); som.start();
}
function ligarSom() {
  if (mudo) return;
  try { prepararSom(); ctx.resume(); volume.gain.cancelScheduledValues(ctx.currentTime); volume.gain.setTargetAtTime(.8, ctx.currentTime, .3); } catch {}
}
/* Passinhos e pulo: toques curtos e baixos, um pouco diferentes a cada vez */
function gerarToque(taxa, dur, f0, f1, ar, ataque) { // tom que desliza de f0 a f1 com um sopro abafado
  const d = new Float32Array(Math.round(dur * taxa)); let fase = 0, a = 0, b = 0, pico = 0; const alisa = 1 - Math.exp(-2 * Math.PI * 1100 / taxa);
  for (let i = 0; i < d.length; i++) {
    const t = i / d.length; fase += (f0 + (f1 - f0) * t) / taxa; a += (Math.random() * 2 - 1 - a) * alisa; b += (a - b) * alisa;
    d[i] = (Math.sin(2 * Math.PI * fase) * (1 - ar) + b * 3 * ar) * Math.min(1, t / ataque) * Math.pow(1 - t, 3); pico = Math.max(pico, Math.abs(d[i]));
  }
  for (let i = 0; i < d.length; i++) d[i] *= .9 / pico;
  return d;
}
let ultimoToque = 0;
function tocar(nome, vol) {
  if (mudo || !ctx || ctx.state !== "running" || document.hidden) return;
  const agora = ctx.currentTime; if (nome === "passo") { if (agora - ultimoToque < .06) return; ultimoToque = agora; }
  if (!sons[nome]) { const d = gerarToque(ctx.sampleRate, ...{ passo: [.075, 520, 330, .55, .06], salto: [.2, 330, 640, .45, .25], pouso: [.13, 430, 210, .5, .04] }[nome]); sons[nome] = ctx.createBuffer(1, d.length, ctx.sampleRate); sons[nome].getChannelData(0).set(d); }
  const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = sons[nome]; s.playbackRate.value = sorteio(.9, 1.12); v.gain.value = vol * sorteio(.8, 1); s.connect(v);
  if (ctx.createStereoPanner) { const lado = ctx.createStereoPanner(); lado.pan.value = limite((x + w / 2) / L * 2 - 1, -1, 1) * .5; v.connect(lado).connect(ctx.destination); } else v.connect(ctx.destination);
  s.start();
}
function silenciar(liga) { mudo = liga; try { localStorage.setItem("mudo", liga); } catch {} if (liga) desligarSom(); else liberarSom(); }
// O celular só libera som quando o dedo sai da tela: o primeiro toque em qualquer lugar já deixa pronto
function liberarSom() { try { prepararSom(); ctx.resume().then(() => { if (ctx.state === "running") for (const ev of ["pointerup", "touchend", "click"]) removeEventListener(ev, liberarSom, true); }); } catch {} }
for (const ev of ["pointerup", "touchend", "click"]) addEventListener(ev, liberarSom, true);
function desligarSom() { if (ctx) { volume.gain.cancelScheduledValues(ctx.currentTime); volume.gain.setTargetAtTime(0, ctx.currentTime, .5); } }
document.addEventListener("visibilitychange", () => { if (document.hidden) { pararCarinho(); ctx?.suspend(); } else ctx?.resume(); });

/* Carinho */
let tCarinho, esfregou = 0, ultimoCoracao = 0;
const RONRONS = ["Prrrr...", "Prrrr... que delícia!", "Prrrr... mais um pouquinho!"]; let nRon = 0;
function fazerCarinho(som) {
  clearTimeout(tCarinho); interagiu();
  if (som) { ligarSom(); }
  if (carinho) return;
  carinho = true; parar(); vel = 0; encerrarAcao(); classe("ronrona", true); falar(RONRONS[nRon++ % RONRONS.length], 2600);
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
corpo.addEventListener("pointerup", () => { if (carinho) ligarSom(); pararCarinho(2600); }); // segue ronronando um pouco depois do carinho
corpo.addEventListener("pointercancel", () => pararCarinho(1100));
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
  const [a, b] = limites(), px = e.clientX, py = e.clientY; irPara(limite(px - w / 2, a, b), CORRIDA, () => bote(px, py));
});

/* Comportamentos quando ninguém mexe nele */
function encerrarAcao() { clearTimeout(tAcao); if (acao) classe(acao, false); acao = ""; }
function iniciarAcao(n, ms) { encerrarAcao(); acao = n; classe(n, true); if (ms) tAcao = setTimeout(encerrarAcao, ms); }
function decidir(agora) {
  proximaAcao = agora + sorteio(1800, 3400);
  if (acao === "dorme") return encerrarAcao();
  const s = Math.random(), quieto = agora - ultimaInteracao;
  if (quieto > 90000 && s < .12) { iniciarAcao("dorme"); proximaAcao = agora + 9000; return; } // cochilo curto, acorda sozinho
  if (s < .36 && visitarFoto()) return;
  if (s < .8) { // passeio longo, atravessando a tela
    const [a, b] = limites(), paraDireita = x - a < (b - a) * .3 || (b - x > (b - a) * .3 && Math.random() < .5);
    return irPara(lugarPerto(paraDireita ? sorteio(Math.min(b, x + (b - a) * .3), b) : sorteio(a, Math.max(a, x - (b - a) * .3))));
  }
  iniciarAcao(...[["lambe", 2900], ["boceja", 1700], ["espreguica", 1900], ["curioso", 1800]][Math.floor(Math.random() * 4)]);
}

/* Fotos: ele vai até uma pulseira, olha e encosta a patinha */
let ultimaFoto = null, ultimaFala = 0;
function fotosVisiveis() {
  return [...document.querySelectorAll(".produto:not([hidden]) .foto,.carta:last-child .foto")].filter(f => {
    const q = f.getBoundingClientRect(); return Math.min(q.bottom, A) - Math.max(q.top, 70) > 110 && q.right > 40 && q.left < L - 40;
  });
}
function visitarFoto(foto) {
  const todas = fotosVisiveis(); foto ||= todas.filter(f => f !== ultimaFoto)[Math.floor(Math.random() * Math.max(1, todas.length - 1))] || todas[0];
  if (!foto) return false;
  const q = foto.getBoundingClientRect(), [a, b] = limites();
  const px = lugarPerto(limite(q.left + q.width * sorteio(.25, .75) - w / 2, a, b)), meio = px + w / 2;
  if (meio < q.left - w * .4 || meio > q.right + w * .4) return false;
  ultimaFoto = foto; irPara(px, PASSEIO, () => brincarComFoto(foto)); return true;
}
function brincarComFoto(foto) {
  const q = foto.getBoundingClientRect(); if (!foto.isConnected || q.bottom < 80 || q.top > A - 40) return;
  const fx = limite(x + w * .5, q.left + 24, q.right - 24);
  olhar(q.left + q.width / 2, Math.max(q.top, 70) + q.height * .4); proximaAcao = performance.now() + 4200;
  if (performance.now() - ultimaFala > 16000) { ultimaFala = performance.now(); falar(["Olha que linda!", "Gostei dessa!", "Posso brincar?", "Quero essa!"][Math.floor(Math.random() * 4)], 2600); }
  if (q.bottom < y + h * .15) { // a foto está acima: um pulinho para alcançar
    const alto = limite((y - q.bottom + h * .35) / h, .4, 1.7);
    iniciarAcao("curioso", 900);
    setTimeout(() => { if (carinho || rolando || alvo !== null || pulo) return; pular(x, chao, alto); setTimeout(() => encostar(foto, fx, foto.getBoundingClientRect().bottom - 26), pulo.dur * 480); }, 950);
  } else { iniciarAcao("patinha", 2100); setTimeout(() => { if (acao === "patinha") encostar(foto, x + w * .82, y + h * .5); }, 700); }
}
function encostar(foto, px, py) {
  const img = foto.querySelector("img"), q = foto.getBoundingClientRect(); if (!img) return;
  img.animate([{ transform: "none" }, { transform: "scale(1.07) rotate(-1.6deg)" }, { transform: "scale(1.05) rotate(1.2deg)" }, { transform: "scale(1.02) rotate(-.5deg)" }, { transform: "none" }], { duration: 1300, easing: "ease-in-out" });
  const m = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); m.setAttribute("viewBox", "0 0 24 24"); m.setAttribute("aria-hidden", "true"); m.classList.add("marca-pata");
  p.setAttribute("d", "M12 12c-3 0-6 3-6 6 0 2 2 3 6 3s6-1 6-3c0-3-3-6-6-6ZM5 9a2 2.6 0 1 0 .1 0ZM9.500 3.500a2 2.700 0 1 0 .1 0ZM14.500 3.500a2 2.700 0 1 0 .1 0ZM19 9a2 2.600 0 1 0 .1 0Z"); m.append(p);
  m.style.left = limite(px - q.left, 20, q.width - 20) + "px"; m.style.top = limite(py - q.top, 20, q.height - 20) + "px"; foto.append(m);
  m.animate([{ opacity: 0, transform: "scale(.5) rotate(-12deg)" }, { opacity: .9, transform: "scale(1) rotate(-12deg)", offset: .15 }, { opacity: .9, transform: "scale(1) rotate(-12deg)", offset: .6 }, { opacity: 0, transform: "scale(1) rotate(-12deg)" }], { duration: 2200 }).onfinish = () => m.remove();
}
// Quando alguém para o mouse numa foto, ele vem ver também
let tFoto, ultimaVisita = 0;
document.addEventListener("pointerover", e => {
  if (e.pointerType !== "mouse") return; const alvoFoto = e.target.closest?.(".abrir,.carta:last-child"); clearTimeout(tFoto); if (!alvoFoto) return;
  tFoto = setTimeout(() => { if (calmo || carinho || rolando || pulo || performance.now() - ultimaVisita < 9000) return; ultimaVisita = performance.now(); encerrarAcao(); visitarFoto(alvoFoto.querySelector(".foto")); }, 700);
}, { passive: true });

/* Rolagem: ele termina o passo e espera parado; as outras animações continuam */
let tRola, inicioTrilha = 0;
addEventListener("scroll", () => {
  interagiu(); clearTimeout(tRola); tRola = setTimeout(sossegar, 700);
  if (calmo || carinho || rolando) return;
  rolando = true;
  if (alvo !== null) { const [a, b] = limites(); irPara(limite(x + vel * .12, a, b), ritmo); }
}, { passive: true });
function sossegar() {
  rolando = false; if (carinho) return;
  if (calmo) { x = lugarPerto(x); y = chao(); return pintar(); }
  proximaAcao = Math.max(proximaAcao, performance.now() + 1200);
  if (!pulo && alvo === null && !livre(x, chao())) irPara(lugarPerto(x)); // só sai se estiver na frente de um botão
}

/* Movimento */
function pular(px, destino, alto, fim) { pulo = { x0: x, y0: y, px, destino, alto, fim, t: 0, dur: .5 + alto * .14 }; parar(); vel = 0; if (acao) encerrarAcao(); tocar("salto", .22); }
let virado = 1, pose = "", viraAte = 0, descansaAte = 0;
function posar(p) { if (p === pose) return; pose = p; classe("lado", p !== "senta"); classe("pula", p === "pula"); }
function pintar() { gato.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`; gato.style.setProperty("--lado", virado); if (balao.classList.contains("fala")) ajeitarBalao(); }

/* Patas: cada uma apoia no chão enquanto o corpo avança e depois se ergue para o próximo passo.
   A fase avança com a distância percorrida, por isso a pata apoiada não escorrega. */
const patas = ["tras-perto", "frente-perto", "tras-longe", "frente-longe"].map((n, i) => ({
  tracos: document.querySelectorAll(`[data-pata="${n}"]`), qx: [56, 132, 66, 122][i], qy: i < 2 ? 143 : 141, solo: i < 2 ? 175 : 172, dobra: i % 2 ? 1 : -1,
  anda: [0, .25, .5, .75][i], trota: [0, .5, .5, 0][i]
}));
const tronco = $(".tronco"), cabecaLado = $(".cabeca-lado"), OSSO = 19, TAU = Math.PI * 2;
let fase = 0, passadaAtual = 58;
function desenharPata(p, dx, dy) {
  const pe = { x: p.qx + dx, y: p.solo - dy }, vx = pe.x - p.qx, vy = pe.y - p.qy, d = Math.min(Math.hypot(vx, vy), OSSO * 2 - .5), sobra = Math.sqrt(OSSO * OSSO - d * d / 4);
  const jx = p.qx + vx / 2 + (vy / d) * sobra * p.dobra, jy = p.qy + vy / 2 - (vx / d) * sobra * p.dobra; // joelho
  const cx = 2 * jx - (p.qx + pe.x) / 2, cy = 2 * jy - (p.qy + pe.y) / 2, m = .62;
  const linha = `M${p.qx} ${p.qy}Q${((p.qx + pe.x) / 2 * (1 - m) + cx * m).toFixed(1)} ${((p.qy + pe.y) / 2 * (1 - m) + cy * m).toFixed(1)} ${pe.x.toFixed(1)} ${pe.y.toFixed(1)}l4 .5`;
  p.tracos.forEach(t => t.setAttribute("d", linha));
}
function passos(px) {
  const v = Math.abs(vel) / w, corre = limite((v - .8) / .9, 0, 1), forca = limite(v / .22, 0, 1);
  passadaAtual = 42 + corre * 44 + Math.max(0, v - 1.7) * 36; fase = (fase + px * 200 / w / passadaAtual) % 1;
  const apoio = .66 - corre * .2, meia = Math.min(passadaAtual * apoio / 2, 17) * forca;
  patas.forEach((p, i) => {
    const f = (fase + p.anda + (p.trota - p.anda) * corre + 1) % 1; let dx, dy = 0;
    if (i % 2 === 0 && p.antes > apoio && f < apoio && forca > .3) tocar("passo", i ? .1 : .15); // som só nas patas de trás, para um ritmo calmo
    p.antes = f;
    if (f < apoio) dx = meia - 2 * meia * (f / apoio);
    else { const s = (f - apoio) / (1 - apoio), suave = s * s * (3 - 2 * s); dx = -meia + 2 * meia * suave; dy = Math.sin(Math.PI * s) * (6.5 + corre * 4) * forca; }
    desenharPata(p, dx, dy);
  });
  tronco.setAttribute("transform", `translate(0 ${(20 + Math.cos(fase * TAU * 2) * (.9 + corre * 1.8) * forca).toFixed(2)}) rotate(${(Math.sin(fase * TAU) * .8 * forca).toFixed(2)} 95 140)`);
  cabecaLado.setAttribute("transform", `translate(${(Math.sin(fase * TAU * 2) * 1.3 * forca).toFixed(2)} ${(Math.cos(fase * TAU * 2 + .9) * 1.1 * forca).toFixed(2)})`);
}
function patasNoAr(t) { // estica no impulso e recolhe para pousar
  const e = Math.sin(Math.PI * Math.min(1, t * 1.25));
  patas.forEach((p, i) => desenharPata(p, (i % 2 ? 1 : -1) * 17 * e, 3 + 8 * e));
}

let antes = performance.now();
function quadro(agora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, Math.max(0, (agora - antes) / 1000)); antes = agora; const xa = x, ya = y;
  if (pulo) {
    const p = pulo; p.t = Math.min(1, p.t + dt / p.dur); const yf = p.destino();
    x = p.x0 + (p.px - p.x0) * p.t; y = p.y0 + (yf - p.y0) * p.t - Math.sin(Math.PI * p.t) * h * p.alto;
    gato.style.setProperty("--giro", limite((y - ya) / Math.max(dt, .001) / 30, -20, 20).toFixed(1) + "deg"); posar("pula"); patasNoAr(p.t);
    if (p.t === 1) { pulo = null; tocar("pouso", .26); gato.style.setProperty("--giro", "0deg"); posar("senta"); proximaAcao = agora + 1800; p.fim?.(); }
  } else {
    y = chao();
    if (!carinho && alvo !== null) {
      const dx = alvo - x, lado = Math.sign(dx), longe = Math.abs(dx);
      if (longe < 1.2 && Math.abs(vel) < w * .2) {
        const fim = chegada; parar(); vel = 0; passos(0); descansaAte = agora + 450; proximaAcao = agora + sorteio(1300, 3000);
        if (fim) setTimeout(() => { if (alvo === null && !pulo && !carinho && !rolando) fim(); }, 480);
      } else if (agora >= viraAte) {
        const contra = Math.abs(vel) > 4 && Math.sign(vel) !== lado;
        if (!contra && virado !== lado && longe > 3) { virado = lado; vel = 0; viraAte = agora + (ritmo === PASSEIO ? 420 : 160); posar("senta"); } // vira de frente antes de voltar
        else {
          const ac = w * (ritmo === PASSEIO ? .55 : ritmo === CORRIDA ? 7 : 3.2), ideal = contra ? 0 : lado * Math.min(w * ritmo, Math.sqrt(2 * ac * longe) + 2), falta = ideal - vel;
          vel += Math.sign(falta) * Math.min(Math.abs(falta), ac * (Math.abs(ideal) < Math.abs(vel) ? 2 : 1) * dt);
          let px = vel * dt; if (Math.abs(px) > longe && Math.sign(px) === lado) { px = dx; vel *= .5; }
          x += px; posar("anda"); passos(Math.abs(px));
        }
      }
    } else {
      if (carinho || agora > descansaAte) posar("senta"); // fica um instante em pé antes de sentar
      if (!carinho && !rolando && agora > proximaAcao && !document.querySelector("dialog[open]")) decidir(agora);
    }
  }
  liberarBotoes(agora);
  if (x !== xa || y !== ya || !gato.style.transform || viraAte > agora - 60) pintar();
}
function bote(cx, cy) {
  const alto = limite((y + h * .3 - cy) / h, .5, 2.4);
  pular(x, chao, alto, () => { alegrar(); irPara(lugarPerto(x)); });
  setTimeout(() => coracoes(cx, cy, 3), pulo.dur * 480);
}

medir();
y = chao(); inicioTrilha = L > 820 ? Math.max(40, (L - 1240) / 2 + 80) : 20;
x = calmo ? inicioTrilha : -w; if (!calmo) { irPara(inicioTrilha, .9); }
pintar(); passos(0); proximaAcao = antes + 5000;
addEventListener("resize", () => { medir(); const [a, b] = limites(); x = limite(x, a, b); if (!rolando) parar(); pulo = null; y = chao(); pintar(); });
if (!calmo) requestAnimationFrame(quadro); else document.fonts?.ready.then(sossegar);
return { falar, alegrar, acenar, coracoes, centro, silenciar, get mudo() { return mudo; } };
})();
