# Jornada do Analista de MDM — documento de design

RPG retrô de navegador para ensinar por que a gestão de dados mestres (MDM) importa numa empresa.
Feito em Phaser 3 + TypeScript (Vite), com a fonte *Press Start 2P*. As regras (batalha, estado,
dados) ficam fora do Phaser e têm testes; as cenas cuidam do desenho e das animações.

## Pilares

1. **Cada inimigo é um problema real de dado mestre**, com consequência real (NF-e rejeitada,
   compra em duplicidade, estoque dividido).
2. **Cada habilidade é uma prática de MDM.** Vencer exige usar a prática certa: a habilidade
   errada "ajuda um pouco, mas não resolve a causa".
3. **Toda vitória termina com uma pergunta e uma lição**, que ficam guardadas no caderno (tecla C).
4. Curto: um capítulo se joga em 10 a 15 minutos.

## Loop

Explorar a fábrica → conversar (NPCs ensinam habilidades) → batalha por turnos → pergunta →
lição + "Qualidade dos dados" sobe 15 pontos → próximo problema.

## Análise · Fase 1 — A Fábrica Despadronizada (jogável)

| Inimigo | Problema real | Habilidade que resolve | Lição |
|---|---|---|---|
| Descrição Bagunçada | mesmo item escrito de 3 jeitos | Padronizar | substantivo + atributos, dicionário de dados |
| Campo Fantasma | NCM vazio aprovado | Validar | regra 1-10-100: prevenir na entrada |
| Gêmeos do Cadastro | mesmo material em 3 códigos (se regenera) | Mesclar | buscar antes de criar, registro mestre |
| Planilhão Paralelo (chefe) | cadastro por fora, sem dono | Governança (tira o escudo) + Workflow | dono do dado + fluxo único = golden record |

| NPC | Onde | Papel |
|---|---|---|
| Helena (Gerente) | Chão de Fábrica, ao lado da porta | narra a missão, libera Governança e a porta depois de 3 vitórias |
| Seu Jorge (Almoxarife) | Almoxarifado | ensina Mesclar |
| Ana (Compras) | Compras | ensina Workflow |
| Carlos (Operador) | Chão de Fábrica | apresenta o problema de unidade de medida (gancho do cap. 2) |

## Análise · Fase 2 — A Ponte com o ERP (jogável)

Três semanas depois. O cadastro está bom, mas precisa chegar certo nos outros sistemas.
O mapa tem outra planta: Sala dos Servidores (chefe, canto superior esquerdo), Monitoramento e
Fiscal em cima, Central de Integração no meio com uma Copa (café), e a Expedição embaixo, com
pallets e esteira da doca. O jogador começa na Expedição.

| Inimigo | Problema real | Habilidade que resolve | Lição |
|---|---|---|---|
| Unidade Trocada | MDM manda "PC", ERP não reconhece; 1 CX faturada como 1 UN | Mapear | código ISO como idioma comum, de-para e unidade alternativa |
| CNPJ Fantasma | dígito verificador válido, empresa baixada na Receita | Consultar Fonte | formato ≠ existência; consultar na criação e periodicamente |
| Mensagem Travada | mensagem com erro na fila, 47 reprocessamentos | Analisar (lê o log) + Reprocessar | reprocessar sem corrigir repete o erro; corrigir na origem |
| Texto Truncado | MDM aceita 60 caracteres, ERP guarda 40; "ROSCA PARCIAL" vira "ROSCA" | Validar (habilidade antiga; Padronizar parece certa, mas não resolve) | o modelo do MDM respeita os limites do destino |
| Espaguete de Interfaces (chefe) | 4 sistemas, 6 interfaces diretas, cópias divergentes | Centralizar | ponto a ponto = n×(n-1)/2 ligações; hub de MDM = n |

Mecânicas novas:

- **Mensagem Travada:** Reprocessar antes de ANALISAR dá errado e devolve 6 de vida ao inimigo.
  O ANALISAR abre o log, mostra a causa e a corrige no MDM; aí Reprocessar passa a ser super eficaz.
- **Espaguete:** começa com 6 interfaces diretas e recupera 6 de vida por turno, com +1 de ataque.
  Centralizar zera as interfaces e acaba com a recuperação.

| NPC | Onde | Papel |
|---|---|---|
| Dona Rosa | Expedição | ensina Mapear |
| Marta | Fiscal | ensina Consultar Fonte |
| Bruno (TI) | Monitoramento | ensina Reprocessar, com a regra "primeiro o log" |
| Helena | Central, ao lado da porta dos servidores | libera Centralizar e a Sala dos Servidores depois de 4 vitórias |

### Dificuldade da fase 2

