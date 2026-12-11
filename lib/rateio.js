import { PESSOAS } from './constants.js';

/**
 * Rateio Proporcional Inteiro.
 * - Cada parte = valor × cabeças da pessoa ÷ cabeças totais, arredondada para inteiro (sem centavos).
 * - A diferença de arredondamento vai para quem tem o maior rebanho (empate: o primeiro da lista),
 *   para a soma das partes bater exatamente com o valor da nota.
 * - Se ninguém tiver cabeças cadastradas, todos pesam igual (1/3 cada).
 */
export function calcularPartes(valor, cabecasPorPessoa = {}) {
  const temCabecas = PESSOAS.some((p) => (cabecasPorPessoa[p] || 0) > 0);
  const pesos = PESSOAS.map((p) => (temCabecas ? Math.max(cabecasPorPessoa[p] || 0, 0) : 1));
  const soma = pesos.reduce((a, b) => a + b, 0);

  const partes = Object.fromEntries(
    PESSOAS.map((p, i) => [p, Math.round((valor * pesos[i]) / soma)]),
  );

  const somaPartes = Object.values(partes).reduce((a, b) => a + b, 0);
  const diferenca = Math.round((valor - somaPartes) * 100) / 100;

  if (diferenca !== 0) {
    const maiorIndice = pesos.indexOf(Math.max(...pesos));
    partes[PESSOAS[maiorIndice]] += diferenca;
  }

  return partes;
}
