import { supabase, LINHA_FAZENDA } from './supabase.js';

/** Lê a linha única da fazenda: { lancamentos, ajustes, atualizadoEm }. */
export async function buscarDados() {
  const { data, error } = await supabase
    .from('gado_dados')
    .select('lancamentos, ajustes, estoque, contas_pagar, atualizado_em')
    .eq('id', LINHA_FAZENDA)
    .single();
  if (error) throw error;
  return {
    lancamentos: Array.isArray(data.lancamentos) ? data.lancamentos : [],
    ajustes: data.ajustes || {},
    estoque: Array.isArray(data.estoque) ? data.estoque : [],
    contasPagar: Array.isArray(data.contas_pagar) ? data.contas_pagar : [],
    atualizadoEm: data.atualizado_em,
  };
}

/** Grava a linha única da fazenda. */
export async function gravarDados(lancamentos, ajustes, estoque = [], contasPagar = []) {
  const { error } = await supabase
    .from('gado_dados')
    .upsert({
      id: LINHA_FAZENDA,
      lancamentos,
      ajustes,
      estoque,
      contas_pagar: contasPagar,
      atualizado_em: new Date().toISOString(),
    });
  if (error) throw error;
}

export async function entrar(email, senha) {
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) throw error;
}

export async function sair() {
  await supabase.auth.signOut();
}