- 5 inimigos em vez de 4, com mais vida (36–38; chefe 64) e ataques mais fortes (5–8).
- Subir de nível recupera só 10 de energia (no capítulo 1 enche tudo): o desgaste entre lutas conta.
- Medido em 60 partidas simuladas, sem voltar à copa: jogando sem erro, nunca perde e gasta cerca
  de 2 cafés; com 1 habilidade errada por luta, perde uma vez em ~1 de cada 4 partidas; com 2, quase sempre.

## MDM Academy · Fase 1 — O caso de negócio (fatia jogável)

Primeira fase do formato proposto com a MDM Academy: o jogador **não corrige cadastro**, desenha a
governança. Entra pelo módulo "Governança de cadastro", na tela inicial, na mesma fábrica do capítulo 1, com a sala trancada
virando a Sala da Diretoria e uma sala nova, Fiscal (embaixo à direita), com o Campo Fantasma e a Marta: cada sala tem no máximo um sintoma. Regras em `src/governanca.ts` (sem Phaser, com testes); conteúdo em
`src/data/fase1.ts` (falas, evidências, objeções, domínios, debriefing) e `src/data/fase1Mapa.ts`.

Ciclo: **investigar → ouvir as áreas → reunião → decisão → debriefing.**

| Etapa | O que acontece | Regra |
|---|---|---|
| Investigar (4 sintomas, "?" no mapa) | o sintoma aparece, o jogador escolhe a causa raiz | acertou: evidência **forte** (com número); errou: **fraca** |
| Ouvir as áreas | Jorge, Ana, Marta, Carlos e Helena dão a dica do que a diretoria quer ouvir | +5 de confiança da área; a dica aparece na reunião |
| Reunião (Rita, CFO, e Helena) | 4 objeções, cada uma pede um tipo: financeiro, operacional ou risco | tipo certo: +25 forte / +15 fraca; tipo errado: +5/0 e −5 de capital; promessa: +10 e fica registrada; cada evidência usa uma vez |
| Resultado | ≥75 programa aprovado (orçamento 100%, capital +20); 50–74 piloto (60%); <50 piloto mínimo (30%, capital −10) | |
| Decisão | primeiro domínio: Cliente, Material ou Fornecedor | cada um ganha algo e custa algo; nenhuma opção domina as outras (teste) |
| Debriefing | o que fez, recursos, consequências para as próximas fases, conceito | |

Recursos: orçamento, capital político (começa em 50) e confiança por área (Compras, Operação,
Fiscal, Comercial, começam em 50). A Helena abre a diretoria com 3 evidências.

## MDM Academy · Fase 2 — Montando o time de governança (jogável)

O programa foi aprovado, mas ninguém sabe quem decide: Compras e Fiscal disputam o cadastro de
fornecedor. Mesma fábrica; o almoxarifado virou o **Financeiro** (Sérgio). Conteúdo em
`src/data/fase2.ts` e `src/data/fase2Mapa.ts`; regras em `src/governanca.ts` (`Mediation`, `mapField`, `startFase2`).

| Etapa | O que acontece | Regra |
|---|---|---|
| Mapear (4 pastas, uma por sala) | dados gerais, fiscais, bancários e condições comerciais: quem responde por cada grupo? | acertou: dono identificado; errou: dono incerto |
| Ouvir as áreas | Ana, Marta, Sérgio, Dona Rosa e Helena | +5 de confiança; a dica aparece na mediação |
| Mediação (Ana, Marta e Rita) | 3 falas, uma proposta por fala, em ordem sorteada | separar a posse do registro da posse do grupo de campos: +30, ou metade se o grupo não foi mapeado certo; dar tudo a uma área: +5; empurrar: negativo |
| Resultado | ≥70 acordo firmado (capital +10); 40–69 parcial; <40 impasse (capital −10, confiança −5) | |
| Decisão 1: posse | Compras dona, Fiscal dono ou posse por grupo (custa 20 de orçamento: travada sem verba) | |
| Decisão 2: sponsor | Rita (capital) ou Helena (operação) | |
| Debriefing | inclui a **matriz RACI do fornecedor** montada do modelo e do que o jogador mapeou | |

As escolhas da fase 1 voltam: a promessa de resultado rápido é cobrada pela Rita (capital −10);
quem começou por Fornecedor chega com a Marta aberta (+10 de acordo); orçamento abaixo de 20 trava
a posse por grupo. Quem entra direto na fase 2 começa com um piloto aprovado (60% do orçamento).
O debriefing da fase 1 leva direto para a fase 2.

As cenas Investigation, Meeting, Decision e Debrief são genéricas: cada fase registra o seu
conteúdo em `investigacoes.ts`, `reunioes.ts`, `decisoes.ts` e `debriefs.ts`.

## Avatares

Depois de escolher o capítulo, o jogador escolhe um avatar. Os três são caricaturas para quem
joga se reconhecer pela área:

