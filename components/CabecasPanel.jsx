'use client';

import { useState } from 'react';
import { PESSOAS, COR_PROPRIETARIO } from '../lib/constants.js';

export default function CabecasPanel({ ajustes, calc, lotes, onAjustes, onAtribuirLote }) {
  const [lote, setLote] = useState('');
  const [pessoa, setPessoa] = useState(PESSOAS[0]);

  const campo = 'rounded-lg border border-ardosia-200 bg-white px-2 py-1.5 text-sm focus:border-campo-600 focus:outline-none';

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ardosia-200">
      <h2 className="font-semibold text-campo-900">Cabeças por proprietário</h2>
      <p className="mt-1 text-xs text-ardosia-500">
        O rebanho sai das compras e vendas. Use o ajuste para cabeças que já existiam antes de começar o controle.
      </p>

      <div className="mt-3 space-y-2">
        {PESSOAS.map((p) => (
          <div key={p} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ardosia-100 p-2">
            <span className="flex items-center gap-2 font-medium">
              <span className="h-3 w-3 rounded-full" style={{ background: COR_PROPRIETARIO[p] }} />
              {p}
            </span>
            <span className="text-sm tabular-nums">
              <strong>{calc.pessoas[p].cabecas}</strong> cab.
            </span>
            <label className="flex items-center gap-2 text-xs text-ardosia-500">
              Ajuste
              <input
                type="number"
                step="1"
                value={ajustes[p] ?? 0}
                onChange={(e) => onAjustes(p, Number(e.target.value) || 0)}
                className={`${campo} w-24`}
              />
            </label>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-ardosia-100 pt-4">
        <p className="text-sm font-medium text-campo-900">Atribuir um lote inteiro</p>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="text-xs text-ardosia-500">
            Lote
            <select className={`${campo} block`} value={lote} onChange={(e) => setLote(e.target.value)}>
              <option value="">Escolha</option>
              {lotes.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-ardosia-500">
            Proprietário
            <select className={`${campo} block`} value={pessoa} onChange={(e) => setPessoa(e.target.value)}>
              {PESSOAS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <button
            disabled={!lote}
            onClick={() => onAtribuirLote(lote, pessoa)}
            className="rounded-lg bg-campo-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-campo-600 disabled:opacity-50"
          >
            Atribuir
          </button>
        </div>
        <p className="mt-2 text-xs text-ardosia-500">Lançamentos de rateio não mudam de dono com essa ação.</p>
      </div>
    </section>
  );
}
