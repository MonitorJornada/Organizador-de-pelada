export interface ParsedPelada {
  title: string;
  dateText: string | null;
  timeText: string | null;
  location: string | null;
  goleiros: string[];
  jogadores: string[];
  reservas: string[];
}

// Section headers must be short standalone lines like "🧤 GOLEIROS",
// not just any line that happens to contain the word (e.g. a player
// nicknamed "Lucas sabor jogador").
const SECTION_GOLEIROS = /^goleir[oa]s?$/i;
const SECTION_JOGADORES = /^jogador(?:es)?$/i;
const SECTION_RESERVAS = /^reservas?$/i;
const DIVIDER = /^[━_\-=~•.\s]{4,}$/;

/**
 * Remove numbering ("1.", "12)", "-", "*"), parenthetical asides,
 * and surrounding whitespace from a raw roster line.
 */
function cleanName(raw: string): string {
  let s = raw;

  // remove parenthetical content, e.g. "(se Raul ficar no outro time)"
  s = s.replace(/\([^)]*\)/g, "");

  // remove leading numbering like "1.", "12)", "1 -", "-", "*"
  s = s.replace(/^\s*(\d+)\s*[.)\-–]?\s*/, "");
  s = s.replace(/^\s*[-*•]\s*/, "");

  return s.replace(/\s+/g, " ").trim();
}

function stripEmojiAndLabel(line: string): string {
  return line
    .replace(
      /[\u{1F000}-\u{1FFFF}\u{2190}-\u{2BFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu,
      ""
    )
    .trim();
}

export function parsePeladaText(raw: string): ParsedPelada {
  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !DIVIDER.test(l));

  let title = "";
  let dateText: string | null = null;
  let timeText: string | null = null;
  let location: string | null = null;

  const goleiros: string[] = [];
  const jogadores: string[] = [];
  const reservas: string[] = [];

  type Section = "header" | "goleiros" | "jogadores" | "reservas" | null;
  let section: Section = "header";

  for (const line of lines) {
    const bareLine = stripEmojiAndLabel(line);

    if (SECTION_GOLEIROS.test(bareLine)) {
      section = "goleiros";
      continue;
    }
    if (SECTION_JOGADORES.test(bareLine)) {
      section = "jogadores";
      continue;
    }
    if (SECTION_RESERVAS.test(bareLine)) {
      section = "reservas";
      continue;
    }

    if (section === "header") {
      if (line.includes("🗓️") || /^dia:/i.test(line)) {
        dateText = stripEmojiAndLabel(line).replace(/^dia:?/i, "").trim();
      } else if (line.includes("🕖") || line.includes("🕐") || /hor[aá]rio/i.test(line)) {
        timeText = stripEmojiAndLabel(line).replace(/hor[aá]rio:?/i, "").trim();
      } else if (line.includes("📍") || /^local:/i.test(line)) {
        location = stripEmojiAndLabel(line).replace(/^local:?/i, "").trim();
      } else if (!title) {
        title = stripEmojiAndLabel(line);
      }
      continue;
    }

    const name = cleanName(line);
    if (!name) continue; // skip empty numbered slots like "2. "

    if (section === "goleiros") goleiros.push(name);
    else if (section === "jogadores") jogadores.push(name);
    else if (section === "reservas") reservas.push(name);
  }

  return {
    title: title || "Peladinha",
    dateText,
    timeText,
    location,
    goleiros,
    jogadores,
    reservas,
  };
}
