# Peladinha

App para colar a lista da pelada (goleiros, jogadores, reservas), sortear os
times e registrar o resultado do dia: estrelas, gols e prêmios (melhor
jogador, melhor defensor, melhor goleiro). O ranking usa o histórico de
estrelas para equilibrar os sorteios seguintes.

## 1. Criar o projeto no Supabase

1. Crie uma conta em [supabase.com](https://supabase.com) e um novo projeto.
2. Abra **SQL Editor** → cole o conteúdo de `supabase/schema.sql` → **Run**.
   Isso cria as tabelas (`players`, `peladas`, `pelada_players`,
   `pelada_stats`, `pelada_awards`), a view de ranking (`player_ranking`) e
   libera acesso para a chave `anon` (sem necessidade de login — pensado
   para uso entre o grupo da pelada).
3. Vá em **Project Settings → API** e copie:
   - `Project URL`
   - `anon public key`

## 2. Rodar localmente

```bash
npm install
cp .env.local.example .env.local
# edite .env.local com a URL e a chave do seu projeto Supabase
npm run dev
```

Abra http://localhost:3000.

## 3. Publicar na Vercel

1. Suba esta pasta para um repositório no GitHub.
2. Em [vercel.com](https://vercel.com) → **Add New Project** → importe o
   repositório.
3. Em **Environment Variables**, adicione:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy. Pronto — a URL da Vercel já salva tudo no Supabase.

## Como usar

1. **Nova peladinha** → cole a mensagem exatamente como chega no grupo
   (com 🧤 GOLEIROS / ⚽ JOGADORES / 🔄 RESERVAS). O app remove números e
   qualquer coisa entre parênteses automaticamente, e ignora reservas em
   branco. A data real do jogo (calendário) vem pré-preenchida com base no
   dia da semana da lista (ex: "Quinta-feira" → próxima quinta), mas você
   pode ajustar antes de salvar — é ela que ordena a lista de peladas.
2. Confira a pré-visualização e clique em **Criar peladinha**.
3. Na página da pelada, clique em **Sortear times**:
   - Na primeira pelada de cada jogador, o sorteio é aleatório (sem
     ranking ainda).
   - Nas próximas, o sorteio distribui os jogadores por média de estrelas
     (times equilibrados, tipo "draft cobra"), e os goleiros são
     distribuídos entre os times.
   - Reservas podem ser **promovidos** para jogador antes do sorteio.
4. Depois do jogo, vá em **Registrar resultado**: dê as estrelas (1–5) e
   gols de cada um, e marque melhor jogador / melhor defensor / melhor
   goleiro do dia. Isso encerra a pelada e atualiza o **Ranking**.

## Observações

- Sem autenticação: qualquer pessoa com o link e a chave `anon` pode
  editar os dados. Bom para o grupo fechado da pelada; se for expor a URL
  publicamente, vale adicionar login (Supabase Auth) depois.
- O "PDCA" fica por sua conta: a base (tabelas + ranking) está pronta para
  você evoluir — por exemplo, adicionar histórico de confrontos, gráfico
  de evolução de estrelas, exportar para PDF, etc.
