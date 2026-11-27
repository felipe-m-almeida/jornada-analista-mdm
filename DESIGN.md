# Jornada do Analista de MDM — documento de design

RPG retrô de navegador para ensinar por que a gestão de dados mestres (MDM) importa numa empresa.
Arquivo único (`index.html`), sem build e sem dependências além da fonte *Press Start 2P*.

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

## Capítulo 1 — A Fábrica Despadronizada (jogável)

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

## Capítulo 2 — A Ponte com o ERP (jogável)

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

### Dificuldade do capítulo 2

- 5 inimigos em vez de 4, com mais vida (36–38; chefe 64) e ataques mais fortes (5–8).
- Subir de nível recupera só 10 de energia (no capítulo 1 enche tudo): o desgaste entre lutas conta.
- Medido em 60 partidas simuladas, sem voltar à copa: jogando sem erro, nunca perde e gasta cerca
  de 2 cafés; com 1 habilidade errada por luta, perde uma vez em ~1 de cada 4 partidas; com 2, quase sempre.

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

No título dá para escolher o capítulo. Quem começa direto pelo capítulo 2 entra no nível 5, com as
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

## Ideias para os próximos capítulos

- **Cap. 3 — Governança contínua:** indicadores de qualidade, auditoria, dado que envelhece
  (fornecedor inativo há 5 anos), LGPD em cadastro de pessoa física.
- Salvar progresso no navegador, placar de acertos, mais de um mapa, sprites de costas/lado
  completos, trilha sonora.

## Decisões em aberto

- Público: treinamento interno, material para cliente/evento, ou os dois?
- Usar a marca e o mascote da empresa, ou manter fábrica e personagens fictícios?
- Onde publicar: arquivo local, link privado compartilhável, site.
