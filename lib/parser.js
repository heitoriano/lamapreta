import { PESSOAS, RATEIO, SETOR_POR_ID } from './constants.js';
import { hojeISO } from './format.js';

// Tira acentos mantendo o mesmo tamanho do texto, para os índices baterem com o original.
const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

const NOMES = { katia: 'Kátia', phablo: 'Phablo', heitor: 'Heitor' };

// Números no padrão brasileiro: 62.500 = 62500 | 1.250,50 = 1250.5 | 25 = 25
const NUM_RE = /\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?/g;

// Número seguido de animal = quantidade de cabeças, não dinheiro.
const QTD_RE = /^\s*(?:de\s+)?(?:cabecas?|bois?|vacas?|novilh[oa]s?|bezerr[oa]s?|garrot[eo]s?|touros?|animais)\b/;

const RATEIO_RE = /\b(todos|todas|rateio|ratear|rateia|rateado|dividir|dividido|dividida|divide|fazenda|geral|cada um)\b/;
const RECEITA_RE = /\b(vendi|vendeu|vendemos|vendem|vende|vender|venda|recebi|recebeu|recebemos|receita|faturei)\b/;
const DESPESA_RE = /\b(comprei|compramos|compra|paguei|pagamos|gastei|gastou|gastamos|gasto|despesa|custou|custo)\b/;
const COMPRA_RE = /\b(comprei|compramos|compra)\b/;

const PADROES_SETOR = [
  ['venda', /\b(venda|vendi|vender|frigorific\w*|abate\w*)\b/],
  ['aquisicao', /\b(bezerr\w*|garrot\w*|bois?|vacas?|novilh\w*|touros?|animais|cabecas?)\b/],
  ['logistica', /\b(frete\w*|caminh\w*|comiss\w*|leilao\w*|gta|guia\w*)\b/],
  ['nutricao', /\b(proteinad\w*|sal|mineral\w*|racao|silagem|pasto\w*|suplement\w*|volumoso\w*|feno)\b/],
  ['sanidade', /\b(vacin\w*|vermifug\w*|medicament\w*|veterinar\w*|antibiot\w*|carrapaticid\w*|ivermectin\w*)\b/],
  ['servicos', /\b(cerca\w*|diaria\w*|funcionari\w*|peao\w*|combustivel|energia|manutencao|conserto\w*|reparo\w*|mao de obra)\b/],
];

// Palavras que não viram descrição.
const PARADAS = new Set([
  'de', 'do', 'da', 'dos', 'das', 'com', 'por', 'em', 'no', 'na', 'nos', 'nas', 'um', 'uma',
  'e', 'a', 'o', 'as', 'os', 'para', 'pra', 'ao', 'aos', 'entre', 'r$', 'reais',
  'paguei', 'pagamos', 'gastei', 'gastou', 'gastamos', 'comprei', 'compramos',
  'vendi', 'vendeu', 'vendemos', 'recebi', 'recebeu', 'foi', 'todos', 'todas', 'ratear', 'rateio',
  'dividir', 'fazenda', 'geral',
]);

const paraNumero = (s) =>
  parseFloat(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/\./g, ''));

// Posição da última ocorrência de um padrão (-1 se não houver).
function ultimaPos(re, s) {
  const g = new RegExp(re.source, 'g');
  let pos = -1;
  let m;
  while ((m = g.exec(s))) pos = m.index;
  return pos;
}

function tipoDe(s) {
  const r = ultimaPos(RECEITA_RE, s);
  const d = ultimaPos(DESPESA_RE, s);
  if (r < 0 && d < 0) return null;
  return r > d ? 'entrada' : 'saida';
}

// Setor da palavra-chave mais próxima: 'primeiro' pega a primeira, 'ultimo' a última.
function achaSetor(s, modo) {
  let achado = null;
  for (const [id, re] of PADROES_SETOR) {
    const g = new RegExp(re.source, 'g');
    let m;
    while ((m = g.exec(s))) {
      if (!achado || (modo === 'primeiro' ? m.index < achado.pos : m.index > achado.pos)) {
        achado = { id, pos: m.index };
      }
    }
  }
  return achado?.id ?? null;
}

