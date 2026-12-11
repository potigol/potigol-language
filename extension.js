const vscode = require('vscode');
const { registerSyntaxDiagnostics } = require('./syntax-diagnostics');

const keywords = [
    'se', 'senão', 'senao', 'senãose', 'senaose', 'fim', 'então', 'entao',
    'enquanto', 'faça', 'faca', 'para', 'de', 'em', 'até', 'ate', 'gere',
    'tipo', 'módulo', 'modulo', 'use', 'abstrato', 'retorne', 'escolha',
    'caso', 'var', 'def', 'val', 'escreva', 'imprima', 'passo',
    'e', 'ou', 'não', 'nao', 'mod', 'div'
];

const functions = [
    'leia_texto', 'leia_numero', 'leia_inteiro', 'leia_real', 'leia_inteiros',
    'leia_textos', 'leia_reais', 'inteiro', 'arredonde', 'texto', 'formato',
    'real', 'tamanho', 'posição', 'posicao', 'contém', 'contem',
    'maiúsculo', 'maiusculo', 'minúsculo', 'minusculo', 'inverta', 'divida',
    'cabeça', 'cabeca', 'primeiro', 'cauda', 'último', 'ultimo', 'pegue',
    'descarte', 'selecione', 'descarte_enquanto', 'pegue_enquanto', 'ordene',
    'junte', 'remova', 'insira', 'imutável', 'imutavel', 'mutável', 'mutavel',
    'mapeie', 'injete', 'sen', 'cos', 'tg', 'arcsen', 'arccos', 'arctg',
    'abs', 'raiz', 'log', 'log10', 'segundo', 'terceiro', 'quarto', 'quinto',
    'sexto'
];

const types = [
    'Inteiro', 'Real', 'Texto', 'Caractere', 'Lógico', 'Logico',
    'Lista', 'Tupla', 'Matriz', 'Cubo'
];

const constants = ['falso', 'verdadeiro', 'isto', 'eof', 'nulo', 'PI'];

const wordPattern = /[\p{L}\p{M}\p{N}_]+/u;
const docs = 'https://potigol.github.io/docs/';
const hoverEntries = [
    [['escreva'], 'Escreve um valor na saída e acrescenta uma quebra de linha.', 'basico/entrada_saida/'],
    [['imprima'], 'Escreve um valor na saída sem acrescentar uma quebra de linha.', 'basico/entrada_saida/'],
    [['leia_inteiro'], 'Lê um valor inteiro da entrada.', 'basico/entrada_saida/'],
    [['leia_real'], 'Lê um valor real da entrada.', 'basico/entrada_saida/'],
    [['leia_texto'], 'Lê um texto da entrada.', 'basico/entrada_saida/'],
    [['leia_inteiros', 'leia_reais', 'leia_textos'], 'Lê uma lista de valores da entrada.', 'basico/entrada_saida/'],
    [['se'], 'Inicia uma expressão ou estrutura condicional.', 'estruturas/decisao/se/'],
    [['então', 'entao'], 'Introduz o ramo executado quando a condição é verdadeira.', 'estruturas/decisao/se/'],
    [['senão', 'senao'], 'Introduz o ramo alternativo de uma condicional.', 'estruturas/decisao/se/'],
    [['senãose', 'senaose'], 'Introduz outra condição em uma estrutura condicional.', 'estruturas/decisao/se/'],
    [['para'], 'Percorre valores em uma repetição ou gera uma lista.', 'estruturas/repeticao/para/'],
    [['enquanto'], 'Repete um bloco enquanto a condição for verdadeira.', 'estruturas/repeticao/enquanto/'],
    [['escolha'], 'Seleciona um caso de acordo com um valor.', 'estruturas/decisao/escolha/'],
    [['caso'], 'Define um padrão em uma expressão ou estrutura escolha.', 'estruturas/decisao/escolha/'],
    [['var'], 'Declara uma variável que pode receber novas atribuições com `:=`.', 'basico/variaveis/'],
    [['tipo'], 'Inicia a declaração de um tipo com atributos e métodos.', 'objetos/'],
    [['retorne'], 'Indica o valor de retorno de uma função.', 'funcoes/'],
    [['Inteiro'], 'Tipo de valores inteiros.', 'basico/tipos_basicos/'],
    [['Real'], 'Tipo de valores reais.', 'basico/tipos_basicos/'],
    [['Texto'], 'Tipo de valores textuais.', 'basico/tipos_basicos/'],
    [['Caractere'], 'Tipo de um caractere.', 'basico/tipos_basicos/'],
    [['Lógico', 'Logico'], 'Tipo de valores lógicos: `verdadeiro` ou `falso`.', 'basico/tipos_basicos/'],
    [['verdadeiro', 'falso'], 'Valor lógico.', 'basico/tipos_basicos/'],
    [['e'], 'Operador lógico de conjunção.', 'basico/tipos_basicos/'],
    [['ou'], 'Operador lógico de disjunção.', 'basico/tipos_basicos/'],
    [['não', 'nao'], 'Operador lógico de negação.', 'basico/tipos_basicos/'],
    [['div'], 'Operador de divisão inteira.', 'basico/tipos_basicos/'],
    [['mod'], 'Operador de resto da divisão.', 'basico/tipos_basicos/']
];
const hoverInfo = new Map(
    hoverEntries.flatMap(([labels, description, url]) =>
        labels.map(label => [label, { description, url: docs + url }]))
);

