/* O movimento da página no formato Sinnu (pedido do Caê em 04/12/2026).
   - O menu fica transparente enquanto está sobre o vídeo do hero (html.is-over-hero).
   - O botão de pausa do vídeo do hero também pausa as frentes que cruzam o vídeo, o grão e o corte de RGB da palavra neon (.is-held).
   - O fundo da página anda com a rolagem (.bg-live) e a linha neon do alto mostra o progresso (pedido do Caê em 04/12).
   - As dobras entram uma vez, quando chegam à tela: o título palavra a palavra, saindo de máscaras; os textos e
     os cards subindo com desfoque, um depois do outro; o filme e as fotos abrindo de cortina.
     A foto da agência (picture-develops) e o método (pinned-chapters) têm os momentos do kit e ficam de fora.
   Só roda com html.rv-on, que a linha do <head> põe quando há script, sem "reduzir movimento" e fora de captura
   automática; sem ele a página fica como está escrita. */
window.__vyralMotion = true;
const html = document.documentElement;

/* ---------- o menu sobre o hero ---------- */
const hero = document.querySelector('.hero--vyral');
const nav = document.querySelector('.nav');
if (hero && nav) {
  let ticking = false;
  const update = () => {
    ticking = false;
    html.classList.toggle('is-over-hero', window.scrollY < hero.offsetHeight - nav.offsetHeight - 8);
  };
  update();
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update, { passive: true });
}

/* ---------- a pausa do hero vale para tudo que se move nele ---------- */
const heroPause = hero && document.getElementById('hero-pause');
if (heroPause) {
  heroPause.addEventListener('click', () => setTimeout(() => hero.classList.toggle('is-held', heroPause.getAttribute('aria-pressed') === 'true')));
}

/* ---------- as frentes cruzando o vídeo do hero: o texto troca ao fim de cada passada ---------- */
const sweep = document.querySelector('.hv-sweep');
if (sweep) {
  const words = (sweep.dataset.words || '').split('|').filter(Boolean);
  const span = sweep.firstElementChild;
  let k = 0;
  span.addEventListener('animationiteration', () => { k = (k + 1) % words.length; span.textContent = words[k]; });
}

/* ---------- o fundo que anda com a rolagem e a linha de progresso no alto ----------
   O brilho neon passeia pela página conforme a rolagem; a palavra neon do título da seção na tela aparece gigante e vazada
   atrás de tudo e corre de lado enquanto a seção passa. Com "reduzir movimento", a palavra troca e nada corre. */
const bg = document.querySelector('.bg-live');
if (bg) {
  const word = bg.querySelector('.bg-live__word');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zones = [...document.querySelectorAll('main > section:not(.hero), body > footer')]
    .map((el) => ({ el, word: (el.querySelector('h2 em')?.textContent || '').replace(/[.,!?]/g, '').trim() }))
    .filter((z) => z.word);
  let current = null, swapT = 0, ticking = false;
  const setWord = (w) => {
    if (w === current) return;
    current = w;
    clearTimeout(swapT);
    if (still || !word.textContent) { word.textContent = w || ''; return; }
    word.classList.add('is-swap');
    swapT = setTimeout(() => { word.textContent = w || ''; word.classList.remove('is-swap'); }, 320);
  };
  const update = () => {
    ticking = false;
    const vh = innerHeight, max = Math.max(1, document.documentElement.scrollHeight - vh), p = Math.min(1, scrollY / max);
    html.style.setProperty('--sp', p.toFixed(4));
    // a seção que tem o meio da tela; no hero, nenhuma palavra
    const mid = vh / 2;
    let zone = null, zp = 0;
    for (const z of zones) {
      const r = z.el.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { zone = z; zp = (mid - r.top) / Math.max(1, r.height); break; }
    }
    setWord(zone ? zone.word : '');
    if (still) return;
    const vw = innerWidth;
    bg.style.setProperty('--gx', `${(Math.sin(p * Math.PI * 2.2) * vw * 0.28).toFixed(1)}px`);
    bg.style.setProperty('--gy', `${(Math.cos(p * Math.PI * 3.1) * vh * 0.26).toFixed(1)}px`);
    bg.style.setProperty('--gs', (1 + 0.22 * Math.sin(p * Math.PI * 4.3)).toFixed(3));
    // a palavra entra pela direita e sai pela esquerda enquanto a seção atravessa a tela
    const ww = word.offsetWidth || vw;
    bg.style.setProperty('--wx', `${(vw * 0.62 - zp * (ww * 0.62 + vw * 0.24)).toFixed(1)}px`);
  };
  update();
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update, { passive: true });
}

