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

Números: analista começa com 30 de energia, sobe 1 nível por vitória (+5 de energia máxima).
Habilidade certa tira 10–13 (+ bônus de nível); qualquer outra, 3–5. Café cura 12 (3 por recarga,
máquina no chão de fábrica). Derrota volta ao início com tudo cheio, sem perder progresso.

## Ideias para os próximos capítulos

- **Cap. 2 — Integração com o ERP:** Unidade Trocada (KG × UN), IDoc travado na fila, código de
  imposto vencido, fornecedor com CNPJ inválido. Habilidades: Mapear, Reprocessar, Consultar a Receita.
- **Cap. 3 — Governança contínua:** indicadores de qualidade, auditoria, dado que envelhece
  (fornecedor inativo há 5 anos), LGPD em cadastro de pessoa física.
- Salvar progresso no navegador, placar de acertos, mais de um mapa, sprites de costas/lado
  completos, trilha sonora.

## Decisões em aberto

- Público: treinamento interno, material para cliente/evento, ou os dois?
- Usar a marca e o mascote da empresa, ou manter fábrica e personagens fictícios?
- Onde publicar: arquivo local, link privado compartilhável, site.
