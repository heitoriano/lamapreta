export const CATEGORIAS_ESTOQUE = [
  { id: 'medicamento', nome: 'Remédios e vacinas', unidadePadrao: 'dose' },
  { id: 'sal', nome: 'Sal mineral', unidadePadrao: 'kg' },
  { id: 'proteinado', nome: 'Proteinado', unidadePadrao: 'kg' },
  { id: 'cocho', nome: 'Cochos e equipamentos', unidadePadrao: 'un' },
  { id: 'outros', nome: 'Outros', unidadePadrao: 'un' },
];

export const CATEGORIA_POR_ID = Object.fromEntries(CATEGORIAS_ESTOQUE.map((c) => [c.id, c]));

/** Normaliza itens vindos da nuvem ou de um backup. */
export function normalizarEstoque(lista) {
  if (!Array.isArray(lista)) return [];
  return lista
    .filter((i) => i && i.nome)
    .map((i) => ({
      id: i.id || `est-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      nome: String(i.nome),
      categoria: CATEGORIA_POR_ID[i.categoria] ? i.categoria : 'outros',
      quantidade: Number(i.quantidade) || 0,
      unidade: i.unidade || 'un',
      minimo: Number(i.minimo) || 0,
      observacao: i.observacao || '',
      atualizadoEm: i.atualizadoEm || new Date().toISOString(),
    }));
}
