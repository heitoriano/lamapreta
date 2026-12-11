export const PESSOAS = ['Kátia', 'Phablo', 'Heitor'];
export const RATEIO = 'Rateio';
export const VISAO_GERAL = 'Todos';

export const SETORES = [
  { id: 'aquisicao', nome: 'Aquisição de Animais', cor: '#14532d' },
  { id: 'logistica', nome: 'Logística e Comercialização', cor: '#0e7490' },
  { id: 'nutricao', nome: 'Nutrição e Suplementação', cor: '#b45309' },
  { id: 'sanidade', nome: 'Sanidade', cor: '#7c3aed' },
  { id: 'servicos', nome: 'Serviços Gerais e Manutenção', cor: '#57534e' },
  { id: 'venda', nome: 'Venda de Animais', cor: '#16a34a' },
];

export const SETOR_POR_ID = Object.fromEntries(SETORES.map((s) => [s.id, s]));

export const COR_PROPRIETARIO = {
  Kátia: '#be185d',
  Phablo: '#1d4ed8',
  Heitor: '#14532d',
  Rateio: '#b45309',
};

export const STORAGE_KEY = 'gado-gestao-v2';
export const STORAGE_KEY_V1 = 'gado-financeiro-v1';
export const AJUSTES_KEY = 'gado-gestao-ajustes-v2';
