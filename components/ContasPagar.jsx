'use client';

import { Trash2 } from 'lucide-react';
import { brl, dataBR, hojeISO } from '../lib/format.js';
import { situacaoConta } from '../lib/nota.js';

const GRUPOS = [
  { id: 'vencida', nome: 'Vencidas', cor: 'text-red-700' },
  { id: 'proxima', nome: 'Vencem nos próximos 7 dias', cor: 'text-ambar-600' },
  { id: 'futura', nome: 'Futuras', cor: 'text-campo-900' },
  { id: 'paga', nome: 'Pagas', cor: 'text-ardosia-500' },
];

export default function ContasPagar({ contas, onChange }) {
  const hoje = hojeISO();

  function alterna(id) {
    onChange(contas.map((c) => (c.id === id ? { ...c, pago: !c.pago } : c)));
  }

  function remover(id) {
    if (!window.confirm('Apagar esta conta?')) return;
    onChange(contas.filter((c) => c.id !== id));
  }

  const abertas = contas.filter((c) => !c.pago);
  const totalAberto = abertas.reduce((a, c) => a + c.valor, 0);

  return (
    <section className="space-y-4">
      <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-lg font-semibold text-campo-900">Contas a pagar</h2>
        <p className="mt-1 text-sm text-ardosia-500">Em aberto: {brl(totalAberto)} em {abertas.length} conta(s)</p>
      </div>

      {GRUPOS.map((g) => {
        const itens = contas
          .filter((c) => situacaoConta(c, hoje) === g.id)
          .sort((a, b) => a.vencimento.localeCompare(b.vencimento));
        if (!itens.length) return null;
        return (
          <div key={g.id} className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
            <h3 className={`mb-2 font-semibold ${g.cor}`}>{g.nome}</h3>
            <ul className="divide-y divide-ardosia-100">
              {itens.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-3 py-2">
                  <div className="min-w-[10rem] flex-1">
                    <p className="font-medium text-ardosia-700">{c.fornecedor}</p>
                    <p className="text-xs text-ardosia-500">{c.descricao}</p>
                  </div>
                  <p className="text-sm text-ardosia-700">Vence {dataBR(c.vencimento)}</p>
                  <p className="w-28 text-right font-semibold text-ardosia-700">{brl(c.valor)}</p>
                  <button
                    onClick={() => alterna(c.id)}
                    className="rounded-lg bg-campo-700 px-3 py-1 text-xs font-semibold text-white hover:bg-campo-600"
                  >
                    {c.pago ? 'Desfazer pagamento' : 'Marcar como paga'}
                  </button>
                  <button onClick={() => remover(c.id)} className="text-red-700 hover:text-red-900" aria-label="Apagar conta">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      {!contas.length && (
        <p className="rounded-2xl bg-white p-4 text-sm text-ardosia-500 shadow-sm">Nenhuma conta cadastrada. Envie uma nota fiscal parcelada para criar as contas.</p>
      )}
    </section>
  );
}
