import { RATEIO } from './constants.js';
import { montarLancamento } from './lancamento.js';
import { novoId } from './format.js';

export const SETOR_DA_CATEGORIA = {
  medicamento: 'sanidade',
  sal: 'nutricao',
  proteinado: 'nutricao',
  cocho: 'servicos',
  outros: 'servicos',
};

/** Itens da nota viram despesas, rateadas ou individuais, como o restante do app. */
export function lancamentosDaNota(nota, cabecasPorPessoa) {
  const lote = `Compra NF ${nota.fornecedor || 'sem nome'}`.trim();
  return nota.itens
    .filter((i) => Number(i.valor) > 0)
    .map((i) =>
      montarLancamento(
        {
          tipo: 'saida',
          setor: SETOR_DA_CATEGORIA[i.categoria] || 'servicos',
          valor: Number(i.valor),
          descricao: i.descricao,
          lote,
          proprietario: i.destino === 'RATEIO' ? RATEIO : i.destino,
          data: nota.data,
        },
        cabecasPorPessoa,
      ),
    );
}

/** Soma a quantidade ao item de estoque existente, ou cria um novo. */
export function aplicarNaEstoque(estoque, itens, fornecedor) {
  let atual = [...estoque];
  for (const i of itens.filter((x) => x.entraEstoque && Number(x.quantidade) > 0)) {
    const chave = i.descricao.trim().toLowerCase();
    const existente = atual.find((e) => e.nome.trim().toLowerCase() === chave && e.categoria === i.categoria);
    if (existente) {
      atual = atual.map((e) =>
        e === existente
          ? { ...e, quantidade: e.quantidade + Number(i.quantidade), atualizadoEm: new Date().toISOString() }
          : e,
      );
    } else {
      atual.push({
        id: `est-${novoId()}`,
        nome: i.descricao.trim(),
        categoria: i.categoria,
        quantidade: Number(i.quantidade),
        unidade: i.unidade || 'un',
        minimo: 0,
        observacao: `NF ${fornecedor || ''}`.trim(),
        atualizadoEm: new Date().toISOString(),
      });
    }
  }
  return atual;
}

/** Cada parcela vira uma conta a pagar em aberto. */
export function contasDaNota(nota) {
  return (nota.parcelas || [])
    .filter((p) => Number(p.valor) > 0 && p.vencimento)
    .map((p) => ({
      id: novoId(),
      fornecedor: nota.fornecedor || 'Fornecedor',
      descricao: `NF ${nota.fornecedor || ''}`.trim(),
      vencimento: p.vencimento,
      valor: Number(p.valor),
      pago: false,
    }));
}

/** Situação de uma conta na data de hoje (ISO). */
export function situacaoConta(conta, hoje) {
  if (conta.pago) return 'paga';
  if (conta.vencimento < hoje) return 'vencida';
  const limite = new Date(hoje + 'T00:00:00');
  limite.setDate(limite.getDate() + 7);
  const lim = limite.toISOString().slice(0, 10);
  return conta.vencimento <= lim ? 'proxima' : 'futura';
}
