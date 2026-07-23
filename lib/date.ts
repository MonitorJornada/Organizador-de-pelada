const WEEKDAY_MAP: Record<string, number> = {
  domingo: 0,
  "segunda-feira": 1,
  segunda: 1,
  "terça-feira": 2,
  terca: 2,
  "quarta-feira": 3,
  quarta: 3,
  "quinta-feira": 4,
  quinta: 4,
  "sexta-feira": 5,
  sexta: 5,
  sabado: 6,
  "sábado": 6,
};

function normalize(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // strip accents for lookup, but keep map keys accented too
}

/**
 * Given a free-text weekday like "Quinta-feira", returns the next upcoming
 * date (today or later) that falls on that weekday, as an ISO date string
 * (YYYY-MM-DD). Returns null if the text doesn't match a known weekday.
 */
export function guessNextDateForWeekday(
  weekdayText: string | null
): string | null {
  if (!weekdayText) return null;
  const key = normalize(weekdayText).replace("terça", "terca");
  const target =
    WEEKDAY_MAP[key] ?? WEEKDAY_MAP[normalize(weekdayText)] ?? undefined;
  if (target === undefined) return null;

  const today = new Date();
  const todayDow = today.getDay();
  let diff = target - todayDow;
  if (diff < 0) diff += 7;

  const result = new Date(today);
  result.setDate(today.getDate() + diff);
  return result.toISOString().slice(0, 10);
}

export function formatDatePtBr(iso: string | null): string | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
}
