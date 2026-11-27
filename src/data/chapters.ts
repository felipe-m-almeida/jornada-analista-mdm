// Capítulos: mapa, salas, NPCs e textos. Os NPCs falam pelo módulo api (o World liga a implementação).
import { C } from '../palette';
import { SKILLS } from './skills';
import { G, has, learn, need } from '../state';
import { say, teach, openDoor } from '../api';
import type { Chapter } from './types';

export const CH1: Chapter = {
  title:'A Fábrica Despadronizada',
  map:[
    '####################',
    '#S.S.S.#D..D.#.....#',
    '#S.S.S.#.....#.....#',
    '#......#D..D.#.....#',
    '#......#.....#.....#',
    '###.#####.#####X####',
    '#..................#',
    '#..==========......#',
    '#..................#',
    '#MM....MM....MM....#',
    '#..................#',
    '#..==========...C..#',
    '#..................#',
    '#..................#',
    '####################',
  ],
  start:{ x:9, y:13 },
  door:{ x:15, y:5 },
  zones:[
    { name:'Almoxarifado',     x0:1,  y0:1, x1:6,  y1:4,  floor:['#8aa3b6', C.l] },
    { name:'Compras',          x0:8,  y0:1, x1:12, y1:4,  floor:['#8aa3b6', C.l] },
    { name:'Sala da Planilha', x0:14, y0:1, x1:18, y1:4,  floor:[C.t, '#2b6a6f'], dark:true },
    { name:'Chão de Fábrica',  x0:1,  y0:6, x1:18, y1:13, floor:[C.gr], line:'#4d6079' },
  ],
  base:{ floor:[C.gr], line:'#4d6079' },
  belts:[{ row:7, from:3, to:12 }, { row:11, from:3, to:12 }],
  levelHeal:0,   // 0 = energia cheia ao subir de nível
  intro:[
    'Indústria Aurora. Segunda-feira, 7h da manhã.',
    { who:'Helena (Gerente)', text:'Bem-vindo! Você é o nosso novo Analista de MDM: Master Data Management, a gestão dos dados mestres.' },
    { who:'Helena (Gerente)', text:'Material, fornecedor, cliente... são os dados que todo o resto usa: compra, estoque, produção, nota fiscal.' },
    { who:'Helena (Gerente)', text:'E hoje eles estão um caos. Descrições bagunçadas, campos vazios, cadastros duplicados. Cada erro vira prejuízo lá na frente.' },
    { who:'Helena (Gerente)', text:'Corrija os três problemas da fábrica e me encontre perto da sala trancada. Boa sorte!' },
    'Setas/WASD: andar. ENTER/Espaço: falar e confirmar. X/Esc: voltar. C: caderno de lições.',
  ],
  radio:'Helena falando: ótimo trabalho! Me encontre perto da porta trancada, no Chão de Fábrica.',
  flavor:{
    S:'Prateleira lotada. Três caixas com o mesmo parafuso, cada uma com uma etiqueta diferente.',
    D:'Na tela: "cadastro_fornecedores_NOVO (2).xlsx". Melhor não mexer.',
    M:'A máquina está parada esperando o código certo do material.',
    X:'Porta trancada. Uma placa diz: "Sala da Planilha. Entrada só com autorização da gerência."',
  },
  end:['A fábrica agora tem uma', 'fonte única da verdade.'],
  ents:[
    { x:2, y:4, pal:'jorge', mark:() => !has('mesclar'), talk() {
        const who = 'Seu Jorge (Almoxarife)';
        if (has('mesclar')) return say([{ who, text:'Regra de ouro: primeiro procura se já existe, depois cria. Sempre.' }]);
        say([{ who, text:'Rapaz, tenho o mesmo parafuso em três códigos. Um tem saldo, os outros dois estão zerados...' },
             { who, text:'...aí o comprador olha um código zerado e compra mais! O almoxarifado está entupido de parafuso.' },
             { who, text:'Vou te ensinar a MESCLAR: escolhe o registro mestre e junta as cópias nele, com o saldo e o histórico.' }],
            () => { learn('mesclar'); teach('mesclar'); });
    } },
    { x:10, y:4, pal:'ana', mark:() => !has('workflow'), talk() {
        const who = 'Ana (Compras)';
        if (has('workflow')) return say([{ who, text:'Sem fluxo, pedido de cadastro vira e-mail perdido e aprovação de corredor.' }]);
        say([{ who, text:'Aqui cada um pede cadastro de um jeito: e-mail, mensagem, bilhete na mesa... e ninguém sabe quem aprovou.' },
             { who, text:'O que resolve é um WORKFLOW: um caminho único, com quem pede, quem valida e quem aprova, tudo registrado.' }],
            () => { learn('workflow'); teach('workflow'); });
    } },
    { x:16, y:8, pal:'carlos', talk() {
        const who = 'Carlos (Operador)';
        say([{ who, text:'A ordem de produção pediu 500 KG de arruela. Era para ser 500 UNIDADES!' },
             { who, text:'Unidade de medida errada no cadastro vira prejuízo aqui no chão de fábrica.' },
             { who, text:'E tem uma descrição bagunçada travando a esteira aí embaixo. Cuidado.' }]);
    } },
    { x:16, y:6, pal:'helena', mark:() => G.wins >= need() && !G.flags.door, talk() {
        const who = 'Helena (Gerente)';
        if (G.flags.door) return say([{ who, text:'A planilha está te esperando. Lembre: primeiro o dono, depois o fluxo.' }]);
        if (G.wins < need()) {
          const pages = [{ who, text:`Os relatórios ainda não batem. Corrija os problemas da fábrica primeiro. Progresso: ${G.wins}/${need()}.` }];
          if (!has('workflow')) pages.push({ who, text:'E passe em Compras: a Ana conhece um tal de WORKFLOW que vai te ajudar mais tarde.' });
          return say(pages);
        }
        say([{ who, text:'Você mostrou resultado: a qualidade dos dados subiu. Agora vamos à raiz do problema.' },
             { who, text:'Atrás desta porta mora a PLANILHA PARALELA, onde todo mundo cadastra por fora do sistema.' },
             { who, text:'Leve isto: GOVERNANÇA. Cada dado precisa de um dono, e as regras precisam estar escritas.' }],
            () => { learn('governanca'); openDoor(); say([`Nova habilidade: GOVERNANÇA! ${SKILLS.governanca.desc}`, 'A porta da Sala da Planilha foi destrancada!']); });
    } },
    { x:9,  y:10, enemy:'desc' },
    { x:10, y:2,  enemy:'campo' },
    { x:4,  y:2,  enemy:'gemeos' },
    { x:16, y:2,  enemy:'planilha' },
  ],
};

