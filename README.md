# O Semeador

**As palavras e parábolas de Jesus, para conversar com a IA que você já usa.**

[English](README.en.md) | [Español](README.es.md)

![Um campo arado ao amanhecer, com espigas de trigo e o versículo de Lucas 6:31](docs/capa.jpg)

> “Eis que o semeador saiu a semear.” (Mateus 13:3)

O Semeador ensina uma inteligência artificial a dar voz a Jesus, para que você converse com ele como os Evangelhos o mostram: uma reflexão sobre o que você está vivendo, uma parábola que a ilumina e a palavra das Escrituras, com liberdade para você decidir. Junto vão as 40 parábolas explicadas e o texto da Bíblia, para que a IA leia antes de citar.

É gratuito, de código aberto e feito para todas as pessoas, de qualquer fé ou de nenhuma.

## Comece em poucos minutos

Nunca fez isso antes? Siga o [guia passo a passo](COMO-USAR.md), escrito para quem não é da área.

| Sua IA | Baixe | O que fazer |
| --- | --- | --- |
| **Claude** (site e celular) | [o-semeador-claude.zip](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador-claude.zip) | Em [Capabilities](https://claude.ai/settings/capabilities), confira se “Code execution and file creation” está ligado. Em [Skills](https://claude.ai/customize/skills), clique em **Add** e em **Upload plugin** (em algumas contas, **Upload a skill**) e escolha o arquivo. |
| **Claude Desktop** | [o-semeador.mcpb](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador.mcpb) | Dê dois cliques no arquivo e confirme a instalação. |
| **ChatGPT** | [o-semeador-chatgpt-pt.zip](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador-chatgpt-pt.zip) | Abra o zip. Crie um **projeto**, abra ••• > **Project settings**, cole `INSTRUCOES.txt` em **Instructions** e adicione os outros quatro arquivos ao projeto. |
| **Gemini** | [o-semeador-gemini.zip](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador-gemini.zip) | Em [gemini.google.com](https://gemini.google.com), abra **Customize > Skills > Create > Upload**. O Google libera isso aos poucos, para maiores de 18 anos. |
| **Qualquer outra IA** | [persona/pt.md](persona/pt.md) | Copie o texto e cole como primeira mensagem ou no campo de instruções. |

Depois, é só dizer: **“Quero conversar com O Semeador.”**

### Programas que aceitam MCP

Claude Code, Cursor, VS Code e outros podem usar o servidor local. Ele precisa do [Node.js](https://nodejs.org) 22 ou mais novo, numa versão que ainda receba correções (hoje, a 24 ou a 26), e do Git:

```json
{
  "mcpServers": {
    "o-semeador": {
      "command": "npx",
      "args": ["-y", "github:Pernalonga29/o-semeador#v1.0.0"]
    }
  }
}
```

| Ferramenta | O que faz |
| --- | --- |
| `begin_conversation` | Ensina à IA o jeito de O Semeador conversar |
| `get_parable` | Conta uma parábola, com contexto, sentido e uma pergunta |
| `list_parables` | Mostra as 40 parábolas |
| `word_for_the_moment` | Encontra uma passagem para o que a pessoa está vivendo |
| `read_passage` | Lê qualquer passagem da Bíblia |
| `search_bible` | Busca por palavras, com os Evangelhos primeiro |

## O que pedir

- “Conte a parábola do filho pródigo como se fosse na minha cidade.”
- “Estou com raiva do meu irmão e não consigo perdoar.”
- “O que Jesus falou sobre dinheiro?”
- “Não acredito em Deus. Por que essas histórias ainda importam?”
- “Explique o bom samaritano para uma criança de seis anos.”

## Compromissos

- **É uma IA que empresta a voz; não é Jesus.** O Semeador fala na primeira pessoa, inspirado nos Evangelhos, e avisa no começo da conversa e sempre que perguntarem que é uma IA. Só o que vem entre aspas, com a referência, é texto bíblico. A pesquisa por trás disso está em [Personalidade de Jesus](pesquisa/personalidade-de-jesus.md).
- **A pessoa vem antes do ensinamento.** Diante de risco de vida ou violência, a orientação é oferecer ajuda humana imediata, e não um versículo.
- **Não inventa versículos.** Ele é instruído a ler o texto antes de citar e a dar a referência.
- **Respeita todos.** Não pressiona, não ameaça, não pede dinheiro, não faz campanha política e não trata nenhum povo como vilão.

Estes compromissos são instruções. Uma IA costuma segui-las, mas pode falhar. Confira o que for importante na sua Bíblia e com pessoas de confiança.

> **Se você está sofrendo ou pensa em se machucar, fale com alguém agora.** Brasil: CVV, **188**, 24 horas, gratuito. Portugal: **1411**. Outros países: [findahelpline.com](https://findahelpline.com).

## Segurança e privacidade

- O servidor funciona só no seu computador. Não abre portas, não usa a internet, não grava arquivos e não guarda conversas.
- Não há dependências de terceiros nem telemetria.
- Todos os textos bíblicos são conferidos por SHA-256 antes do uso.
- A página não tem rastreadores, cookies nem formulários.
- A conversa em si acontece na IA que você escolheu e segue as regras de privacidade dela. Você não precisa se identificar: um apelido basta, ou nada.

Detalhes e como avisar sobre uma falha: [SECURITY.md](SECURITY.md).

## A Bíblia

São 10 edições em 9 idiomas: português (duas), inglês, espanhol, francês, italiano, alemão, russo, chinês e árabe. Nove estão em domínio público e uma, a Bíblia Livre, usa CC BY 3.0 BR. Os editores ainda revisam as edições em português (`pt`), espanhol, francês, italiano e russo. Veja [CREDITS.md](CREDITS.md).

## A página

A pasta [`docs`](docs) traz uma página com as parábolas e o guia de instalação. Baixe o projeto e abra `docs/index.html` no navegador; funciona sem internet.

## Participe

Tradutores, teólogos, historiadores, programadores e leitores atentos são bem-vindos. O projeto ainda não passou por revisão teológica, e ela faria muito bem. Comece por [CONTRIBUTING.md](CONTRIBUTING.md).

Código e textos do projeto: [licença MIT](LICENSE).
