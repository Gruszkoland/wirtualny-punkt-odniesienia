/* Ankieta: pytanie o problem -> 3 slajdy po 3 pytania -> wynik i kontakt. */
(() => {
/* Wysyłka przez Web3Forms. Formularze włączają się dopiero, gdy oba pola są wypełnione; do tego czasu strona pokazuje telefon. */
const WYSYLKA = { klucz: '', administrator: '' }, CZYNNE = !!(WYSYLKA.klucz && WYSYLKA.administrator);
const TEL = '<a class="btn" href="tel:+48502260232">Zadzwoń: 502 260 232</a>';
async function wyslij(temat, pola, kontakt, pulapka) {
  const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: WYSYLKA.klucz, subject: temat, ...(/^\S+@\S+\.\S+$/.test(kontakt) ? { email: kontakt } : {}), ...(pulapka ? { botcheck: true } : {}), ...pola }) });
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.success) throw new Error(j.message || 'HTTP ' + r.status);
}
async function obsluz(form, temat, pola, kontakt, gotowe) {
  const b = form.querySelector('.btn'), t = b.textContent, pot = form.querySelector('[name=botcheck]').checked; if (b.disabled) return; b.disabled = true; b.textContent = 'Wysyłam…'; form.querySelector('.blad')?.remove();
  try { await wyslij(temat, pola, kontakt, pot); gotowe(); }
  catch { b.disabled = false; b.textContent = t; form.insertAdjacentHTML('beforeend', '<p class="blad" role="alert">Nie udało się wysłać. Spróbuj ponownie albo zadzwoń: <a href="tel:+48502260232">502 260 232</a>.</p>'); }
}
const ILE = ['Jak dokładnie mamy wszystko wyjaśniać?', ['Od podstaw', 'W skrócie', 'Wystarczy mi efekt']], START = ['Kiedy chcesz zacząć?', ['Od razu', 'W ciągu miesiąca', 'Na razie się rozglądam']];
const K = [
  { t: 'Nie widać mnie w Google', o: 'Klienci szukają, ale trafiają na inne firmy.', s: 'Uporządkowanie wizytówki Google',
    q: [[['Czy firma ma wizytówkę w Google?', ['Tak', 'Nie', 'Nie wiem']], ['Co widać po wpisaniu nazwy firmy w Google?', ['Nic o mojej firmie', 'Błędne lub stare dane', 'Wszystko się zgadza', 'Nie wiem']], ['Gdzie są Twoi klienci?', ['W jednym mieście', 'W województwie', 'W całej Polsce']]],
      [['Jak dobrze znasz wizytówkę Google?', ['Nie znam jej', 'Wiem, co to jest', 'Edytuję ją na bieżąco']], ['Kto ma do niej dostęp?', ['Ja', 'Ktoś inny', 'Nie wiem']], ILE],
      [['Co ma się zmienić najpierw?', ['Poprawne dane w Google', 'Więcej telefonów', 'Więcej wizyt na miejscu']], ['Po czym poznasz, że było warto?', ['Klienci powiedzą, że znaleźli mnie w Google', 'Wzrosną liczby w wizytówce', 'Dane wreszcie będą się zgadzać']], START]],
    e: ['Kompletna wizytówka: dane, kategorie, opis, usługi i zdjęcia', 'Lista zaleceń, co robić dalej'], n: 'Nie obiecujemy miejsca w wynikach ani liczby telefonów, bo o tym decyduje Google i klienci.' },
  { t: 'Nie mam czasu na wizytówkę i opinie', o: 'Profil w Google stoi, a opinie czekają na odpowiedź.', s: 'Prowadzenie wizytówki Google',
    q: [[['Jak często coś dodajesz do wizytówki?', ['Co tydzień', 'Kilka razy w roku', 'Nigdy']], ['Co zabiera najwięcej czasu?', ['Odpowiedzi na opinie', 'Wpisy i zdjęcia', 'Zmiany godzin i usług']], ['Ile opinii przychodzi w miesiącu?', ['Prawie żadna', 'Do 10', 'Ponad 10']]],
      [['Czy wiesz, ile osób ogląda wizytówkę?', ['Tak', 'Mniej więcej', 'Nie']], ['Co robisz po negatywnej opinii?', ['Odpowiadam', 'Nie odpowiadam', 'Nie wiem, co napisać']], ILE],
      [['Co chcesz nam przekazać?', ['Całą wizytówkę', 'Tylko opinie', 'Tylko wpisy i zdjęcia']], ['Jaki efekt jest najważniejszy?', ['Odzyskany czas', 'Odpowiedź na każdą opinię', 'Więcej zapytań']], START]],
    e: ['2 wpisy w miesiącu i bieżące zmiany', 'Odpowiedzi na opinie, do 10 w miesiącu', 'Krótki raport: wyświetlenia, telefony, kliknięcia'], n: 'Nie usuwamy prawdziwych opinii i nie kupujemy nowych.' },
  { t: 'Nie mam dobrej strony', o: 'Nie ma jej wcale albo nie przynosi zapytań.', s: 'Prosta strona internetowa',
    q: [[['Czy firma ma stronę?', ['Nie', 'Tak, ale przestarzałą', 'Tak, ale nie ma z niej zapytań']], ['Skąd dziś przychodzą klienci?', ['Z poleceń', 'Z Google', 'Z Facebooka lub Instagrama']], ['Co klient ma zrobić na stronie?', ['Zadzwonić', 'Napisać', 'Poznać ofertę']]],
      [['Czy masz własną domenę?', ['Tak', 'Nie', 'Nie wiem, co to jest']], ['Co masz już gotowe?', ['Teksty i zdjęcia', 'Same zdjęcia', 'Jeszcze nic']], ILE],
      [['Jaki efekt jest najważniejszy?', ['Więcej zapytań', 'Lepsze pierwsze wrażenie', 'Adres, który mogę podać klientom']], ['Jak duża ma być strona?', ['Jedna strona wystarczy', 'Kilka podstron', 'Nie wiem']], START]],
    e: ['Jedna strona, do 6 sekcji, z ofertą i kontaktem', 'Wygodna wersja na telefon i podstawy pod Google', '2 rundy poprawek'], n: 'Sama strona nie gwarantuje zapytań. Działa najlepiej razem z wizytówką Google.' }
];
const SL = ['Twój problem', 'Co już wiesz', 'Oczekiwany efekt'];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let S = { k: null, i: 0, a: {}, own: {}, c: {}, f: {}, sent: false, csent: false, miss: false };
const gates = [], subs = []; let box;
const save = () => {};
const cf = (id, l, v, x = '') => `<div class="fld"><label for="${id}">${l}</label><input id="${id}" data-f="${id}" required value="${esc(v || '')}" ${x}></div>`;
const ok = id => `<label class="zgoda" for="${id}"><input type="checkbox" id="${id}" required><span>Zgadzam się na kontakt w sprawie mojego zapytania.</span></label><p class="rodo">Administratorem danych jest ${esc(WYSYLKA.administrator)}. Użyjemy ich tylko do odpowiedzi na to zapytanie. Wiadomość dostarcza usługa Web3Forms.</p><input type="checkbox" name="botcheck" hidden tabindex="-1" autocomplete="off">`;
function val(s, q) { const k = S.k + '.' + s + '.' + q, v = S.a[k]; return v === 'own' ? (S.own[k] || '').trim() : v === undefined ? '' : K[S.k].q[s][q][1][v]; }
function view() {
  if (S.k === null) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false; const c = K[S.k], i = S.i;
  const head = `<div class="a-top"><p class="a-cat">${c.t}</p><button type="button" class="lnk" data-do="reset">Zmień problem</button></div><ol class="a-bar">${[...SL, 'Wynik'].map((s, n) => `<li class="${n < i || S.sent ? 'był' : n === i ? 'jest' : ''}"${n === i ? ' aria-current="step"' : ''}>${s}</li>`).join('')}</ol>`;
  if (S.sent) box.innerHTML = head + `<div class="a-body" role="status"><h3 tabindex="-1">Dziękujemy za odpowiedzi</h3><p>Odezwiemy się w dni robocze, między 9:00 a 17:00.</p><button type="button" class="lnk" data-do="reset">Wypełnij jeszcze raz</button></div>`;
  else if (i < 3) box.innerHTML = head + `<div class="a-body slajd"><h3 tabindex="-1">${SL[i]}</h3>${c.q[i].map(([q, o], n) => { const k = S.k + '.' + i + '.' + n, v = S.a[k], need = S.miss && !val(i, n); return `<fieldset class="${need ? 'brak' : ''}"><legend>${q}${need ? '<em>Zaznacz lub wpisz odpowiedź</em>' : ''}</legend><div class="guziki">${o.map((t, m) => `<button type="button" aria-pressed="${v === m}" data-k="${k}" data-v="${m}">${t}</button>`).join('')}<button type="button" class="wlasna" aria-pressed="${v === 'own'}" data-k="${k}" data-v="own">Własna odpowiedź</button></div>${v === 'own' ? `<input class="own" id="own-${k.replace(/\./g, '-')}" data-own="${k}" aria-label="Własna odpowiedź: ${q}" placeholder="Wpisz swoją odpowiedź" maxlength="300" value="${esc(S.own[k] || '')}">` : ''}</fieldset>`; }).join('')}<div class="a-nav">${i ? '<button type="button" class="lnk" data-do="back">Wstecz</button>' : '<span></span>'}<button type="button" class="btn" data-do="next">${i < 2 ? 'Dalej' : 'Zobacz wynik'}</button></div></div>`;
  else { const low = S.a[S.k + '.1.2'] === 0, slow = S.a[S.k + '.2.2'] === 2;
    box.innerHTML = head + `<div class="a-body wynik"><div><h3 tabindex="-1">Proponujemy: ${c.s}</h3><p><b>Czego możesz się spodziewać</b></p><ul>${c.e.map(x => `<li>${x}</li>`).join('')}${low ? '<li>Każdy krok wyjaśnimy od podstaw</li>' : ''}</ul><p>${c.n}</p><p>Dla Ciebie liczy się: <b>${esc(val(2, S.k === 2 ? 0 : S.k === 1 ? 1 : 0))}</b>. Od tego zaczniemy rozmowę${slow ? ', bez pośpiechu' : ''}.</p></div>${CZYNNE ? `<form id="a-form">${cf('a-imie', 'Imię i nazwa firmy', S.f['a-imie'])}${cf('a-kontakt', 'Telefon lub e-mail', S.f['a-kontakt'])}${ok('a-zgoda')}<div class="a-nav"><button type="button" class="lnk" data-do="back">Wstecz</button><button class="btn">Wyślij odpowiedzi</button></div></form>` : `<div class="dzwon"><p>Zadzwoń i powiedz nam o tym wyniku. Rozmowa jest bezpłatna.</p><p>${TEL}</p><button type="button" class="lnk" data-do="back">Wstecz</button></div>`}</div>`; }
}
const go = (foc = true) => { view(); gates.forEach(drawGate); save(); subs.forEach(f => f(S)); if (foc && S.k !== null) { box.querySelector('h3')?.focus({ preventScroll: true }); const r = box.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight * .5) box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); } };
const drawGate = g => g.querySelectorAll('[data-gate]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.gate === S.k)));
window.Ankieta = {
  K, on: f => subs.push(f), state: () => S,
  pick(k) { S.k = k; S.i = 0; S.sent = false; S.miss = false; go(); },
  init(boxSel, gateSel) {
    box = document.querySelector(boxSel); box.classList.add('ankieta');
    document.querySelectorAll(gateSel).forEach(g => { g.innerHTML = K.map((c, i) => `<button type="button" data-gate="${i}" aria-pressed="false"><b>${c.t}</b><span>${c.o}</span></button>`).join(''); g.addEventListener('click', e => { const b = e.target.closest('[data-gate]'); if (b) this.pick(+b.dataset.gate); }); gates.push(g); });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.k) { S.a[d.k] = d.v === 'own' ? 'own' : +d.v; const y = scrollY; view(); save(); scrollTo(0, y); const sel = d.v === 'own' ? `[data-own="${d.k}"]` : `[data-k="${d.k}"][data-v="${d.v}"]`; box.querySelector(sel)?.focus({ preventScroll: true }); }
      else if (d.do === 'next') { if ([0, 1, 2].some(n => !val(S.i, n))) { S.miss = true; view(); box.querySelector('.brak button')?.focus(); } else { S.miss = false; S.i++; go(); } }
      else if (d.do === 'back') { S.i--; S.miss = false; go(); }
      else if (d.do === 'reset') { S = { ...S, k: null, i: 0, a: {}, own: {}, sent: false, miss: false }; go(false); gates[0]?.querySelector('button')?.focus(); } });
    box.addEventListener('input', e => { const d = e.target.dataset; if (d.own) S.own[d.own] = e.target.value; if (d.f) S.f[d.f] = e.target.value; save(); });
    box.addEventListener('submit', e => { e.preventDefault(); const c = K[S.k], p = { 'Kategoria': c.t, 'Proponowana usługa': c.s }; c.q.forEach((g, i) => g.forEach(([q], n) => { p[q] = val(i, n); }));
      obsluz(e.target, 'Ankieta ze strony: ' + c.t, { 'Imię i firma': S.f['a-imie'], 'Kontakt': S.f['a-kontakt'], ...p }, (S.f['a-kontakt'] || '').trim(), () => { S.sent = true; S.f = {}; go(); }); });
    const kf = document.querySelector('#kontakt-form');
    if (kf && !CZYNNE) kf.innerHTML = `<h3>Zadzwoń, rozmowa jest bezpłatna</h3><p>Odbieramy od poniedziałku do piątku, między 9:00 a 17:00.</p>${TEL}`;
    else if (kf) { const dr = () => { kf.innerHTML = S.csent ? '<div role="status"><h3>Dziękujemy za wiadomość</h3><p>Odezwiemy się w dni robocze, między 9:00 a 17:00.</p></div>' : cf('k-imie', 'Imię', S.c['k-imie'], 'autocomplete="given-name"') + cf('k-kontakt', 'Telefon lub e-mail', S.c['k-kontakt']) + `<div class="fld"><label for="k-tresc">W czym możemy pomóc?</label><textarea id="k-tresc" data-f="k-tresc" rows="4" required>${esc(S.c['k-tresc'] || '')}</textarea></div>` + ok('k-zgoda') + '<button class="btn">Wyślij wiadomość</button>'; };
      kf.addEventListener('input', e => { if (e.target.dataset.f) { S.c[e.target.dataset.f] = e.target.value; save(); } }); kf.addEventListener('submit', e => { e.preventDefault(); obsluz(kf, 'Wiadomość ze strony', { 'Imię': S.c['k-imie'], 'Kontakt': S.c['k-kontakt'], 'Wiadomość': S.c['k-tresc'] }, (S.c['k-kontakt'] || '').trim(), () => { S.csent = true; S.c = {}; dr(); }); }); dr(); }
    view(); gates.forEach(drawGate);
  }
};
})();