/* ---------- as dobras ---------- */
if (html.classList.contains('rv-on') && !html.classList.contains('rv-done') && 'IntersectionObserver' in window) {
  const inMoment = (el) => !!el.closest('[data-moment]');
  const pick = (sel) => [...document.querySelectorAll(sel)].filter((el) => !inMoment(el));
  const EASE = 'cubic-bezier(.16, 1, .3, 1)';

  // os grupos: o que sobe sozinho, o que sobe em fila (os irmãos de um mesmo pai, 90 ms entre um e outro) e o que abre de cortina
  const ups = pick('main > section:not(.hero) .section-head > p, .porque__head > p, .manifesto__text > .t-lead, .closing .section-head > p, .closing__cta > .btn');
  const cards = pick('#servicos .tile, #por-que .card, #conversa .form > *, .closing__links .grid > *');
  const curtains = pick('#por-que .film, .conversa__photo');
  ups.forEach((el) => el.classList.add('rv-up'));
  cards.forEach((el) => {
    el.classList.add('rv-card');
    const sibs = [...el.parentElement.children].filter((s) => cards.includes(s));
    el.style.setProperty('--rv-d', `${Math.min(sibs.indexOf(el), 6) * 90}ms`);
  });
  curtains.forEach((el) => el.classList.add('rv-curtain'));
  ups.forEach((el) => el.style.setProperty('--rv-d', '160ms'));

  // depois da entrada, o elemento volta às transições do kit (o hover de 2px dos cards, o zoom das fotos)
  const settle = (el, ms) => setTimeout(() => {
    el.classList.remove('rv-up', 'rv-card', 'rv-curtain');
    el.style.removeProperty('--rv-d');
  }, ms);

  // um título: cada palavra na sua máscara, subindo em fila; ao fim, o título recebe os nós de volta
  const words = (h2) => {
    const own = document.createDocumentFragment();
    own.append(...h2.childNodes);
    const copy = own.cloneNode(true);
    const list = [];
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 1) return walk(n);
      if (n.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(part); return; }
        const w = document.createElement('span');
        const i = document.createElement('span');
        w.className = 'rv-w'; i.className = 'rv-w__in'; i.textContent = part;
        w.setAttribute('aria-hidden', 'true');
        w.append(i); frag.append(w); list.push(i);
      });
      n.replaceWith(frag);
    });
    walk(copy);
    const labelled = h2.hasAttribute('aria-label');
    if (!labelled) h2.setAttribute('aria-label', own.textContent.replace(/\s+/g, ' ').trim());
    h2.append(copy);
    return { list, restore() { h2.replaceChildren(own); if (!labelled) h2.removeAttribute('aria-label'); } };
  };
  const heading = (h2) => {
    h2.classList.add('rv-in');
    const w = words(h2);
    const anims = w.list.map((el, k) => el.animate(
      [
        { transform: 'translateY(130%) skewY(6deg)', filter: 'blur(8px)', opacity: 0 },
        { transform: 'none', filter: 'none', opacity: 1 },
      ],
      { duration: 1000, delay: k * 55, easing: EASE, fill: 'both' }
    ));
    Promise.all(anims.map((a) => a.finished)).then(w.restore, w.restore);
  };

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      io.unobserve(el);
      if (el.matches('h2')) { heading(el); continue; }
      el.classList.add('rv-in');
      const d = parseFloat(el.style.getPropertyValue('--rv-d')) || 0;
      settle(el, d + (el.classList.contains('rv-curtain') ? 1700 : 1200));
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

  pick('main > section:not(.hero) h2, .closing h2').forEach((h2) => io.observe(h2));
  [...ups, ...cards, ...curtains].forEach((el) => io.observe(el));
}
