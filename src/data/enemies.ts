// Inimigos: cada um é um problema real de dado mestre, com a prática que resolve (weak).
import type { BattleView } from '../battle';

type Has = (id: string) => boolean;
export interface EnemyDef {
  name: string; spr: string; pal: string; hp: number; weak: string;
  regen?: number; shield?: boolean; boss?: boolean; links?: number; needsDiagnosis?: boolean;
  shieldLabel?: string;   // texto do status enquanto o escudo está de pé
  shieldSkill?: string;                          // habilidade que derruba o escudo (padrão: governanca)
  shieldMsgs?: { block: string; drop: string };
  backfireOn?: string[]; backfireMsg?: string;   // habilidades que pioram o problema
  revive?: boolean; reviveMsg?: string;          // volta uma vez se for vencido sem a habilidade certa
  ages?: number; ageMsg?: string;                // o ataque cresce a cada turno até a habilidade certa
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
  // ---------- fase 3: a qualidade que envelhece
  zumbi: {
    name:'Fornecedor Zumbi', spr:'zumbi', pal:'zumbi', hp:44, weak:'bloquear', revive:true,
    intro:['Um FORNECEDOR ZUMBI se arrasta até Compras!', 'Sem nenhuma compra há 5 anos... e continua aparecendo na busca e recebendo pedido.'],
    analyze:['O fornecedor encerrou as atividades, mas o cadastro segue ativo no sistema.', 'Corrigir um dado ou outro não adianta: enquanto estiver liberado, ele volta.', 'Fraqueza: BLOQUEAR para uso, com motivo e data.'],
    attacks:[['um pedido de compra foi para o fornecedor zumbi!', 6], ['o comprador escolheu o zumbi na busca, de novo!', 7], ['pagamento antecipado para quem não entrega mais!', 8]],
    reviveMsg:'O Fornecedor Zumbi levantou de novo! Sem bloqueio, alguém usou o cadastro outra vez.',
    hint:(b, has) => !b.revived ? null : has('bloquear') ? 'Dica: corrigir não basta. Use BLOQUEAR para tirar o zumbi de circulação.'
            : 'Dica: a Ana, de Compras, sabe como tirar de circulação quem não compra há anos.',
    quiz:{ q:'Fornecedor sem nenhuma compra há 5 anos. O que fazer com o cadastro?',
           opts:['Apagar o cadastro de vez', 'Bloquear para uso, registrando motivo e data', 'Deixar como está, vai que um dia compra'], a:1,
           lesson:['Dado envelhece: fornecedor fecha, muda de CNPJ, para de vender. Cadastro ativo sem uso vira risco de pedido e pagamento errados.',
                   'Bloqueie para uso com motivo e data, em vez de apagar: o histórico de compras e de notas continua consultável.'] },
  },
  cpf: {
    name:'CPF Exposto', spr:'cpf', pal:'cpf', hp:44, weak:'minimizar',
    backfireOn:['centralizar', 'mapear'],
    backfireMsg:'Você espalhou o cadastro para mais sistemas: agora o CPF vaza em mais lugares!',
    intro:['Um CPF EXPOSTO está à vista de todo mundo no Atendimento!', 'Cliente pessoa física: CPF, data de nascimento e telefone abertos para qualquer usuário.'],
    analyze:['O cadastro guarda dado pessoal que ninguém usa, e mostra para quem não precisa ver.', 'Replicar esse cadastro para mais sistemas só aumenta o vazamento.', 'Fraqueza: MINIMIZAR (LGPD).'],
    attacks:[['um estagiário exportou a base de clientes para uma planilha!', 7], ['o cliente pediu para saber quem vê os dados dele!', 6], ['um print do cadastro foi parar num grupo de mensagens!', 8]],
    hint:(_b, has) => has('minimizar') ? 'Dica: replicar dado pessoal piora o vazamento. Use MINIMIZAR.'
            : 'Dica: o Otávio, encarregado de dados pessoais, fica no Atendimento.',
    quiz:{ q:'O cadastro de cliente pessoa física guarda data de nascimento, mas nenhum processo usa. O que fazer?',
           opts:['Guardar mesmo assim, vai que precisa', 'Deixar de coletar e restringir quem vê o que sobrou', 'Replicar para todos os sistemas, por segurança'], a:1,
           lesson:['LGPD: dado pessoal só se coleta com finalidade, e só o necessário para ela (minimização).',
                   'O que fica guardado deve ser visto só por quem precisa: mascarar o CPF na tela e controlar acesso é parte do cadastro.'] },
  },
  indicador: {
    name:'Indicador Mentiroso', spr:'indicador', pal:'indicador', hp:46, weak:'validar', shield:true, shieldSkill:'perfilar', shieldLabel:'COMPLETUDE:\n100% (?)',
    shieldMsgs:{ block:'O painel diz 100% de completude: parece que não há nada para corrigir.',
                 drop:'Você PERFILOU os dados: 31% dos campos "completos" têm XXX, 0 ou N/A. O disfarce caiu!' },
    intro:['O INDICADOR MENTIROSO brilha na Sala de Indicadores!', '"Completude: 100%!" Só que metade dos campos está preenchida com XXX.'],
    analyze:['Completude conta campo preenchido, não campo certo.', 'Preencher com XXX passa na regra de obrigatório e engana o indicador.', 'Primeiro PERFILAR para ver a verdade; depois VALIDAR barra o valor falso.'],
    attacks:[['a diretoria comemorou 100% de qualidade!', 5], ['o telefone "00000000" ligou para lugar nenhum!', 6], ['o NCM "XXX" passou na regra de obrigatório!', 7]],
    hint:(b, has) => b.shield ? (has('perfilar') ? 'Dica: o número engana. Use PERFILAR para ver o dado de verdade.'
                                                 : 'Dica: a Paula, de Qualidade de Dados, sabe medir o dado de verdade.')
            : 'Dica: agora que o valor falso apareceu, uma regra de VALIDAR barra o XXX na entrada.',
    quiz:{ q:'O indicador de completude está em 100%, mas o telefone de metade dos clientes é "00000000". O que fazer?',
           opts:['Comemorar o 100%', 'Perfilar os valores e validar o domínio: barrar XXX, 0 e N/A', 'Tirar o campo telefone do indicador'], a:1,
           lesson:['Completude mede se o campo tem algo, não se o que tem é verdade. Perfilar o dado mostra os valores falsos (XXX, 0, N/A).',
                   'Regras de domínio e formato na entrada barram o valor falso: obrigatório sozinho só obriga a digitar qualquer coisa.'] },
  },
  endereco: {
    name:'Endereço Envelhecido', spr:'endereco', pal:'endereco', hp:44, weak:'consultar', ages:1,
    intro:['O ENDEREÇO ENVELHECIDO volta pela doca, carimbado: DEVOLVIDO.', 'O CEP mudou, a rua ganhou outro nome... e o cadastro não foi revisto em 4 anos.'],
    analyze:['O dado estava certo quando foi cadastrado. O mundo mudou, o cadastro não.', 'Quanto mais tempo sem revisão, mais caro fica cada erro.', 'Fraqueza: CONSULTAR FONTE (Correios e Receita).'],
    attacks:[['a entrega voltou com o carimbo DEVOLVIDO!', 5], ['o frete foi cobrado duas vezes!', 6], ['o boleto foi para o endereço antigo!', 6]],
    ageMsg:'Mais um mês sem revisão: o cadastro envelheceu, e o próximo erro dói mais.',
    superMsg:'Endereço conferido nos Correios e na Receita: o cadastro volta a ficar em dia e para de envelhecer.',
    hint:(_b, _has) => 'Dica: o endereço não estava errado, ficou velho. Consulte a fonte oficial antes que piore.',
    quiz:{ q:'O endereço foi cadastrado certo há 4 anos e agora a entrega volta. O que faltou?',
           opts:['Cadastrar melhor da primeira vez', 'Revisar o dado de tempos em tempos na fonte oficial', 'Trocar de transportadora'], a:1,
           lesson:['Dado mestre envelhece: endereço, situação cadastral, contato. Certo no dia do cadastro não quer dizer certo para sempre.',
                   'Defina de quanto em quanto tempo cada dado é revisto e consulte a fonte oficial na revisão, não só na criação.'] },
  },
  mutirao: {
    name:'Mutirão de Limpeza', spr:'mutirao', pal:'mutirao', hp:80, weak:'monitorar', regen:8, boss:true,
    intro:['MUTIRÃO DE LIMPEZA: "Todo dezembro eu limpo a base inteira! Em março está suja de novo, mas e daí?"',
           '"Para que medir todo mês, se dá para fazer um projetão por ano?"'],
    analyze:['Limpeza uma vez por ano: a qualidade sobe em dezembro e desce o ano inteiro.', 'Sem indicador contínuo, ninguém vê a sujeira voltando até virar prejuízo.', 'Fraqueza: MONITORAR, com meta, alerta e dono.'],
    attacks:[['março chegou: 2.000 cadastros novos sem conferência!', 7], ['o projeto de limpeza estourou o prazo de novo!', 8], ['a planilha do mutirão sobrescreveu dado bom!', 9]],
    regenMsg:'Ninguém está olhando: a sujeira volta. O mutirão recupera {n} de vida.',
    superMsg:'Indicador com meta, alerta e dono: a sujeira não volta sem alguém ver.',
    hint:(b, _has) => b.merged ? null : 'Dica: limpar sem medir não se sustenta. Use MONITORAR para a qualidade parar de cair.',
    quiz:{ q:'Qual jeito mantém a qualidade do cadastro ao longo do ano?',
           opts:['Um grande mutirão de limpeza por ano', 'Indicadores contínuos, com meta, alerta e dono para cada um', 'Esperar o usuário reclamar'], a:1,
           lesson:['Qualidade de dado é processo, não projeto: limpar uma vez por ano sobe o número em dezembro e deixa cair o resto do ano.',
                   'Indicador contínuo, com meta e alerta, mostra a sujeira chegando. E cada indicador precisa de um dono que aja quando ele cai.'] },
  },
};
