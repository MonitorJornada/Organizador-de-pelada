"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import { supabase, Pelada, PeladaPlayer } from "@/lib/supabase";
import { formatDatePtBr } from "@/lib/date";
import { draftTeams, DraftedTeam, DraftInput } from "@/lib/sorteio";

const TEAM_COLORS = ["bg-bib-a", "bg-bib-b", "bg-floodlight", "bg-turf", "bg-chalk", "bg-pitch-600"];

interface RatingMap {
  [playerId: string]: number | null;
}

export default function PeladaDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [pelada, setPelada] = useState<Pelada | null>(null);
  const [roster, setRoster] = useState<PeladaPlayer[]>([]);
  const [ratings, setRatings] = useState<RatingMap>({});
  const [drafted, setDrafted] = useState<DraftedTeam[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: peladaData, error: peladaErr }, { data: rosterData, error: rosterErr }] =
      await Promise.all([
        supabase.from("peladas").select("*").eq("id", id).single(),
        supabase
          .from("pelada_players")
          .select("*, players(*)")
          .eq("pelada_id", id),
      ]);

    if (peladaErr) setError(peladaErr.message);
    if (rosterErr) setError(rosterErr.message);

    setPelada((peladaData as Pelada) ?? null);
    const rows = (rosterData as PeladaPlayer[]) ?? [];
    setRoster(rows);

    const playerIds = rows.map((r) => r.player_id);
    if (playerIds.length > 0) {
      const { data: ratingRows } = await supabase
        .from("player_ranking")
        .select("player_id, media_estrelas")
        .in("player_id", playerIds);
      const map: RatingMap = {};
      for (const r of ratingRows ?? []) map[r.player_id] = r.media_estrelas;
      setRatings(map);
    }

    // if teams already assigned, reconstruct the drafted view
    if (rows.some((r) => r.team !== null)) {
      const numTeams = (peladaData as Pelada)?.num_teams ?? 2;
      const teams: DraftedTeam[] = Array.from({ length: numTeams }, (_, i) => ({
        team: i + 1,
        goalkeeper: null,
        players: [],
      }));
      for (const r of rows) {
        if (r.team === null || !r.players) continue;
        const item: DraftInput = {
          id: r.player_id,
          name: r.players.name,
          isGoalkeeper: r.role === "goleiro",
          rating: null,
        };
        const t = teams[r.team - 1];
        if (!t) continue;
        if (r.role === "goleiro") t.goalkeeper = item;
        else t.players.push(item);
      }
      setDrafted(teams);
    } else {
      setDrafted(null);
    }

    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function promoteReserve(pp: PeladaPlayer) {
    const { error } = await supabase
      .from("pelada_players")
      .update({ role: "jogador" })
      .eq("id", pp.id);
    if (error) setError(error.message);
    else load();
  }

  async function runSorteio() {
    if (!pelada) return;
    setDrafting(true);
    setError(null);
    try {
      const goleiros: DraftInput[] = roster
        .filter((r) => r.role === "goleiro" && r.players)
        .map((r) => ({
          id: r.player_id,
          name: r.players!.name,
          isGoalkeeper: true,
          rating: ratings[r.player_id] ?? null,
        }));
      const jogadores: DraftInput[] = roster
        .filter((r) => r.role === "jogador" && r.players)
        .map((r) => ({
          id: r.player_id,
          name: r.players!.name,
          isGoalkeeper: false,
          rating: ratings[r.player_id] ?? null,
        }));

      const teams = draftTeams(goleiros, jogadores, pelada.num_teams);
      setDrafted(teams);

      const updates: { id: string; team: number }[] = [];
      for (const t of teams) {
        if (t.goalkeeper) {
          const pp = roster.find((r) => r.player_id === t.goalkeeper!.id);
          if (pp) updates.push({ id: pp.id, team: t.team });
        }
        for (const p of t.players) {
          const pp = roster.find((r) => r.player_id === p.id);
          if (pp) updates.push({ id: pp.id, team: t.team });
        }
      }

      await Promise.all(
        updates.map((u) =>
          supabase.from("pelada_players").update({ team: u.team }).eq("id", u.id)
        )
      );
      await supabase.from("peladas").update({ status: "sorteada" }).eq("id", id);
      load();
    } catch (e: any) {
      setError(e.message ?? "Erro ao sortear times.");
    } finally {
      setDrafting(false);
    }
  }

  if (loading) {
    return (
      <main>
        <Nav />
        <p className="text-chalk/50">Carregando...</p>
      </main>
    );
  }

  if (!pelada) {
    return (
      <main>
        <Nav />
        <div className="card border-bib-a text-bib-a">
          {error ?? "Peladinha não encontrada."}
        </div>
      </main>
    );
  }

  const goleiros = roster.filter((r) => r.role === "goleiro");
  const jogadores = roster.filter((r) => r.role === "jogador");
  const reservas = roster.filter((r) => r.role === "reserva");

  return (
    <main>
      <Nav />

      <div className="mb-6">
        <div className="pill mb-1">
          {[formatDatePtBr(pelada.match_date_iso) ?? pelada.match_date, pelada.match_time, pelada.location]
            .filter(Boolean)
            .join(" · ")}
        </div>
        <h2 className="h-headline">{pelada.title}</h2>
      </div>

      {error && <div className="card border-bib-a text-bib-a mb-4">{error}</div>}

      <div className="flex flex-wrap gap-3 mb-6">
        <button className="btn-primary" onClick={runSorteio} disabled={drafting}>
          {drafting ? "Sorteando..." : drafted ? "Sortear novamente" : "Sortear times"}
        </button>
        <Link href={`/pelada/${id}/resultado`} className="btn-ghost">
          Registrar resultado
        </Link>
      </div>

      {drafted && (
        <section className="mb-8">
          <h3 className="h-section mb-3">Times</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            {drafted.map((t, i) => (
              <div key={t.team} className="card">
                <div className="flex items-center gap-2 mb-3">
                  <span className={`bib ${TEAM_COLORS[i % TEAM_COLORS.length]}`}>
                    {t.team}
                  </span>
                  <span className="font-display uppercase tracking-wide">
                    Time {t.team}
                  </span>
                </div>
                <ul className="text-sm space-y-1">
                  {t.goalkeeper && (
                    <li className="text-floodlight">🧤 {t.goalkeeper.name}</li>
                  )}
                  {t.players.map((p) => (
                    <li key={p.id}>{p.name}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid sm:grid-cols-2 gap-6">
        <RosterList title="Goleiros" rows={goleiros} />
        <RosterList
          title="Reservas"
          rows={reservas}
          action={(pp) => (
            <button
              className="pill hover:text-floodlight"
              onClick={() => promoteReserve(pp)}
            >
              promover →
            </button>
          )}
        />
      </section>
      <section className="mt-6">
        <RosterList title="Jogadores" rows={jogadores} columns />
      </section>
    </main>
  );
}

function RosterList({
  title,
  rows,
  columns,
  action,
}: {
  title: string;
  rows: PeladaPlayer[];
  columns?: boolean;
  action?: (pp: PeladaPlayer) => React.ReactNode;
}) {
  return (
    <div className="card">
      <div className="pill mb-2">
        {title} ({rows.length})
      </div>
      {rows.length === 0 ? (
        <p className="text-chalk/30 text-sm">— nenhum —</p>
      ) : (
        <ul
          className={`text-sm ${
            columns ? "grid grid-cols-2 gap-x-4 gap-y-1" : "space-y-1"
          }`}
        >
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2">
              <span>{r.players?.name}</span>
              {action?.(r)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
