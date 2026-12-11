import { Beef, Calculator, TrendingUp, Wallet } from 'lucide-react';
import { COR_PROPRIETARIO, PESSOAS, VISAO_GERAL } from '../lib/constants.js';
import { brl } from '../lib/format.js';
import { participacao } from '../lib/calc.js';

const pct = (v) => `${v.toFixed(1).replace('.', ',')}%`;

export default function Kpis({ resumo: r, visao, calc }) {
  const ehGeral = visao === VISAO_GERAL;

  const cards = [
    {
      icone: Beef,
      titulo: 'Cabeças ativas',
      valor: `${r.cabecas} cab.`,
      sub: ehGeral ? 'rebanho total da fazenda' : `${pct(participacao(calc, visao))} do rebanho total (${calc.geral.cabecas} cab.)`,
      participacoes: ehGeral,
    },
    {
      icone: Wallet,
      titulo: 'Investimento total',
      valor: brl(r.despesas),
      sub: `direto ${brl(r.gastoDireto)} + rateado ${brl(r.gastoRateado)}`,
    },
    {
      icone: Calculator,
      titulo: 'Custo médio por cabeça',
      valor: brl(r.custoMedioAnimal),
      sub: `só o animal (${r.cabecasCompradas} cab. compradas)`,
      extra: `com todas as despesas: ${r.cabecas > 0 ? brl(r.custoDiluido) : '—'}`,
    },
    {
      icone: TrendingUp,
      titulo: 'Receita total',
      valor: brl(r.receitas),
      sub: 'vendas de animais',
      extra: `saldo líquido: ${brl(r.lucro)}`,
      corExtra: r.lucro >= 0 ? 'text-campo-700 font-semibold' : 'text-red-700 font-semibold',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => {
        const Icone = c.icone;
        return (
          <div key={c.titulo} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ardosia-200">
            <div className="flex items-center gap-2 text-ardosia-500">
              <Icone className="h-4 w-4" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-wide">{c.titulo}</p>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-campo-900">{c.valor}</p>
            <p className="mt-1 text-xs text-ardosia-500">{c.sub}</p>

            {c.participacoes && (
              <ul className="mt-2 space-y-0.5 text-xs">
                {PESSOAS.map((p) => (
                  <li key={p} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: COR_PROPRIETARIO[p] }} />
                      {p}
                    </span>
                    <span className="tabular-nums">
                      {calc.pessoas[p].cabecas} cab. · {pct(participacao(calc, p))}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {c.extra && <p className={`mt-1 text-xs ${c.corExtra ?? 'text-ardosia-500'}`}>{c.extra}</p>}
          </div>
        );
      })}
    </div>
  );
}
