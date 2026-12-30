(() => {
const $ = s => document.querySelector(s);
const calmo = document.documentElement.classList.contains("parado"); // só para quem tocar em "Pausar animações"
const NS = "http://www.w3.org/2000/svg";
const CORACAO = "M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11Z";
const PATINHA = "M12 12c-3 0-6 3-6 6 0 2 2 3 6 3s6-1 6-3c0-3-3-6-6-6ZM5 9a2 2.6 0 1 0 .1 0ZM9.500 3.500a2 2.700 0 1 0 .1 0ZM14.500 3.500a2 2.700 0 1 0 .1 0ZM19 9a2 2.600 0 1 0 .1 0Z";
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const el = (tag, classe, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto != null) e.textContent = texto; return e; };
const icone = d => { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.append(p); return s; };
const temPreco = p => typeof p.preco === "number";
const reais = n => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const preco = p => temPreco(p) ? reais(p.preco) : "Preço em breve";
const promo = p => temPreco(p) && p.antes > p.preco;
const zap = t => `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(t)}`;
function valor(p) {
  const v = el("div", "valor");
  if (promo(p)) { const s = el("s"); s.append(el("span", "so-leitor", "De "), reais(p.antes)); v.append(s, el("span", "so-leitor", " por ")); }
  v.append(el("strong", "", preco(p))); return v;
}

const nomes = new Set(PRODUTOS.map(p => p.nome));
const amados = new Set(ler("amados", []).filter(n => nomes.has(n)));
const sacola = new Map(ler("sacola", []).filter(([n]) => nomes.has(n)));
let filtro = "todas";

document.querySelectorAll("[data-zap]").forEach(a => a.href = zap("Olá! Vim pelo site e gostaria de mais informações sobre as pulseiras."));
document.querySelectorAll("[data-loja]").forEach(e => e.textContent = LOJA.nome);

function foto(p) {
  const f = el("div", "foto");
  const semFoto = () => { const v = el("div", "sem-foto"); v.append(icone(PATINHA), el("span", "", "Foto em breve")); f.replaceChildren(v); };
  if (p.foto) { const i = el("img"); i.alt = p.nome; i.draggable = false; i.onerror = semFoto; i.src = p.foto; if (p.foco) i.style.objectPosition = p.foco; f.append(i); } else semFoto();
  return f;
}
/* Falas do gato em cada parte da página (o movimento dele fica em gato.js) */
const { falar, alegrar, acenar, coracoes, centro } = Gato;
const FALAS = {
  inicio: "Miau! Boas-vindas. Eu te mostro a coleção!",
  produtos: "Toque numa foto para ver de pertinho.",
  fim: "Ficou com dúvida? É só chamar no WhatsApp!"
};
setTimeout(() => { falar(FALAS.inicio, 5000); acenar(); }, 1500);
const vistos = new Set(["inicio"]);
const obs = new IntersectionObserver(es => es.forEach(e => {
  const n = e.target.dataset.gato;
  if (e.isIntersecting && !vistos.has(n)) { vistos.add(n); falar(FALAS[n]); }
}), { rootMargin: "-50% 0px -49% 0px" });
document.querySelectorAll("[data-gato]").forEach(s => obs.observe(s));
let passeando = [];
const pararPasseio = () => { passeando.forEach(clearTimeout); passeando = []; };
["wheel", "touchstart", "keydown"].forEach(ev => addEventListener(ev, pararPasseio, { passive: true }));
$("#passeio").onclick = () => {
  pararPasseio(); acenar(); falar("Vem comigo!", 1500);
  const ir = (id, n, ms) => passeando.push(setTimeout(() => { vistos.add(n); $(id).scrollIntoView(); falar(FALAS[n], 4000); }, ms));
  ir("#produtos", "produtos", 1100); ir("#pedido", "fim", 6000);
};

/* Sacola e favoritos */
function amar(p, liga = !amados.has(p.nome)) {
  liga ? amados.add(p.nome) : amados.delete(p.nome); gravar("amados", [...amados]);
  document.querySelectorAll(".produto").forEach(c => { if (c.produto === p) c.querySelector(".coracao").setAttribute("aria-pressed", liga); });
  if (filtro === "amadas") filtrar();
}
let mudou = "";
function mudar(p, d) {
  mudou = p.nome;
  const q = (sacola.get(p.nome) || 0) + d; q > 0 ? sacola.set(p.nome, q) : sacola.delete(p.nome);
  gravar("sacola", [...sacola]); desenharSacola();
}
function pularSacola() { const b = $("#abrir-sacola"); b.classList.remove("pula"); void b.offsetWidth; b.classList.add("pula"); }
/* A foto voa em curva até a sacola: a caixa anda na horizontal e a imagem, na vertical */
function voarParaSacola(p, de) {
  if (calmo || !p.foto || !de || !de.width) return pularSacola();
  const [sx, sy] = centro($("#abrir-sacola svg")), lado = Math.min(de.width, de.height, 230), x0 = de.left + de.width / 2, y0 = Math.min(Math.max(de.top + de.height / 2, 90), innerHeight - 60);
  const caixa = el("div", "voando"), img = el("img"); img.src = p.foto; img.alt = ""; if (p.foco) img.style.objectPosition = p.foco;
  caixa.style.cssText = `left:${x0 - lado / 2}px;top:${y0 - lado / 2}px;width:${lado}px;height:${lado}px`; caixa.append(img); document.body.append(caixa);
  const dx = sx - x0, dy = sy - y0, sobe = Math.min(70, y0 * .25), t = { duration: 850, fill: "forwards" };
  caixa.animate([{ transform: "none" }, { transform: `translateX(${dx * .06}px)`, offset: .22 }, { transform: `translateX(${dx}px)` }], { ...t, easing: "ease-in" });
  img.animate([
    { transform: "scale(1)", borderRadius: "14%", opacity: 1 },
    { transform: `translateY(${-sobe * .4}px) scale(.82) rotate(-5deg)`, borderRadius: "30%", opacity: 1, offset: .22 },
    { transform: `translateY(${dy * .72}px) scale(.38) rotate(9deg)`, borderRadius: "50%", opacity: 1, offset: .68 },
    { transform: `translateY(${dy}px) scale(${22 / lado}) rotate(20deg)`, borderRadius: "50%", opacity: .7 }
  ], t).onfinish = () => { caixa.remove(); pularSacola(); coracoes(sx, sy + 14, 3); };
}
function guardar(p, origem, de = origem?.getBoundingClientRect()) {
  mudar(p, 1); voarParaSacola(p, de);
  alegrar(); falar(`${p.nome} foi para a sacola!`, 2600);
}
function desenharSacola() {
  const lista = PRODUTOS.filter(p => sacola.has(p.nome)); let soma = 0, falta = false;
  $("#conta").textContent = [...sacola.values()].reduce((a, b) => a + b, 0);
  $("#itens").replaceChildren(...lista.map(p => {
    const q = sacola.get(p.nome), li = el("li"), n = el("div", "nome", p.nome); n.append(valor(p)); const mini = foto(p); mini.classList.add("mini");
    if (temPreco(p)) soma += p.preco * q; else falta = true;
    const bt = (t, d, r) => { const b = el("button", "", t); b.type = "button"; b.setAttribute("aria-label", `${r} ${p.nome}`); b.onclick = () => mudar(p, d); return b; };
    li.append(mini, n, bt("−", -1, "Tirar"), el("span", p.nome === mudou ? "qtd pulinho" : "qtd", q), bt("+", 1, "Adicionar")); return li;
  }));
  const total = falta ? (soma ? `${reais(soma)} + itens sem preço` : "Preços em breve") : reais(soma);
  $("#total").textContent = lista.length ? `Total: ${total}` : "Sua sacola está vazia.";
  const env = $("#enviar"); env.removeAttribute("href");
  if (lista.length && LOJA.whatsapp) env.href = zap(`Olá! Quero fazer este pedido pelo site:\n\n${lista.map(p => { const q = sacola.get(p.nome); return `• ${q}x ${p.nome}: ${temPreco(p) ? reais(p.preco * q) : preco(p)}${promo(p) ? " (promoção)" : ""}`; }).join("\n")}\n\n*Total: ${total}*`);
  env.hidden = !lista.length; $("#aviso").textContent = lista.length && !LOJA.whatsapp ? "Pedidos pelo WhatsApp em breve." : lista.length ? "O WhatsApp abre com a mensagem pronta. É só tocar em enviar." : "";
}
const abrirSacola = () => $("#sacola").showModal();
$("#abrir-sacola").onclick = $("#abrir-sacola-2").onclick = abrirSacola;
document.querySelectorAll("dialog").forEach(d => { d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-fechar]")) d.close(); }); });

/* Baralho com gestos */
let atual = 0, ocupado = false; const baralho = $("#baralho");
function desenharBaralho() {
  const cartas = [];
  for (let k = Math.min(3, PRODUTOS.length) - 1; k >= 0; k--) {
    const p = PRODUTOS[(atual + k) % PRODUTOS.length], c = el("article", "carta"), et = el("div", "etiqueta"), s = el("div", "selo");
    if (k) c.setAttribute("aria-hidden", "true");
    et.append(el("span", "", p.nome), valor(p)); if (promo(p)) c.append(el("div", "promo", "Promoção")); s.append(icone(CORACAO)); c.prepend(foto(p)); c.append(et, s); cartas.push(c);
  }
  baralho.replaceChildren(...cartas); gestos(cartas.at(-1));
}
function sair(lado) {
  if (ocupado || !PRODUTOS.length) return; ocupado = true;
  const c = baralho.lastElementChild, p = PRODUTOS[atual];
  if (lado > 0) { amar(p, true); c.querySelector(".selo").style.cssText = "opacity:1;transform:scale(1)"; coracoes(...centro(c)); alegrar(); falar("Também amei esse!", 2200); }
  c.classList.remove("arrastando"); c.style.transform = `translateX(${lado * 130}%) rotate(${lado * 22}deg)`; c.style.opacity = 0;
  setTimeout(() => { atual = (atual + 1) % PRODUTOS.length; ocupado = false; desenharBaralho(); }, calmo ? 0 : 300);
}
const sacolar = () => { if (!ocupado && PRODUTOS.length) guardar(PRODUTOS[atual], baralho.lastElementChild.querySelector(".foto")); };
function gestos(c) {
  let x0 = null, dx = 0, ultimo = 0; const selo = c.querySelector(".selo");
  c.onpointerdown = e => { if (ocupado || e.button) return; x0 = e.clientX; dx = 0; c.setPointerCapture(e.pointerId); c.classList.add("arrastando"); };
  c.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; const f = Math.min(1, Math.max(0, dx / 110)); selo.style.opacity = f; selo.style.transform = `scale(${.6 + f * .4})`; };
  const voltar = () => { x0 = null; c.classList.remove("arrastando"); c.style.transform = ""; selo.style.cssText = ""; };
  c.onpointercancel = voltar;
  c.onpointerup = () => {
    if (x0 === null) return; if (Math.abs(dx) > 90) { x0 = null; return sair(Math.sign(dx)); }
    const toque = Math.abs(dx) < 6; voltar(); const agora = performance.now();
    if (toque && agora - ultimo < 380) { ultimo = 0; sacolar(); } else ultimo = toque ? agora : 0;
  };
}
$("#g-passar").onclick = () => sair(-1); $("#g-amei").onclick = () => sair(1); $("#g-sacola").onclick = sacolar;

/* Grade */
const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
let aberto;
function detalhar(p) { aberto = p; $("#d-foto").replaceChildren(foto(p)); $("#d-nome").textContent = p.nome; $("#d-desc").textContent = p.descricao || ""; $("#d-preco").replaceChildren(valor(p)); $("#d-duvida").href = zap(`Olá! Vim pelo site e queria saber mais sobre a ${p.nome}.`); $("#detalhe").showModal(); }
$("#d-sacola").onclick = () => { const de = $("#d-foto").getBoundingClientRect(); $("#detalhe").close(); guardar(aberto, null, de); };
$("#grade").append(...PRODUTOS.map(p => {
  const c = el("article", "produto"), ab = el("button", "abrir"), h = el("button", "coracao"), l = el("div", "linha"), b = el("button", "por", "Pôr na sacola"); c.produto = p;
  ab.type = h.type = b.type = "button"; ab.setAttribute("aria-label", `Ver ${p.nome} de perto`); ab.append(foto(p)); ab.onclick = () => detalhar(p);
  h.setAttribute("aria-label", `Amei ${p.nome}`); h.setAttribute("aria-pressed", amados.has(p.nome)); h.append(icone(CORACAO));
  h.onclick = () => { amar(p); if (amados.has(p.nome)) { coracoes(...centro(h)); alegrar(); } };
  b.onclick = () => { guardar(p, ab); b.textContent = "Na sacola ✓"; b.classList.add("foi"); clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = "Pôr na sacola"; b.classList.remove("foi"); }, 1300); }; l.append(valor(p), b); if (promo(p)) c.append(el("div", "promo", "Promoção")); c.append(ab, h, el("h3", "", p.nome), el("p", "desc", p.descricao), l);
  if (fino && !calmo) {
    c.onpointermove = e => { const r = c.getBoundingClientRect(); c.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 5 + "deg"); c.style.setProperty("--rx", -((e.clientY - r.top) / r.height - .5) * 5 + "deg"); };
    c.onpointerleave = () => { c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); };
  }
  return c;
}));
function filtrar() { let n = 0; document.querySelectorAll(".produto").forEach(c => { c.hidden = filtro === "amadas" ? !amados.has(c.produto.nome) : filtro === "promo" && !promo(c.produto); if (!c.hidden) n++; }); $("#vazio").hidden = filtro !== "amadas" || n > 0; }
document.querySelectorAll("[data-filtro]").forEach((b, _, todos) => b.onclick = () => { filtro = b.dataset.filtro; todos.forEach(t => t.setAttribute("aria-pressed", t === b)); filtrar(); });

