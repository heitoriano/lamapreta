'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Beef, Download, FileSpreadsheet, Upload } from 'lucide-react';
import LancamentoInteligente from './LancamentoInteligente.jsx';
import Kpis from './Kpis.jsx';
import Comparativo from './Comparativo.jsx';
import SetorChart from './SetorChart.jsx';
import CabecasPanel from './CabecasPanel.jsx';
import Extrato from './Extrato.jsx';
import Estoque from './Estoque.jsx';
import NotaFiscal from './NotaFiscal.jsx';
import ContasPagar from './ContasPagar.jsx';
import { lancamentosDaNota, aplicarNaEstoque, contasDaNota, situacaoConta } from '../lib/nota.js';
import { normalizarEstoque } from '../lib/estoque.js';
import { PESSOAS, RATEIO, VISAO_GERAL } from '../lib/constants.js';
import { calcularPessoas, partesDaEntrada, visaoDe } from '../lib/calc.js';
import { carregar, salvar, carregarAjustes, salvarAjustes, normalizarLista } from '../lib/storage.js';
import { buscarDados, gravarDados, sair } from '../lib/nuvem.js';
import { baixar } from '../lib/format.js';
import { toCSV } from '../lib/csv.js';

const VISOES = [VISAO_GERAL, ...PESSOAS];
const AJUSTES_VAZIOS = Object.fromEntries(PESSOAS.map((p) => [p, 0]));

