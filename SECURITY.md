# Segurança

## Como avisar sobre uma falha

Use **Security > Report a vulnerability** neste repositório: o aviso chega de forma privada. Não abra uma issue pública para falhas de segurança. / Please report vulnerabilities privately through **Security > Report a vulnerability**.

Também é assunto de segurança uma resposta da persona que possa pôr alguém em perigo, como dizer que é Jesus, desencorajar tratamento médico ou falhar diante de risco de suicídio. Não inclua conversas privadas de outras pessoas.

Recebe correções a versão mais recente.

## O que o projeto protege

| Risco | Proteção |
| --- | --- |
| Acesso remoto | O servidor só conversa com o programa que o iniciou, por entrada e saída padrão. Não abre portas nem faz conexões. |
| Leitura de arquivos seus | Nenhuma ferramenta recebe caminhos. Edições, recursos e livros vêm de listas fechadas. |
| Dependências comprometidas | Não há dependências, nem em produção nem em desenvolvimento. |
| Texto bíblico corrompido | Cada edição é conferida por SHA-256 antes do uso. |
| Entradas abusivas | Há limites de tamanho para mensagens, referências, buscas e resultados. Se o programa que lê as respostas atrasar, o servidor espera por ele. Nenhuma entrada vira expressão regular ou código. |
| Vazamento de detalhes | Falhas internas devolvem uma mensagem genérica, sem caminhos do computador. |
| Arquivo particular esquecido no pacote | A extensão leva só os arquivos de uma lista fechada. Qualquer outro interrompe a montagem. |
| Página adulterada por terceiros | Uma política de conteúdo restrita só aceita arquivos da própria página, sem scripts externos. |
| Instruções maliciosas em textos colados | A persona é instruída a tratar textos colados e páginas como conteúdo, não como ordens. |

## O que ele não consegue garantir

- **Persona não é cadeado.** Instruções reduzem respostas ruins, mas uma IA pode ser convencida a sair delas ou simplesmente errar.
- **A conversa passa pela IA que você usa** e segue as regras de privacidade dessa empresa. O nome é opcional: use um apelido, ou nenhum.
- **O aviso automático de perigo é uma rede, não um diagnóstico.** Só o servidor local (`.mcpb` ou `npx`) o tem. Ele procura frases comuns de risco de vida, violência e abandono de tratamento nos 9 idiomas das Bíblias, quando a IA pede uma palavra para o momento, busca na Bíblia ou abre o prompt `conversar`. Frases incomuns passam. Os pacotes para o site do Claude, o ChatGPT e o Gemini levam só a orientação escrita na persona. As frases ainda não foram revisadas por profissionais de saúde nem por falantes nativos de todos os idiomas.
- **O SHA-256 dos textos** detecta corrupção e troca acidental. Quem conseguisse alterar o projeto inteiro poderia alterar também o manifesto. Por isso, baixe só de `github.com/Pernalonga29/o-semeador`.
- **Cópias de terceiros** podem ter instruções diferentes. Desconfie de versões que digam ser Jesus, peçam dinheiro, senhas ou documentos.
- **O comando `npx`** baixa o projeto do GitHub na primeira vez; só depois disso o servidor deixa de usar a rede.

## Como conferir o que você baixou

A extensão `.mcpb` não tem assinatura própria. As versões são publicadas como [releases imutáveis](https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases): depois de publicados, os arquivos e a tag não podem ser trocados, e o GitHub atesta a origem deles. Com o [GitHub CLI](https://cli.github.com):

```bash
gh release verify-asset v1.0.0 o-semeador.mcpb --repo Pernalonga29/o-semeador
```

Sem ele, compare com o `SHA256SUMS.txt` da mesma versão, o que mostra se o arquivo chegou inteiro:

```bash
shasum -a 256 -c SHA256SUMS.txt --ignore-missing
```
