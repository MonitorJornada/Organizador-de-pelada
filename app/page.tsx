"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import { supabase, Pelada } from "@/lib/supabase";
import { formatDatePtBr } from "@/lib/date";

const STATUS_LABEL: Record<Pelada["status"], string> = {
  aberta: "Aberta",
  sorteada: "Times sorteados",
  encerrada: "Encerrada",
};

const STATUS_DOT: Record<Pelada["status"], string> = {
  aberta: "bg-floodlight",
  sorteada: "bg-bib-b",
  encerrada: "bg-chalk/30",
};

export default function HomePage() {
  const [peladas, setPeladas] = useState<Pelada[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("peladas")
      .select("*")
      .order("match_date_iso", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setPeladas(data as Pelada[]);
      });
  }, []);

  return (
    <main>
      <Nav />

      <div className="flex items-center justify-between mb-6">
        <h2 className="h-section">Peladas</h2>
        <Link href="/pelada/novo" className="btn-primary">
          + Nova peladinha
        </Link>
      </div>

      {error && (
        <div className="card border-bib-a text-bib-a mb-4">
          Erro ao carregar: {error}. Confira se as variáveis de ambiente do
          Supabase estão configuradas.
        </div>
      )}

      {peladas === null && !error && (
        <p className="text-chalk/50">Carregando...</p>
      )}

      {peladas !== null && peladas.length === 0 && (
        <div className="card text-center py-12">
          <p className="text-chalk/60 mb-4">
            Nenhuma peladinha cadastrada ainda.
          </p>
          <Link href="/pelada/novo" className="btn-ghost">
            Colar lista da pelada
          </Link>
        </div>
      )}

      <div className="grid gap-3">
        {peladas?.map((p) => (
          <Link
            key={p.id}
            href={`/pelada/${p.id}`}
            className="card flex items-center justify-between hover:border-floodlight/60 transition-colors"
          >
            <div>
              <div className="font-display uppercase tracking-wide text-xl">
                {p.title}
              </div>
              <div className="pill mt-1">
                {[formatDatePtBr(p.match_date_iso) ?? p.match_date, p.match_time, p.location]
                  .filter(Boolean)
                  .join(" · ") || "sem detalhes"}
              </div>
            </div>
            <div className="flex items-center gap-2 pill">
              <span
                className={`h-2 w-2 rounded-full ${STATUS_DOT[p.status]}`}
              />
              {STATUS_LABEL[p.status]}
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
