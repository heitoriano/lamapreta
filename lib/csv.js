import { PESSOAS, RATEIO, SETOR_POR_ID } from './constants.js';
import { partesDaEntrada } from './calc.js';
import { dataBR } from './format.js';

// CSV com ";" e decimal com "," para abrir direto no Excel em pt-BR.
const num = (v) => Number(v || 0).toFixed(2).replace('.', ',');
const pct = (parte, total) => (total > 0 ? `${((parte / total) * 100).toFixed(1).replace('.', ',')}%` : '0%');
const linha = (colunas) => colunas.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';');

/**
 * Relatório completo: um lançamento por linha, com a parte de cada pessoa,
 * e um resumo por proprietário no final.
 */
export function toCSV(lista, calc) {
  const cabecalho = [
    'Data',
    'Lote',
    'Descrição',
    'Categoria',
    'Tipo',
    'Divisão',
    'Cabeças',
    'Valor total (R$)',
    ...PESSOAS.map((p) => `${p} (R$)`),
  ];

  const corpo = [...lista]
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((l) => {
      const partes = partesDaEntrada(l);
      const porPessoa = PESSOAS.map((p) => num(partes.find((x) => x.pessoa === p)?.valor));
      const divisao = l.proprietario === RATEIO ? 'Rateio proporcional inteiro' : `Individual (${l.proprietario})`;
      return [
        dataBR(l.data),
        l.lote,
        l.descricao,
        SETOR_POR_ID[l.setor]?.nome ?? '',
        l.tipo === 'entrada' ? 'Receita' : 'Despesa',
        divisao,
        l.quantidade ?? '',
        num(l.valor),
        ...porPessoa,
      ];
    });

  const resumo = [
    [],
    ['RESUMO POR PROPRIETÁRIO'],
    [
      'Proprietário',
      'Cabeças',
      '% do rebanho',
      'Gasto direto (R$)',
      'Gasto rateado (R$)',
      'Gasto total (R$)',
      'Receita (R$)',
      'Custo por cabeça (R$)',
      'Lucro / prejuízo (R$)',
    ],
    ...PESSOAS.map((p) => {
      const d = calc.pessoas[p];
      return [
        p,
        d.cabecas,
        pct(d.cabecas, calc.geral.cabecas),
        num(d.gastoDireto),
        num(d.gastoRateado),
        num(d.despesas),
        num(d.receitas),
        num(d.custoDiluido),
        num(d.lucro),
      ];
    }),
    [
      'Total',
      calc.geral.cabecas,
      '100%',
      num(calc.geral.gastoDireto),
      num(calc.geral.gastoRateado),
      num(calc.geral.despesas),
      num(calc.geral.receitas),
      num(calc.geral.custoDiluido),
      num(calc.geral.lucro),
    ],
  ];

  return [cabecalho, ...corpo, ...resumo].map(linha).join('\r\n');
}
