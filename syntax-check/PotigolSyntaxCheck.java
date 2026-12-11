import java.io.IOException;
import java.io.InputStreamReader;
import java.io.Reader;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.antlr.v4.runtime.BaseErrorListener;
import org.antlr.v4.runtime.CharStreams;
import org.antlr.v4.runtime.CommonTokenStream;
import org.antlr.v4.runtime.RecognitionException;
import org.antlr.v4.runtime.Recognizer;
import org.antlr.v4.runtime.Token;
import org.antlr.v4.runtime.tree.ParseTreeWalker;
import br.edu.ifrn.potigol.Compilador;
import br.edu.ifrn.potigol.Listener;
import br.edu.ifrn.potigol.parser.potigolLexer;
import br.edu.ifrn.potigol.parser.potigolParser;

public class PotigolSyntaxCheck {
    private static void report(int line, int column, int length, String message) {
        String encoded = Base64.getEncoder().encodeToString(message.getBytes(StandardCharsets.UTF_8));
        System.out.println(line + "\t" + column + "\t" + length + "\t" + encoded);
    }

    private static String readInput() throws IOException {
        StringBuilder builder = new StringBuilder();
        char[] buffer = new char[4096];
        try (Reader reader = new InputStreamReader(System.in, StandardCharsets.UTF_8)) {
            int length;
            while ((length = reader.read(buffer)) >= 0) {
                builder.append(buffer, 0, length);
            }
        }
        return builder.toString();
    }

    private static String translateCompilerError(String message) throws Exception {
        if (message == null || message.isBlank()) {
            return "Erro de validação semântica do Potigol.";
        }
        Class<?> errosClass = Class.forName("br.edu.ifrn.potigol.Erros$");
        Object module = errosClass.getField("MODULE$").get(null);
        Method traduzir = errosClass.getMethod("traduzir", String.class);
        return (String) traduzir.invoke(module, message);
    }

    private static int parseLine(String message) {
        Matcher matcher = Pattern.compile("(?i)\\bline\\s+(\\d+)\\b").matcher(message);
        if (matcher.find()) {
            return Integer.parseInt(matcher.group(1));
        }
        return 1;
    }

    private static int parseColumn(String message) {
        Matcher matcher = Pattern.compile("(?i)\\bcolumn\\s+(\\d+)\\b").matcher(message);
        if (matcher.find()) {
            return Integer.parseInt(matcher.group(1));
        }
        return 0;
    }

    private static int parseLength(String message) {
        Matcher matcher = Pattern.compile("(?i)\\bvalue\\s+([A-Za-z_][A-Za-z0-9_]*)\\b").matcher(message);
        if (matcher.find()) {
            return matcher.group(1).length();
        }
        matcher = Pattern.compile("(?i)\\b[A-Za-z_][A-Za-z0-9_]*\\b").matcher(message);
        if (matcher.find()) {
            return matcher.group(0).length();
        }
        return 1;
    }

    private static void validateSemantic(String text) throws Exception {
        potigolLexer lexer = new potigolLexer(CharStreams.fromString(text));
        CommonTokenStream tokens = new CommonTokenStream(lexer);
        potigolParser parser = new potigolParser(tokens);
        Listener listener = new Listener();
        ParseTreeWalker.DEFAULT.walk(listener, parser.prog());
        String generated = listener.getSaida();

        Compilador compilador = new Compilador(false, false);
        Method avaliar = Compilador.class.getMethod("avaliar", String.class);
        Object result = avaliar.invoke(compilador, generated);
        Object isSuccess = result.getClass().getMethod("isSuccess").invoke(result);
        if (Boolean.TRUE.equals(isSuccess)) {
            return;
        }

        Object failed = result.getClass().getMethod("failed").invoke(result);
        Object failure = failed.getClass().getMethod("get").invoke(failed);
        String rawMessage = failure.toString();
        String translated = translateCompilerError(rawMessage);
        report(parseLine(rawMessage), parseColumn(rawMessage), parseLength(rawMessage), translated);
    }

    public static void main(String[] args) throws Exception {
        String text = readInput();
        BaseErrorListener errors = new BaseErrorListener() {
            @Override
            public void syntaxError(Recognizer<?, ?> recognizer, Object offendingSymbol, int line,
                    int column, String message, RecognitionException exception) {
                int length = 1;
                if (offendingSymbol instanceof Token) {
                    Token token = (Token) offendingSymbol;
                    if (token.getType() == Token.EOF) {
                        length = 0;
                    } else if (token.getText() != null) {
                        length = token.getText().codePointCount(0, token.getText().length());
                    }
                }
                report(line, column, length, message);
            }
        };
        potigolLexer lexer = new potigolLexer(CharStreams.fromString(text));
        lexer.removeErrorListeners();
        lexer.addErrorListener(errors);
        potigolParser parser = new potigolParser(new CommonTokenStream(lexer));
        parser.removeErrorListeners();
        parser.addErrorListener(errors);
        parser.prog();
        Token remaining = parser.getCurrentToken();
        if (remaining.getType() != Token.EOF) {
            report(remaining.getLine(), remaining.getCharPositionInLine(),
                    remaining.getText().codePointCount(0, remaining.getText().length()),
                    "Token inesperado: " + remaining.getText());
            return;
        }
        validateSemantic(text);
    }
}
