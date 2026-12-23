const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
const PRZESUNIECIE = 22; // strona 24 pliku = strona 2 w druku

const NAGLE = [
  ['Ostre zaburzenie zachowania', 129], ['Delirium', 130], ['Myśli samobójcze', 131],
  ['Zatrucie alkoholem', 132], ['Przedawkowanie opioidów', 133], ['Zatrucie stymulantami', 134],
  ['Odstawienie alkoholu', 135], ['Odstawienie opioidów', 136], ['Ostre zaburzenia psychotyczne', 137],
  ['Ostry dystres po traumie', 138], ['Napad padaczkowy', 139],
];
const SKROTY = [
  ['Jak rozmawiać i diagnozować', 51], ['Pierwsza pomoc psychologiczna', 91], ['Kiedy skierować dalej', 64],
  ['Leki (rozdz. 14)', 324], ['Terminologia', 350], ['Słownik', 352], ['Wsparcie w okolicy', 346],
];

const widok = document.querySelector('#widok');
const naglowek = document.querySelector('#naglowek');
let dane, pdf, zadanieRysowania;

const czytaj = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const zapisz = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const zakladki = () => czytaj('zakladki', []);
const notatki = () => czytaj('notatki', {});

const esc = (t) => t.replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
const druk = (s) => (s > PRZESUNIECIE ? `s. ${s - PRZESUNIECIE}` : '');
const bez = (t) => t.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '');

function sekcja(s) {
  let nazwa = 'Strona tytułowa';
  for (const r of dane.spis) {
    if (r.strona > s) break;
    nazwa = r.tytul;
    for (const [t, str] of r.pod) if (str <= s) nazwa = t;
  }
  const nagly = NAGLE.find(([, str]) => str === s);
  return nagly ? `Nagły przypadek: ${nagly[0]}` : nazwa;
}

const pozycja = (tytul, s, dodatek = '') =>
  `<a href="#s=${s}"><span>${esc(tytul)}${dodatek}</span><small>${druk(s)}</small></a>`;
const kafle = (lista) => lista.map(([t, s]) => `<a href="#s=${s}">${esc(t)}</a>`).join('');

/* ---------- ekrany ---------- */

const ekrany = {
  start() {
    const ostatnia = czytaj('ostatnia', null);
    widok.innerHTML = `
      ${ostatnia ? `<h2>Wróć do czytania</h2><div class="lista">${pozycja(sekcja(ostatnia), ostatnia)}</div>` : ''}
      <h2>Nagłe przypadki</h2>
      <div class="telefony">Zagrożenie życia: <a href="tel:112">112</a><br>
        Kryzys, dorośli: <a href="tel:800702222">800 70 2222</a> · <a href="tel:116123">116 123</a><br>
        Dzieci i młodzież: <a href="tel:116111">116 111</a>
        <div class="uwaga">Numery dodane w aplikacji, nie pochodzą z książki.</div></div>
      <p></p><div class="kafle nagle">${kafle(NAGLE)}</div>
      <h2>Skróty</h2><div class="kafle">${kafle(SKROTY)}</div>
      <p class="uwaga">Książka nie zastępuje psychiatry. Informacje o lekach (nazwy, dostępność, dawki) sprawdzaj w aktualnych polskich charakterystykach produktów leczniczych.</p>`;
  },

  spis() {
    widok.innerHTML = '<p></p>' + dane.spis.map((r) => r.pod.length
      ? `<details><summary>${esc(r.tytul)}</summary><div class="lista">${pozycja('Początek rozdziału', r.strona)}${r.pod.map(([t, s]) => pozycja(t, s)).join('')}</div></details>`
      : r.tytul.startsWith('6.')
        ? `<details><summary>${esc(r.tytul)}</summary><div class="lista">${pozycja('Początek rozdziału', r.strona)}${NAGLE.map(([t, s]) => pozycja(t, s)).join('')}</div></details>`
        : `<div class="lista">${pozycja(r.tytul, r.strona)}</div>`).join('');
  },

  szukaj() {
    widok.innerHTML = `<p><input id="q" type="search" placeholder="np. bezsenność, lit, dawka" aria-label="Szukaj w książce" autocomplete="off"></p><div id="wyniki" class="lista"></div>`;
    const q = widok.querySelector('#q');
    q.value = sessionStorage.getItem('q') ?? '';
    q.oninput = () => { sessionStorage.setItem('q', q.value); szukaj(q.value); };
    szukaj(q.value);
  },

  moje() {
    const z = zakladki().sort((a, b) => a - b);
    const n = Object.entries(notatki());
    widok.innerHTML = `
      <h2>Zakładki</h2><div class="lista">${z.map((s) => pozycja(sekcja(s), s)).join('') || '<p class="uwaga">Brak. Dodasz je przyciskiem ☆ na stronie.</p>'}</div>
      <h2>Notatki</h2><div class="lista">${n.map(([s, t]) => pozycja(sekcja(+s), +s, `<small class="fragment">${esc(t)}</small>`)).join('') || '<p class="uwaga">Brak. Notatkę wpiszesz pod każdą stroną.</p>'}</div>
      <p class="uwaga">Zakładki i notatki zostają tylko na tym urządzeniu. Nie zapisuj w nich danych pacjentów.</p>`;
  },

  info() {
    widok.innerHTML = `
      <h2>O książce</h2>
      <p><b>Tam, gdzie nie ma psychiatry</b><br>Vikram Patel, Charlotte Hanlon<br>Polskie Stowarzyszenie Racjonalistów, Wrocław 2026</p>
      <p>Tytuł oryginału: <i>Where There Is No Psychiatrist. Second edition</i>, © The Royal College of Psychiatrists 2017. Copyright © for the Polish translation by the Translators, 2026. Tłumacze i redakcja: str. 6 pliku.</p>
      <p>Licencja <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/deed.pl" target="_blank" rel="noopener">CC BY-NC-ND 4.0</a>: wyłącznie niekomercyjnie, z podaniem autorów i wydawcy, bez zmian w treści.</p>
      <p><a href="https://tamgdzieniemapsychiatry.wordpress.com/" target="_blank" rel="noopener">Oficjalna strona polskiego wydania</a> · <a href="ksiazka.pdf" download>Pobierz PDF</a> · <a href="#s=6">Strona redakcyjna</a></p>
      <h2>O aplikacji</h2>
      <p>Bezpłatna, nieoficjalna przeglądarka niezmienionego pliku książki. Po pierwszym otwarciu działa bez internetu. Dodasz ją do telefonu z menu przeglądarki: „Dodaj do ekranu głównego”.</p>`;
  },
};

