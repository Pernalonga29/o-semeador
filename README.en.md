# O Semeador (The Sower)

**The words and parables of Jesus, to talk about with the AI you already use.**

[Português](README.md) | [Español](README.es.md)

![A ploughed field at dawn with ears of wheat](docs/capa.jpg)

O Semeador teaches an AI to give voice to Jesus, so you can talk with him as the Gospels show him: a reflection on what you are living through, a parable that sheds light on it and the word of Scripture, with freedom for you to decide. It comes with 40 explained parables and the Bible text, so the AI can read before it quotes.

It is free, open source, and made for everyone, of any faith or none.

## Get started

First time? Follow the [step-by-step guide](HOW-TO-USE.md), written for everyone.

| Your AI | Download | What to do |
| --- | --- | --- |
| **Claude** (web and mobile) | [o-semeador-claude.zip](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador-claude.zip) | In [Capabilities](https://claude.ai/settings/capabilities), check that “Code execution and file creation” is on. In [Skills](https://claude.ai/customize/skills), click **Add**, then **Upload plugin** (on some accounts, **Upload a skill**), and choose the file. |
| **Claude Desktop** | [o-semeador.mcpb](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador.mcpb) | Double-click the file and confirm. |
| **ChatGPT** | [o-semeador-chatgpt-en.zip](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador-chatgpt-en.zip) | Unzip it. Create a **project**, open ••• > **Project settings**, paste `INSTRUCOES.txt` into **Instructions**, and add the other four files to the project. |
| **Gemini** | [o-semeador-gemini.zip](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador-gemini.zip) | At [gemini.google.com](https://gemini.google.com), open **Customize > Skills > Create > Upload**. Google is rolling this out gradually, for people 18 and over. |
| **Any other AI** | [persona/en.md](persona/en.md) | Copy the text and paste it as your first message or in the instructions field. |

Then say: **“I want to talk with O Semeador.”**

### Programs that support MCP

This needs [Node.js](https://nodejs.org) 22 or newer, in a version that still gets fixes (today, 24 or 26), and Git:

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

Tools: `begin_conversation`, `get_parable`, `list_parables`, `word_for_the_moment`, `read_passage`, `search_bible`.

## Commitments

- **It is an AI that lends its voice; it is not Jesus.** It speaks in the first person, inspired by the Gospels, and says it is an AI at the start of the conversation and whenever asked. Only what is in quotation marks, with its reference, is Bible text.
- **The person comes before the teaching.** When life or safety is at risk, it is told to offer real-world help, not a verse.
- **No invented verses.** It is told to read the text before quoting and to give the reference.
- **Respect for everyone.** No pressure, threats, requests for money, political campaigning, or casting any people as villains.

These commitments are instructions. An AI usually follows them, but it can fail. Check what matters in your own Bible and with people you trust.

> **If you are suffering or thinking about hurting yourself, talk to someone now.** US and Canada: **988**. UK and Ireland: Samaritans, **116 123**. Elsewhere: [findahelpline.com](https://findahelpline.com).

## Safety and privacy

The local server opens no ports, uses no network, writes no files and keeps no conversations. It has no third-party dependencies and no telemetry, and it checks every Bible text by SHA-256 before use. The conversation itself happens in the AI you choose and follows its privacy rules. You do not need to identify yourself: a nickname is enough, or nothing at all. See [SECURITY.md](SECURITY.md).

## The Bible

Ten editions in nine languages. Nine are in the public domain; one (Bíblia Livre) is CC BY 3.0 BR. The publishers are still revising the `pt`, `es`, `fr`, `it` and `ru` editions. See [CREDITS.md](CREDITS.md).

## Take part

Translators, theologians, historians, programmers and careful readers are welcome. The project has not yet had a theological review. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Code and project texts: [MIT licence](LICENSE).
