const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function activateExtension() {
    let registration;
    let hoverRegistration;
    let symbolRegistration;
    const disposable = { dispose() {} };
    const hoverDisposable = { dispose() {} };
    const symbolDisposable = { dispose() {} };
    const vscode = {
        CompletionItemKind: { Keyword: 1, Function: 2, Class: 3, Constant: 4 },
        SymbolKind: { Function: 11, Class: 4 },
        CompletionItem: class {
            constructor(label, kind) {
                this.label = label;
                this.kind = kind;
            }
        },
        Range: class {
            constructor(startLine, startCharacter, endLine, endCharacter) {
                this.start = { line: startLine, character: startCharacter };
                this.end = { line: endLine, character: endCharacter };
            }
        },
        Hover: class {
            constructor(contents, range) {
                this.contents = contents;
                this.range = range;
            }
        },
        Location: class {
            constructor(uri, range) {
                this.uri = uri;
                this.range = range;
            }
        },
        SymbolInformation: class {
            constructor(name, kind, containerName, location) {
                this.name = name;
                this.kind = kind;
                this.containerName = containerName;
                this.location = location;
            }
        },
        languages: {
            registerCompletionItemProvider(selector, provider) {
                registration = { selector, provider };
                return disposable;
            },
            registerHoverProvider(selector, provider) {
                hoverRegistration = { selector, provider };
                return hoverDisposable;
            },
            registerDocumentSymbolProvider(selector, provider) {
                symbolRegistration = { selector, provider };
                return symbolDisposable;
            }
        }
    };
    const source = fs.readFileSync(path.join(root, 'extension.js'), 'utf8');
    const module = { exports: {} };
    vm.runInNewContext(source, {
        module,
        require(name) {
            if (name === 'vscode') return vscode;
            if (name === './syntax-diagnostics') return { registerSyntaxDiagnostics() {} };
            throw new Error(`Unexpected dependency: ${name}`);
        }
    });
    const context = { subscriptions: [] };
    module.exports.activate(context);
    return { registration, hoverRegistration, symbolRegistration, context, disposable, hoverDisposable, symbolDisposable, vscode };
}

test('registers the provider for Potigol and disposes it with the extension', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    assert.equal(manifest.main, './extension.js');
    assert.ok(manifest.activationEvents.includes('onLanguage:potigol'));
    const { registration, context, disposable } = activateExtension();
    assert.equal(registration.selector.language, 'potigol');
    assert.equal(context.subscriptions[0], disposable);
});

function hoverAt(provider, text, word, occurrence = 0) {
    let offset = -1;
    for (let i = 0; i <= occurrence; i++) {
        offset = text.indexOf(word, offset + 1);
        assert.notEqual(offset, -1);
    }
    const prefix = text.slice(0, offset);
    const lines = prefix.split('\n');
    const position = { line: lines.length - 1, character: lines.at(-1).length };
    const document = {
        getWordRangeAtPosition(actualPosition, pattern) {
            const line = text.split('\n')[actualPosition.line];
            const match = line.slice(actualPosition.character).match(pattern);
            if (!match || match.index !== 0) return undefined;
            return {
                start: actualPosition,
                end: { line: actualPosition.line, character: actualPosition.character + match[0].length }
            };
        },
        getText(range) {
            const lineOffset = point => {
                const priorLines = text.split('\n').slice(0, point.line);
                return priorLines.reduce((sum, line) => sum + line.length + 1, 0) + point.character;
            };
            return text.slice(lineOffset(range.start), lineOffset(range.end));
        }
    };
    return provider.provideHover(document, position);
}

test('registers hover and describes documented terms and accent variants', () => {
    const { hoverRegistration, context, hoverDisposable } = activateExtension();
    assert.equal(hoverRegistration.selector.language, 'potigol');
    assert.ok(context.subscriptions.includes(hoverDisposable));
    for (const word of ['escreva', 'leia_inteiro', 'senão', 'senao', 'Lógico', 'Logico']) {
        const hover = hoverAt(hoverRegistration.provider, word, word);
        assert.ok(hover, `Missing hover for ${word}`);
        assert.ok(hover.contents.includes(`\`${word}\``));
        assert.ok(hover.contents.includes('https://potigol.github.io/docs/'));
        assert.equal(hover.range.start.character, 0);
    }
    assert.match(hoverAt(hoverRegistration.provider, 'imprima', 'imprima').contents, /sem acrescentar uma quebra de linha/);
    assert.match(hoverAt(hoverRegistration.provider, 'escreva', 'escreva').contents, /acrescenta uma quebra de linha/);
    assert.equal(hoverAt(hoverRegistration.provider, 'constructor', 'constructor'), undefined);
    assert.equal(hoverRegistration.provider.provideHover({ getWordRangeAtPosition() {} }, {}), undefined);
});

