'use client';

import { useState } from 'react';
import { COR_PROPRIETARIO, PESSOAS, RATEIO, SETOR_POR_ID, SETORES, VISAO_GERAL } from '../lib/constants.js';
import { partesDaEntrada, valorDaVisao } from '../lib/calc.js';
import { montarLancamento } from '../lib/lancamento.js';
import { brl, dataBR } from '../lib/format.js';

export default function Extrato({ lancamentos, visao, filtros, setFiltros, lotes, cabecasPorPessoa, onEditar, onExcluir }) {
  const [editando, setEditando] = useState(null);

  const campoFiltro = 'rounded-lg border border-ardosia-200 bg-white px-2 py-1.5 text-sm focus:border-campo-600 focus:outline-none';

  return (
    <section className="rounded-2xl bg-white shadow-sm ring-1 ring-ardosia-200">
      <div className="flex flex-wrap items-end gap-3 border-b border-ardosia-200 p-4">
        <h2 className="mr-auto font-semibold text-campo-900">Extrato ({lancamentos.length})</h2>
        <label className="text-xs text-ardosia-500">
          Proprietário
          <select className={`${campoFiltro} block`} value={filtros.proprietario} onChange={(e) => setFiltros({ ...filtros, proprietario: e.target.value })}>
            <option value="">Todos</option>
            {[...PESSOAS, RATEIO].map((p) => (
              <option key={p} value={p}>{p === RATEIO ? 'Rateio proporcional' : p}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-ardosia-500">
          Categoria
          <select className={`${campoFiltro} block`} value={filtros.setor} onChange={(e) => setFiltros({ ...filtros, setor: e.target.value })}>
            <option value="">Todas</option>
            {SETORES.map((s) => (
              <option key={s.id} value={s.id}>{s.nome}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-ardosia-500">
          Lote
          <select className={`${campoFiltro} block`} value={filtros.lote} onChange={(e) => setFiltros({ ...filtros, lote: e.target.value })}>
            <option value="">Todos</option>
            {lotes.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-ardosia-50 text-left text-xs uppercase tracking-wide text-ardosia-500">
            <tr>
              <th className="px-3 py-2">Data</th>
              <th className="px-3 py-2">Divisão</th>
              <th className="px-3 py-2">Descrição</th>
              <th className="px-3 py-2">Categoria</th>
              <th className="px-3 py-2">Tipo</th>
              <th className="px-3 py-2 text-right">Cab.</th>
              <th className="px-3 py-2 text-right">{visao === VISAO_GERAL ? 'Valor' : `Parte de ${visao}`}</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {lancamentos.map((l) => {
              const setor = SETOR_POR_ID[l.setor];
              const valor = valorDaVisao(l, visao);
              const rateio = l.proprietario === RATEIO;
              return (
                <tr key={l.id} className="border-t border-ardosia-100 align-top hover:bg-campo-100/40">
                  <td className="whitespace-nowrap px-3 py-2">{dataBR(l.data)}</td>
                  <td className="px-3 py-2">
                    {rateio ? (
                      <>
                        <span className="inline-block whitespace-nowrap rounded-full bg-ambar-500 px-2 py-0.5 text-xs font-semibold text-campo-900">
                          Rateio proporcional
                        </span>
                        <ul className="mt-1 space-y-0.5 text-xs">
                          {partesDaEntrada(l).map((p) => (
                            <li key={p.pessoa} className="whitespace-nowrap">
                              <span className="font-semibold" style={{ color: COR_PROPRIETARIO[p.pessoa] }}>{p.pessoa}</span>{' '}
                              {brl(p.valor)}
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <span className="inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: COR_PROPRIETARIO[l.proprietario] }}>
                        Individual · {l.proprietario}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {l.descricao}
                    <span className="block text-xs text-ardosia-500">{l.lote}</span>
                  </td>
                  <td className="px-3 py-2">
                    <span className="inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium text-white" style={{ background: setor?.cor }}>
                      {setor?.nome}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {l.tipo === 'entrada' ? <span className="font-medium text-campo-700">Receita</span> : <span className="font-medium text-red-700">Despesa</span>}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{l.quantidade ?? '—'}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums">{brl(valor)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <button onClick={() => setEditando(l)} className="text-campo-600 hover:underline">Editar</button>
                    <button onClick={() => onExcluir(l.id)} className="ml-3 text-red-700 hover:underline">Excluir</button>
                  </td>
                </tr>
              );
            })}
            {!lancamentos.length && (
              <tr>
                <td colSpan={8} className="p-6 text-center text-ardosia-500">Nenhum lançamento com esses filtros.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editando && (
        <EditModal
          lancamento={editando}
          cabecasPorPessoa={cabecasPorPessoa}
          onFechar={() => setEditando(null)}
          onSalvar={(alterado) => {
            onEditar(alterado);
            setEditando(null);
          }}
        />
      )}
    </section>
  );
}

function EditModal({ lancamento, cabecasPorPessoa, onSalvar, onFechar }) {
  const [f, setF] = useState({
    ...lancamento,
    valor: String(lancamento.valor),
    quantidade: lancamento.quantidade ?? '',
  });

  const campo = 'w-full rounded-lg border border-ardosia-200 px-3 py-2 text-sm focus:border-campo-600 focus:outline-none';

  function salvar(e) {
    e.preventDefault();
    onSalvar(
      montarLancamento(
        { ...f, id: lancamento.id, valor: String(f.valor).replace(',', '.') },
        cabecasPorPessoa,
        lancamento,
      ),
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-campo-900/50 p-4">
      <form onSubmit={salvar} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-5 shadow-xl">
        <h3 className="font-semibold text-campo-900">Editar lançamento</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            Data
            <input type="date" className={campo} value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} />
          </label>
          <label className="text-sm">
            Lote
            <input className={campo} value={f.lote} onChange={(e) => setF({ ...f, lote: e.target.value })} />
          </label>
          <label className="col-span-2 text-sm">
            Descrição
            <input className={campo} value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} />
          </label>
          <label className="text-sm">
            Tipo
            <select
              className={campo}
              value={f.tipo}
              onChange={(e) =>
                setF({
                  ...f,
                  tipo: e.target.value,
                  setor: e.target.value === 'entrada' ? 'venda' : f.setor === 'venda' ? 'servicos' : f.setor,
                })
              }
            >
              <option value="saida">Despesa</option>
              <option value="entrada">Receita</option>
            </select>
          </label>
          <label className="text-sm">
            Divisão
            <select className={campo} value={f.proprietario} onChange={(e) => setF({ ...f, proprietario: e.target.value })}>
              {PESSOAS.map((p) => (
                <option key={p} value={p}>Individual · {p}</option>
              ))}
              <option value={RATEIO}>Rateio Proporcional Inteiro</option>
            </select>
          </label>
          <label className="col-span-2 text-sm">
            Categoria
            <select className={campo} value={f.setor} onChange={(e) => setF({ ...f, setor: e.target.value })}>
              {SETORES.filter((s) => (f.tipo === 'entrada' ? s.id === 'venda' : s.id !== 'venda')).map((s) => (
                <option key={s.id} value={s.id}>{s.nome}</option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Valor (R$)
            <input type="number" step="0.01" className={campo} value={f.valor} onChange={(e) => setF({ ...f, valor: e.target.value })} />
          </label>
          <label className="text-sm">
            Cabeças
            <input type="number" min="0" className={campo} value={f.quantidade} onChange={(e) => setF({ ...f, quantidade: e.target.value })} />
          </label>
        </div>
        {f.proprietario === RATEIO && (
          <p className="text-xs text-ardosia-500">
            Ao salvar, a divisão é recalculada com as cabeças atuais, a menos que o valor não tenha mudado.
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onFechar} className="rounded-lg px-4 py-2 text-sm text-ardosia-500 hover:bg-ardosia-50">
            Cancelar
          </button>
          <button type="submit" className="rounded-lg bg-campo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-campo-600">
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}