export default function Painel() {
  const [lancamentos, setLancamentos] = useState([]);
  const [ajustes, setAjustes] = useState(AJUSTES_VAZIOS);
  const [estoque, setEstoque] = useState([]);
  const [contasPagar, setContasPagar] = useState([]);
  const [aba, setAba] = useState('painel');
  const [visao, setVisao] = useState(VISAO_GERAL);
  const [filtros, setFiltros] = useState({ proprietario: '', setor: '', lote: '' });
  const [aviso, setAviso] = useState(null);
  const [pronto, setPronto] = useState(false);
  const [sincronia, setSincronia] = useState({ estado: 'carregando', msg: '' });
  const inputImport = useRef(null);
  const pendente = useRef(false);
  const timerGravacao = useRef(null);
  const ultimaLeitura = useRef(null);
  // Só grava na nuvem depois de ler a nuvem com sucesso; sem isso, uma cópia antiga poderia sobrescrever tudo.
  const leituraOk = useRef(false);

  // Lê da nuvem. Se a nuvem estiver vazia e este aparelho tiver dados antigos, sobe esses dados uma vez.
  async function lerNuvem({ migrar = false } = {}) {
    try {
      const remoto = await buscarDados();
      ultimaLeitura.current = remoto.atualizadoEm;
      const vazioNaNuvem = remoto.lancamentos.length === 0;
      const local = carregar();
      if (migrar && vazioNaNuvem && local.length > 0) {
        setLancamentos(local);
        setAjustes({ ...AJUSTES_VAZIOS, ...carregarAjustes() });
        await gravarDados(local, carregarAjustes(), [], []);
        leituraOk.current = true;
        setSincronia({ estado: 'ok', msg: 'Dados deste aparelho enviados para a nuvem' });
        return;
      }
      leituraOk.current = true;
      setLancamentos(remoto.lancamentos);
      setAjustes({ ...AJUSTES_VAZIOS, ...remoto.ajustes });
      setEstoque(normalizarEstoque(remoto.estoque));
      setContasPagar(remoto.contasPagar);
      setSincronia({ estado: 'ok', msg: '' });
    } catch (erro) {
      console.error(erro);
      leituraOk.current = false;
      setSincronia({ estado: 'erro', msg: 'Sem conexão com a nuvem. Mostrando os dados deste aparelho, sem enviar alterações.' });
      setLancamentos(carregar());
      setAjustes({ ...AJUSTES_VAZIOS, ...carregarAjustes() });
    }
  }

  // Primeira carga, depois de montar (evita divergência na renderização do servidor).
  useEffect(() => {
    lerNuvem({ migrar: true }).finally(() => setPronto(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ao voltar para a aba (ex.: abrir no celular), recarrega se não houver alteração pendente.
  useEffect(() => {
    function aoVoltar() {
      if (document.visibilityState === 'visible' && !pendente.current) lerNuvem();
    }
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Grava na nuvem (com espera de 800 ms para agrupar alterações) e mantém cópia local.
  useEffect(() => {
    if (!pronto) return;
    salvar(lancamentos);
    salvarAjustes(ajustes);
    if (!leituraOk.current) return; // sem leitura da nuvem: não grava lá
    pendente.current = true;
    setSincronia((s) => ({ ...s, estado: 'salvando' }));
    clearTimeout(timerGravacao.current);
    timerGravacao.current = setTimeout(async () => {
      try {
        await gravarDados(lancamentos, ajustes, estoque, contasPagar);
        pendente.current = false;
        setSincronia({ estado: 'ok', msg: '' });
      } catch (erro) {
        console.error(erro);
        pendente.current = false;
        setSincronia({ estado: 'erro', msg: 'Não foi possível salvar na nuvem. Suas alterações continuam neste aparelho.' });
      }
    }, 800);
    return () => clearTimeout(timerGravacao.current);
  }, [lancamentos, ajustes, estoque, contasPagar, pronto]);

  // Lança uma nota revisada: despesas, estoque e contas a pagar de uma vez.
  function confirmarNota(nota) {
    const novos = lancamentosDaNota(nota, cabecasPorPessoa);
    setLancamentos((atual) => [...novos, ...atual]);
    setEstoque((atual) => aplicarNaEstoque(atual, nota.itens, nota.fornecedor));
    const contas = contasDaNota(nota);
    setContasPagar((atual) => [...contas, ...atual]);
    setAba('painel');
    setSincronia({ estado: 'ok', msg: `Nota lançada: ${novos.length} despesa(s) e ${contas.length} conta(s) a pagar.` });
  }

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 8000);
    return () => clearTimeout(t);
  }, [aviso]);

  const calc = useMemo(() => calcularPessoas(lancamentos, ajustes), [lancamentos, ajustes]);
  const resumo = visaoDe(calc, visao);

  const cabecasPorPessoa = useMemo(
    () => Object.fromEntries(PESSOAS.map((p) => [p, calc.pessoas[p].cabecas])),
    [calc],
  );

  const lotes = useMemo(() => [...new Set(lancamentos.map((l) => l.lote))].sort(), [lancamentos]);

  // Um lançamento aparece na visão de uma pessoa se ela tiver alguma parte nele.
  const daVisao = (l, v) =>
    v === VISAO_GERAL || partesDaEntrada(l).some((p) => p.pessoa === v && (p.valor !== 0 || p.cabecas !== 0));

  const filtrados = useMemo(
    () =>
      lancamentos
        .filter(
          (l) =>
            daVisao(l, visao) &&
            (!filtros.proprietario || l.proprietario === filtros.proprietario) &&
            (!filtros.setor || l.setor === filtros.setor) &&
            (!filtros.lote || l.lote === filtros.lote),
        )
        .sort((a, b) => b.data.localeCompare(a.data)),
    [lancamentos, visao, filtros],
  );

  function salvarNovos(novos) {
    const ids = novos.map((n) => n.id);
    setLancamentos((atual) => [...novos, ...atual]);
    setAviso({
      msg: `${novos.length} lançamento(s) salvo(s).`,
      desfazer: () => setLancamentos((atual) => atual.filter((l) => !ids.includes(l.id))),
    });
  }

  function editar(alterado) {
    setLancamentos((atual) => atual.map((l) => (l.id === alterado.id ? alterado : l)));
  }

  function excluir(id) {
    if (!confirm('Excluir este lançamento?')) return;
    setLancamentos((atual) => atual.filter((l) => l.id !== id));
  }

  function atribuirLote(lote, pessoa) {
    let quantos = 0;
    setLancamentos((atual) =>
      atual.map((l) => {
        if (l.lote !== lote || l.proprietario === RATEIO) return l;
        quantos++;
        return { ...l, proprietario: pessoa };
      }),
    );
    setAviso({ msg: `${quantos} lançamento(s) do ${lote} agora são de ${pessoa}.` });
  }

  function exportarBackup() {
    baixar('backup-gado.json', JSON.stringify(lancamentos, null, 2), 'application/json');
  }

  function exportarRelatorio() {
    baixar('relatorio-gado.csv', '﻿' + toCSV(lancamentos, calc), 'text/csv;charset=utf-8');
  }

  async function importarBackup(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    try {
      const dados = JSON.parse(await arquivo.text());
      if (!Array.isArray(dados) || !dados.every((l) => l && l.data && l.valor != null)) {
        throw new Error('arquivo fora do formato de backup');
      }
      if (!confirm(`Substituir os ${lancamentos.length} lançamentos atuais por ${dados.length} do arquivo?`)) return;
      setLancamentos(normalizarLista(dados));
      setAviso({ msg: 'Backup importado.' });
    } catch (erro) {
      setAviso({ msg: `Não consegui importar: ${erro.message}.` });
    }
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-campo-900 text-white shadow">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <Beef className="h-7 w-7 text-ambar-500" aria-hidden="true" />
            <div>
              <h1 className="text-lg font-bold">Gestão da Recria</h1>
              <p className="text-xs text-campo-100/70">Compra, recria, rateio e vendas</p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-2" aria-label="Visão do painel">
            <button
              onClick={() => setAba(aba === 'contas' ? 'painel' : 'contas')}
              className={`rounded-lg px-3 py-1.5 text-sm transition ${
                aba === 'contas' ? 'bg-ambar-500 font-semibold text-campo-900' : 'bg-campo-700 hover:bg-campo-600'
              }`}
            >
              Contas a pagar
            </button>
            <button
              onClick={() => setAba(aba === 'estoque' ? 'painel' : 'estoque')}
              className={`rounded-lg px-3 py-1.5 text-sm transition ${
                aba === 'estoque' ? 'bg-ambar-500 font-semibold text-campo-900' : 'bg-campo-700 hover:bg-campo-600'
              }`}
            >
              Estoque
            </button>
            {VISOES.map((v) => (
              <button
                key={v}
                onClick={() => setVisao(v)}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                  visao === v ? 'bg-ambar-500 font-semibold text-campo-900' : 'bg-campo-700 hover:bg-campo-600'
                }`}
              >
                {v === VISAO_GERAL ? 'Visão Geral (Todos)' : v}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap gap-2 text-sm">
            <button onClick={exportarBackup} className="flex items-center gap-1.5 rounded-lg bg-campo-700 px-3 py-1.5 hover:bg-campo-600">
              <Download className="h-4 w-4" aria-hidden="true" /> Backup (JSON)
            </button>
            <button onClick={() => inputImport.current?.click()} className="flex items-center gap-1.5 rounded-lg bg-campo-700 px-3 py-1.5 hover:bg-campo-600">
              <Upload className="h-4 w-4" aria-hidden="true" /> Importar backup
            </button>
            <button onClick={exportarRelatorio} className="flex items-center gap-1.5 rounded-lg bg-ambar-500 px-3 py-1.5 font-semibold text-campo-900 hover:bg-ambar-600 hover:text-white">
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" /> Relatório (CSV)
            </button>
            <button onClick={sair} className="rounded-lg bg-campo-700 px-3 py-1.5 hover:bg-campo-600">
              Sair
            </button>
            <input ref={inputImport} type="file" accept="application/json,.json" className="hidden" onChange={importarBackup} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-4">
        {aba === 'estoque' && <Estoque estoque={estoque} onChange={setEstoque} />}
        {aba === 'contas' && <ContasPagar contas={contasPagar} onChange={setContasPagar} />}
        {aba === 'painel' && (<>
        {sincronia.estado === 'carregando' && <p className="text-sm text-campo-100">Carregando dados da nuvem…</p>}
        {sincronia.estado === 'salvando' && <p className="text-sm text-campo-100">Salvando…</p>}
        {sincronia.estado === 'erro' && (
          <p role="alert" className="rounded-lg bg-red-900/60 px-3 py-2 text-sm text-red-100">{sincronia.msg}</p>
        )}
        {sincronia.estado === 'ok' && sincronia.msg && (
          <p className="rounded-lg bg-campo-700 px-3 py-2 text-sm text-campo-100">{sincronia.msg}</p>
        )}
        {(() => {
          const baixos = estoque.filter((i) => i.minimo > 0 && i.quantidade <= i.minimo);
          if (!baixos.length) return null;
          return (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ambar-500/20 px-3 py-2 text-sm text-ardosia-700">
              <span>
                Estoque baixo: {baixos.map((i) => (i.quantidade <= 0 ? `${i.nome} (zerado)` : i.nome)).join(', ')}
              </span>
              <button onClick={() => setAba('estoque')} className="font-semibold text-campo-900 underline">
                Ver estoque
              </button>
            </div>
          );
        })()}
        {(() => {
          const hoje = new Date().toISOString().slice(0, 10);
          const avisar = contasPagar.filter((c) => ['vencida', 'proxima'].includes(situacaoConta(c, hoje)));
          if (!avisar.length) return null;
          const vencidas = avisar.filter((c) => situacaoConta(c, hoje) === 'vencida').length;
          return (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-100 px-3 py-2 text-sm text-red-900">
              <span>
                Contas a pagar: {vencidas > 0 ? `${vencidas} vencida(s)` : ''}{vencidas > 0 && avisar.length > vencidas ? ' e ' : ''}{avisar.length > vencidas ? `${avisar.length - vencidas} nos próximos 7 dias` : ''}
              </span>
              <button onClick={() => setAba('contas')} className="font-semibold underline">Ver contas</button>
            </div>
          );
        })()}
        <NotaFiscal onConfirmar={confirmarNota} />
        <LancamentoInteligente cabecasPorPessoa={cabecasPorPessoa} onSalvar={salvarNovos} />

        <Kpis resumo={resumo} visao={visao} calc={calc} />

        {visao === VISAO_GERAL && <Comparativo calc={calc} />}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SetorChart porSetor={resumo.porSetor} visao={visao} />
          <CabecasPanel
            ajustes={ajustes}
            calc={calc}
            lotes={lotes}
            onAjustes={(p, v) => setAjustes((a) => ({ ...a, [p]: v }))}
            onAtribuirLote={atribuirLote}
          />
        </div>

        <Extrato
          lancamentos={filtrados}
          visao={visao}
          filtros={filtros}
          setFiltros={setFiltros}
          lotes={lotes}
          cabecasPorPessoa={cabecasPorPessoa}
          onEditar={editar}
          onExcluir={excluir}
        />
        </>)}
      </main>

      {aviso && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-xl bg-campo-900 px-4 py-3 text-sm text-white shadow-lg">
          <span>{aviso.msg}</span>
          {aviso.desfazer && (
            <button
              onClick={() => {
                aviso.desfazer();
                setAviso(null);
              }}
              className="font-semibold text-ambar-500 hover:underline"
            >
              Desfazer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
