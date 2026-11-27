export interface Skill { name: string; desc: string }
export const SKILLS: Record<string, Skill> = {
  padronizar:  { name:'Padronizar',  desc:'Aplica o padrão de descrição do dicionário de dados.' },
  validar:     { name:'Validar',     desc:'Regras na entrada: campo obrigatório, formato, domínio.' },
  mesclar:     { name:'Mesclar',     desc:'Junta os duplicados no registro mestre.' },
  workflow:    { name:'Workflow',    desc:'Fluxo único e rastreável: quem pede, valida e aprova.' },
  governanca:  { name:'Governança',  desc:'Define o dono de cada dado e as regras escritas.' },
  mapear:      { name:'Mapear',      desc:'De-para entre sistemas: código ISO e conversão de unidade.' },
  consultar:   { name:'Consultar Fonte', desc:'Confere o dado na fonte oficial (Receita, SEFAZ).' },
  reprocessar: { name:'Reprocessar', desc:'Reenvia a mensagem ao ERP. Só funciona com a causa corrigida.' },
  centralizar: { name:'Centralizar', desc:'Hub de MDM: uma fonte, publicada para todos os sistemas.' },
  bloquear:    { name:'Bloquear',    desc:'Tira de uso o cadastro parado, com motivo e data. Sem apagar o histórico.' },
  minimizar:   { name:'Minimizar',   desc:'LGPD: guarda só o dado pessoal necessário e mostra só a quem precisa.' },
  perfilar:    { name:'Perfilar',    desc:'Mede o dado de verdade: formato, domínio e valores falsos.' },
  monitorar:   { name:'Monitorar',   desc:'Indicador contínuo com meta, alerta e dono.' },
};
