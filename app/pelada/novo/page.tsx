"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "@/components/Nav";
import { supabase } from "@/lib/supabase";
import { parsePeladaText, ParsedPelada } from "@/lib/parser";
import { guessNextDateForWeekday } from "@/lib/date";

const EXAMPLE = `PELADINHA ESQUERDINHA – QUINTINHA
🗓️ Quinta-feira
🕖 Horário: 19:00
📍 Arena Esquerdinha
━━━━━━━━━━━━━
🧤 GOLEIROS
1. Diego
2. Lucas
━━━━━━━━━━━━━
⚽ JOGADORES
1. Raul
2. Mathias
3. Gustavo
━━━━━━━━━━━━━
🔄 RESERVAS
1. Erick Vega`;

export default function NovaPeladaPage() {
  const router = useRouter();
  const [raw, setRaw] = useState("");
  const [parsed, setParsed] = useState<ParsedPelada | null>(null);
  const [matchDateIso, setMatchDateIso] = useState("");
  const [numTeams, setNumTeams] = useState(2);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handlePreview() {
    if (!raw.trim()) return;
    const result = parsePeladaText(raw);
    setParsed(result);
    setMatchDateIso(guessNextDateForWeekday(result.dateText) ?? "");
  }

  async function upsertPlayers(names: string[]): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    const unique = Array.from(new Set(names.map((n) => n.trim()).filter(Boolean)));
    if (unique.length === 0) return map;

    const { data, error } = await supabase
      .from("players")
      .upsert(
        unique.map((name) => ({ name })),
        { onConflict: "name", ignoreDuplicates: false }
      )
      .select("id,name");

    if (error) throw error;
    for (const row of data ?? []) map.set(row.name, row.id);
    return map;
  }

  async function handleCreate() {
    if (!parsed) return;
    setSaving(true);
    setError(null);
    try {
      const allNames = [
        ...parsed.goleiros,
        ...parsed.jogadores,
        ...parsed.reservas,
      ];
      const nameToId = await upsertPlayers(allNames);

      const { data: pelada, error: peladaErr } = await supabase
        .from("peladas")
        .insert({
          title: parsed.title,
          match_date: parsed.dateText,
          match_date_iso: matchDateIso || null,
          match_time: parsed.timeText,
          location: parsed.location,
          num_teams: numTeams,
          status: "aberta",
        })
        .select("id")
        .single();

      if (peladaErr) throw peladaErr;

      const rows = [
        ...parsed.goleiros.map((name) => ({ name, role: "goleiro" as const })),
        ...parsed.jogadores.map((name) => ({ name, role: "jogador" as const })),
        ...parsed.reservas.map((name) => ({ name, role: "reserva" as const })),
      ]
        .filter((r) => nameToId.has(r.name))
        .map((r) => ({
          pelada_id: pelada.id,
          player_id: nameToId.get(r.name)!,
          role: r.role,
        }));

      if (rows.length > 0) {
        const { error: ppErr } = await supabase.from("pelada_players").insert(rows);
        if (ppErr) throw ppErr;
      }

      router.push(`/pelada/${pelada.id}`);
    } catch (e: any) {
      setError(e.message ?? "Erro ao salvar a peladinha.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <Nav />
      <h2 className="h-section mb-4">Nova peladinha</h2>

      {!parsed && (
        <div className="card">
          <p className="text-chalk/60 mb-3 text-sm">
            Cole abaixo a mensagem da pelada (do jeito que chega no grupo,
            com goleiros, jogadores e reservas).
          </p>
          <textarea
            className="w-full h-72 font-mono text-sm"
            placeholder={EXAMPLE}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
          <div className="flex justify-end mt-4">
            <button className="btn-primary" onClick={handlePreview} disabled={!raw.trim()}>
              Pré-visualizar
            </button>
          </div>
        </div>
      )}

      {parsed && (
        <div className="grid gap-4">
          <div className="card">
            <div className="font-display uppercase text-2xl">{parsed.title}</div>
            <div className="pill mt-1">
              {[parsed.dateText, parsed.timeText, parsed.location]
                .filter(Boolean)
                .join(" · ")}
            </div>

            <div className="grid sm:grid-cols-2 gap-6 mt-6">
              <RosterPreview label="Goleiros" names={parsed.goleiros} />
              <RosterPreview label="Reservas" names={parsed.reservas} />
            </div>
            <div className="mt-6">
              <RosterPreview label="Jogadores" names={parsed.jogadores} columns />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-3">
                <label className="pill">Data do jogo</label>
                <input
                  type="date"
                  value={matchDateIso}
                  onChange={(e) => setMatchDateIso(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3">
                <label className="pill">Nº de times</label>
                <select
                  value={numTeams}
                  onChange={(e) => setNumTeams(Number(e.target.value))}
                >
                  {[2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {error && (
            <div className="card border-bib-a text-bib-a">{error}</div>
          )}

          <div className="flex gap-3 justify-end">
            <button
              className="btn-ghost"
              onClick={() => setParsed(null)}
              disabled={saving}
            >
              Editar lista
            </button>
            <button className="btn-primary" onClick={handleCreate} disabled={saving}>
              {saving ? "Salvando..." : "Criar peladinha"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function RosterPreview({
  label,
  names,
  columns,
}: {
  label: string;
  names: string[];
  columns?: boolean;
}) {
  return (
    <div>
      <div className="pill mb-2">
        {label} ({names.length})
      </div>
      {names.length === 0 ? (
        <p className="text-chalk/30 text-sm">— nenhum —</p>
      ) : (
        <ul
          className={`text-sm space-y-1 ${
            columns ? "grid grid-cols-2 gap-x-4 gap-y-1 space-y-0" : ""
          }`}
        >
          {names.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
