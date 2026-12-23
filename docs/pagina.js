'use strict';
(() => {
  const RELEASE = 'https://github.com/Pernalonga29/o-semeador/releases/latest/download/';
  const MCP_CONFIG = JSON.stringify({ mcpServers: { 'o-semeador': { command: 'npx', args: ['-y', 'github:Pernalonga29/o-semeador#v1.0.0'] } } }, null, 2);
  const SVG = 'http://www.w3.org/2000/svg';
  const $ = (id) => document.getElementById(id);
  const state = { lang: 'pt', parable: 'semeador', moment: null, verse: 0, tab: 'claude', planted: 0 };
  let text;
  let data;

  /** Cria um elemento. O conteúdo entra sempre como texto, nunca como HTML. */
  function make(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key === 'class') node.className = value;
      else if (key === 'onclick') node.addEventListener('click', value);
      else node.setAttribute(key, value);
    }
    node.append(...children);
    return node;
  }
  function shape(tag, props) {
    const node = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
    return node;
  }
  const scripture = (passage) => {
    const p = make('p', { class: 'scripture' });
    for (const [number, words] of passage.verses) {
      if (passage.verses.length > 1) p.append(make('sup', {}, String(number)));
      p.append(`${words} `);
    }
    return p;
  };

  // --- O campo ---
  const HORIZON = 474;
  for (let i = -14; i <= 14; i += 1) {
    const top = 720 + i * 26;
    const bottom = 720 + i * 190;
    $('sulcos').append(shape('polygon', { points: `${top - 2},466 ${top + 2},466 ${bottom + 34},900 ${bottom - 34},900` }));
  }
  function plant(x, y, stage = 1) {
    const size = 0.22 + ((y - HORIZON) / (900 - HORIZON)) * 0.95;
    const place = shape('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(3)})` });
    const group = shape('g', { class: 'plant' });
    group.dataset.stage = String(stage);
    const lean = (Math.random() - 0.5) * 22;
    group.append(
      shape('ellipse', { class: 'seed', rx: 6, ry: 4 }),
      shape('path', { class: 'stem', d: `M0 0 Q${lean / 3} -80 ${lean} -165` }),
      shape('path', { class: 'leaf low', d: 'M0 -22 C22 -34 44 -58 58 -88 C28 -76 6 -56 0 -22Z' }),
      shape('path', { class: 'leaf', d: `M${lean / 4} -62 C-22 -74 -42 -98 -52 -128 C-24 -114 -6 -94 ${lean / 4} -62Z` }),
    );
    const ear = shape('g', { class: 'ear' });
    ear.style.transformOrigin = `${lean}px -160px`;
    for (let k = 0; k < 5; k += 1) {
      for (const side of [-1, 1]) {
        const gx = lean + side * 8;
        const gy = -160 - k * 15;
        ear.append(shape('ellipse', { cx: gx, cy: gy, rx: 6, ry: 12, transform: `rotate(${side * 24} ${gx} ${gy})` }));
      }
    }
    ear.append(shape('ellipse', { cx: lean, cy: -242, rx: 6, ry: 13 }));
    group.append(ear);
    place.append(group);
    place.dataset.y = String(y);
    const field = $('plantas');
    const next = [...field.children].find((other) => Number(other.dataset.y) > y);
    field.insertBefore(place, next ?? null);
    if (field.children.length > 70) field.firstElementChild.remove();
    requestAnimationFrame(() => requestAnimationFrame(() => group.classList.add(`s${stage}`)));
    return group;
  }
  // "primeiro o talo, depois a espiga, depois o grão cheio" (Marcos 4:28)
  function grow() {
    for (const group of document.querySelectorAll('.plant')) {
      const stage = Math.min(3, Number(group.dataset.stage) + 1);
      group.classList.remove(`s${stage - 1}`);
      group.classList.add(`s${stage}`);
      group.dataset.stage = String(stage);
    }
  }
  function showSeed() {
    const box = $('palavra');
    const seed = data.seeds[(state.planted - 1 + data.seeds.length) % data.seeds.length];
    let words = seed.verses.map((v) => v[1]).join(' ');
    // Um versículo pode abrir ou fechar aspas que pertencem ao trecho maior.
    for (const [open, close] of [['“', '”'], ['«', '»']]) {
      if (words.startsWith(open) && !words.includes(close)) words = words.slice(1);
      if (words.endsWith(close) && !words.includes(open)) words = words.slice(0, -1);
    }
    box.classList.remove('new');
    box.querySelector('p').textContent = words;
    box.querySelector('cite').textContent = seed.ref;
    void box.offsetWidth;
    box.classList.add('new');
  }
  function sow(x, y) {
    grow();
    plant(x, y);
    state.planted += 1;
    showSeed();
  }
  $('cena').addEventListener('click', (event) => {
    const matrix = $('cena').getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    sow(point.x, Math.max(HORIZON + 14, point.y));
  });
  $('plantar').addEventListener('click', () => {
    const box = $('cena').getBoundingClientRect();
    const matrix = $('cena').getScreenCTM().inverse();
    const wide = box.width > 800;
    const x = box.left + box.width * (wide ? 0.52 + Math.random() * 0.44 : 0.08 + Math.random() * 0.84);
    const point = new DOMPoint(x, 0).matrixTransform(matrix);
    sow(point.x, HORIZON + (wide ? 70 + Math.random() * 300 : 14 + Math.random() * 90));
  });
  for (const [x, y] of [[1130, 640], [1235, 600], [1040, 560], [1330, 720], [905, 530], [1180, 545], [1395, 580], [560, 510], [330, 505]]) plant(x, y, 3);

  // --- Momentos ---
  function drawMoments() {
    $('momentos').replaceChildren(...data.moments.map((m) => make('button', {
      type: 'button', 'aria-pressed': String(state.moment === m.id),
      onclick: () => { state.moment = m.id; state.verse = 0; drawMoments(); $('momentos').querySelector('[aria-pressed="true"]').focus(); },
    }, m.label)));
    const moment = data.moments.find((m) => m.id === state.moment);
    const box = $('resposta');
    box.hidden = !moment;
    if (!moment) return;
    const passage = moment.passages[state.verse % moment.passages.length];
    const more = make('div', { class: 'more' }, make('button', { type: 'button', class: 'link', onclick: () => { state.verse += 1; drawMoments(); $('resposta').querySelector('.link').focus(); } }, text.another));
    for (const id of moment.parables) {
      const parable = data.parables.find((p) => p.id === id);
      more.append(make('button', { type: 'button', class: 'link', onclick: () => openParable(id, true) }, `${text.related} ${parable.title}`));
    }
    box.replaceChildren(scripture(passage), make('p', { class: 'reference' }, passage.ref), more);
  }

  // --- Parábolas ---
  function openParable(id, go) {
    state.parable = id;
    for (const button of $('lista').querySelectorAll('button')) button.setAttribute('aria-current', String(button.dataset.id === id));
    const p = data.parables.find((item) => item.id === id);
    $('leitura').replaceChildren(
      make('h3', {}, p.title), scripture(p), make('p', { class: 'reference' }, p.ref),
      ...(p.also.length ? [make('p', { class: 'also' }, `${text.also} ${p.also.join('; ')}`)] : []),
      make('div', { class: 'gloss' }, make('h4', {}, text.context), make('p', {}, p.context), make('h4', {}, text.heart), make('p', {}, p.heart), make('p', { class: 'question' }, p.question)),
    );
    if (go) {
      $('leitura').focus({ preventScroll: true });
      $('leitura').scrollIntoView({ block: 'start' });
    }
  }
  function drawParables() {
    $('lista').replaceChildren(...data.parables.map((p) => make('li', {}, make('button', { type: 'button', 'data-id': p.id, onclick: () => openParable(p.id, true) }, p.title))));
    openParable(state.parable, false);
  }

  // --- Levar para a IA ---
  async function copyPersona(panel, status) {
    try {
      await navigator.clipboard.writeText(data.persona);
      status.textContent = text.copied;
    } catch {
      status.textContent = text.copyFail;
      if (!panel.querySelector('.persona')) panel.append(make('pre', { class: 'persona', tabindex: '0' }, data.persona));
    }
  }
  const TABS = ['claude', 'chatgpt', 'gemini', 'other'];
  function drawTake() {
    const names = { claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini', other: text.other };
    $('abas').replaceChildren(...TABS.map((id) => {
      const chosen = id === state.tab;
      return make('button', { type: 'button', role: 'tab', id: `aba-${id}`, 'aria-controls': 'painel', 'aria-selected': String(chosen), tabindex: chosen ? '0' : '-1', onclick: () => chooseTab(id) }, names[id]);
    }));
    const guide = text.ai[state.tab];
    const panel = $('painel');
    panel.setAttribute('aria-labelledby', `aba-${state.tab}`);
    const row = make('div', { class: 'row' });
    if (guide.file) row.append(make('a', { class: 'main-action', href: RELEASE + guide.file, rel: 'noopener noreferrer' }, guide.action));
    if (guide.copy) {
      const status = make('span', { role: 'status' });
      row.append(make('button', { type: 'button', class: guide.file ? 'link' : 'main-action', onclick: () => copyPersona(panel, status) }, text.copy), status);
    }
    panel.replaceChildren(make('ol', {}, ...guide.steps.map((step) => make('li', {}, step))), row, make('p', { class: 'note' }, guide.note));
    if (guide.extra) panel.append(make('p', { class: 'note' }, make('a', { href: RELEASE + guide.extra[0], rel: 'noopener noreferrer' }, guide.extra[1])));
    if (guide.code) panel.append(make('pre', { tabindex: '0' }, MCP_CONFIG));
  }
  function chooseTab(id) {
    state.tab = id;
    drawTake();
    $(`aba-${id}`).focus();
  }
  $('abas').addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    chooseTab(TABS[(TABS.indexOf(state.tab) + step + TABS.length) % TABS.length]);
  });

  // --- Idioma ---
  function draw() {
    document.documentElement.lang = text.htmlLang;
    document.title = text.title;
    for (const node of document.querySelectorAll('[data-t]')) node.textContent = text[node.dataset.t];
    for (const button of document.querySelectorAll('[data-lang]')) button.setAttribute('aria-pressed', String(button.dataset.lang === state.lang));
    if (state.planted) showSeed();
    drawMoments();
    drawParables();
    drawTake();
    $('verdade').replaceChildren(...text.truth.map(([title, body]) => make('div', {}, make('h3', {}, title), make('p', {}, body))));
  }
  function setLanguage(lang) {
    const apply = () => {
      state.lang = lang;
      text = window.TEXTOS[lang];
      data = window.SEMEADOR[lang];
      draw();
    };
    if (window.SEMEADOR?.[lang]) return apply();
    const script = document.createElement('script');
    script.src = `data/${lang}.js`;
    script.addEventListener('load', apply);
    document.head.append(script);
  }
  for (const button of document.querySelectorAll('[data-lang]')) button.addEventListener('click', () => setLanguage(button.dataset.lang));
  setLanguage('pt');
  const preferred = (navigator.language || 'pt').slice(0, 2);
  if (preferred === 'en' || preferred === 'es') setLanguage(preferred);
})();
