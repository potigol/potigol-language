# Potigol Language

Extensão do VS Code para suporte à linguagem Potigol, incluindo destaque de sintaxe, snippets, navegação por símbolos, autocompletar e diagnósticos de erros.

## Funcionalidades

- Destaque de sintaxe para arquivos `.poti` e `.potigol`
- Snippets para estruturas comuns da linguagem
- Sugestões de palavras reservadas, funções, tipos e constantes
- Informações ao passar o mouse sobre termos básicos
- Navegação para declarações de tipos e funções
- Diagnóstico de sintaxe e semântica estática usando o compilador Potigol

## Requisitos

- VS Code
- JDK 21 ou superior
- `potigol.jar` da release oficial do projeto Potigol

## Instalação da extensão

### Via Marketplace do VS Code

Basta abrir o painel de extensões (`Ctrl+Shift+X`), pesquisar por `Potigol Language` e clicar em `Install`.

### Via arquivo VSIX

1. Baixe o arquivo VSIX do projeto.
2. No VS Code, abra a paleta de comandos.
3. Use `Extensions: Install from VSIX...`.
4. Selecione o arquivo `.vsix`.

## Configuração do compilador

Defina as configurações do workspace ou do usuário:

```json
{
  "potigol.compilerJar": "/workspaces/potigol-language/potigol.jar",
  "potigol.javaPath": "java"
}
```

No CodeSpace ou em qualquer ambiente local, substitua o caminho do JAR pelo caminho absoluto correto da máquina.

Se o JDK não estiver no `PATH`, configure `potigol.javaPath` com o executável do Java, por exemplo:

```json
{
  "potigol.compilerJar": "/opt/potigol/potigol.jar",
  "potigol.javaPath": "/usr/bin/java"
}
```

Em Windows, o formato costuma ser:

```json
{
  "potigol.compilerJar": "C:\\potigol\\potigol.jar",
  "potigol.javaPath": "C:\\Program Files\\Java\\jdk-21\\bin\\java.exe"
}
```

## Diagnósticos

A extensão valida o código antes da execução, usando o compilador Potigol para detectar:

- erros de sintaxe
- erros semânticos, como variável não declarada
- problemas gerados pelo código transpilado para Scala

Os erros são convertidos para mensagens em Potigol e exibidos no painel de problemas do editor.

## Navegação por símbolos

Use o painel de estrutura ou `Ctrl+Shift+O` para listar funções e tipos do arquivo.

## Autocomplete

Em arquivos Potigol, comece a digitar para ver as sugestões. Também é possível abrir o autocomplete manualmente com `Ctrl+Space`.

## Snippets

| Prefixo | Estrutura |
| --- | --- |
| `se` | Condicional |
| `senao` | Condicional com senão |
| `para` | Repetição em intervalo |
| `enquanto` | Repetição condicional |
| `escolha` | Seleção por casos |
| `funcao` | Função com corpo |
| `tipo` | Declaração de tipo |

## Release Notes

### 1.4.0

- Diagnóstico semântico estático usando a validação do compilador Potigol.
- Melhor suporte para detecção de variáveis e outros erros semânticos antes da execução.

### 1.3.0

- Snippets para estruturas comuns de Potigol.
- Autocomplete e hover para termos básicos.
- Navegação para símbolos.
- Diagnóstico de sintaxe usando o compilador Potigol configurado.

### 1.2.2

- Suporte a módulos.
- Melhorias no destaque de caracteres, números e operadores.

### 1.2.1

- Inclusão das palavras reservadas `val` e `def`.

### 1.2.0

- Inclusão do tipo `Caractere`.
- Interpolação de strings.

### 1.0.0

Primeiro lançamento público.
