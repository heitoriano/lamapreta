'use client';

import { useRef, useState } from 'react';
import { Camera, Sparkles, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { COR_PROPRIETARIO, PESSOAS, RATEIO, SETORES, SETOR_POR_ID } from '../lib/constants.js';
import { parseLocal } from '../lib/parser.js';
import { calcularPartes } from '../lib/rateio.js';
import { montarLancamento } from '../lib/lancamento.js';
import { brl } from '../lib/format.js';

const EXEMPLOS = [
  'Heitor vendeu 10 bois por 38.000',
  'Gastei 3.000 com sal proteinado para dividir entre todos',
  'Diária de cerca 600 rateio',
];

export default function LancamentoInteligente({ cabecasPorPessoa, onSalvar }) {
  const [texto, setTexto] = useState('');
  const [rascunho, setRascunho] = useState(null);
  const [aviso, setAviso] = useState('');
  const [lendoFoto, setLendoFoto] = useState(false);
  const inputFoto = useRef(null);

  // Lê uma foto de comprovante, transforma em frase e passa pela mesma revisão do texto.
  async function lerFoto(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    setAviso('');
    setLendoFoto(true);
    try {
      const imagem = await new Promise((ok, falha) => {
        const leitor = new FileReader();
        leitor.onload = () => ok(String(leitor.result).split(',')[1]);
        leitor.onerror = falha;
        leitor.readAsDataURL(arquivo);
      });
      const { data } = await supabase.auth.getSession();
      const r = await fetch('/api/ler-comprovante', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token || ''}` },
        body: JSON.stringify({ imagem, tipo: arquivo.type }),
      });
      const dados = await r.json();
      if (!r.ok) throw new Error(dados.erro || 'Não consegui ler a foto.');
      setTexto(dados.texto);
      processar(dados.texto);
    } catch (erro) {
      setAviso(erro.message || 'Não consegui ler a foto. Digite o lançamento.');
    } finally {
      setLendoFoto(false);
    }
  }

  function processar(valor = texto) {
    if (!valor.trim()) return;
    const itens = parseLocal(valor).map((i) => ({
      ...i,
      // Guarda o individual para quando o usuário alternar de volta para "Individual".
      individual: PESSOAS.includes(i.proprietario) ? i.proprietario : 'Heitor',
    }));
    if (!itens.length) {
      setRascunho(null);
      setAviso('Não encontrei valores em reais. Inclua o valor, por exemplo: 1.800.');
      return;
    }
    setAviso('');
    setRascunho(itens);
  }

  function altera(i, campo, valor) {
    setRascunho((atual) =>
      atual.map((item, k) => {
        if (k !== i) return item;
        const novo = { ...item, [campo]: valor };
        if (campo === 'tipo') {
          novo.setor = valor === 'entrada' ? 'venda' : item.setor === 'venda' ? 'servicos' : item.setor;
        }
        return novo;
      }),
    );
  }

  // Alterna entre Individual (uma pessoa) e Rateio Proporcional Inteiro.
  function definirDivisao(i, dividir) {
    setRascunho((atual) =>
      atual.map((item, k) => {
        if (k !== i) return item;
        return { ...item, proprietario: dividir ? RATEIO : item.individual, adivinhado: false };
      }),
    );
  }

  function definirIndividual(i, pessoa) {
    setRascunho((atual) =>
      atual.map((item, k) => (k === i ? { ...item, individual: pessoa, proprietario: pessoa } : item)),
    );
  }

  function remove(i) {
    setRascunho((atual) => {
      const restante = atual.filter((_, k) => k !== i);
      return restante.length ? restante : null;
    });
  }

  function confirmar() {
    onSalvar(rascunho.map((item) => montarLancamento(item, cabecasPorPessoa)));
    setRascunho(null);
    setTexto('');
  }

  const temCabecas = PESSOAS.some((p) => (cabecasPorPessoa[p] || 0) > 0);

  const campo =
    'w-full rounded-lg border border-ardosia-200 bg-white px-2 py-1.5 text-sm text-ardosia-700 focus:border-campo-600 focus:outline-none';

  return (
    <section className="rounded-2xl bg-campo-900 p-4 text-white shadow-sm sm:p-5">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-ambar-500" aria-hidden="true" />
        <h2 className="text-lg font-semibold">Lançamento inteligente</h2>
      </div>
      <p className="mt-1 text-sm text-campo-100/80">
        Escreva do seu jeito. Exemplos: {EXEMPLOS.map((e) => `"${e}"`).join(' · ')}
      </p>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              processar();
            }
          }}
          rows={2}
          placeholder="Digite o lançamento e pressione Enter"
          className="flex-1 rounded-xl border-0 bg-white px-3 py-2 text-ardosia-700 placeholder:text-ardosia-500 focus:ring-2 focus:ring-ambar-500"
        />
        <button
          onClick={() => inputFoto.current?.click()}
          disabled={lendoFoto}
          className="flex items-center justify-center gap-2 rounded-xl bg-campo-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-campo-600 disabled:opacity-50"
        >
          <Camera className="h-4 w-4" aria-hidden="true" /> {lendoFoto ? 'Lendo foto…' : 'Foto do comprovante'}
        </button>
        <input
          ref={inputFoto}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={lerFoto}
        />
        <button
          onClick={() => processar()}
          disabled={!texto.trim()}
          className="rounded-xl bg-ambar-500 px-5 py-2 font-semibold text-campo-900 transition hover:bg-ambar-600 hover:text-white disabled:opacity-50"
        >
          Processar
        </button>
      </div>

      {aviso && <p className="mt-2 text-sm text-ambar-500">{aviso}</p>}

      {rascunho && (
        <div className="mt-4 rounded-xl bg-white p-3 text-ardosia-700">
          <p className="mb-3 text-sm font-medium">Confira antes de salvar:</p>

          <div className="space-y-3">
            {rascunho.map((item, i) => {
              const dividir = item.proprietario === RATEIO;
              const partes = dividir ? calcularPartes(Number(item.valor) || 0, cabecasPorPessoa) : null;
              const setor = SETOR_POR_ID[item.setor];

              return (
                <div key={i} className="rounded-lg border border-ardosia-200 p-3">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white" style={{ background: setor?.cor }}>
                      {setor?.nome}
                    </span>
                    {item.adivinhado && dividir && (
                      <span className="text-xs text-madeira-500">
                        Nenhum nome citado: sugeri rateio. Troque para individual se não for.
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                    <label className="text-xs">
                      Tipo
                      <select className={campo} value={item.tipo} onChange={(e) => altera(i, 'tipo', e.target.value)}>
                        <option value="saida">Despesa</option>
                        <option value="entrada">Receita</option>
                      </select>
                    </label>
                    <label className="text-xs sm:col-span-2">
                      Categoria
                      <select className={campo} value={item.setor} onChange={(e) => altera(i, 'setor', e.target.value)}>
                        {SETORES.filter((s) => (item.tipo === 'entrada' ? s.id === 'venda' : s.id !== 'venda')).map((s) => (
                          <option key={s.id} value={s.id}>{s.nome}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs">
                      Valor (R$)
                      <input type="number" step="0.01" className={campo} value={item.valor} onChange={(e) => altera(i, 'valor', e.target.value)} />
                    </label>
                    <label className="text-xs">
                      Cabeças
                      <input type="number" min="0" className={campo} value={item.quantidade ?? ''} onChange={(e) => altera(i, 'quantidade', e.target.value)} />
                    </label>
                    <label className="text-xs">
                      Lote
                      <input className={campo} value={item.lote} onChange={(e) => altera(i, 'lote', e.target.value)} />
                    </label>
                    <label className="text-xs sm:col-span-2">
                      Descrição
                      <input className={campo} value={item.descricao} onChange={(e) => altera(i, 'descricao', e.target.value)} />
                    </label>
                    <label className="text-xs">
                      Data
                      <input type="date" className={campo} value={item.data} onChange={(e) => altera(i, 'data', e.target.value)} />
                    </label>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <div className="inline-flex overflow-hidden rounded-lg border border-campo-700 text-sm" role="group" aria-label="Divisão do lançamento">
                      <button
                        type="button"
                        aria-pressed={!dividir}
                        onClick={() => definirDivisao(i, false)}
                        className={`px-3 py-1.5 transition ${!dividir ? 'bg-campo-700 font-semibold text-white' : 'bg-white text-campo-700 hover:bg-campo-100'}`}
                      >
                        Não dividir / Individual
                      </button>
                      <button
                        type="button"
                        aria-pressed={dividir}
                        onClick={() => definirDivisao(i, true)}
                        className={`px-3 py-1.5 transition ${dividir ? 'bg-ambar-500 font-semibold text-campo-900' : 'bg-white text-campo-700 hover:bg-campo-100'}`}
                      >
                        Rateio Proporcional Inteiro
                      </button>
                    </div>

                    {!dividir && (
                      <select className={`${campo} w-auto`} value={item.individual} onChange={(e) => definirIndividual(i, e.target.value)}>
                        {PESSOAS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  {partes && (
                    <div className="mt-3">
                      <div className="flex flex-wrap gap-2">
                        {PESSOAS.map((p) => (
                          <span key={p} className="rounded-full px-3 py-1 text-sm font-semibold text-white" style={{ background: COR_PROPRIETARIO[p] }}>
                            {p}: {brl(partes[p])}
                          </span>
                        ))}
                      </div>
                      <p className="mt-1 text-xs text-ardosia-500">
                        {temCabecas
                          ? `Proporcional às cabeças atuais: ${PESSOAS.map((p) => `${p} ${cabecasPorPessoa[p] || 0}`).join(' · ')}.`
                          : 'Sem cabeças cadastradas: divisão igual entre os três.'}
                      </p>
                    </div>
                  )}

                  <div className="mt-2 flex justify-end">
                    <button onClick={() => remove(i)} className="flex items-center gap-1 text-xs text-red-700 hover:underline">
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remover
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex justify-end gap-2">
            <button onClick={() => setRascunho(null)} className="rounded-lg px-4 py-2 text-sm text-ardosia-500 hover:bg-ardosia-50">
              Descartar
            </button>
            <button onClick={confirmar} className="rounded-lg bg-campo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-campo-600">
              Salvar lançamentos
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
