const vscode = require('vscode');
const path = require('path');
const { execFile } = require('child_process');

function parseDiagnostics(output, text) {
    const lines = text.split(/\r\n|\r|\n/);
    if (!output.trim()) return [];
    return output.trimEnd().split(/\r?\n/).map(record => {
        const match = /^(\d+)\t(\d+)\t(\d+)\t([A-Za-z0-9+/]*={0,2})$/.exec(record);
        if (!match) throw new Error('Resposta inválida do analisador de sintaxe.');
        const line = Number(match[1]) - 1;
        const column = Number(match[2]);
        const length = Number(match[3]);
        if (!Number.isSafeInteger(line) || line < 0 || line >= lines.length ||
            !Number.isSafeInteger(column) || !Number.isSafeInteger(length)) {
            throw new Error('Posição inválida retornada pelo analisador de sintaxe.');
        }
        const codepoints = Array.from(lines[line]);
        const start = codepoints.slice(0, column).join('').length;
        const end = codepoints.slice(0, column + length).join('').length;
        const message = Buffer.from(match[4], 'base64').toString('utf8');
        if (!message) throw new Error('Mensagem vazia retornada pelo analisador de sintaxe.');
        const range = new vscode.Range(line, start, line, end);
        const diagnostic = new vscode.Diagnostic(range, message, vscode.DiagnosticSeverity.Error);
        diagnostic.source = 'Potigol';
        return diagnostic;
    });
}

function registerSyntaxDiagnostics(context) {
    const collection = vscode.languages.createDiagnosticCollection('potigol');
    const output = vscode.window.createOutputChannel('Potigol');
    const pending = new Map();
    const reported = new Set();
    let disposed = false;

    function report(message) {
        output.appendLine(message);
        if (reported.has(message)) return;
        reported.add(message);
        vscode.window.showWarningMessage(message, 'Abrir saída').then(choice => {
            if (choice === 'Abrir saída') output.show();
        });
    }

    function cancel(key) {
        const job = pending.get(key);
        if (!job) return;
        pending.delete(key);
        clearTimeout(job.timer);
        if (job.child) job.child.kill();
    }

    function schedule(document) {
        if (document.languageId !== 'potigol' || document.isClosed || disposed) return;
        const key = document.uri.toString();
        cancel(key);
        collection.delete(document.uri);
        if (vscode.workspace.isTrusted === false) {
            report('Diagnóstico Potigol desativado: confie no workspace para executar o analisador.');
            return;
        }
        const config = vscode.workspace.getConfiguration('potigol');
        const jar = config.get('compilerJar');
        if (typeof jar !== 'string' || !jar.trim()) {
            report('Diagnóstico Potigol desativado: configure potigol.compilerJar com o caminho do compilador.');
            return;
        }
        if (jar.includes('\0') || !path.isAbsolute(jar)) {
            report('Diagnóstico Potigol desativado: potigol.compilerJar deve ser um caminho absoluto.');
            return;
        }
        const java = config.get('javaPath');
        if (typeof java !== 'string' || !java.trim() || java.includes('\0')) {
            report('Diagnóstico Potigol desativado: configure potigol.javaPath com o executável do JDK.');
            return;
        }
        const job = { version: document.version };
        pending.set(key, job);
        job.timer = setTimeout(() => {
            const text = document.getText();
            const helper = path.join(__dirname, 'syntax-check', 'PotigolSyntaxCheck.java');
            job.child = execFile(java, ['-cp', jar, helper], {
                cwd: __dirname,
                timeout: 30000,
                maxBuffer: 1024 * 1024,
                windowsHide: true,
                encoding: 'utf8'
            }, (error, stdout, stderr) => {
                if (pending.get(key) !== job || disposed || document.isClosed ||
                    document.version !== job.version) return;
                pending.delete(key);
                if (error || job.inputError || stderr.trim()) {
                    output.appendLine(stderr || String(error || job.inputError));
                    report('Falha ao verificar a sintaxe Potigol. Confira o JDK, o JAR e a saída Potigol.');
                    return;
                }
                try {
                    collection.set(document.uri, parseDiagnostics(stdout, text));
                } catch (parseError) {
                    output.appendLine(String(parseError));
                    report('Falha ao interpretar os diagnósticos Potigol. Consulte a saída Potigol.');
                }
            });
            job.child.stdin.on('error', error => {
                job.inputError = error;
            });
            job.child.stdin.end(text, 'utf8');
        }, 700);
    }

    context.subscriptions.push(collection, output,
        vscode.workspace.onDidOpenTextDocument(schedule),
        vscode.workspace.onDidChangeTextDocument(event => schedule(event.document)),
        vscode.workspace.onDidCloseTextDocument(document => {
            cancel(document.uri.toString());
            collection.delete(document.uri);
        }),
        vscode.workspace.onDidChangeConfiguration(event => {
            if (!event.affectsConfiguration('potigol')) return;
            reported.clear();
            vscode.workspace.textDocuments.forEach(schedule);
        }),
        {
            dispose() {
                disposed = true;
                for (const key of pending.keys()) cancel(key);
            }
        }
    );
    if (vscode.workspace.onDidGrantWorkspaceTrust) {
        context.subscriptions.push(vscode.workspace.onDidGrantWorkspaceTrust(() => {
            reported.clear();
            vscode.workspace.textDocuments.forEach(schedule);
        }));
    }
    vscode.workspace.textDocuments.forEach(schedule);
}

module.exports = { registerSyntaxDiagnostics, parseDiagnostics };
