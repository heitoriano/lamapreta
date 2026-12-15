'use client';

import { useState } from 'react';
import { AlertTriangle, Minus, Package, Plus, Trash2 } from 'lucide-react';
import { CATEGORIAS_ESTOQUE } from '../lib/estoque.js';

const campo =
  'w-full rounded-lg border border-ardosia-200 bg-white px-2 py-1.5 text-sm text-ardosia-700 focus:border-campo-600 focus:outline-none';

const VAZIO = { nome: '', categoria: 'medicamento', quantidade: '', unidade: 'dose', minimo: '', observacao: '' };

export default function Estoque({ estoque, onChange }) {
  const [novo, setNovo] = useState(VAZIO);
  const [erro, setErro] = useState('');

  function atualizaItem(id, mudanca) {
    onChange(
      estoque.map((i) => (i.id === id ? { ...i, ...mudanca, atualizadoEm: new Date().toISOString() } : i)),
    );
  }

  function remover(id) {
    if (!window.confirm('Apagar este item do estoque?')) return;
    onChange(estoque.filter((i) => i.id !== id));
  }

  function adicionar(e) {
    e.preventDefault();
    if (!novo.nome.trim()) {
      setErro('Informe o nome do item.');
      return;
    }
    setErro('');
    onChange([
      ...estoque,
      {
        id: `est-${Date.now()}`,
        nome: novo.nome.trim(),
        categoria: novo.categoria,
        quantidade: Number(String(novo.quantidade).replace(',', '.')) || 0,
        unidade: novo.unidade || 'un',
        minimo: Number(String(novo.minimo).replace(',', '.')) || 0,
        observacao: novo.observacao.trim(),
        atualizadoEm: new Date().toISOString(),
      },
    ]);
    setNovo(VAZIO);
  }

  const alertas = estoque.filter((i) => i.minimo > 0 && i.quantidade <= i.minimo);

  return (
    <section className="space-y-4">
      <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-2 text-campo-900">
          <Package className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Estoque da fazenda</h2>
        </div>
        <p className="mt-1 text-sm text-ardosia-500">
          Remédios e vacinas, sal mineral, proteinado, cochos e outros materiais.
        </p>

        {alertas.length > 0 && (
          <p className="mt-3 flex items-center gap-2 rounded-lg bg-ambar-500/20 px-3 py-2 text-sm text-ardosia-700">
            <AlertTriangle className="h-4 w-4 text-ambar-600" aria-hidden="true" />
            Abaixo do mínimo: {alertas.map((i) => i.nome).join(', ')}
          </p>
        )}

        <form onSubmit={adicionar} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-6">
          <input
            className={`${campo} col-span-2`}
            placeholder="Nome (ex.: Ivermectina)"
            value={novo.nome}
            onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
          />
          <select
            className={campo}
            value={novo.categoria}
            onChange={(e) => {
              const cat = CATEGORIAS_ESTOQUE.find((c) => c.id === e.target.value);
              setNovo({ ...novo, categoria: e.target.value, unidade: cat.unidadePadrao });
            }}
          >
            {CATEGORIAS_ESTOQUE.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
          <input
            className={campo}
            placeholder="Quantidade"
            inputMode="decimal"
            value={novo.quantidade}
            onChange={(e) => setNovo({ ...novo, quantidade: e.target.value })}
          />
          <input
            className={campo}
            placeholder="Unidade"
            value={novo.unidade}
            onChange={(e) => setNovo({ ...novo, unidade: e.target.value })}
          />
          <input
            className={campo}
            placeholder="Mínimo"
            inputMode="decimal"
            value={novo.minimo}
            onChange={(e) => setNovo({ ...novo, minimo: e.target.value })}
          />
          <input
            className={`${campo} col-span-2 sm:col-span-5`}
            placeholder="Observação (opcional)"
            value={novo.observacao}
            onChange={(e) => setNovo({ ...novo, observacao: e.target.value })}
          />
          <button
            type="submit"
            className="col-span-2 rounded-lg bg-campo-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-campo-600 sm:col-span-1"
          >
            Adicionar
          </button>
        </form>
        {erro && <p className="mt-2 text-sm text-red-700">{erro}</p>}
      </div>

      {CATEGORIAS_ESTOQUE.map((cat) => {
        const itens = estoque.filter((i) => i.categoria === cat.id);
        if (!itens.length) return null;
        return (
          <div key={cat.id} className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
            <h3 className="mb-3 font-semibold text-campo-900">{cat.nome}</h3>
            <ul className="divide-y divide-ardosia-100">
              {itens.map((i) => {
                const abaixo = i.minimo > 0 && i.quantidade <= i.minimo;
                return (
                  <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-[10rem] flex-1">
                      <p className="font-medium text-ardosia-700">
                        {i.nome}
                        {i.quantidade <= 0 && (
                          <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-700">Zerado</span>
                        )}
                      </p>
                      {i.observacao && <p className="text-xs text-ardosia-500">{i.observacao}</p>}
                      {abaixo && <p className="text-xs font-semibold text-ambar-600">Abaixo do mínimo ({i.minimo} {i.unidade})</p>}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => atualizaItem(i.id, { quantidade: Math.max(0, i.quantidade - 1) })}
                        className="rounded-lg bg-ardosia-100 p-1.5 hover:bg-ardosia-200"
                        aria-label="Diminuir"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        className="w-20 rounded-lg border border-ardosia-200 px-2 py-1 text-center text-sm"
                        inputMode="decimal"
                        value={i.quantidade}
                        onChange={(e) =>
                          atualizaItem(i.id, { quantidade: Number(e.target.value.replace(',', '.')) || 0 })
                        }
                        aria-label={`Quantidade de ${i.nome}`}
                      />
                      <button
                        onClick={() => atualizaItem(i.id, { quantidade: i.quantidade + 1 })}
                        className="rounded-lg bg-ardosia-100 p-1.5 hover:bg-ardosia-200"
                        aria-label="Aumentar"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                      <span className="ml-1 text-sm text-ardosia-500">{i.unidade}</span>
                    </div>
                    <button onClick={() => remover(i.id)} className="flex items-center gap-1 text-xs text-red-700 hover:underline">
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Apagar
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {!estoque.length && (
        <p className="rounded-2xl bg-white p-4 text-sm text-ardosia-500 shadow-sm">Nenhum item cadastrado ainda.</p>
      )}
    </section>
  );
}