/* Pedido personalizado */
const pers = $("#personalizado"), form = $("#form-pers");
document.querySelectorAll("[data-personalizar]").forEach(b => b.onclick = () => { pers.showModal(); falar("Oba! Vamos criar uma só sua?", 3000); });
form.oninput = () => $("#erro-pers").hidden = true;
form.onsubmit = e => {
  e.preventDefault(); const d = new FormData(form), cores = d.getAll("cor"), ideia = d.get("ideia").trim();
  const erro = $("#erro-pers"); erro.hidden = cores.length > 0 || ideia !== ""; if (!erro.hidden) return;
  const linhas = [["Quantidade", d.get("qtd")], ["Cores", cores.join(", ")], ["Detalhes", d.get("metal")], ["Medida do pulso", d.get("pulso").trim()], ["Minha ideia", ideia]];
  open(zap("Olá! Quero fazer um pedido personalizado:\n\n" + linhas.filter(l => l[1]).map(l => `• ${l[0]}: ${l[1]}`).join("\n") + "\n\nPode me passar o valor e o prazo?"), "_blank", "noopener");
  alegrar();
};

/* Animação de toque em todos os botões */
document.addEventListener("click", e => {
  const b = e.target.closest("button,.contorno,.contato,.enviar"); if (!b || calmo || b.matches("#carinho,.abrir")) return;
  b.classList.remove("tocou"); void b.offsetWidth; b.classList.add("tocou"); setTimeout(() => b.classList.remove("tocou"), 750);
  const r = b.getBoundingClientRect(), o = el("span", "onda"), i = el("i"); i.style.left = (e.detail ? e.clientX - r.left : r.width / 2) + "px"; i.style.top = (e.detail ? e.clientY - r.top : r.height / 2) + "px";
  o.append(i); b.append(o); setTimeout(() => o.remove(), 650);
});
const som = $("#som"), textoSom = () => som.textContent = Gato.mudo ? "Ligar sons" : "Desligar sons"; textoSom();
som.onclick = () => { Gato.silenciar(!Gato.mudo); textoSom(); };
const pausa = $("#pausar"); pausa.textContent = calmo ? "Ligar animações" : "Pausar animações";
pausa.onclick = () => { gravar("parado", !calmo); location.reload(); };
desenharSacola(); desenharBaralho();
})();