// Descrição a partir do texto original (com acentos), sem números, stopwords nem nomes.
function descreve(trechoOrig) {
  const palavras = trechoOrig.split(/[\s,;()]+/).filter(Boolean);
  const boas = palavras.filter((p) => {
    const n = semAcento(p).toLowerCase();
    return !/\d/.test(p) && !PARADAS.has(n) && !(n in NOMES);
  });
  const t = boas.slice(0, 5).join(' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Interpreta uma frase livre sem IA.
 * Ex.: "Comprei 20 garrotes para o Phablo por 50.000 e frete 1.500"
 * Devolve lançamentos sem id, para o usuário conferir antes de salvar.
 */
export function parseLocal(textoOriginal) {
  const orig = textoOriginal.trim();
  const txt = semAcento(orig).toLowerCase();

  const loteM = txt.match(/\blote\s*(\w+)/);
  const lote = loteM ? `Lote ${loteM[1]}` : 'Sem lote';

  // Vale para a frase inteira. Palavra de rateio ganha; senão, nome citado = individual;
  // sem nome nenhum = rateio proporcional (sinalizado para o usuário conferir).
  const nome = txt.match(/\b(katia|phablo|heitor)\b/);
  const proprietarioBase = !RATEIO_RE.test(txt) && nome ? NOMES[nome[1]] : RATEIO;
  const adivinhado = !nome && proprietarioBase === RATEIO;

  const nums = [];
  for (const m of txt.matchAll(NUM_RE)) {
    if (/\blote\s*$/.test(txt.slice(0, m.index))) continue;
    nums.push({ valor: paraNumero(m[0]), start: m.index, end: m.index + m[0].length });
  }

  const qtds = [];
  const itens = [];
  let fimAnterior = 0;

  nums.forEach((n, j) => {
    if (Number.isInteger(n.valor) && QTD_RE.test(txt.slice(n.end))) {
      qtds.push(n);
      return;
    }

    const prev = nums[j - 1];
    const next = nums[j + 1];
    const antes = txt.slice(prev ? prev.end : 0, n.start);
    const depois = txt.slice(n.end, next ? next.start : txt.length);
    const verbo = txt.slice(fimAnterior, n.start);
    fimAnterior = n.end;

    const tipo = tipoDe(verbo) ?? tipoDe(depois) ?? 'saida';

    let setor;
    if (tipo === 'entrada') setor = 'venda';
    else if (COMPRA_RE.test(antes) && achaSetor(antes, 'ultimo') === 'aquisicao') setor = 'aquisicao';
    else setor = achaSetor(depois, 'primeiro') ?? achaSetor(antes, 'ultimo') ?? 'servicos';

    const origDepois = orig.slice(n.end, next ? next.start : orig.length);
    const origAntes = orig.slice(prev ? prev.end : 0, n.start);
    const descricao = descreve(origDepois) || descreve(origAntes) || SETOR_POR_ID[setor].nome;

    itens.push({
      tipo,
      setor,
      valor: n.valor,
      quantidade: null,
      descricao,
      lote,
      proprietario: proprietarioBase,
      adivinhado,
      data: hojeISO(),
      _start: n.start,
      _end: n.end,
    });
  });

  // Cada quantidade vai para o valor logo depois dela ("20 garrotes por 50.000"); se não houver, o anterior.
  for (const q of qtds) {
    const depois = itens.find((e) => e._start >= q.end && e.quantidade === null);
    const antes = [...itens].reverse().find((e) => e._end <= q.start);
    const alvo = depois ?? antes;
    if (alvo) alvo.quantidade = q.valor;
  }

  return itens
    .filter((e) => e.valor > 0)
    .map(({ _start, _end, ...e }) => {
      if (e.quantidade && (e.setor === 'aquisicao' || e.setor === 'venda')) {
        e.descricao = `${e.tipo === 'entrada' ? 'Venda' : 'Compra'} de ${e.quantidade} cab.`;
      }
      return e;
    });
}
