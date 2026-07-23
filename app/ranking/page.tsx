"use client";

import { useEffect, useState } from "react";
import Nav from "@/components/Nav";
import { supabase } from "@/lib/supabase";

interface RankingRow {
  player_id: string;
  name: string;
  peladas_avaliadas: number;
  media_estrelas: number | null;
  total_gols: number;
  premios_melhor_jogador: number;
  premios_melhor_defensor: number;
  premios_melhor_goleiro: number;
}

export default function RankingPage() {
  const [rows, setRows] = useState<RankingRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("player_ranking")
      .select("*")
      .order("media_estrelas", { ascending: false, nullsFirst: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setRows(data as RankingRow[]);
      });
  }, []);

  return (
    <main>
      <Nav />
      <h2 className="h-section mb-4">Ranking</h2>

      {error && <div className="card border-bib-a text-bib-a mb-4">{error}</div>}
      {rows === null && !error && <p className="text-chalk/50">Carregando...</p>}
      {rows !== null && rows.length === 0 && (
        <div className="card text-center py-12 text-chalk/60">
          Ainda sem avaliações. Registre o resultado de uma pelada primeiro.
        </div>
      )}

      {rows && rows.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="pill text-left border-b border-pitch-700">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Jogador</th>
                <th className="py-2 pr-3">★ média</th>
                <th className="py-2 pr-3">Gols</th>
                <th className="py-2 pr-3" title="Melhor jogador do dia">
                  🏆
                </th>
                <th className="py-2 pr-3" title="Melhor defensor">
                  🛡️
                </th>
                <th className="py-2 pr-3" title="Melhor goleiro">
                  🧤
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.player_id} className="border-b border-pitch-700/60">
                  <td className="py-2 pr-3 scoreboard-num text-chalk/40">
                    {i + 1}
                  </td>
                  <td className="py-2 pr-3">{r.name}</td>
                  <td className="py-2 pr-3 scoreboard-num text-floodlight">
                    {r.media_estrelas ?? "—"}
                  </td>
                  <td className="py-2 pr-3 scoreboard-num">{r.total_gols}</td>
                  <td className="py-2 pr-3 scoreboard-num">
                    {r.premios_melhor_jogador || ""}
                  </td>
                  <td className="py-2 pr-3 scoreboard-num">
                    {r.premios_melhor_defensor || ""}
                  </td>
                  <td className="py-2 pr-3 scoreboard-num">
                    {r.premios_melhor_goleiro || ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
