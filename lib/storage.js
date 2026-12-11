import { AJUSTES_KEY, PESSOAS, RATEIO, STORAGE_KEY, STORAGE_KEY_V1 } from './constants.js';
import { calcularPartes } from './rateio.js';
import { novoId } from './format.js';

/**
 * Normaliza lançamentos vindos do localStorage, de um backup ou da versão anterior.
 * - Sem proprietário: vira Heitor.
 * - Receita antiga ('receita') vira 'venda'.
 * - Rateio sem partes calculadas: divide igualmente.
 */
export function normalizarLista(lista) {
  return lista
    .filter((l) => l && !l.exemplo)
    .map((l) => {
      const proprietario = [...PESSOAS, RATEIO].includes(l.proprietario) ? l.proprietario : 'Heitor';
      const valor = Number(l.valor) || 0;
      const item = {
        ...l,
        id: l.id || novoId(),
        setor: l.setor === 'receita' ? 'venda' : l.setor,
        proprietario,
        valor,
        quantidade: l.quantidade ? Number(l.quantidade) : null,
        lote: l.lote || 'Sem lote',
      };
      if (proprietario === RATEIO) {
        item.rateio = l.rateio?.partes
          ? l.rateio
          : { partes: calcularPartes(valor, {}) };
      } else {
        delete item.rateio;
      }
      return item;
    });
}

export function carregar() {
  try {
    const v2 = localStorage.getItem(STORAGE_KEY);
    if (v2 !== null) return normalizarLista(JSON.parse(v2));

    const v1 = localStorage.getItem(STORAGE_KEY_V1);
    if (v1 !== null) return normalizarLista(JSON.parse(v1));
  } catch {
    // dados corrompidos: começa vazio
  }
  return [];
}

export function salvar(lista) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
  } catch (erro) {
    console.error('Não foi possível salvar os lançamentos', erro);
  }
}

export function carregarAjustes() {
  try {
    return JSON.parse(localStorage.getItem(AJUSTES_KEY)) || {};
  } catch {
    return {};
  }
}

export function salvarAjustes(ajustes) {
  try {
    localStorage.setItem(AJUSTES_KEY, JSON.stringify(ajustes));
  } catch (erro) {
    console.error('Não foi possível salvar os ajustes', erro);
  }
}
