'use client';

import { useEffect, useState } from 'react';
import { Beef, LogIn } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { entrar } from '../lib/nuvem.js';

/** Portão de acesso: mostra o login enquanto não houver sessão; depois, o conteúdo. */
export default function Acesso({ children }) {
  const [sessao, setSessao] = useState(undefined); // undefined = verificando
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setSessao(null);
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
    } catch (err) {
      setErro(
        err?.message?.includes('Invalid login')
          ? 'E-mail ou senha incorretos.'
          : 'Não foi possível entrar. Verifique a conexão e tente de novo.',
      );
    } finally {
      setEnviando(false);
    }
  }

  if (sessao === undefined) {
    return <div className="flex min-h-screen items-center justify-center text-campo-100">Carregando…</div>;
  }

  if (!supabase) {
    return (
      <div className="mx-auto max-w-md p-6 text-campo-100">
        O banco de dados não está configurado. Falta definir NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_KEY.
      </div>
    );
  }

  if (sessao) return children;

  return (
    <div className="flex min-h-screen items-center justify-center bg-campo-900 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-2xl bg-campo-800 p-6 shadow-xl">
        <div className="flex items-center gap-2 text-ambar-500">
          <Beef className="h-7 w-7" aria-hidden="true" />
          <h1 className="text-xl font-bold">Recria de Gado</h1>
        </div>
        <label className="block text-sm text-campo-100">
          E-mail
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg bg-campo-700 px-3 py-2 text-white outline-none focus:ring-2 focus:ring-ambar-500"
          />
        </label>
        <label className="block text-sm text-campo-100">
          Senha da fazenda
          <input
            type="password"
            autoComplete="current-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="mt-1 w-full rounded-lg bg-campo-700 px-3 py-2 text-white outline-none focus:ring-2 focus:ring-ambar-500"
          />
        </label>
        {erro && <p role="alert" className="text-sm text-red-300">{erro}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-ambar-500 px-4 py-2 font-semibold text-campo-900 hover:bg-ambar-600 hover:text-white disabled:opacity-60"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" /> {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}
