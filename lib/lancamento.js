import { RATEIO, SETOR_POR_ID } from './constants.js';
import { calcularPartes } from './rateio.js';
import { hojeISO, novoId } from './format.js';

/**
 * Monta um lançamento pronto para salvar.
 * `proprietario` é uma pessoa (individual) ou RATEIO.
 * No rateio, a divisão é congelada agora, com as cabeças atuais.
 * `anterior` mantém a divisão de um rateio já salvo quando só outros campos mudaram.
 */
export function montarLancamento(item, cabecasPorPessoa = {}, anterior = null) {
  const valor = Number(item.valor) || 0;
  const tipo = item.tipo === 'entrada' ? 'entrada' : 'saida';

  const lancamento = {
    id: item.id || novoId(),
    data: item.data || hojeISO(),
    descricao: item.descricao || SETOR_POR_ID[item.setor]?.nome || 'Lançamento',
    tipo,
    setor: tipo === 'entrada' ? 'venda' : item.setor,
    valor,
    quantidade: item.quantidade ? Number(item.quantidade) : null,
    lote: item.lote || 'Sem lote',
    proprietario: item.proprietario,
  };

  if (lancamento.proprietario === RATEIO) {
    const manter = anterior?.rateio && anterior.valor === valor;
    lancamento.rateio = {
      partes: manter ? anterior.rateio.partes : calcularPartes(valor, cabecasPorPessoa),
    };
  }

  return lancamento;
}