function szukaj(zapytanie) {
  const cel = widok.querySelector('#wyniki');
  const slowa = bez(zapytanie).split(/\s+/).filter((w) => w.length > 1);
  if (!slowa.length) { cel.innerHTML = ''; return; }
  const trafienia = [];
  dane.indeks.forEach(({ tekst, plaski }, i) => {
    if (!slowa.every((w) => plaski.includes(w))) return;
    const p = Math.max(0, plaski.indexOf(slowa[0]) - 60);
    let fragment = esc(tekst.slice(p, p + 160));
    const ile = slowa.reduce((n, w) => n + plaski.split(w).length - 1, 0);
    trafienia.push({ s: i + 1, ile, fragment });
  });
  trafienia.sort((a, b) => b.ile - a.ile || a.s - b.s);
  cel.innerHTML = `<p class="uwaga">Stron z trafieniem: ${trafienia.length}${trafienia.length > 60 ? ' (pokazuję 60)' : ''}</p>` +
    trafienia.slice(0, 60).map((t) => pozycja(sekcja(t.s), t.s, `<small class="fragment">…${t.fragment}…</small>`)).join('');
}

/* ---------- czytnik ---------- */

async function ladujPdf() {
  pdf ??= (async () => {
    const lib = await import(PDFJS + 'pdf.min.mjs');
    // worker z obcej domeny trzeba uruchomić przez blob
    const kod = await (await fetch(PDFJS + 'pdf.worker.min.mjs')).blob();
    lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([kod], { type: 'text/javascript' }));
    // plik pobieramy tutaj, bo worker z blob nie korzysta z pamięci offline
    const odp = await fetch('ksiazka.pdf');
    if (!odp.ok) throw new Error('ksiazka.pdf ' + odp.status);
    return lib.getDocument({ data: await odp.arrayBuffer() }).promise;
  })().catch((e) => { pdf = null; throw e; });
  return pdf;
}

async function rysuj(s, kolumna) {
  const kartka = widok.querySelector('#kartka');
  try {
    const strona = await (await ladujPdf()).getPage(s);
    if (!kartka.isConnected) return;
    const baza = strona.getViewport({ scale: 1 });
    // tryb kolumnowy: 42% szerokości; kolumny zaczynają się ok. 11% i 51% strony
    const czesc = kolumna === null ? 1 : 0.42;
    const skala = kartka.clientWidth / (baza.width * czesc);
    const gestosc = Math.min((window.devicePixelRatio || 1) * 1.5, 4);
    const vp = strona.getViewport({
      scale: skala * gestosc,
      offsetX: kolumna === null ? 0 : -baza.width * (kolumna ? 0.495 : 0.095) * skala * gestosc,
    });
    const plotno = document.createElement('canvas');
    plotno.width = Math.floor(baza.width * czesc * skala * gestosc);
    plotno.height = Math.floor(vp.height);
    plotno.style.width = '100%';
    plotno.setAttribute('role', 'img');
    plotno.setAttribute('aria-label', dane.strony[s - 1]);
    zadanieRysowania?.cancel();
    zadanieRysowania = strona.render({ canvasContext: plotno.getContext('2d'), viewport: vp });
    await zadanieRysowania.promise;
    kartka.replaceChildren(plotno);
  } catch (e) {
    if (e?.name === 'RenderingCancelledException') return;
    console.error(e);
    kartka.innerHTML = '<p style="color:#000;padding:16px">Nie udało się wyświetlić strony. Przy pierwszym uruchomieniu potrzebny jest internet.</p>';
  }
}

