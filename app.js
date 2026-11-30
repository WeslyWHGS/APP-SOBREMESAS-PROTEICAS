/* Aplicativo: telas, cálculo dos valores, busca e favoritas. Sem login. */
const tela = document.getElementById('tela');
const porId = Object.fromEntries(RECEITAS.map(r => [r.id, r]));

/* ---------- cálculo por porção ---------- */
function valores(r) {
  let prot = 0, kcal = 0, custo = 0;
  for (const [k, g] of r.i) { const x = ING[k]; prot += x.prot * g / 100; kcal += x.kcal * g / 100; custo += x.preco * g / 1000; }
  return { prot: Math.round(prot / r.porcoes), kcal: Math.round(kcal / r.porcoes / 5) * 5, custo: custo / r.porcoes };
}
const reais = v => 'R$ ' + v.toFixed(2).replace('.', ',');

function medida(chave, g) {
  const x = ING[chave];
  if (x.peso) { const n = Math.round(g / x.peso); return `${n} ${n > 1 ? x.plural : x.nome}`; }
  let apoio = '';
  if (x.colher) { const n = Math.round(g / x.colher * 2) / 2; apoio = `cerca de ${String(n).replace('.', ',')} ${n > 1 ? 'colheres' : 'colher'} de sopa`; }
  if (x.pote && g >= x.pote) { const n = Math.round(g / x.pote * 2) / 2; apoio = `${String(n).replace('.', ',')} ${n > 1 ? 'potes' : 'pote'}`; }
  if (x.sache) { const n = Math.round(g / x.sache); apoio = `${n} ${n > 1 ? 'sachês' : 'sachê'}`; }
  return `${g} ${x.unidade || 'g'} de ${x.nome}${apoio ? ` <small>(${apoio})</small>` : ''}`;
}

