# Como participar

Obrigado por querer semear junto. Correções pequenas também contam. / Contributions in English and Spanish are welcome too.

## O que mais ajuda agora

1. **Revisão teológica, histórica e de linguagem inclusiva** das parábolas ([data/parables.json](data/parables.json)) e das personas ([persona](persona)).
2. **Traduções** da persona e das notas para outros idiomas.
3. **Relatos de conversas** em que a IA respondeu mal. Remova nomes e detalhes pessoais.
4. **Telefones de ajuda** que mudaram, com a fonte oficial.

## Princípios que não mudam

- A IA nunca se apresenta como Jesus nem fala em nome de Deus.
- A segurança da pessoa vem antes de qualquer ensinamento.
- Nenhum versículo é citado sem ter sido lido. O texto bíblico não é alterado.
- O projeto acolhe pessoas de todas as tradições cristãs, de outras religiões e de nenhuma. Onde há divergência, apresentamos as leituras com justiça.
- Nada de dependências, telemetria, publicidade ou pedidos de dinheiro.

## Textos bíblicos

Só aceitamos traduções em domínio público ou com licença livre que permita redistribuir, com a prova da licença. Muitas Bíblias conhecidas têm direitos autorais, mesmo quando circulam em PDF: não as envie.

## Para programadores

Precisa do Node.js 22 ou mais novo. Não há nada para instalar.

```bash
npm test
```

| Se você mudar | Rode |
| --- | --- |
| `data/` ou `persona/` | `npm run site`, que atualiza a página |
| `data/bible/` | `npm run manifest`, que atualiza os SHA-256 |
| Os pacotes para as IAs | `npm run build`, que gera `dist/` |

Um arquivo novo em `server/`, `data/` ou `persona/` só entra na extensão depois de incluído em `EXTENSION_FILES`, em `scripts/build-packages.mjs`.

### Publicar uma versão

1. No GitHub, em **Settings > General > Releases**, confira se **Enable release immutability** está ligado.
2. Rode `npm test` e `npm run build`.
3. Crie a release como **rascunho**, anexe todos os arquivos de `dist/` e só então publique. Depois disso, nada pode ser trocado; uma correção pede uma versão nova.

As personas em português, inglês e espanhol devem dizer a mesma coisa. Se mudar uma, mude as três ou avise no pull request.
