import { PESSOAS, RATEIO, VISAO_GERAL } from './constants.js';

/**
 * Quanto de cada lançamento cabe a cada pessoa.
 * - Individual: 100% para o proprietário.
 * - Rateio: a parte inteira de cada um, congelada no lançamento.
 * - cabecas: +qty em compra, -qty em venda (individual). Rateio não mexe no rebanho.
 */
export function partesDaEntrada(l) {
  if (l.proprietario === RATEIO) {
    return PESSOAS.map((p) => ({ pessoa: p, valor: l.rateio?.partes?.[p] ?? 0, cabecas: 0 }));
  }
  let cabecas = 0;
  if (l.tipo === 'entrada') cabecas = -(l.quantidade || 0);
  else if (l.setor === 'aquisicao') cabecas = l.quantidade || 0;
  return [{ pessoa: l.proprietario, valor: l.valor, cabecas }];
}

// Quanto deste lançamento cabe à visão escolhida.
export function valorDaVisao(l, visao) {
  if (visao === VISAO_GERAL) return l.valor;
  return partesDaEntrada(l)
    .filter((p) => p.pessoa === visao)
    .reduce((soma, p) => soma + p.valor, 0);
}

function novoAcumulador(cabecasIniciais) {
  return {
    cabecas: cabecasIniciais,
    cabecasCompradas: 0,
    custoCompra: 0,
    gastoDireto: 0,
    gastoRateado: 0,
    despesas: 0,
    receitas: 0,
    porSetor: {},
  };
}

function finalizar(d) {
  d.lucro = d.receitas - d.despesas;
  d.custoMedioAnimal = d.cabecasCompradas ? d.custoCompra / d.cabecasCompradas : 0;
  d.custoDiluido = d.cabecas > 0 ? d.despesas / d.cabecas : 0;
  return d;
}

/**
 * Indicadores de cada pessoa e do total.
 * `ajustes` são cabeças cadastradas manualmente (rebanho que já existia).
 */
export function calcularPessoas(lista, ajustes = {}) {
  const pessoas = Object.fromEntries(PESSOAS.map((p) => [p, novoAcumulador(ajustes[p] || 0)]));

  for (const l of lista) {
    for (const parte of partesDaEntrada(l)) {
      const d = pessoas[parte.pessoa];
      if (!d) continue;

      if (l.tipo === 'entrada') {
        d.receitas += parte.valor;
      } else {
        d.despesas += parte.valor;
        if (l.proprietario === RATEIO) d.gastoRateado += parte.valor;
        else d.gastoDireto += parte.valor;
        d.porSetor[l.setor] = (d.porSetor[l.setor] || 0) + parte.valor;
        if (l.setor === 'aquisicao' && parte.cabecas > 0) {
          d.cabecasCompradas += parte.cabecas;
          d.custoCompra += parte.valor;
        }
      }
      d.cabecas += parte.cabecas;
    }
  }

  Object.values(pessoas).forEach(finalizar);

  const geral = novoAcumulador(0);
  for (const d of Object.values(pessoas)) {
    geral.cabecas += d.cabecas;
    geral.cabecasCompradas += d.cabecasCompradas;
    geral.custoCompra += d.custoCompra;
    geral.gastoDireto += d.gastoDireto;
    geral.gastoRateado += d.gastoRateado;
    geral.despesas += d.despesas;
    geral.receitas += d.receitas;
    for (const [setor, v] of Object.entries(d.porSetor)) {
      geral.porSetor[setor] = (geral.porSetor[setor] || 0) + v;
    }
  }
  finalizar(geral);

  return { pessoas, geral };
}

export function visaoDe(calc, visao) {
  return visao === VISAO_GERAL ? calc.geral : calc.pessoas[visao];
}

// Participação no rebanho total, em porcentagem (0 a 100).
export function participacao(calc, pessoa) {
  const total = calc.geral.cabecas;
  if (total <= 0) return 0;
  return Math.max(0, (calc.pessoas[pessoa].cabecas / total) * 100);
}
