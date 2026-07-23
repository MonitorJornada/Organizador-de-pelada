export interface DraftInput {
  id: string;
  name: string;
  isGoalkeeper: boolean;
  rating: number | null; // average stars, null = no history yet
}

export interface DraftedTeam {
  team: number;
  goalkeeper: DraftInput | null;
  players: DraftInput[];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Distributes goalkeepers round-robin across teams (random order,
 * since goalkeeper "skill balance" isn't rated the same way as line players).
 */
function distributeGoalkeepers(
  goalkeepers: DraftInput[],
  numTeams: number
): (DraftInput | null)[] {
  const slots: (DraftInput | null)[] = new Array(numTeams).fill(null);
  const shuffled = shuffle(goalkeepers);
  shuffled.forEach((gk, i) => {
    slots[i % numTeams] = gk;
  });
  return slots;
}

/**
 * Balances outfield players across teams.
 * - If nobody has a rating yet (first pelada), just shuffle and deal round-robin.
 * - If ratings exist, sort by rating desc and deal in a "snake" order
 *   (1,2,3...N,N...3,2,1) so total rating stays close across teams.
 */
function distributePlayers(
  players: DraftInput[],
  numTeams: number
): DraftInput[][] {
  const teams: DraftInput[][] = Array.from({ length: numTeams }, () => []);
  const hasAnyRating = players.some((p) => p.rating !== null);

  if (!hasAnyRating) {
    const shuffled = shuffle(players);
    shuffled.forEach((p, i) => teams[i % numTeams].push(p));
    return teams;
  }

  // Unrated players are treated as an average/neutral rating (3 stars)
  // so they don't all cluster on one team.
  const sorted = [...players].sort(
    (a, b) => (b.rating ?? 3) - (a.rating ?? 3)
  );

  let teamIndex = 0;
  let direction = 1;
  for (const p of sorted) {
    teams[teamIndex].push(p);
    if (teamIndex === numTeams - 1 && direction === 1) direction = -1;
    else if (teamIndex === 0 && direction === -1) direction = 1;
    else teamIndex += direction;
  }
  return teams;
}

export function draftTeams(
  goalkeepers: DraftInput[],
  players: DraftInput[],
  numTeams: number
): DraftedTeam[] {
  const gkSlots = distributeGoalkeepers(goalkeepers, numTeams);
  const playerSlots = distributePlayers(players, numTeams);

  return Array.from({ length: numTeams }, (_, i) => ({
    team: i + 1,
    goalkeeper: gkSlots[i],
    players: playerSlots[i],
  }));
}
