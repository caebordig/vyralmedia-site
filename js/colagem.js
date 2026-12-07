/* Vídeos de colagem da Vyral (formato Sinnu): fundo preto, colagem em P&B, um neon.
   - [data-ambient]: o fundo do hero e a faixa de "Por que a Vyral" tocam sozinhos enquanto estão na tela,
     mudos e em loop, cada um com o seu botão de pausa (.loop-pause, WCAG 2.2.2).
   - [data-hover]: os vídeos das seis frentes mostram o pôster e tocam só com o ponteiro ou o foco no card,
     recomeçando do início a cada entrada.
   - Movimento reduzido ou economia de dados: só o pôster, nada toca.
   - Celular (até 639px): o arquivo 9:16 leve onde o vídeo tem data-phone="v"; os outros, o 16:9 leve.
   - data-fit="auto": o 9:16 quando o quadro é quase quadrado ou mais alto (as frentes no desktop, o hero e a faixa de
     "Por que" no tablet); assim a manchete do vídeo não perde as pontas. Nos quadros largos, o 16:9.
   O arquivo só é pedido quando o vídeo vai tocar (preload="none" no HTML), então a página abre leve.
   Todos usam o -leve (720p, 30 fps). data-quality="full" pede o 1080p (webm/mp4), que fica só em _TRABALHO/VIDEOS-COLAGEM/render/:
   copiar para assets/video antes de usar. */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const phone = window.matchMedia('(max-width: 639px)');
const saveData = !!(navigator.connection && navigator.connection.saveData);
const still = () => reduced.matches || saveData;
const canWebm = document.createElement('video').canPlayType('video/webm; codecs="vp9"') !== '';
const BASE = new URL('../assets/video/', import.meta.url);

const fileOf = (v) => {
  const id = v.dataset.video;
  const box = v.parentElement;
  const tall = v.dataset.fit === 'auto' && box && box.clientHeight > box.clientWidth * 0.8;
  const vertical = tall || (phone.matches && v.dataset.phone === 'v');
  const fmt = vertical ? '9x16' : '16x9';
  const full = v.dataset.quality === 'full' && !phone.matches;
  const name = `vyral-colagem-${id}-${fmt}${full ? (canWebm ? '.webm' : '.mp4') : '-leve.mp4'}`;
  /* os cards e o celular usam o pôster de 800 px; o hero e a faixa larga no desktop, o pôster inteiro */
  const small = v.hasAttribute('data-hover') || phone.matches;
  return { src: new URL(name, BASE).href, poster: new URL(`vyral-colagem-${id}-${fmt}-poster${small ? '-800' : ''}.jpg`, BASE).href };
};

function prepare(v) {
  const { poster } = fileOf(v);
  if (v.getAttribute('poster') !== poster && (v.dataset.phone === 'v' || v.dataset.fit === 'auto')) v.setAttribute('poster', poster);
}
function load(v) {
  const { src } = fileOf(v);
  if (v.dataset.src !== src) { v.dataset.src = src; v.src = src; }
}
function play(v, fromStart) {
  if (still()) return;
  load(v);
  if (fromStart) { try { v.currentTime = 0; } catch {} }
  const p = v.play();
  if (p && p.catch) p.catch(() => {});
}
const pause = (v) => { if (!v.paused) v.pause(); };

/* o botão de pausa de cada vídeo que toca sozinho */
const ICON_PAUSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="3" height="10" rx="1"/><rect x="8" y="2" width="3" height="10" rx="1"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.4v9.2c0 .6.7 1 1.2.6l7-4.6c.4-.3.4-.9 0-1.2l-7-4.6C4.7 1.4 4 1.8 4 2.4Z"/></svg>';
function paint(btn, held) {
  btn.innerHTML = held ? ICON_PLAY : ICON_PAUSE;
  btn.setAttribute('aria-label', held ? 'Tocar o vídeo' : 'Pausar o vídeo');
  btn.setAttribute('aria-pressed', String(held));
}

function ambient() {
  const list = [...document.querySelectorAll('video[data-ambient]')];
  if (!list.length) return;
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target;
      seen.set(v, e.isIntersecting);
      if (e.isIntersecting && v.dataset.held !== '1') play(v); else pause(v);
    }
  }, { threshold: 0.15 });
  for (const v of list) {
    prepare(v);
    const box = v.parentElement;
    /* o botão fica ao lado do vídeo; no hero, dentro do .wrap (data-pause aponta o id dele) */
    const btn = (v.dataset.pause && document.getElementById(v.dataset.pause)) || box.querySelector(':scope > .loop-pause');
    if (btn) {
      paint(btn, false);
      btn.addEventListener('click', () => {
        const held = v.dataset.held !== '1';
        v.dataset.held = held ? '1' : '0';
        paint(btn, held);
        if (held) pause(v); else if (seen.get(v)) play(v);
      });
      if (still()) btn.hidden = true;
    }
    io.observe(v);
  }
  /* a aba em segundo plano não gasta bateria */
  document.addEventListener('visibilitychange', () => {
    for (const v of list) {
      if (document.hidden) pause(v);
      else if (seen.get(v) && v.dataset.held !== '1') play(v);
    }
  });
  reduced.addEventListener?.('change', () => { for (const v of list) { if (still()) pause(v); else if (seen.get(v) && v.dataset.held !== '1') play(v); } });
}

