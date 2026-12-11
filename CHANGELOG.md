# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [1.4.1] - 2026-12-11

### Fixed

- Corrigido o mapeamento de linhas entre o código Scala gerado e o arquivo Potigol, evitando a mensagem “Posição inválida retornada pelo analisador de sintaxe”.
- Tradução dos erros do compilador Scala para mensagens em Potigol no fluxo de diagnóstico semântico.
- Ajustada a validação semântica para reportar erros em posições compatíveis com o editor VS Code.

## [1.4.0] - 2026-12-11

### Added

- Diagnóstico semântico estático usando a validação do compilador Potigol.
- Validação de erros antes da execução para detectar variáveis não declaradas e outros problemas semânticos.

### Changed

- A extensão agora usa o pipeline Potigol -> Scala -> compilador para detectar erros semânticos em vez de depender apenas do parser sintático.

## [1.3.0]

### Added

- Snippets para condicionais, repetição, escolha, funções e tipos.
- Sugestões de palavras reservadas, funções, métodos, tipos e constantes.
- Informações ao passar o mouse sobre termos básicos da linguagem.
- Navegação para declarações de funções e tipos no arquivo.
- Diagnósticos de sintaxe usando o analisador do compilador Potigol configurado.

## [1.2.2] - 2026-12-11

### Added

- Suporte a módulos.

### Changed

- Adicionadas palavras-chave relacionadas a módulos.
- Melhorado o destaque de caracteres, números e operadores.

## [1.2.1] - 2025-11-17

### Added

- Inclusão das palavras reservadas `val` e `def`.

## [1.2.0] - 2025-02-10

### Added

- Inclusão do tipo `Caractere`.
- Inclusão da interpolação de strings.

## [1.0.0] - 2021-04-09

### Added

- Primeiro lançamento público.