export const CH2: Chapter = {
  title:'A Ponte com o ERP',
  map:[
    '####################',
    '#R.R.R#....#D.D.D..#',
    '#.....#....#.......#',
    '#R.R.R#....#D.D.D..#',
    '##X####.QQ.####.####',
    '#..................#',
    '#.RR..........RR...#',
    '#.RR...####...RR...#',
    '#......#..#........#',
    '#.......C.#........#',
    '####.#######.#######',
    '#K.K.K.K.....======#',
    '#..................#',
    '#K.K.K.K...........#',
    '####################',
  ],
  start:{ x:12, y:13 },
  door:{ x:2, y:4 },
  zones:[
    { name:'Sala dos Servidores',   x0:1,  y0:1,  x1:5,  y1:3,  floor:[C.t, '#2b6a6f'], dark:true },
    { name:'Monitoramento',         x0:7,  y0:1,  x1:10, y1:3,  floor:['#29366f', '#253063'] },
    { name:'Fiscal',                x0:12, y0:1,  x1:18, y1:3,  floor:['#b3a48c', '#a8987f'] },
    { name:'Copa',                  x0:8,  y0:8,  x1:9,  y1:9,  floor:['#c0805a', '#b07250'] },
    { name:'Central de Integração', x0:1,  y0:5,  x1:18, y1:9,  floor:['#2f3b5c'], line:'#263049' },
    { name:'Expedição',             x0:1,  y0:11, x1:18, y1:13, floor:['#7d7a6a'], line:'#6b6858' },
  ],
  base:{ floor:['#2f3b5c'], line:'#263049' },
  belts:[{ row:11, from:13, to:18 }],
  levelHeal:10,  // medido: sem erro, nunca perde e gasta ~2 cafés; 1 erro por luta perde em ~1 de 4 partidas
  intro:[
    'Três semanas depois. A fábrica tem cadastro padronizado e um dono para cada dado.',
    { who:'Helena (Gerente)', text:'Parabéns pelo primeiro desafio! Mas cadastro bom não basta: ele precisa chegar certo no ERP, no fiscal e na expedição.' },
    { who:'Helena (Gerente)', text:'O MDM envia o cadastro, o ERP recebe... e alguma coisa no meio do caminho está dando errado.' },
    { who:'Helena (Gerente)', text:'São quatro problemas espalhados pela Central de Integração. Resolva todos e me encontre na porta da Sala dos Servidores.' },
    { who:'Helena (Gerente)', text:'E atenção: aqui o ritmo é outro. Subir de nível recupera só um pouco de energia, então use bem os cafés e volte à copa quando precisar.' },
  ],
  radio:'Helena falando: a integração voltou a fluir! Me encontre perto da Sala dos Servidores.',
  flavor:{
    K:'Pallet pronto para embarque. A etiqueta diz 12 UN, o sistema diz 1 KG.',
    D:'Na tela: "Consulta de CNPJ... aguardando resposta da Receita".',
    R:'Servidores zumbindo. Uma luz vermelha pisca no rack da integração.',
    Q:'Painel da fila: 312 mensagens com ERRO, nenhuma processada na última hora.',
    '=':'Esteira da doca: caixas esperando a nota fiscal para sair.',
    X:'Porta trancada. Uma placa diz: "Sala dos Servidores. Entrada só com autorização da gerência."',
  },
  end:['O cadastro sai do MDM', 'e chega certo em todo sistema.'],
  ents:[
    { x:2, y:12, pal:'rosa', mark:() => !has('mapear'), talk() {
        const who = 'Dona Rosa (Expedição)';
        if (has('mapear')) return say([{ who, text:'Unidade é dado mestre também. Errou ali, erra a nota, o estoque e o frete.' }]);
        say([{ who, text:'Mandei 10 caixas e o ERP faturou 10 unidades! Cada caixa tem 12.' },
             { who, text:'E o MDM manda "PC", mas o ERP só entende o código ISO da unidade. Sem de-para, nada bate.' },
             { who, text:'Aprende a MAPEAR: liga o código de um sistema ao do outro e cadastra a conversão, tipo 1 CX = 12 UN.' }],
            () => { learn('mapear'); teach('mapear'); });
    } },
    { x:13, y:2, pal:'marta', mark:() => !has('consultar'), talk() {
        const who = 'Marta (Fiscal)';
        if (has('consultar')) return say([{ who, text:'E consulta de novo de tempos em tempos: empresa ativa hoje pode estar inapta amanhã.' }]);
        say([{ who, text:'O CNPJ passou na validação do dígito e mesmo assim a nota voltou. A empresa estava BAIXADA na Receita!' },
             { who, text:'Validar o formato não basta. Tem que CONSULTAR A FONTE oficial: situação cadastral, inscrição estadual, endereço.' }],
            () => { learn('consultar'); teach('consultar'); });
    } },
    { x:9, y:2, pal:'bruno', mark:() => !has('reprocessar'), talk() {
        const who = 'Bruno (TI)';
        if (has('reprocessar')) return say([{ who, text:'Erro de dado se corrige no MDM, na origem. Erro de configuração é com a TI. O log diz qual é qual.' }]);
        say([{ who, text:'A fila de integração tem 312 mensagens com erro. Metade do pessoal só aperta "reprocessar" e torce.' },
             { who, text:'Vou te ensinar a REPROCESSAR. Mas regra da casa: primeiro lê o log e corrige a causa. Reprocessar sem corrigir só repete o erro.' }],
            () => { learn('reprocessar'); teach('reprocessar'); });
    } },
    { x:3, y:5, pal:'helena', mark:() => G.wins >= need() && !G.flags.door, talk() {
        const who = 'Helena (Gerente)';
        if (G.flags.door) return say([{ who, text:'O espaguete está te esperando. Uma fonte, publicada para todos.' }]);
        if (G.wins < need()) return say([{ who, text:`A integração ainda está engasgando. Progresso: ${G.wins}/${need()}.` }]);
        say([{ who, text:'A integração voltou a fluir. Agora o problema de fundo.' },
             { who, text:'Na Sala dos Servidores mora o ESPAGUETE DE INTERFACES: cada sistema conversa direto com todos os outros, cada um com a sua cópia do cadastro.' },
             { who, text:'Leve isto: CENTRALIZAR. O MDM vira o hub: uma fonte, publicada para todos.' }],
            () => { learn('centralizar'); openDoor(); say([`Nova habilidade: CENTRALIZAR! ${SKILLS.centralizar.desc}`, 'A porta da Sala dos Servidores foi destrancada!']); });
    } },
    { x:10, y:12, enemy:'unidade' },
    { x:17, y:2,  enemy:'cnpj' },
    { x:9,  y:6,  enemy:'fila' },
    { x:16, y:8,  enemy:'truncado' },
    { x:4,  y:2,  enemy:'espaguete' },
  ],
};
export const CHAPTERS: Chapter[] = [CH1, CH2];
