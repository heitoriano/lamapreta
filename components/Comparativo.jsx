import { COR_PROPRIETARIO, PESSOAS } from '../lib/constants.js';
import { brl } from '../lib/format.js';
import { participacao } from '../lib/calc.js';

const pct = (v) => `${v.toFixed(1).replace('.', ',')}%`;

export default function Comparativo({ calc }) {
  return (
    <section>
      <h2 className="mb-3 font-semibold text-campo-900">Comparativo entre proprietários</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {PESSOAS.map((p) => {
          const d = calc.pessoas[p];
          const linhas = [
            ['Animais', `${d.cabecas} cab. (${pct(participacao(calc, p))})`],
            ['Gasto direto', brl(d.gastoDireto)],
            ['Gasto rateado', brl(d.gastoRateado)],
            ['Total gasto', brl(d.despesas)],
            ['Custo por cabeça', d.cabecas > 0 ? brl(d.custoDiluido) : '—'],
            ['Receita', brl(d.receitas)],
          ];
          return (
            <article key={p} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ardosia-200">
              <header className="flex items-center justify-between px-4 py-3 text-white" style={{ background: COR_PROPRIETARIO[p] }}>
                <h3 className="font-semibold">{p}</h3>
                <span className="text-sm tabular-nums">{pct(participacao(calc, p))} do rebanho</span>
              </header>
              <dl className="divide-y divide-ardosia-100 px-4 text-sm">
                {linhas.map(([rotulo, valor]) => (
                  <div key={rotulo} className="flex items-center justify-between py-2">
                    <dt className="text-ardosia-500">{rotulo}</dt>
                    <dd className="font-semibold tabular-nums text-campo-900">{valor}</dd>
                  </div>
                ))}
                <div className="flex items-center justify-between py-2">
                  <dt className="text-ardosia-500">Lucro / prejuízo</dt>
                  <dd className={`font-bold tabular-nums ${d.lucro >= 0 ? 'text-campo-700' : 'text-red-700'}`}>{brl(d.lucro)}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-ardosia-500">
        O gasto total é o gasto direto mais a parte de cada um nos rateios. O custo por cabeça divide esse total pelas cabeças atuais.
      </p>
    </section>
  );
}
