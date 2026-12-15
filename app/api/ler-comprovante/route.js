// Lê uma foto de comprovante/boleto/nota e devolve uma frase de lançamento.
// Só usuários logados no app podem usar (a chamada custa dinheiro).

export const runtime = 'nodejs';
export const maxDuration = 30;

const PROMPT = `Você vai ler um comprovante, boleto ou nota de uma fazenda de recria de gado.
Responda APENAS uma frase em português, no formato de lançamento, sem explicações:
"Gastei <valor em reais> com <descrição curta>" (ou "Comprei ..." se for compra de animais, "Vendi ..." se for venda).
Use o valor total a pagar, no padrão brasileiro (ex.: 1.800,50). Se não conseguir identificar o valor, responda exatamente: VALOR NAO IDENTIFICADO.`;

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

export async function POST(request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!(await usuarioLogado(token))) {
    return Response.json({ erro: 'Faça login para usar esta função.' }, { status: 401 });
  }

  const chaveIA = process.env.ANTHROPIC_API_KEY;
  if (!chaveIA) {
    return Response.json({ erro: 'Leitura de foto não configurada (falta ANTHROPIC_API_KEY).' }, { status: 500 });
  }

  const { imagem, tipo } = await request.json().catch(() => ({}));
  if (!imagem || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(tipo)) {
    return Response.json({ erro: 'Envie uma imagem JPG, PNG ou WEBP.' }, { status: 400 });
  }
  if (imagem.length > 7_000_000) {
    return Response.json({ erro: 'Imagem muito grande. Tire a foto com menos resolução.' }, { status: 413 });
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
      max_tokens: 200,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: tipo, data: imagem } },
            { type: 'text', text: PROMPT },
          ],
        },
      ],
    }),
  });

  if (!r.ok) {
    return Response.json({ erro: 'Não consegui ler a foto agora. Tente de novo ou digite o lançamento.' }, { status: 502 });
  }

  const dados = await r.json();
  const texto = (dados.content || []).filter((b) => b.type === 'text').map((b) => b.text).join(' ').trim();
  if (!texto || texto.includes('VALOR NAO IDENTIFICADO')) {
    return Response.json({ erro: 'Não consegui identificar o valor na foto. Digite o lançamento.' }, { status: 422 });
  }
  return Response.json({ texto });
}

