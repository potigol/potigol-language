# Potigol Language

Potigol language (potigol.github.io)

## Features

- Syntax highlight
- Sugestões de palavras reservadas, funções, métodos, tipos e constantes.
- Informações ao passar o mouse sobre termos básicos da linguagem.
- Navegação para declarações de funções e tipos no arquivo.
- Diagnósticos de sintaxe usando o analisador do compilador Potigol.

## Diagnósticos de sintaxe

Instale um JDK 21 ou posterior e baixe o `potigol.jar` da
[release oficial](https://github.com/potigol/Potigol/releases). Nas configurações
de usuário do VS Code, defina `potigol.compilerJar` com o caminho absoluto do
JAR. Se necessário, defina `potigol.javaPath` com o caminho do executável Java
do JDK. Em ambientes remotos, configure os caminhos no ambiente remoto.

Em workspaces confiáveis, a extensão verifica o texto enquanto você digita,
inclusive alterações não salvas. Ela usa o analisador do JAR **sem executar o
programa**. Os diagnósticos são apenas sintáticos; não verificam tipos nem
arquivos importados. Problemas de configuração aparecem na saída **Potigol**.

## Navegação por símbolos

Use o painel **Estrutura** ou `Ctrl+Shift+O` para listar funções e tipos e
ir até suas declarações. A identificação é baseada na sintaxe, sem um
analisador completo: assinaturas devem estar em uma única linha. Funções sem
parâmetros nem tipo de retorno são reconhecidas com `def` ou corpo indentado.

## Autocompletar

Em um arquivo Potigol, comece a digitar para ver as sugestões ou use
`Ctrl+Space` para abri-las manualmente. As sugestões são estáticas: não
incluem variáveis ou funções definidas no programa.

## Informações ao passar o mouse

Passe o mouse sobre termos como `escreva`, `leia_inteiro`, `se` e `Inteiro`
para ver uma descrição e um link para a documentação. As informações cobrem
termos básicos e são baseadas no nome, sem análise de símbolos do programa.

## Snippets

Em arquivos `.poti` ou `.potigol`, digite um dos prefixos abaixo e selecione a
sugestão do snippet. Use Tab para percorrer os campos editáveis.

| Prefixo | Estrutura |
| --- | --- |
| `se` | Condicional |
| `senao` | Condicional com senão |
| `para` | Repetição em um intervalo |
| `enquanto` | Repetição condicional |
| `escolha` | Seleção por casos |
| `funcao` | Função com corpo |
| `tipo` | Declaração de tipo |

## Release Notes

### 1.3.0

- Snippets para estruturas comuns de Potigol.
- Autocompletar e informações ao passar o mouse sobre termos básicos.
- Navegação para declarações de funções e tipos.
- Diagnósticos de sintaxe com o compilador configurado.

### 1.2.2

- Inclusão do suporte a módulos e melhorias no destaque de caracteres, números e operadores.

### 1.2.1

- Inclusão das palavras reservadas `val` e `def`.

### 1.2.0

- Inclusão do tipo `Caractere`
- Interpolação de Strings

### 1.0.0

First public release
