import { supabase, LINHA_FAZENDA } from './supabase.js';

/** Lê a linha única da fazenda: { lancamentos, ajustes, atualizadoEm }. */
export async function buscarDados() {
  const { data, error } = await supabase
    .from('gado_dados')
    .select('lancamentos, ajustes, estoque, atualizado_em')
    .eq('id', LINHA_FAZENDA)
    .single();
  if (error) throw error;
  return {
    lancamentos: Array.isArray(data.lancamentos) ? data.lancamentos : [],
    ajustes: data.ajustes || {},
    estoque: Array.isArray(data.estoque) ? data.estoque : [],
    atualizadoEm: data.atualizado_em,
  };
}

/** Grava a linha única da fazenda. */
export async function gravarDados(lancamentos, ajustes, estoque = []) {
  const { error } = await supabase
    .from('gado_dados')
    .upsert({
      id: LINHA_FAZENDA,
      lancamentos,
      ajustes,
      estoque,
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
