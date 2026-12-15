// Lê uma nota fiscal (foto ou PDF) e devolve os itens e as parcelas em JSON.
// Só usuários logados no app podem usar (a chamada custa dinheiro).

export const runtime = 'nodejs';
export const maxDuration = 60;

const CATEGORIAS = ['medicamento', 'sal', 'proteinado', 'cocho', 'outros'];

const PROMPT = `Você vai ler uma nota fiscal de compra de uma fazenda de recria de gado.
Responda APENAS um JSON válido, sem texto antes ou depois, neste formato:
{
  "fornecedor": "nome do fornecedor",
  "data": "YYYY-MM-DD (data de emissão)",
  "total": 0,
  "itens": [
    { "descricao": "nome do produto", "quantidade": 0, "unidade": "un, kg, dose, saco, litro...", "valor": 0, "categoria": "medicamento|sal|proteinado|cocho|outros" }
  ],
  "parcelas": [
    { "vencimento": "YYYY-MM-DD", "valor": 0 }
  ]
}
Regras: valores em número (ex.: 1800.5, sem R$). "valor" de cada item é o valor total daquele item (não o unitário). Se não houver parcelamento, use uma única parcela com a data de vencimento indicada, ou com a data de emissão se não houver vencimento. Se algum campo não existir na nota, use null.`;

async function usuarioLogado(token) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_KEY;
  if (!url || !chave || !token) return false;
  const r = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: chave, Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return r.ok;
}

function blocoArquivo(imagem, tipo) {
  if (tipo === 'application/pdf') {
    return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: imagem } };
  }
  return { type: 'image', source: { type: 'base64', media_type: tipo, data: imagem } };
}

export async function POST(request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!(await usuarioLogado(token))) {
    return Response.json({ erro: 'Faça login para usar esta função.' }, { status: 401 });
  }

  const chaveIA = process.env.ANTHROPIC_API_KEY;
  if (!chaveIA) {
    return Response.json({ erro: 'Leitura não configurada (falta ANTHROPIC_API_KEY).' }, { status: 500 });
  }

  const { imagem, tipo } = await request.json().catch(() => ({}));
  const tiposAceitos = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
  if (!imagem || !tiposAceitos.includes(tipo)) {
    return Response.json({ erro: 'Envie uma foto (JPG, PNG, WEBP) ou um PDF.' }, { status: 400 });
  }
  if (imagem.length > 9_000_000) {
    return Response.json({ erro: 'Arquivo muito grande. Envie uma foto menor ou um PDF mais leve.' }, { status: 413 });
  }

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': chaveIA,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-5-5',
      max_tokens: 1500,
      messages: [
        { role: 'user', content: [blocoArquivo(imagem, tipo), { type: 'text', text: PROMPT }] },
      ],
    }),
  });

  if (!r.ok) {
    return Response.json({ erro: 'Não consegui ler a nota agora. Tente de novo.' }, { status: 502 });
  }

  const dados = await r.json();
  const texto = (dados.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  const inicio = texto.indexOf('{');
  const fim = texto.lastIndexOf('}');
  let nota;
  try {
    nota = JSON.parse(texto.slice(inicio, fim + 1));
  } catch {
    return Response.json({ erro: 'Não consegui entender a nota. Confira se a foto está nítida.' }, { status: 422 });
  }

  nota.itens = (nota.itens || []).map((i) => ({
    ...i,
    categoria: CATEGORIAS.includes(i.categoria) ? i.categoria : 'outros',
  }));
  return Response.json({ nota });
}