test('ignores comments and literal text but recognizes interpolated expressions', () => {
    const { hoverRegistration } = activateExtension();
    const provider = hoverRegistration.provider;
    assert.equal(hoverAt(provider, '# escreva', 'escreva'), undefined);
    assert.equal(hoverAt(provider, '"texto escreva"', 'escreva'), undefined);
    assert.equal(hoverAt(provider, '"linha 1\nescreva"', 'escreva'), undefined);
    assert.ok(hoverAt(provider, '"valor: {se verdadeiro então 1 senão 2 fim}"', 'se'));
    assert.equal(hoverAt(provider, '"{se verdadeiro então "texto" fim} escreva"', 'escreva'), undefined);
    assert.ok(hoverAt(provider, '"{se verdadeiro então "texto" senão "outro" fim}"', 'senão'));
    assert.equal(hoverAt(provider, '"{se verdadeiro então "escreva" fim}"', 'escreva'), undefined);
    assert.ok(hoverAt(provider, '"# não é comentário"\nescreva 1', 'escreva'));
    assert.ok(hoverAt(provider, '# comentário\nescreva 1', 'escreva'));
});

test('registers symbols and locates functions and types', () => {
    const { symbolRegistration, symbolDisposable, context, vscode } = activateExtension();
    assert.equal(symbolRegistration.selector.language, 'potigol');
    assert.ok(context.subscriptions.includes(symbolDisposable));
    const text = [
        'tipo Quadrado',
        '  area() = lado * lado',
        'fim',
        'tipo abstrato Figura',
        'fim',
        'tipo Número = Inteiro',
        'soma(x, y: Inteiro) = x + y',
        'fatorial(n: Inteiro): Inteiro',
        '  se n <= 1 então 1 senão n * fatorial(n - 1) fim',
        'fim',
        'def ola()',
        '  escreva "Olá"',
        'fim',
        'aplica(f: (Inteiro, Inteiro) => Inteiro): Inteiro = f(1, 2)',
        'saudação()',
        '  escreva "Olá"',
        'fim'
    ].join('\n');
    const uri = 'file:///example.poti';
    const symbols = symbolRegistration.provider.provideDocumentSymbols({ uri, getText: () => text });
    assert.deepEqual(Array.from(symbols, symbol => symbol.name),
        ['Quadrado', 'area', 'Figura', 'Número', 'soma', 'fatorial', 'ola', 'aplica', 'saudação']);
    assert.equal(symbols[0].kind, vscode.SymbolKind.Class);
    assert.equal(symbols[1].kind, vscode.SymbolKind.Function);
    assert.equal(symbols[1].location.uri, uri);
    assert.equal(symbols[1].location.range.start.line, 1);
    assert.equal(symbols[1].location.range.start.character, 2);
    assert.equal(symbols[1].location.range.end.character, 6);
});

test('does not list calls, comments, strings or incomplete signatures', () => {
    const { symbolRegistration } = activateExtension();
    const text = [
        '# tipo Falso',
        'escreva "tipo Falso"',
        '"texto',
        'funcao(x: Inteiro) = x',
        '"',
        'escreva "{se verdadeiro então 1 senão 2 fim}"',
        'resultado = soma(1, 2)',
        'soma(1, 2)',
        'outro()',
        'incompleta(x: Inteiro',
        'se (x > 0) então',
        'fim',
        'válida(x: Inteiro) = x'
    ].join('\n');
    const symbols = symbolRegistration.provider.provideDocumentSymbols({ uri: 'file:///example.poti', getText: () => text });
    assert.deepEqual(Array.from(symbols, symbol => symbol.name), ['válida']);
    assert.equal(symbols[0].location.range.start.line, 12);
});

test('provides categorized completions with the full Unicode word range', () => {
    const { registration, vscode } = activateExtension();
    const range = { start: 0, end: 5 };
    const position = {};
    let wordPattern;
    const items = registration.provider.provideCompletionItems({
        getWordRangeAtPosition(actualPosition, pattern) {
            assert.equal(actualPosition, position);
            wordPattern = pattern;
            return range;
        }
    }, position);
    for (const [label, kind] of [
        ['escreva', vscode.CompletionItemKind.Keyword],
        ['leia_inteiro', vscode.CompletionItemKind.Function],
        ['Lógico', vscode.CompletionItemKind.Class],
        ['verdadeiro', vscode.CompletionItemKind.Constant],
        ['senão', vscode.CompletionItemKind.Keyword],
        ['senao', vscode.CompletionItemKind.Keyword]
    ]) {
        const item = items.find(candidate => candidate.label === label);
        assert.ok(item, `Missing ${label}`);
        assert.equal(item.kind, kind);
        assert.equal(item.range, range);
    }
    assert.equal(new Set(items.map(item => item.label)).size, items.length);
    assert.equal('posição_2'.match(wordPattern)[0], 'posição_2');
});

test('provides completions when there is no word at the cursor', () => {
    const { registration } = activateExtension();
    const items = registration.provider.provideCompletionItems({
        getWordRangeAtPosition() {
            return undefined;
        }
    }, {});
    assert.ok(items.some(item => item.label === 'escreva'));
    assert.equal(items[0].range, undefined);
});