| Avatar | Traços | Nome na batalha |
|---|---|---|
| Analista de Cadastro | coque, óculos enormes, crachá e prancheta | CADASTRO |
| Pessoal da TI | cabelo espetado, fone, moletom e caneca de café | TI |
| Diretor | careca, bigode, terno, gravata vermelha e maleta | DIRETOR |

O avatar é só visual: não muda habilidades nem números. A escolha fica salva no navegador
e aparece marcada na próxima partida.

A tela inicial tem dois módulos: **Análise de cadastro** (os capítulos do RPG, corrigindo dados na prática) e **Governança de cadastro** (as fases da MDM Academy). Cada botão abre a lista das fases daquele módulo; X volta. Os dois módulos chamam as etapas de **fase** (a numeração recomeça em cada módulo). Quem começa direto pelo capítulo 2 entra no nível 5, com as
habilidades do capítulo 1. Quem vem do capítulo 1 mantém nível, habilidades e caderno.

## Números

Analista começa com 30 de energia e sobe 1 nível por vitória (+5 de energia máxima).
A habilidade certa tira 10–13 de vida, e qualquer outra tira 3–5, as duas com bônus de metade do
nível. O bônus é só metade para que, no fim do capítulo 2, o ataque comum não vença a recuperação
do chefe. O café cura 12 (3 por recarga, máquina no mapa). A derrota volta ao início do capítulo
com tudo cheio, sem perder progresso. Cada capítulo começa com 40% de qualidade e ganha 15 pontos
por vitória (até 100%).

As alternativas de cada pergunta são embaralhadas a cada vez: a resposta certa não fica sempre
na mesma letra.

## Visual

- **Personagens 16×24**, montados por partes em `src/characters.ts`: contorno colorido (a cor vizinha escurecida, em vez de preto), braços separados do tronco, pescoço, cabelo com sombra automática na borda e brilho no ombro; corpo base com luz e sombra,
  cabelo (curto, longo, espetado, careca, coque, capacete) e acessórios (óculos, fone, bigode,
  gravata, crachá, prancheta, caneca, maleta, colete). Frente, costas e lado, com passo e piscada.
- **Mapa em visão 3/4:** parede com topo e frente de tijolo, rodapé, e na frente da parede janelas,
  quadros de aviso, relógios, extintores e cartazes. O piso tem marcas e recebe a sombra das paredes
  e dos móveis. Salas fechadas (Planilha, Servidores) ficam mais escuras.
- **Luz:** brilho aditivo nas telas, painéis, servidores, máquinas, café e janelas, piscando de leve;
  poeira no ar e vinheta nas bordas.
- **Inimigos** ganham luz e sombra automáticas a partir do desenho original.
- **Batalha:** o fundo é o próprio lugar da luta, ampliado e escurecido, com plataformas de luz.
- **Interface:** caixas com canto arredondado, sombra e degradê; barras com brilho e sombra.

## Animações e efeitos

- **Título:** letras caem com quique, fumaça nas chaminés, janelas que acendem, os três avatares
  desfilando na calçada.
- **Mapa:** personagens com passo animado, poeira ao andar, vapor na máquina de café, inimigos
  flutuando, NPCs que piscam, olham em volta e se viram para quem chega para conversar, faixa da sala deslizando, tremor e faíscas ao abrir a porta.
- **Diálogo:** caixa desliza para cima, retrato de quem fala, som de digitação.
- **Entrada na batalha:** flash e faixas pretas fechando a tela; inimigo e avatar entram deslizando.
- **Batalha:** inimigo avança contra o analista ao atacar, pisca branco e recua ao levar dano, número de dano flutuando, partículas no
  golpe certo, tela treme e pisca vermelho quando o analista apanha, escudo do Planilhão que se
  estilhaça, fios do Espaguete que viram estrela do hub de MDM ao centralizar, inimigo que se
  desfaz em pixels ao ser vencido, brilho de subida de nível.
- **Quiz:** alternativas entram deslizando, confete no acerto, tremor e a certa em verde no erro.
- **Fim de capítulo:** fogos de artifício e linhas aparecendo uma a uma.

## Ideias para os próximos capítulos

- **Cap. 3 — Governança contínua:** indicadores de qualidade, auditoria, dado que envelhece
  (fornecedor inativo há 5 anos), LGPD em cadastro de pessoa física.
- Salvar progresso no navegador, placar de acertos, mais de um mapa, sprites de costas/lado
  completos, trilha sonora.

## Decisões em aberto

- Público: treinamento interno, material para cliente/evento, ou os dois?
- Usar a marca e o mascote da empresa, ou manter fábrica e personagens fictícios?
- Onde publicar: arquivo local, link privado compartilhável, site.
