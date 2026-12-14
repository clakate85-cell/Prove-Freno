// ==== Parking FVG — corrispondenza treno arrivo/partenza in sosta ====
// Ogni riga indica un treno in arrivo che sosta in un impianto e riparte come altro treno.
// La periodicità usa "Lv"/"L" (lavorativo) + giorni 1-6, "F" per festivo e, in alcuni casi,
// una data singola come "01-gen". Gli stili di spaziatura ("L 1 -5", "L1-5", "Lv 1-5") sono
// equivalenti. Più condizioni unite da virgola o punto e virgola sono alternative (OR).
// Le date senza anno sono riferite all'orario 13/12/2026 – 11/12/2027 (dic = 2026, gen = 2027).

const PARKING_MONTHS = { gen:1, feb:2, mar:3, apr:4, mag:5, giu:6, lug:7, ago:8, set:9, ott:10, nov:11, dic:12 };

function parkingResolveYear(d, m){
  if (m === 12) return d >= 13 ? 2026 : 2027;
  return 2027;
}

function parkingNormalizeToken(raw){
  // "L 1 -5", "Lv 1-5", "L1-5" -> "L1-5" ; "LV6" -> "L6"
  return raw.trim().toUpperCase().replace(/\s+/g, '').replace(/^LV/, 'L');
}

function parkingExpandDays(spec){
  const m = spec.match(/^(\d)(?:-(\d))?$/);
  if (!m) return [];
  const a = +m[1], b = m[2] ? +m[2] : +m[1];
  const days = [];
  for (let i=a;i<=b;i++) days.push(i);
  return days;
}

// Ritorna un array di condizioni: weekday / festivo / date / unknown
function parkingParsePeriodicita(raw){
  const parts = raw.split(/[,;]/).map(s => s.trim()).filter(Boolean);
  const conditions = [];
  for (const part of parts) {
    const tok = parkingNormalizeToken(part);
    if (tok === 'F') { conditions.push({ kind: 'festivo' }); continue; }
    let m = tok.match(/^L(\d)(?:-(\d))?$/);
    if (m) { conditions.push({ kind: 'weekday', days: parkingExpandDays(m[2] ? `${m[1]}-${m[2]}` : m[1]) }); continue; }
    m = tok.match(/^(\d{1,2})-([A-Z]{3})$/);            // es. "01-GEN"
    if (m && PARKING_MONTHS[m[2].toLowerCase()]) {
      const mo = PARKING_MONTHS[m[2].toLowerCase()], d = +m[1];
      conditions.push({ kind: 'date', d, m: mo, y: parkingResolveYear(d, mo) });
      continue;
    }
    conditions.push({ kind: 'unknown', raw: part });
  }
  return conditions;
}

function parkingMatches(conditions, d, m, y){
  const festivo = isFestivoDMY(d, m, y); // riusa da logic.js
  const dow = new Date(y, m-1, d).getDay();
  const code = dow === 0 ? 7 : dow;
  let anyUnknown = false;
  for (const c of conditions) {
    if (c.kind === 'festivo' && festivo) return true;
    if (c.kind === 'weekday' && !festivo && c.days.includes(code)) return true;
    if (c.kind === 'date' && c.d === d && c.m === m && c.y === y) return true;
    if (c.kind === 'unknown') anyUnknown = true;
  }
  return anyUnknown ? null : false;
}
