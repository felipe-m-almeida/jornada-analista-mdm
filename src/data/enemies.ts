// Inimigos: cada um é um problema real de dado mestre, com a prática que resolve (weak).
import type { BattleView } from '../battle';

type Has = (id: string) => boolean;
export interface EnemyDef {
  name: string; spr: string; pal: string; hp: number; weak: string;
  regen?: number; shield?: boolean; boss?: boolean; links?: number; needsDiagnosis?: boolean;
  intro: string[]; analyze: string[]; diagnosis?: string[];
  attacks: [string, number][];
  regenMsg?: string; superMsg?: string;
  hint?: (b: BattleView, has: Has) => string | null;
  quiz: { q: string; opts: string[]; a: number; lesson: string[] };
}

export const ENEMIES: Record<string, EnemyDef> = {
  // ---------- capítulo 1
  desc: {
    name:'Descrição Bagunçada', spr:'paper', pal:'paper', hp:24, weak:'padronizar',
    intro:['Uma DESCRIÇÃO BAGUNÇADA trava a linha de produção!',
           'Ela grita: "PARAF SEXT M10 ZINC"... "parafuso sext. m-10"... "PARAFUSO 10MM (USAR ESSE)"'],
    analyze:['O mesmo item, escrito de três jeitos diferentes.', 'Sem padrão de descrição, ninguém encontra nada e a busca por duplicados falha.', 'Fraqueza: PADRONIZAR.'],
    attacks:[['a busca por "parafuso" trouxe 47 itens!', 3], ['ninguém achou o item no estoque, e compraram de novo!', 4], ['o operador separou a peça errada!', 4]],
    quiz:{ q:'Qual descrição segue um padrão de cadastro?',
           opts:['paraf sext m10 zinc', 'PARAFUSO SEXTAVADO M10X30 AÇO ZINCADO', 'Parafuso do Zé (o bom)'], a:1,
           lesson:['Padrão de descrição: substantivo + atributos, sempre na mesma ordem, definidos num dicionário de dados.',
                   'Com a descrição padronizada, a busca funciona e fica fácil achar duplicados.'] },
  },
  campo: {
    name:'Campo Fantasma', spr:'ghost', pal:'ghost', hp:26, weak:'validar',
    intro:['Um CAMPO FANTASMA atravessa a parede!', 'O NCM do material está vazio... e o cadastro foi aprovado assim mesmo.'],
    analyze:['Campo obrigatório que ninguém preencheu.', 'Nada impediu o cadastro de seguir incompleto.', 'Fraqueza: VALIDAR na entrada.'],
    attacks:[['NF-e rejeitada pela SEFAZ: NCM ausente!', 5], ['o caminhão ficou parado na portaria!', 4], ['o fiscal pediu o cadastro de novo!', 3]],
    quiz:{ q:'Onde a regra "NCM obrigatório" deve agir?',
           opts:['Quando a nota fiscal for rejeitada', 'Na entrada do cadastro, antes de aprovar', 'Numa auditoria no fim do ano'], a:1,
           lesson:['Regra 1-10-100: prevenir o erro custa 1, corrigir depois custa 10, e o erro que chega ao cliente custa 100.',
                   'Regras de validação no cadastro barram o problema antes de ele virar prejuízo.'] },
  },
  gemeos: {
    name:'Gêmeos do Cadastro', spr:'twins', pal:'twins', hp:30, weak:'mesclar', regen:6,
    intro:['Os GÊMEOS DO CADASTRO aparecem!', 'O mesmo parafuso, cadastrado em três códigos diferentes.'],
    analyze:['Cada cópia guarda um pedaço do saldo de estoque.', 'Se você não juntar as cópias, elas continuam se multiplicando.', 'Fraqueza: MESCLAR (deduplicação).'],
    attacks:[['o estoque ficou dividido em 3 códigos!', 4], ['o comprador viu saldo zero e comprou mais!', 5], ['o inventário não bate!', 3]],
    regenMsg:'Alguém criou mais uma cópia! Os gêmeos recuperam {n} de vida.',
    superMsg:'Cópias mescladas no registro mestre! Elas não voltam mais.',
    hint:(b, has) => b.merged ? null : has('mesclar') ? 'Dica: use MESCLAR para juntar as cópias.'
            : 'Dica: as cópias se multiplicam mais rápido do que você corrige. Alguém no Almoxarifado deve saber lidar com isso.',
    quiz:{ q:'Antes de criar um material novo, o que fazer?',
           opts:['Criar logo e conferir depois', 'Buscar duplicados pelos atributos-chave', 'Deixar cada área ter o seu cadastro'], a:1,
           lesson:['Duplicidade espalha o estoque, gera compra desnecessária e, em fornecedor, até pagamento em dobro.',
                   'Busque antes de criar (descrição padronizada, part number, CNPJ) e mescle as cópias no registro mestre.'] },
  },
  planilha: {
    name:'Planilhão Paralelo', spr:'sheet', pal:'sheet', hp:50, weak:'workflow', shield:true, boss:true,
    intro:['PLANILHÃO PARALELO: "14 abas, 3 versões FINAL e nenhum dono!"', '"Aqui todo mundo cadastra por fora. O sistema que se vire!"'],
    analyze:['Uma planilha fora do sistema, que todo mundo edita e ninguém responde por ela.', 'Escudo SEM DONO: nenhuma correção se sustenta enquanto ele existir.', 'Primeiro GOVERNANÇA, depois WORKFLOW.'],
    attacks:[['mandou "cadastro_FINAL_v3_agora_vai.xlsx" por e-mail!', 5], ['colou 2.000 linhas sem validar!', 6], ['a macro quebrou e levou o PROCV junto!', 4]],
    hint:(b, has) => b.shield ? 'Dica: enquanto a planilha não tiver dono, nada se sustenta. Use GOVERNANÇA.'
            : !has('workflow') ? 'Dica: sem um fluxo de aprovação, a planilha volta a crescer. A Ana, de Compras, conhece o WORKFLOW.' : null,
    quiz:{ q:'Como acabar de vez com a planilha paralela?',
           opts:['Proibir planilhas e pronto', 'Definir o dono do dado e um fluxo único de solicitação e aprovação', 'Contratar mais gente para digitar'], a:1,
           lesson:['A governança diz QUEM decide sobre cada dado. O workflow diz COMO se pede, valida e aprova.',
                   'Juntos, eles criam a fonte única da verdade: o registro mestre (golden record) que todas as áreas usam.'] },
  },
  // ---------- capítulo 2
  unidade: {
    name:'Unidade Trocada', spr:'unit', pal:'unit', hp:36, weak:'mapear',
    intro:['A UNIDADE TROCADA bloqueia a doca!', '"O MDM mandou PC, o ERP entende outra coisa, a nota saiu em KG... e daí?"'],
    analyze:['O MDM envia "PC" (peça). O ERP espera o código ISO da unidade.', 'E ninguém cadastrou que 1 CX = 12 UN.', 'Fraqueza: MAPEAR (de-para e conversão).'],
    attacks:[['o ERP recebeu "PC" e não sabe o que é!', 5], ['a caixa com 12 unidades foi faturada como 1!', 7], ['o pedido saiu em KG em vez de UN!', 6]],
    hint:(_b, has) => has('mapear') ? null : 'Dica: a Dona Rosa, da Expedição, sabe fazer o de-para de unidades.',
    quiz:{ q:'O MDM manda "PC" e o ERP não reconhece. Como resolver de vez?',
           opts:['Corrigir à mão a cada pedido', 'Mapear a unidade pelo código ISO e cadastrar a conversão', 'Usar KG para tudo'], a:1,
           lesson:['Unidade de medida é dado mestre. Cada sistema pode ter um código próprio, mas o código ISO é o idioma comum entre eles.',
                   'O de-para liga os códigos, e a unidade alternativa guarda a conversão: 1 CX = 12 UN. Sem isso, erra a nota, o estoque e o frete.'] },
  },
  cnpj: {
    name:'CNPJ Fantasma', spr:'card', pal:'card', hp:38, weak:'consultar',
    intro:['Um CNPJ FANTASMA assombra o Fiscal!', 'O dígito verificador confere... mas a empresa não existe mais.'],
    analyze:['O CNPJ tem formato e dígito verificador válidos...', '...mas na Receita Federal a empresa está BAIXADA.', 'Fraqueza: CONSULTAR FONTE oficial.'],
    attacks:[['a nota foi emitida para um CNPJ baixado!', 6], ['o pagamento caiu num fornecedor inapto!', 7], ['o SPED acusou inconsistência!', 5]],
    hint:(_b, has) => has('consultar') ? null : 'Dica: a Marta, do Fiscal, sabe consultar a fonte oficial.',
    quiz:{ q:'O CNPJ passou no dígito verificador. Isso garante que o fornecedor existe?',
           opts:['Sim, o dígito prova tudo', 'Não: é preciso consultar a situação na Receita', 'Só se tiver inscrição estadual'], a:1,
           lesson:['O dígito verificador só prova que o número tem o formato certo. Se a empresa está ativa, baixada ou inapta, só a fonte oficial diz.',
                   'Consulte na criação do cadastro e de novo de tempos em tempos: quem está ativo hoje pode estar inapto amanhã.'] },
  },
  fila: {
    name:'Mensagem Travada', spr:'msg', pal:'msg', hp:36, weak:'reprocessar', needsDiagnosis:true,
    intro:['Uma MENSAGEM TRAVADA bloqueia a fila de integração!', 'Status: ERRO. Tentativas de reprocessamento: 47.'],
    diagnosis:['Você abriu o log de erro da mensagem.', 'Erro: "Grupo de mercadorias 999 não existe no ERP". A causa estava no cadastro.', 'Você corrigiu o grupo no MDM, na origem. Agora sim: REPROCESSAR vai funcionar.'],
    analyze:['Causa corrigida no MDM. Fraqueza: REPROCESSAR.'],
    attacks:[['a fila de integração cresceu para 300 mensagens!', 5], ['o pedido não chegou ao ERP!', 6], ['alguém reprocessou tudo de novo, sem olhar o erro!', 7]],
    hint:(b, has) => !b.diagnosed ? 'Dica: antes de reprocessar, use ANALISAR para ler o log de erro.'
            : !has('reprocessar') ? 'Dica: o Bruno, da TI, fica no Monitoramento e sabe reprocessar mensagens.' : null,
    quiz:{ q:'Uma mensagem de integração falhou. Qual é o primeiro passo?',
           opts:['Reprocessar até passar', 'Ler o log de erro e corrigir a causa', 'Apagar a mensagem da fila'], a:1,
           lesson:['Reprocessar sem corrigir a causa só repete o erro e enche a fila.',
                   'O log diz onde está o problema: se é no dado, corrige no MDM, na origem; se é configuração, chama a TI. Depois, reprocessa.'] },
  },
  truncado: {
    name:'Texto Truncado', spr:'cut', pal:'cut', hp:36, weak:'validar',
    intro:['Um TEXTO TRUNCADO escapa da integração!',
           'No MDM: "PARAFUSO SEXTAVADO M10X30 AÇO INOX ROSCA PARCIAL".',
           'No ERP chegou: "PARAFUSO SEXTAVADO M10X30 AÇO INOX ROSCA". Total ou parcial? Ninguém sabe.'],
    analyze:['O MDM aceita 60 caracteres na descrição. O ERP guarda só 40.', 'O resto é cortado em silêncio: o item chega diferente do que foi aprovado.', 'A descrição já está no padrão: PADRONIZAR não resolve. Fraqueza: VALIDAR contra o limite do destino.'],
    attacks:[['o ERP gravou "ROSCA" sem dizer se é total ou parcial!', 5], ['dois itens diferentes ficaram com o mesmo texto no ERP!', 7], ['o comprador pediu a peça errada pelo texto cortado!', 6]],
    hint:(_b, _has) => 'Dica: o problema não é o padrão, é o limite do campo no ERP. Uma regra de VALIDAR na entrada barra o texto longo.',
    quiz:{ q:'O MDM aceita 60 caracteres e o ERP só 40. Onde resolver?',
           opts:['Deixar o ERP cortar o que sobrar', 'Validar no MDM o limite do campo de destino, já no cadastro', 'Abreviar tudo para caber em 20 caracteres'], a:1,
           lesson:['O modelo de dados do MDM precisa respeitar os limites de cada sistema de destino: tamanho do campo, formato e valores permitidos.',
                   'Validar isso na entrada evita o corte silencioso, que faz o registro chegar ao ERP diferente do que foi aprovado.'] },
  },
  espaguete: {
    name:'Espaguete de Interfaces', spr:'spaghetti', pal:'spaghetti', hp:64, weak:'centralizar', links:6, boss:true,
    intro:['ESPAGUETE DE INTERFACES: "Cada sistema fala direto com todos os outros. Do jeito dele!"',
           '"Um endereço no CRM, outro no ERP, outro no e-commerce. Qual é o certo? Todos!"'],
    analyze:['ERP, CRM, WMS e e-commerce: cada um com a sua cópia do cadastro.', '4 sistemas ligados entre si = 6 interfaces. Com 10 sistemas, seriam 45.', 'Fraqueza: CENTRALIZAR num hub de MDM.'],
    attacks:[['o CRM e o ERP mostram endereços diferentes!', 6], ['o e-commerce vendeu um produto bloqueado!', 8], ['uma interface caiu e ninguém sabe qual!', 7]],
    regenMsg:'Uma cópia divergente chegou por outra interface! O espaguete recupera {n} de vida.',
    superMsg:'Agora tudo passa pelo hub de MDM: uma fonte, publicada para todos. As cópias divergentes param!',
    hint:(b, _has) => b.links > 0 ? 'Dica: enquanto houver interfaces ponto a ponto, as cópias voltam. CENTRALIZAR ataca a causa.' : null,
    quiz:{ q:'Qual arquitetura evita cadastros diferentes no ERP, no CRM e no e-commerce?',
           opts:['Cada sistema com seu cadastro e interface entre todos', 'Um hub de MDM com o registro mestre, publicando para todos', 'Exportar uma planilha toda sexta-feira'], a:1,
           lesson:['Ponto a ponto, as interfaces crescem rápido: n sistemas pedem n×(n-1)/2 ligações. Com um hub, são só n.',
                   'O MDM guarda o registro mestre e publica para cada sistema. Mudou na fonte, chega igual em todos.'] },
  },
};
