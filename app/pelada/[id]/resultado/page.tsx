"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Nav from "@/components/Nav";
import { supabase, Pelada, PeladaPlayer } from "@/lib/supabase";

type StatDraft = { stars: number; goals: number };
type AwardCategory = "melhor_jogador" | "melhor_defensor" | "melhor_goleiro";

const AWARD_LABELS: Record<AwardCategory, string> = {
  melhor_jogador: "Melhor jogador do dia",
  melhor_defensor: "Melhor defensor",
  melhor_goleiro: "Melhor goleiro",
};

export default function ResultadoPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [pelada, setPelada] = useState<Pelada | null>(null);
  const [roster, setRoster] = useState<PeladaPlayer[]>([]);
  const [stats, setStats] = useState<Record<string, StatDraft>>({});
  const [awards, setAwards] = useState<Partial<Record<AwardCategory, string>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: peladaData }, { data: rosterData }, { data: statsData }, { data: awardsData }] =
      await Promise.all([
        supabase.from("peladas").select("*").eq("id", id).single(),
        supabase.from("pelada_players").select("*, players(*)").eq("pelada_id", id),
        supabase.from("pelada_stats").select("*").eq("pelada_id", id),
        supabase.from("pelada_awards").select("*").eq("pelada_id", id),
      ]);

    setPelada((peladaData as Pelada) ?? null);
    setRoster((rosterData as PeladaPlayer[]) ?? []);

    const initialStats: Record<string, StatDraft> = {};
    for (const r of (rosterData as PeladaPlayer[]) ?? []) {
      initialStats[r.player_id] = { stars: 0, goals: 0 };
    }
    for (const s of statsData ?? []) {
      initialStats[s.player_id] = { stars: s.stars ?? 0, goals: s.goals ?? 0 };
    }
    setStats(initialStats);

    const initialAwards: Partial<Record<AwardCategory, string>> = {};
    for (const a of awardsData ?? []) {
      initialAwards[a.category as AwardCategory] = a.player_id;
    }
    setAwards(initialAwards);

    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  function updateStat(playerId: string, patch: Partial<StatDraft>) {
    setStats((prev) => ({
      ...prev,
      [playerId]: { ...prev[playerId], ...patch },
    }));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const statRows = Object.entries(stats).map(([player_id, s]) => ({
        pelada_id: id,
        player_id,
        stars: s.stars > 0 ? s.stars : null,
        goals: s.goals || 0,
      }));
      if (statRows.length > 0) {
        const { error: statsErr } = await supabase
          .from("pelada_stats")
          .upsert(statRows, { onConflict: "pelada_id,player_id" });
        if (statsErr) throw statsErr;
      }

      const awardRows = Object.entries(awards)
        .filter(([, playerId]) => !!playerId)
        .map(([category, player_id]) => ({
          pelada_id: id,
          category,
          player_id,
        }));
      if (awardRows.length > 0) {
        const { error: awardsErr } = await supabase
          .from("pelada_awards")
          .upsert(awardRows, { onConflict: "pelada_id,category" });
        if (awardsErr) throw awardsErr;
      }

      const { error: statusErr } = await supabase
        .from("peladas")
        .update({ status: "encerrada" })
        .eq("id", id);
      if (statusErr) throw statusErr;

      router.push(`/pelada/${id}`);
    } catch (e: any) {
      setError(e.message ?? "Erro ao salvar resultado.");
    } finally {
      setSaving(false);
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
        <div className="card border-bib-a text-bib-a">Peladinha não encontrada.</div>
      </main>
    );
  }

  return (
    <main>
      <Nav />
      <div className="pill mb-1">pós-jogo</div>
      <h2 className="h-headline mb-6">{pelada.title}</h2>

      {error && <div className="card border-bib-a text-bib-a mb-4">{error}</div>}

      <div className="card mb-6">
        <div className="pill mb-3">Avaliação individual</div>
        <div className="divide-y divide-pitch-700">
          {roster.map((r) => (
            <div
              key={r.id}
              className="py-3 flex items-center justify-between gap-3 flex-wrap"
            >
              <span className="text-sm min-w-[9rem]">{r.players?.name}</span>
              <div className="flex items-center gap-4">
                <label className="pill">
                  estrelas
                  <select
                    className="ml-2 !py-1 !px-2"
                    value={stats[r.player_id]?.stars ?? 0}
                    onChange={(e) =>
                      updateStat(r.player_id, { stars: Number(e.target.value) })
                    }
                  >
                    <option value={0}>—</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {"★".repeat(n)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="pill">
                  gols
                  <input
                    type="number"
                    min={0}
                    className="ml-2 w-16 !py-1 !px-2"
                    value={stats[r.player_id]?.goals ?? 0}
                    onChange={(e) =>
                      updateStat(r.player_id, { goals: Number(e.target.value) })
                    }
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card mb-6">
        <div className="pill mb-3">Prêmios do dia</div>
        <div className="grid sm:grid-cols-3 gap-4">
          {(Object.keys(AWARD_LABELS) as AwardCategory[]).map((cat) => (
            <div key={cat}>
              <label className="pill block mb-1">{AWARD_LABELS[cat]}</label>
              <select
                className="w-full"
                value={awards[cat] ?? ""}
                onChange={(e) =>
                  setAwards((prev) => ({ ...prev, [cat]: e.target.value }))
                }
              >
                <option value="">—</option>
                {roster.map((r) => (
                  <option key={r.player_id} value={r.player_id}>
                    {r.players?.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button className="btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? "Salvando..." : "Salvar e encerrar pelada"}
        </button>
      </div>
    </main>
  );
}