function scanCode(text, makeMask = false) {
    const stack = [{ kind: 'code', braces: 0 }];
    const mask = makeMask ? text.replace(/[^\r\n]/g, ' ').split('') : undefined;
    for (let i = 0; i < text.length; i++) {
        const state = stack[stack.length - 1];
        const char = text[i];
        if (mask && stack.length === 1 && state.kind === 'code' &&
            char !== '#' && char !== '"' && char !== "'") {
            mask[i] = char;
        }
        if (state.kind === 'comment') {
            if (char === '\n') stack.pop();
        } else if (state.kind === 'string' || state.kind === 'character') {
            if (char === '\\') {
                i++;
            } else if (char === (state.kind === 'string' ? '"' : "'")) {
                stack.pop();
            } else if (state.kind === 'string' && char === '{') {
                stack.push({ kind: 'code', braces: 1 });
            } else if (state.kind === 'character' && char === '\n') {
                stack.pop();
            }
        } else if (char === '#') {
            stack.push({ kind: 'comment' });
        } else if (char === '"') {
            stack.push({ kind: 'string' });
        } else if (char === "'") {
            stack.push({ kind: 'character' });
        } else if (state.braces && char === '{') {
            state.braces++;
        } else if (state.braces && char === '}' && --state.braces === 0) {
            stack.pop();
        }
    }
    return {
        isCode: stack[stack.length - 1].kind === 'code',
        mask: mask && mask.join('')
    };
}

function documentSymbols(document) {
    const lines = scanCode(document.getText(), true).mask.split('\n');
    const symbols = [];
    const identifier = '[\\p{L}_][\\p{L}\\p{M}\\p{N}_]*';
    const typePattern = new RegExp(`^\\s*tipo\\s+(?:abstrato\\s+)?(${identifier})`, 'u');
    const functionPattern = new RegExp(`^\\s*(?:(def)\\s+)?(${identifier})\\s*\\(`, 'u');
    const reserved = new Set(keywords);

    for (let lineNumber = 0; lineNumber < lines.length; lineNumber++) {
        const line = lines[lineNumber];
        const type = typePattern.exec(line);
        const func = !type && functionPattern.exec(line);
        let name;
        let kind;
        let start;

        if (type) {
            name = type[1];
            kind = vscode.SymbolKind.Class;
            start = type[0].length - name.length;
        } else if (func && !reserved.has(func[2])) {
            const open = func[0].length - 1;
            let depth = 1;
            let close = open + 1;
            for (; close < line.length && depth; close++) {
                if (line[close] === '(') depth++;
                if (line[close] === ')') depth--;
            }
            if (depth) continue;

            const parameters = line.slice(open + 1, close - 1);
            const tail = line.slice(close);
            const inline = /(^|[^<>=!])=(?!=|>)/.test(tail);
            const typed = parameters.includes(':') || /^\s*:/.test(tail);
            const blockHeader = /^\s*(?::[^=]*)?\s*$/.test(tail);
            let indentedBody = false;
            if (blockHeader && !func[1] && !typed && !parameters.trim()) {
                const indent = line.match(/^[ \t]*/)[0];
                let hasBody = false;
                for (let next = lineNumber + 1; next < lines.length; next++) {
                    if (!lines[next].trim()) continue;
                    const nextIndent = lines[next].match(/^[ \t]*/)[0];
                    if (nextIndent.startsWith(indent) && nextIndent.length > indent.length) {
                        hasBody = true;
                    } else {
                        indentedBody = hasBody && nextIndent === indent && /^\s*fim(?:\s|$)/u.test(lines[next]);
                        break;
                    }
                }
            }
            if (!inline && !(blockHeader && (func[1] || typed || indentedBody))) continue;

            name = func[2];
            kind = vscode.SymbolKind.Function;
            start = func[0].lastIndexOf(name);
        } else {
            continue;
        }

        const range = new vscode.Range(lineNumber, start, lineNumber, start + name.length);
        symbols.push(new vscode.SymbolInformation(name, kind, '', new vscode.Location(document.uri, range)));
    }
    return symbols;
}

function activate(context) {
    const groups = [
        [keywords, vscode.CompletionItemKind.Keyword, 'Palavra reservada'],
        [functions, vscode.CompletionItemKind.Function, 'Função ou método'],
        [types, vscode.CompletionItemKind.Class, 'Tipo'],
        [constants, vscode.CompletionItemKind.Constant, 'Constante']
    ];

    const provider = {
        provideCompletionItems(document, position) {
            const range = document.getWordRangeAtPosition(position, wordPattern);
            return groups.flatMap(([labels, kind, detail]) => labels.map(label => {
                const item = new vscode.CompletionItem(label, kind);
                item.detail = detail;
                if (range) {
                    item.range = range;
                }
                return item;
            }));
        }
    };

    context.subscriptions.push(
        vscode.languages.registerCompletionItemProvider({ language: 'potigol' }, provider)
    );
    context.subscriptions.push(
        vscode.languages.registerHoverProvider({ language: 'potigol' }, {
            provideHover(document, position) {
                const range = document.getWordRangeAtPosition(position, wordPattern);
                if (!range) return;
                const word = document.getText(range);
                const info = hoverInfo.get(word);
                if (!info) return;
                const prefix = document.getText(new vscode.Range(0, 0, range.start.line, range.start.character));
                if (!scanCode(prefix).isCode) return;
                return new vscode.Hover(
                    `**\`${word}\`**\n\n${info.description}\n\n[Documentação](${info.url})`,
                    range
                );
            }
        })
    );
    context.subscriptions.push(
        vscode.languages.registerDocumentSymbolProvider({ language: 'potigol' }, {
            provideDocumentSymbols: documentSymbols
        })
    );
    registerSyntaxDiagnostics(context);
}

module.exports = { activate };
