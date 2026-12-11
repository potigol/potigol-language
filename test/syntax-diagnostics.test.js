const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function setup() {
    const calls = [];
    const timers = [];
    const events = {};
    const values = new Map();
    const messages = [];
    const collection = {
        set(uri, diagnostics) { values.set(uri.toString(), diagnostics); },
        delete(uri) { values.delete(uri.toString()); },
        dispose() {}
    };
    const output = { appendLine() {}, show() {}, dispose() {} };
    const config = { compilerJar: '/compiler/potigol.jar', javaPath: 'java' };
    const vscode = {
        Range: class {
            constructor(line, start, endLine, end) {
                this.start = { line, character: start };
                this.end = { line: endLine, character: end };
            }
        },
        Diagnostic: class {
            constructor(range, message, severity) {
                Object.assign(this, { range, message, severity });
            }
        },
        DiagnosticSeverity: { Error: 0 },
        languages: { createDiagnosticCollection: () => collection },
        window: {
            createOutputChannel: () => output,
            showWarningMessage(message) { messages.push(message); return Promise.resolve(); }
        },
        workspace: {
            isTrusted: true,
            textDocuments: [],
            getConfiguration: () => ({ get: key => config[key] }),
            onDidOpenTextDocument(handler) { events.open = handler; return { dispose() {} }; },
            onDidChangeTextDocument(handler) { events.change = handler; return { dispose() {} }; },
            onDidCloseTextDocument(handler) { events.close = handler; return { dispose() {} }; },
            onDidChangeConfiguration(handler) { events.config = handler; return { dispose() {} }; },
            onDidGrantWorkspaceTrust(handler) { events.trust = handler; return { dispose() {} }; }
        }
    };
    const childProcess = {
        execFile(command, args, options, callback) {
            const call = { command, args, options, callback, killed: false };
            const child = {
                kill() { call.killed = true; },
                stdin: {
                    on() {},
                    end(text) { call.text = text; }
                }
            };
            calls.push(call);
            return child;
        }
    };
    const module = { exports: {} };
    vm.runInNewContext(fs.readFileSync(path.join(root, 'syntax-diagnostics.js'), 'utf8'), {
        module, Buffer, __dirname: root,
        setTimeout(callback) { const timer = { callback, cancelled: false }; timers.push(timer); return timer; },
        clearTimeout(timer) { if (timer) timer.cancelled = true; },
        require(name) {
            if (name === 'vscode') return vscode;
            if (name === 'path') return path;
            if (name === 'child_process') return childProcess;
            throw new Error(`Unexpected dependency: ${name}`);
        }
    });
    const context = { subscriptions: [] };
    module.exports.registerSyntaxDiagnostics(context);
    return { api: module.exports, calls, timers, events, values, messages, config, vscode, context };
}

function record(line, column, length, message) {
    return `${line}\t${column}\t${length}\t${Buffer.from(message).toString('base64')}\n`;
}

test('maps compiler positions to UTF-16 and rejects malformed output', () => {
    const { api } = setup();
    const diagnostics = api.parseDiagnostics(record(1, 2, 1, 'Erro de sintaxe'), '😀a?');
    assert.equal(diagnostics[0].range.start.character, 3);
    assert.equal(diagnostics[0].range.end.character, 4);
    assert.equal(diagnostics[0].message, 'Erro de sintaxe');
    assert.equal(diagnostics[0].source, 'Potigol');
    assert.throws(() => api.parseDiagnostics('unexpected output', 'a'), /Resposta inválida/);
    assert.throws(() => api.parseDiagnostics(record(2, 0, 1, 'erro'), 'a'), /Posição inválida/);
});

test('debounces edits, cancels stale checks and clears diagnostics on close', () => {
    const { events, timers, calls, values } = setup();
    const uri = { toString: () => 'file:///test.poti' };
    const document = { uri, languageId: 'potigol', version: 1, getText: () => 'escreva 1' };
    events.open(document);
    events.change({ document });
    assert.equal(timers[0].cancelled, true);
    timers[1].callback();
    assert.equal(calls[0].text, 'escreva 1');
    assert.deepEqual(Array.from(calls[0].args.slice(0, 2)), ['-cp', '/compiler/potigol.jar']);
    document.version = 2;
    events.change({ document });
    assert.equal(calls[0].killed, true);
    calls[0].callback(null, record(1, 0, 1, 'antigo'), '');
    assert.equal(values.has(uri.toString()), false);
    timers[2].callback();
    calls[1].callback(null, record(1, 0, 1, 'novo'), '');
    assert.equal(values.get(uri.toString())[0].message, 'novo');
    events.close(document);
    assert.equal(values.has(uri.toString()), false);
});

test('does not execute without configuration or workspace trust and reports failures', () => {
    const { events, timers, calls, messages, config, vscode } = setup();
    const document = { uri: { toString: () => 'file:///test.poti' }, languageId: 'potigol', version: 1, getText: () => '' };
    config.compilerJar = '';
    events.open(document);
    assert.match(messages[0], /compilerJar/);
    config.compilerJar = '/compiler/potigol.jar';
    vscode.workspace.isTrusted = false;
    events.open(document);
    assert.match(messages[1], /confie no workspace/);
    assert.equal(calls.length, 0);
    vscode.workspace.isTrusted = true;
    events.open(document);
    timers.at(-1).callback();
    calls[0].callback(new Error('JDK unavailable'), '', 'JDK unavailable');
    assert.match(messages.at(-1), /Falha ao verificar/);
});

const compilerJar = process.env.POTIGOL_TEST_JAR;
test('uses the real compiler parser without executing the program', { skip: !compilerJar }, () => {
    const helper = path.join(root, 'syntax-check', 'PotigolSyntaxCheck.java');
    const run = text => {
        const result = spawnSync('java', ['-cp', compilerJar, helper], {
            input: text, encoding: 'utf8', timeout: 30000
        });
        assert.ifError(result.error);
        assert.equal(result.status, 0, result.stderr);
        return result.stdout;
    };
    assert.equal(run('escreva 42\n'), '');
    assert.equal(run('a = leia_inteiro\nescreva a\n'), '');
    const invalid = run('se verdadeiro então\n  escreva 1\n');
    assert.match(invalid, /^3\t0\t0\t/);
    assert.match(run('escreva 1\nfim\n'), /^2\t0\t3\t/);
});
