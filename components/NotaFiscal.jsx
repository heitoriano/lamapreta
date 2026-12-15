'use client';

import { useRef, useState } from 'react';
import { FileText, Plus, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { PESSOAS, RATEIO } from '../lib/constants.js';
import { CATEGORIAS_ESTOQUE } from '../lib/estoque.js';
import { brl } from '../lib/format.js';

const campo =
  'w-full rounded-lg border border-ardosia-200 bg-white px-2 py-1.5 text-sm text-ardosia-700 focus:border-campo-600 focus:outline-none';

const ESTOQUE_PADRAO = ['medicamento', 'sal', 'proteinado', 'cocho'];

function preparar(nota) {
  const itens = (nota.itens || []).map((i) => ({
    descricao: i.descricao || '',
    quantidade: i.quantidade ?? '',
    unidade: i.unidade || 'un',
    valor: i.valor ?? 0,
    categoria: i.categoria || 'outros',
    destino: RATEIO,
    entraEstoque: ESTOQUE_PADRAO.includes(i.categoria),
  }));
  let parcelas = (nota.parcelas || []).filter((p) => p.vencimento);
  if (!parcelas.length) {
    parcelas = [{ vencimento: nota.data || '', valor: nota.total ?? 0 }];
  }
  return {
    fornecedor: nota.fornecedor || '',
    data: nota.data || '',
    total: nota.total ?? null,
    itens,
    parcelas,
  };
}

export default function NotaFiscal({ onConfirmar }) {
  const [nota, setNota] = useState(null);
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState('');
  const input = useRef(null);

  async function lerArquivo(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    setErro('');
    setLendo(true);
    try {
      const imagem = await new Promise((ok, falha) => {
        const leitor = new FileReader();
        leitor.onload = () => ok(String(leitor.result).split(',')[1]);
        leitor.onerror = falha;
        leitor.readAsDataURL(arquivo);
      });
      const { data } = await supabase.auth.getSession();
      const r = await fetch('/api/ler-nota', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token || ''}` },
        body: JSON.stringify({ imagem, tipo: arquivo.type }),
      });
      const dados = await r.json();
      if (!r.ok) throw new Error(dados.erro || 'Não consegui ler a nota.');
      setNota(preparar(dados.nota));
    } catch (err) {
      setErro(err.message || 'Não consegui ler a nota.');
    } finally {
      setLendo(false);
    }
  }

  function altera(i, mudanca) {
    setNota((n) => ({ ...n, itens: n.itens.map((it, k) => (k === i ? { ...it, ...mudanca } : it)) }));
  }

  function alteraParcela(i, mudanca) {
    setNota((n) => ({ ...n, parcelas: n.parcelas.map((p, k) => (k === i ? { ...p, ...mudanca } : p)) }));
  }

  const somaItens = nota ? nota.itens.reduce((a, i) => a + (Number(i.valor) || 0), 0) : 0;
  const somaParcelas = nota ? nota.parcelas.reduce((a, p) => a + (Number(p.valor) || 0), 0) : 0;

  function confirmar() {
    if (!nota.fornecedor.trim()) return setErro('Informe o fornecedor.');
    if (!nota.data) return setErro('Informe a data da nota.');
    if (!nota.itens.some((i) => Number(i.valor) > 0)) return setErro('Nenhum item com valor.');
    setErro('');
    onConfirmar({
      ...nota,
      itens: nota.itens.map((i) => ({ ...i, valor: Number(i.valor) || 0, quantidade: Number(i.quantidade) || 0 })),
      parcelas: nota.parcelas.map((p) => ({ ...p, valor: Number(p.valor) || 0 })),
    });
    setNota(null);
  }

  if (!nota) {
    return (
      <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-campo-900">
            <FileText className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-lg font-semibold">Nota fiscal de compra</h2>
          </div>
          <button
            onClick={() => input.current?.click()}
            disabled={lendo}
            className="flex items-center gap-2 rounded-lg bg-campo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-campo-600 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" /> {lendo ? 'Lendo nota…' : 'Enviar foto ou PDF'}
          </button>
          <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={lerArquivo} />
        </div>
        <p className="mt-2 text-sm text-ardosia-500">
          A nota é lida, os itens são conferidos por você, e só depois viram despesas, estoque e contas a pagar.
        </p>
        {erro && <p role="alert" className="mt-2 text-sm text-red-700">{erro}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-campo-900">Confira a nota antes de lançar</h2>
        <button onClick={() => setNota(null)} className="text-ardosia-500 hover:text-ardosia-700" aria-label="Fechar">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <input className={campo} placeholder="Fornecedor" value={nota.fornecedor} onChange={(e) => setNota({ ...nota, fornecedor: e.target.value })} />
        <input className={campo} type="date" value={nota.data} onChange={(e) => setNota({ ...nota, data: e.target.value })} />
        <p className="self-center text-sm text-ardosia-500">Total da nota: {nota.total != null ? brl(nota.total) : 'não identificado'}</p>
      </div>

      <h3 className="mt-5 font-semibold text-ardosia-700">Itens</h3>
      <ul className="mt-2 space-y-3">
        {nota.itens.map((i, k) => (
          <li key={k} className="grid gap-2 rounded-lg border border-ardosia-100 p-3 sm:grid-cols-12">
            <input className={`${campo} sm:col-span-4`} value={i.descricao} onChange={(e) => altera(k, { descricao: e.target.value })} aria-label="Descrição" />
            <select className={`${campo} sm:col-span-2`} value={i.categoria} onChange={(e) => altera(k, { categoria: e.target.value, entraEstoque: ESTOQUE_PADRAO.includes(e.target.value) })}>
              {CATEGORIAS_ESTOQUE.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
            <input className={`${campo} sm:col-span-1`} inputMode="decimal" value={i.quantidade} onChange={(e) => altera(k, { quantidade: e.target.value })} aria-label="Quantidade" />
            <input className={`${campo} sm:col-span-1`} value={i.unidade} onChange={(e) => altera(k, { unidade: e.target.value })} aria-label="Unidade" />
            <input className={`${campo} sm:col-span-2`} inputMode="decimal" value={i.valor} onChange={(e) => altera(k, { valor: e.target.value })} aria-label="Valor total do item" />
            <select className={`${campo} sm:col-span-2`} value={i.destino} onChange={(e) => altera(k, { destino: e.target.value })} aria-label="Quem paga">
              <option value={RATEIO}>Rateio (cabeças)</option>
              {PESSOAS.map((p) => <option key={p} value={p}>Só {p}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm text-ardosia-700 sm:col-span-12">
              <input type="checkbox" checked={i.entraEstoque} onChange={(e) => altera(k, { entraEstoque: e.target.checked })} />
              Entra no estoque
            </label>
            <button onClick={() => setNota({ ...nota, itens: nota.itens.filter((_, x) => x !== k) })} className="text-left text-xs text-red-700 hover:underline sm:col-span-12">
              <Trash2 className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />Remover item
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-ardosia-500">Soma dos itens: {brl(somaItens)}</p>
      {nota.total != null && Math.abs(somaItens - nota.total) > 0.5 && (
        <p className="text-sm text-ambar-600">Atenção: a soma dos itens é diferente do total da nota ({brl(nota.total)}).</p>
      )}

      <h3 className="mt-5 font-semibold text-ardosia-700">Parcelas (contas a pagar)</h3>
      <ul className="mt-2 space-y-2">
        {nota.parcelas.map((p, k) => (
          <li key={k} className="flex flex-wrap items-center gap-2">
            <input className={`${campo} w-44`} type="date" value={p.vencimento} onChange={(e) => alteraParcela(k, { vencimento: e.target.value })} aria-label="Vencimento" />
            <input className={`${campo} w-36`} inputMode="decimal" value={p.valor} onChange={(e) => alteraParcela(k, { valor: e.target.value })} aria-label="Valor da parcela" />
            <button onClick={() => setNota({ ...nota, parcelas: nota.parcelas.filter((_, x) => x !== k) })} className="text-xs text-red-700 hover:underline">Remover</button>
          </li>
        ))}
      </ul>
      <button onClick={() => setNota({ ...nota, parcelas: [...nota.parcelas, { vencimento: nota.data, valor: 0 }] })} className="mt-2 flex items-center gap-1 text-sm text-campo-700 hover:underline">
        <Plus className="h-4 w-4" aria-hidden="true" /> Adicionar parcela
      </button>
      <p className="mt-2 text-sm text-ardosia-500">Soma das parcelas: {brl(somaParcelas)}</p>

      {erro && <p role="alert" className="mt-3 text-sm text-red-700">{erro}</p>}

      <div className="mt-5 flex justify-end gap-2">
        <button onClick={() => setNota(null)} className="rounded-lg px-4 py-2 text-sm text-ardosia-500 hover:bg-ardosia-50">Cancelar</button>
        <button onClick={confirmar} className="rounded-lg bg-campo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-campo-600">Confirmar e lançar</button>
      </div>
    </div>
  );
}
