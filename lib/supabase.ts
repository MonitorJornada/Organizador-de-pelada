import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  // This only throws at runtime in the browser/server when actually used,
  // so the build won't fail if env vars are set later in Vercel.
  console.warn(
    "Supabase env vars ausentes. Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ---- Tipos ----

export type PlayerRole = "goleiro" | "jogador" | "reserva";

export interface Player {
  id: string;
  name: string;
  created_at: string;
}

export interface Pelada {
  id: string;
  title: string;
  match_date: string | null;
  match_date_iso: string | null;
  match_time: string | null;
  location: string | null;
  num_teams: number;
  status: "aberta" | "sorteada" | "encerrada";
  created_at: string;
}

export interface PeladaPlayer {
  id: string;
  pelada_id: string;
  player_id: string;
  role: PlayerRole;
  team: number | null;
  players?: Player;
}

export interface PeladaStat {
  id: string;
  pelada_id: string;
  player_id: string;
  stars: number | null;
  goals: number;
}

export interface PeladaAward {
  id: string;
  pelada_id: string;
  category: "melhor_jogador" | "melhor_defensor" | "melhor_goleiro";
  player_id: string;
}