function hover() {
  const list = [...document.querySelectorAll('video[data-hover]')];
  let t;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => list.forEach((v) => { if (v.paused) prepare(v); }), 200); });
  list.forEach((v) => {
    prepare(v);
    const host = v.closest('.tile, .card') || v.parentElement;
    const on = (e) => { if (e.pointerType === 'touch') return; play(v, true); };
    const off = () => pause(v);
    host.addEventListener('pointerenter', on);
    host.addEventListener('pointerleave', off);
    host.addEventListener('focusin', () => play(v, true));
    host.addEventListener('focusout', off);
  });
}

/* clicar numa frente leva ao formulário com a pílula dessa frente já marcada em "O que você procura?" */
function fronts() {
  document.querySelectorAll('[data-front]').forEach((a) => {
    a.addEventListener('click', () => {
      const box = [...document.querySelectorAll('[data-want]')].find((c) => c.value === a.dataset.front);
      if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); }
    });
  });
}

/* o formulário de lead (07/12/2026). A checagem no envio e o envio em si são do system.js (form.form);
   aqui só o que é deste formulário, sempre na fase de captura, antes da checagem do system.js:
   - as pílulas de "O que você procura?" viram um campo só (Interesse), com as frentes separadas por vírgula;
     pelo menos uma é obrigatória (o aviso fica na primeira pílula, que é onde o foco cai);
   - "Outro" no nicho abre o campo "Qual nicho?";
   - o WhatsApp precisa de 10 a 13 números (DDD + número, com ou sem o 55);
   - Origem: de onde a pessoa veio (utm_* do link ou o site anterior), para saber qual canal trouxe o lead. */
function leadForm() {
  const form = document.querySelector('form.form--lead');
  if (!form) return;
  const wants = [...form.querySelectorAll('[data-want]')];
  const want = form.querySelector('#f-want');
  const niche = form.querySelector('#f-niche');
  const other = form.querySelector('#f-niche-other');
  const whats = form.querySelector('#f-whats');
  const origin = form.querySelector('#f-origin');

  const syncWants = () => {
    const on = wants.filter((c) => c.checked).map((c) => c.value);
    want.value = on.join(', ');
    wants[0].setCustomValidity(on.length ? '' : 'Marque pelo menos uma opção.');
    // o system.js só limpa o aviso do campo que mudou; se outra pílula resolveu, limpa o da primeira também
    if (on.length && wants[0].getAttribute('aria-invalid') === 'true') wants[0].dispatchEvent(new Event('input', { bubbles: true }));
  };
  const syncNiche = () => {
    const open = niche.value === 'Outro';
    other.hidden = !open; other.disabled = !open;
    if (!open) { other.removeAttribute('aria-invalid'); document.getElementById('f-niche-other-err').hidden = true; }
  };
  const syncWhats = () => {
    const n = whats.value.replace(/\D/g, '').length;
    whats.setCustomValidity(n === 0 || (n >= 10 && n <= 13) ? '' : 'DDD + número');
  };
  form.addEventListener('change', (e) => {
    if (e.target.matches('[data-want]')) syncWants();
    if (e.target === niche) { syncNiche(); if (niche.value === 'Outro') other.focus(); }
  }, true);
  form.addEventListener('input', (e) => { if (e.target === whats) syncWhats(); }, true);
  form.addEventListener('submit', () => { syncWants(); syncWhats(); }, true);
  form.addEventListener('reset', () => setTimeout(() => { syncWants(); syncNiche(); wants[0].removeAttribute('aria-invalid'); }), true);

  const q = new URLSearchParams(location.search);
  const utm = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].filter((k) => q.get(k)).map((k) => `${k.slice(4)}=${q.get(k)}`);
  let ref = '';
  try { ref = document.referrer && new URL(document.referrer).host !== location.host ? new URL(document.referrer).host : ''; } catch (e) {}
  origin.value = (utm.length ? utm.join(' · ') : ref ? `veio de ${ref}` : 'direto ou sem rastreio').slice(0, 300);

  syncWants(); syncNiche();
}

/* o menu marca a seção em que a pessoa está: o link fica neon, com um traço embaixo.
   "Como trabalhamos" faz parte de "A agência" (como no rodapé). O hero, o formulário e o rodapé não marcam nada. */
function spy() {
  const links = [...document.querySelectorAll('.nav__links > .nav__item > .nav__link[href^="#"]')];
  const owner = new Map();
  const byHref = (h) => links.find((l) => l.getAttribute('href') === h);
  for (const a of links) { const s = document.querySelector(a.getAttribute('href')); if (s) owner.set(s, a); }
  const como = document.getElementById('como'), agencia = byHref('#agencia');
  if (como && agencia) owner.set(como, agencia);
  if (!owner.size || !('IntersectionObserver' in window)) return;
  let current = null;
  const paint = () => {
    for (const a of links) a.removeAttribute('aria-current');
    if (current) owner.get(current).setAttribute('aria-current', 'true');
  };
  /* uma linha a 45% da altura da tela: a seção que passa por ela é a atual */
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (!e.isIntersecting && current === e.target) current = null;
    for (const e of entries) if (e.isIntersecting) current = e.target;
    paint();
  }, { rootMargin: '-45% 0px -54% 0px' });
  for (const s of owner.keys()) io.observe(s);
}

ambient();
hover();
fronts();
leadForm();
spy();
