import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.antlr.v4.runtime.BaseErrorListener;
import org.antlr.v4.runtime.CharStreams;
import org.antlr.v4.runtime.CommonTokenStream;
import org.antlr.v4.runtime.RecognitionException;
import org.antlr.v4.runtime.Recognizer;
import org.antlr.v4.runtime.Token;
import br.edu.ifrn.potigol.parser.potigolLexer;
import br.edu.ifrn.potigol.parser.potigolParser;

public class PotigolSyntaxCheck {
    private static void report(int line, int column, int length, String message) {
        String encoded = Base64.getEncoder().encodeToString(message.getBytes(StandardCharsets.UTF_8));
        System.out.println(line + "\t" + column + "\t" + length + "\t" + encoded);
    }

    public static void main(String[] args) throws Exception {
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
        potigolLexer lexer = new potigolLexer(CharStreams.fromStream(System.in, StandardCharsets.UTF_8));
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
        }
    }
}
