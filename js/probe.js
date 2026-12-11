// Probelauf (seit 2.61.0): Adresse mit ?probe=1 (z. B. https://…/klassenkompass/?probe=1#/heute).
// Die App startet dann mit Beispieldaten in einem eigenen Speicher nur für diesen Tab (sessionStorage): ohne Konto,
// ohne App-Sperre, ohne Abgleich. Nichts davon landet in den echten Daten – auch keine Quiz-Ergebnisse oder Abwesenheiten.
// Gedacht zum Ausprobieren und für automatische Tests (tools/probe-run.mjs). Schließen des Tabs = alles weg.
export const PROBE = (() => {
  try {
    const q = new URLSearchParams(location.search).get('probe');
    return q !== null && q !== '0' && q !== 'nein';
  } catch { return false; }
})();
// Adresse ohne Probelauf (für „Probelauf beenden“)
export const exitUrl = () => { const u = new URL(location.href); u.searchParams.delete('probe'); return u.pathname + u.search + u.hash; };
