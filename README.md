# Jornada do Analista de MDM

RPG retrô de navegador que ensina por que a gestão de dados mestres (MDM) importa numa empresa.
Você é o novo analista de MDM de uma fábrica onde os cadastros estão um caos: descrições
bagunçadas, campos obrigatórios vazios, materiais duplicados e uma planilha paralela sem dono.

**Jogar:** https://felipe-m-almeida.github.io/jornada-analista-mdm/

## Controles

| Tecla | Ação |
|---|---|
| Setas / WASD | andar e escolher |
| Enter / Espaço | falar e confirmar |
| X / Esc | voltar |
| C | caderno de lições |
| M | liga e desliga o som |

No celular aparecem botões na tela.

## Desenvolvimento

O jogo usa [Phaser 3](https://phaser.io) com TypeScript, montado pelo Vite. Precisa do Node 20.19 ou mais novo.

```bash
npm install
npm run dev      # servidor local com recarga automática
npm test         # regras da batalha, mapa alcançável e dificuldade simulada
npm run build    # checa os tipos e gera o site em dist/
```

| Pasta | Conteúdo |
|---|---|
| `src/data/` | conteúdo: capítulos, inimigos, habilidades e avatares |
| `src/battle.ts`, `src/state.ts` | regras do jogo, sem Phaser (é o que os testes usam) |
| `src/scenes/` | telas: título, avatar, mapa, batalha, quiz e fim |
| `src/characters.ts` | personagens 16×24 montados por partes (corpo, cabelo, acessórios) |
| `src/sprites.ts` | sprites dos inimigos desenhados em texto, um caractere por pixel |
| `src/tiles.ts` | blocos do mapa, sombras e pontos de luz |
| `tools/debug.ts` | ajuda para inspecionar sprites e conduzir o jogo pelo console (só no desenvolvimento) |
| `test/` | testes do Vitest |

Cada push na `main` roda os testes, monta o site e publica no GitHub Pages pelo workflow
`.github/workflows/pages.yml`. O desenho do jogo e as ideias dos próximos capítulos estão em
[DESIGN.md](DESIGN.md).