function czytnik(s) {
  const ile = dane.strony.length;
  s = Math.min(Math.max(1, s), ile);
  zapisz('ostatnia', s);
  const waski = innerWidth < 700;
  const kolumny = czytaj('kolumny', false) && waski;
  let kolumna = kolumny ? (sessionStorage.getItem('odKonca') ? 1 : 0) : null;
  sessionStorage.removeItem('odKonca');
  naglowek.textContent = sekcja(s);

  widok.innerHTML = `
    <div class="pasek">
      <button id="zakl" aria-pressed="${zakladki().includes(s)}">${zakladki().includes(s) ? '★' : '☆'} Zakładka</button>
      ${waski ? `<button id="tryb" aria-pressed="${kolumny}">Powiększ kolumny</button>` : ''}
    </div>
    <div id="kartka"></div>
    <div class="pasek">
      <button id="poprz">‹ Poprzednia</button>
      <span><input id="nr" type="number" value="${s}" min="1" max="${ile}" aria-label="Numer strony pliku"> / ${ile}</span>
      <button id="nast">Następna ›</button>
    </div>
    <p class="uwaga">${druk(s) ? `W druku: ${druk(s)}` : ''}</p>
    <textarea id="notatka" placeholder="Twoja notatka do tej strony" aria-label="Notatka">${esc(notatki()[s] ?? '')}</textarea>`;

  const el = (id) => widok.querySelector('#' + id);
  const idz = (n) => location.replace(`#s=${n}`);
  const dalej = () => {
    if (kolumna === 0) { kolumna = 1; rysuj(s, kolumna); scrollTo(0, 0); } else if (s < ile) idz(s + 1);
  };
  const cofnij = () => {
    if (kolumna === 1) { kolumna = 0; rysuj(s, kolumna); } else if (s > 1) {
      if (kolumny) sessionStorage.setItem('odKonca', '1');
      idz(s - 1);
    }
  };
  el('nast').onclick = dalej;
  el('poprz').onclick = cofnij;
  el('nr').onchange = (e) => idz(+e.target.value || s);
  if (waski) el('tryb').onclick = () => { zapisz('kolumny', !kolumny); czytnik(s); };
  el('zakl').onclick = () => {
    const z = zakladki();
    const jest = !z.includes(s);
    zapisz('zakladki', jest ? [...z, s] : z.filter((x) => x !== s));
    el('zakl').setAttribute('aria-pressed', jest);
    el('zakl').textContent = `${jest ? '★' : '☆'} Zakładka`;
  };
  el('notatka').oninput = (e) => {
    const n = notatki();
    if (e.target.value.trim()) n[s] = e.target.value; else delete n[s];
    zapisz('notatki', n);
  };
  let x0, y0;
  el('kartka').ontouchstart = (e) => { [x0, y0] = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : [null, null]; };
  el('kartka').ontouchend = (e) => {
    if (x0 === null || (window.visualViewport?.scale ?? 1) > 1.05) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) (dx < 0 ? dalej : cofnij)();
  };
  onkeydown = (e) => {
    if (e.target.matches('input, textarea')) return;
    if (e.key === 'ArrowRight') dalej();
    if (e.key === 'ArrowLeft') cofnij();
  };
  rysuj(s, kolumna);
}

/* ---------- nawigacja ---------- */

function pokaz() {
  const h = location.hash.slice(1) || 'start';
  onkeydown = null;
  const m = h.match(/^s=(\d+)$/);
  const nazwa = m ? null : (h in ekrany ? h : 'start');
  for (const a of document.querySelectorAll('nav a')) a.classList.toggle('wybrane', a.dataset.z === nazwa);
  if (m) czytnik(+m[1]);
  else { naglowek.textContent = 'Tam, gdzie nie ma psychiatry'; ekrany[nazwa](); }
  scrollTo(0, 0);
}

document.querySelector('#wstecz').onclick = () => (history.length > 1 ? history.back() : (location.hash = 'start'));
addEventListener('hashchange', pokaz);
let szerokosc = innerWidth;
addEventListener('resize', () => { if (innerWidth !== szerokosc) { szerokosc = innerWidth; if (location.hash.startsWith('#s=')) pokaz(); } });

try {
  dane = await (await fetch('dane.json')).json();
  dane.indeks = dane.strony.map((t) => {
    const tekst = t.replace(/(\p{L})-\r?\n(\p{Ll})/gu, '$1$2').replace(/\s+/g, ' ');
    return { tekst, plaski: bez(tekst) };
  });
  pokaz();
} catch (e) {
  console.error(e);
  widok.textContent = 'Nie udało się wczytać książki. Sprawdź połączenie i odśwież.';
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
