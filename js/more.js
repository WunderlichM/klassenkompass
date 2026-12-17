// Seit 2.84.0 gruppiert nach Aufgaben: Unterricht vorbereiten, Abfragen und Spiele, Für den Bildschirm, Sport, Einstellungen.
// „Mehr“ (seit 2.46.0): alles, was man zum Vorbereiten braucht und nicht täglich im Unterricht –
// Stunden (seit 2.48.0, seit 2.57.0 auch Lerngruppen), Quiz und Jeopardy, für Sport Turniere und Hallenpläne, dazu Stundenplan und Einstellungen.
// Turniere und Hallenpläne stehen nur da, wenn eine Lerngruppe das Fach Sport hat (oder man sie hier einblendet).
import * as store from './store.js';
import * as groups from './groups.js';
import * as timetable from './timetable.js';
import * as cleanup from './cleanup.js';
import { esc, icon } from './ui.js';

const SPORT_KEY = 'klassenkompass.showSport';
const forced = () => { try { return localStorage.getItem(SPORT_KEY) === '1'; } catch { return false; } };
export const hasSport = () => forced() || groups.list().some(groups.isSport);

let root = null;
export function mount(el) {
  root = el;
  el.onclick = onClick;
  const off = store.subscribe(draw);
  draw();
  return () => { off(); el.onclick = null; root = null; };
}

const tile = (href, ic, title, text, attr = '') => { const inner = `${icon(ic, 26)}<span><b>${esc(title)}</b><small>${esc(text)}</small></span>`;
  return href ? `<a class="mo-tile card" href="${href}">${inner}</a>` : `<button type="button" class="mo-tile card" ${attr}>${inner}</button>`; };

function draw() {
  if (!root) return;
  const s = store.get(), n = groups.list().length, sport = hasSport(), q = (s.quiz?.sets || []).length;
  root.innerHTML = `<section class="page more-page">
    <div class="page-head"><div><p class="eyebrow">Vorbereiten und Einstellen</p><h1>Mehr<span class="dot">.</span></h1>
      <p class="sub">Was du nicht jeden Tag brauchst. Für den Unterricht reichen Stunden und Bildschirm.</p></div></div>
    <h2 class="mo-h2">Unterricht vorbereiten</h2>
    <div class="mo-grid">
      ${tile('#/', 'users', 'Lerngruppen', 'Sitzplan, Teams, fehlende Kinder, Räume')}
      ${tile('#/stoffplan', 'layers', 'Stoffverteilungsplan', `${(s.stoff?.list || []).length ? (s.stoff.list.length === 1 ? '1 Plan · ' : s.stoff.list.length + ' Pläne · ') : ''}Themen je Fach und Klasse über das Schuljahr`)}
      ${tile('#/hilfehefte', 'clipboard', 'Hilfehefte', `${(s.hefte?.list || []).length ? (s.hefte.list.length === 1 ? '1 Heft · ' : s.hefte.list.length + ' Hefte · ') : ''}Ein Schritt je Seite – anpassen, kopieren, drucken`)}
      ${tile('#/arbeitsstand', 'check', 'Arbeitsstand', `${(s.work?.list || []).length ? (s.work.list.length === 1 ? '1 Werkstück · ' : s.work.list.length + ' Werkstücke · ') : ''}Wer ist bei welchem Arbeitsschritt?`)}
    </div>
    <h2 class="mo-h2">Abfragen und Spiele</h2>
    <div class="mo-grid">
      ${tile('#/quiz', 'cards', 'Quiz', `${q ? q + (q === 1 ? ' Fragensatz · ' : ' Fragensätze · ') : ''}Kartenquiz mit Antwortkarten`)}
      ${tile('#/jeopardy', 'grid', 'Jeopardy', 'Spielbretter für Wiederholungsstunden')}
    </div>
    <h2 class="mo-h2">Für den Bildschirm</h2>
    <div class="mo-grid">
      ${tile('#/delaycam', 'camera', 'Delay-Cam', 'Kamerabild mit Verzögerung, z. B. für Bewegungen im Sport')}
      ${tile('#/ruhewelt', 'moon', 'Ruhe-Welt', 'Je leiser die Klasse, desto lebendiger die Unterwasser- oder Weltraumwelt')}
    </div>
    ${sport ? `<h2 class="mo-h2">Sport</h2><div class="mo-grid">
      ${tile('#/turniere', 'trophy', 'Turniere & Ranglisten', 'Jeder gegen jeden, K.-o., King of the Court')}
      ${tile('#/hallenplaene', 'hall', 'Hallenpläne', 'Hallen zeichnen, Aufbauten planen, drucken')}
    </div>` : ''}
    <h2 class="mo-h2">Einstellungen</h2>
    <div class="mo-grid">
      ${tile('', 'clock', 'Stundenplan', `${s.timetable?.rows?.length ? s.timetable.rows.length + ' Einträge · ' : ''}Zeiten und Unterricht eintragen`, 'data-a="tt"')}
      ${(c => tile('', 'trash', 'Aufräumen', c ? `${c} alte Bildschirm-${c === 1 ? 'Vorlage' : 'Vorlagen'} · Stunden bleiben im Archiv` : 'Alte Bildschirm-Vorlagen löschen · Stunden bleiben im Archiv', 'data-a="clean"'))(cleanup.count(s))}
      ${tile('', 'gear', 'Daten, Konto und Hilfe', 'Konto, App-Sperre, Design, Sicherung, Import', 'data-a="menu"')}
    </div>
    <p class="muted small-text mo-foot">${sport ? (forced() && !groups.list().some(groups.isSport) ? '<button type="button" class="link" data-a="sport-off">Sport-Bereiche wieder ausblenden</button>' : 'Sport erscheint, weil eine Lerngruppe das Fach Sport hat.') : 'Turniere und Hallenpläne erscheinen, sobald eine Lerngruppe das Fach Sport hat. <button type="button" class="link" data-a="sport-on">Jetzt einblenden</button>'}</p>
  </section>`;
}

function onClick(e) {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'tt') return timetable.editDialog();
  if (a === 'clean') return cleanup.open();
  if (a === 'menu') return document.getElementById('menu-btn')?.click();
  if (a === 'sport-on' || a === 'sport-off') { try { localStorage.setItem(SPORT_KEY, a === 'sport-on' ? '1' : '0'); } catch {} draw(); }
}
