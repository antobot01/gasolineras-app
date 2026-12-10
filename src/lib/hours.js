// Parses the "Horario" text from the government data and tells whether a station is open at `date`.
//
// Real examples from the data:
//   "L-D: 24H"
//   "L-D: 06:00-22:00"
//   "L-V: 07:00-21:30; S: 08:00-15:30"
//   "L-V: 07:30-15:00 y 16:30-20:00; S: 08:00-14:00"
//   "L: 06:00-22:00; M-S: 24H; D: 07:00-22:00"
//   "L-D: 06:00-00:00"   (00:00 as an end time means midnight)
//
// Returns true (open), false (closed), or null when the text can't be read (treated as unknown).

const DAYS = { L: 1, M: 2, X: 3, J: 4, V: 5, S: 6, D: 7 }; // ISO weekday: Monday=1 ... Sunday=7
const MINUTES_IN_DAY = 24 * 60;

function parseDays(text) {
  const m = text.trim().match(/^([LMXJVSD])(?:-([LMXJVSD]))?$/i);
  if (!m) return null;
  const from = DAYS[m[1].toUpperCase()];
  const to = m[2] ? DAYS[m[2].toUpperCase()] : from;
  return { from, to };
}

// Each range is "HH:MM-HH:MM" or "24H". Returns [start, end) pairs in minutes, or null.
function parseRanges(text) {
  const ranges = [];
  for (const part of text.split(/\s+y\s+/)) {
    const p = part.trim();
    if (/^24\s*h$/i.test(p)) {
      ranges.push([0, MINUTES_IN_DAY]);
      continue;
    }
    const m = p.match(/^(\d{2}):(\d{2})\s*-\s*(\d{2}):(\d{2})$/);
    if (!m) return null;
    const start = Number(m[1]) * 60 + Number(m[2]);
    let end = Number(m[3]) * 60 + Number(m[4]);
    if (end === 0) end = MINUTES_IN_DAY; // "06:00-00:00" ends at midnight
    ranges.push([start, end]);
  }
  return ranges;
}

export function isOpenAt(horario, date = new Date()) {
  const segments = horario.split(";").map((s) => s.trim()).filter(Boolean);
  if (segments.length === 0) return null;

  const today = date.getDay() || 7; // JS: Sunday=0 -> 7
  const now = date.getHours() * 60 + date.getMinutes();

  let todayMatched = false;
  let openToday = false;

  for (const segment of segments) {
    const m = segment.match(/^([^:]+):\s*(.+)$/);
    if (!m) return null;
    const days = parseDays(m[1]);
    const ranges = parseRanges(m[2]);
    if (!days || !ranges) return null;

    if (today >= days.from && today <= days.to) {
      todayMatched = true;
      if (ranges.some(([start, end]) => now >= start && now < end)) openToday = true;
    }
  }

  // If today isn't covered by any segment, the station has no hours for today: closed.
  return todayMatched ? openToday : false;
}
