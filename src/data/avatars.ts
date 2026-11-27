export interface Avatar { char: string; spr: string; pal: string; tag: string; name: string; desc: string[] }
export const AVATARS: Avatar[] = [
  { char:'avCadastro', spr:'cadastro', pal:'avCadastro', tag:'CADASTRO', name:'Analista de Cadastro',
    desc:['Óculos, crachá e prancheta.', 'Confere cada campo duas vezes.'] },
  { char:'avTi', spr:'ti', pal:'avTi', tag:'TI', name:'Pessoal da TI',
    desc:['Fone, moletom e café.', 'Já tentou desligar e ligar?'] },
  { char:'avDiretor', spr:'diretor', pal:'avDiretor', tag:'DIRETOR', name:'Diretor',
    desc:['Terno, bigode e maleta.', 'Quer o relatório para ontem.'] },
];
