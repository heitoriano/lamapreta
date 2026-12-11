import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_KEY;

export const supabase = url && chave ? createClient(url, chave) : null;
export const LINHA_FAZENDA = 'fazenda';
