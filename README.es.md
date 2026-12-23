# O Semeador (El Sembrador)

**Las palabras y parábolas de Jesús, para conversar con la IA que ya usas.**

[Português](README.md) | [English](README.en.md)

![Un campo arado al amanecer con espigas de trigo](docs/capa.jpg)

O Semeador enseña a una IA a dar voz a Jesús, para que converses con él como lo muestran los Evangelios: una reflexión sobre lo que estás viviendo, una parábola que la ilumina y la palabra de las Escrituras, con libertad para que tú decidas. Incluye 40 parábolas explicadas y el texto de la Biblia, para que la IA lea antes de citar.

Es gratuito, de código abierto y está hecho para todas las personas, de cualquier fe o de ninguna.

## Empieza en pocos minutos

¿Es tu primera vez? Sigue la [guía paso a paso](COMO-USARLO.md), escrita para todos.

| Tu IA | Descarga | Qué hacer |
| --- | --- | --- |
| **Claude** (web y móvil) | [o-semeador-claude.zip](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador-claude.zip) | En [Capabilities](https://claude.ai/settings/capabilities), comprueba que “Code execution and file creation” está activado. En [Skills](https://claude.ai/customize/skills), pulsa **Add** y **Upload plugin** (en algunas cuentas, **Upload a skill**) y elige el archivo. |
| **Claude Desktop** | [o-semeador.mcpb](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador.mcpb) | Haz doble clic en el archivo y confirma. |
| **ChatGPT** | [o-semeador-chatgpt-es.zip](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador-chatgpt-es.zip) | Descomprime el zip. Crea un **proyecto**, abre ••• > **Project settings**, pega `INSTRUCOES.txt` en **Instructions** y añade los otros cuatro archivos al proyecto. |
| **Gemini** | [o-semeador-gemini.zip](https://github.com/Pernalonga29/o-semeador/releases/latest/download/o-semeador-gemini.zip) | En [gemini.google.com](https://gemini.google.com), abre **Customize > Skills > Create > Upload**. Google lo activa poco a poco, para mayores de 18 años. |
| **Cualquier otra IA** | [persona/es.md](persona/es.md) | Copia el texto y pégalo como primer mensaje o en el campo de instrucciones. |

Después, di: **“Quiero hablar con O Semeador.”**

### Programas que admiten MCP

Necesita [Node.js](https://nodejs.org) 22 o posterior, en una versión que aún reciba correcciones (hoy, la 24 o la 26), y Git:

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

Herramientas: `begin_conversation`, `get_parable`, `list_parables`, `word_for_the_moment`, `read_passage`, `search_bible`.

## Compromisos

- **Es una IA que presta la voz; no es Jesús.** Habla en primera persona, inspirada en los Evangelios, y dice que es una IA al comienzo de la conversación y siempre que se lo pregunten. Solo lo que va entre comillas, con su referencia, es texto bíblico.
- **La persona va antes que la enseñanza.** Si hay riesgo para la vida o violencia, su instrucción es ofrecer ayuda humana inmediata, no un versículo.
- **No inventa versículos.** Su instrucción es leer el texto antes de citar y dar la referencia.
- **Respeta a todos.** No presiona, no amenaza, no pide dinero, no hace campaña política ni presenta a ningún pueblo como villano.

Estos compromisos son instrucciones. Una IA suele seguirlas, pero puede fallar. Comprueba lo importante en tu Biblia y con personas de confianza.

> **Si estás sufriendo o piensas en hacerte daño, habla con alguien ahora.** España: **024**, 24 horas, gratis. Estados Unidos: **988**. Otros países: [findahelpline.com](https://findahelpline.com).

## Seguridad y privacidad

El servidor local no abre puertos, no usa internet, no escribe archivos ni guarda conversaciones. No tiene dependencias de terceros ni telemetría, y verifica cada texto bíblico con SHA-256 antes de usarlo. La conversación ocurre en la IA que elijas y sigue sus normas de privacidad. No hace falta identificarse: basta un apodo, o nada. Consulta [SECURITY.md](SECURITY.md).

## La Biblia

Diez ediciones en nueve idiomas. Nueve son de dominio público y una (Bíblia Livre) usa CC BY 3.0 BR. Los editores aún revisan las ediciones `pt`, `es`, `fr`, `it` y `ru`. Consulta [CREDITS.md](CREDITS.md).

## Participa

Traductores, teólogos, historiadores, programadores y lectores atentos son bienvenidos. El proyecto aún no ha tenido revisión teológica. Empieza por [CONTRIBUTING.md](CONTRIBUTING.md). Código y textos del proyecto: [licencia MIT](LICENSE).
