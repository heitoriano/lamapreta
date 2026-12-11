'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { SETORES, VISAO_GERAL } from '../lib/constants.js';
import { brl } from '../lib/format.js';

export default function SetorChart({ porSetor, visao }) {
  const dados = SETORES.filter((s) => s.id !== 'venda')
    .map((s) => ({ id: s.id, nome: s.nome, cor: s.cor, valor: porSetor[s.id] || 0 }))
    .filter((d) => d.valor > 0);

  const total = dados.reduce((soma, d) => soma + d.valor, 0);

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ardosia-200">
      <h2 className="mb-2 font-semibold text-campo-900">
        Onde o dinheiro está indo {visao === VISAO_GERAL ? '(todos)' : `(${visao})`}
      </h2>
      {!total ? (
        <p className="py-10 text-center text-sm text-ardosia-500">Sem despesas para mostrar.</p>
      ) : (
        <>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={dados} dataKey="valor" nameKey="nome" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {dados.map((d) => (
                    <Cell key={d.id} fill={d.cor} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => brl(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {dados.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span className="inline-block h-3 w-3 rounded-full" style={{ background: d.cor }} />
                  {d.nome}
                </span>
                <span className="tabular-nums">
                  {((d.valor / total) * 100).toFixed(1).replace('.', ',')}% · {brl(d.valor)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