/* ---------- favoritas (ficam guardadas neste aparelho) ---------- */
const CHAVE = 'sobremesas-favoritas';
let favoritas = [];
try { favoritas = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch {}
function alternarFavorita(id) {
  favoritas = favoritas.includes(id) ? favoritas.filter(f => f !== id) : [...favoritas, id];
  try { localStorage.setItem(CHAVE, JSON.stringify(favoritas)); } catch {}
}

/* ---------- pedaços de tela ---------- */
const emojiDe = r => (CATEGORIAS.find(c => c.id === r.cat) || { emoji: '🎁' }).emoji;
const voltarDe = r => CATEGORIAS.some(c => c.id === r.cat) ? `#/c/${r.cat}` : '#/';
const foto = (r, classe) => `<div class="foto ${classe || ''}"><span aria-hidden="true">${emojiDe(r)}</span>${r.foto ? `<img src="img/${r.id}.webp" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>`;
const cartao = r => { const v = valores(r); return `<a class="cartao" href="#/r/${r.id}">${foto(r)}<b class="selo">${v.prot}g<small>prot.</small></b><h3>${r.nome}</h3><p>${r.preparo} min de preparo · ${v.kcal} kcal</p></a>`; };
const grade = lista => `<div class="grade">${lista.map(cartao).join('')}</div>`;
const voltar = (href, titulo) => `<header class="barra"><a href="${href}" class="voltar" aria-label="Voltar">‹</a><h1>${titulo}</h1></header>`;
const vazio = (icone, titulo, texto) => `<div class="vazio"><span>${icone}</span><h2>${titulo}</h2><p>${texto}</p></div>`;
const semAcento = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* ---------- telas ---------- */
function inicio() {
  tela.innerHTML = `
    <header class="capa">
      <p class="mais">+100</p>
      <h1>Sobremesas Proteicas</h1>
      <span class="fita">Sem Whey</span>
    </header>
    <div class="miolo">
      <label class="busca"><span aria-hidden="true">🔎</span><input id="busca" type="search" placeholder="Buscar receita ou ingrediente" aria-label="Buscar receita ou ingrediente" autocomplete="off"></label>
      <div id="resultado" hidden></div>
      <nav id="categorias" aria-label="Categorias">${CATEGORIAS.map(c => {
        const n = RECEITAS.filter(r => r.cat === c.id).length;
        return `<a class="categoria" href="#/c/${c.id}">${foto(porId[c.capa], 'redonda')}<span><b>${c.nome}</b><small>${n} ${n === 1 ? 'receita' : 'receitas'}</small></span><i aria-hidden="true">›</i></a>`;
      }).join('')}${porId[DESTAQUE] ? `<a class="categoria destaque" href="#/r/${DESTAQUE}">${foto(porId[DESTAQUE], 'redonda')}<span><small>Receita nº 101 · de presente</small><b>${porId[DESTAQUE].nome}</b><small>Uma base, vários sabores</small></span><i aria-hidden="true">›</i></a>` : ''}</nav>
    </div>`;
  const campo = document.getElementById('busca'), saida = document.getElementById('resultado'), cats = document.getElementById('categorias');
  campo.addEventListener('input', () => {
    const termo = semAcento(campo.value.trim());
    saida.hidden = !termo; cats.hidden = !!termo;
    if (!termo) return;
    const achadas = RECEITAS.filter(r => semAcento(r.nome + ' ' + r.i.map(([k]) => ING[k].nome).join(' ')).includes(termo));
    saida.innerHTML = achadas.length ? grade(achadas) : vazio('🍽️', 'Nada por aqui', 'Tente outro nome ou ingrediente, como "chocolate" ou "ricota".');
  });
}

function categoria(id) {
  const c = CATEGORIAS.find(x => x.id === id);
  if (!c) return inicio();
  tela.innerHTML = voltar('#/', c.nome) + `<div class="miolo">${grade(RECEITAS.filter(r => r.cat === id))}</div>`;
}

function receita(id) {
  const r = porId[id];
  if (!r) return inicio();
  const v = valores(r);
  const alergenos = [...new Set(r.i.flatMap(([k]) => ING[k].tags || []))];
  tela.innerHTML = `
    <div class="topo-receita">
      ${foto(r, 'grande')}
      <a href="${voltarDe(r)}" class="redondo esquerda" aria-label="Voltar">‹</a>
      <button class="redondo direita" id="favorita" type="button"></button>
    </div>
    <article class="ficha">
      <h1>${r.nome}</h1>
      <p class="rende">Rende ${r.rende}</p>
      <ul class="numeros">
        <li><b>${v.prot} g</b><span>proteína por porção</span></li>
        <li><b>${v.kcal}</b><span>kcal por porção</span></li>
        <li><b>${r.preparo} min</b><span>de preparo</span></li>
        <li><b>${reais(v.custo)}</b><span>por porção</span></li>
      </ul>
      ${r.espera ? `<p class="aviso">⏳ Depois do preparo: ${r.espera}.</p>` : ''}
      <h2>Ingredientes</h2>
      <ul class="lista">${[...r.i.map(([k, g]) => medida(k, g)), ...r.extra].map(t => `<li><label><input type="checkbox"><span>${t}</span></label></li>`).join('')}</ul>
      <h2>Modo de preparo</h2>
      <ol class="lista passos">${r.passos.map(p => `<li><label><input type="checkbox"><span>${p}</span></label></li>`).join('')}</ol>
      <h2>Para guardar</h2>
      <p>${r.guarda}</p>
      ${alergenos.length ? `<p class="alergenos"><b>Contém:</b> ${alergenos.join(', ')}.</p>` : ''}
      <p class="nota">Proteína, calorias e custo são estimativas e variam conforme a marca, o tamanho da porção e a região. Este app não substitui a orientação de nutricionista ou médico.</p>
    </article>`;
  const botao = document.getElementById('favorita');
  const pintar = () => { const sim = favoritas.includes(id); botao.textContent = sim ? '♥' : '♡'; botao.classList.toggle('sim', sim); botao.setAttribute('aria-pressed', sim); botao.setAttribute('aria-label', sim ? 'Tirar das favoritas' : 'Salvar nas favoritas'); };
  botao.addEventListener('click', () => { alternarFavorita(id); pintar(); });
  pintar();
}

function telaFavoritas() {
  const lista = favoritas.map(f => porId[f]).filter(Boolean);
  tela.innerHTML = `<header class="barra solta"><h1>Favoritas</h1></header><div class="miolo">${lista.length ? grade(lista) : vazio('♡', 'Nenhuma favorita ainda', 'Abra uma receita e toque no coração para guardar aqui.')}</div>`;
}

function telaBonus() {
  tela.innerHTML = `<header class="barra solta"><h1>Seus bônus</h1></header><div class="miolo"><p class="dica-bonus">Toque para abrir. Os bônus são PDFs: dá para salvar no celular ou imprimir.</p>${BONUS.map((b, n) => `<a class="bonus" href="${b.pdf}" target="_blank" rel="noopener"><img src="img/bonus-${n + 1}.webp" alt="" width="260" height="406" loading="lazy"><span><small>Bônus ${n + 1}</small><b>${b.nome}</b><em>${b.resumo}</em><i>Abrir PDF ›</i></span></a>`).join('')}</div>`;
}

/* ---------- navegação ---------- */
function rotear() {
  const [, tipo, id] = location.hash.split('/');
  if (tipo === 'c') categoria(id);
  else if (tipo === 'r') receita(id);
  else if (tipo === 'favoritas') telaFavoritas();
  else if (tipo === 'bonus') telaBonus();
  else inicio();
  const aba = tipo === 'favoritas' || tipo === 'bonus' ? tipo : 'inicio';
  document.querySelectorAll('.abas a').forEach(a => a.toggleAttribute('aria-current', a.dataset.aba === aba));
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', rotear);
rotear();

/* funciona sem internet depois da primeira visita (só quando publicado em https) */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
