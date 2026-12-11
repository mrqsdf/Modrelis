package fr.mrqsdf.modrelisbackend.collaboration;

import org.graalvm.polyglot.PolyglotException;
import org.junit.jupiter.api.Test;

import java.util.HexFormat;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class YjsRuntimeTest {
    // Independent Yjs v13 updates inserting text and setting distinct fields.
    private static final HexFormat HEX = HexFormat.of();
    private static final byte[] PRIORITY = HEX.parseHex(
            "01020a0004010b6465736372697074696f6e02c3a928010676616c7565730e6669656c643a5072696f726974790177044869676800");
    private static final byte[] STATUS = HEX.parseHex(
            "0102140004010b6465736372697074696f6e04f09f998228010676616c7565730c6669656c643a5374617475730177044f70656e00");

    @Test
    void mergesIndependentFieldUpdatesInBothOrdersAndPreservesUnicode() throws Exception {
        var runtime = new YjsRuntime();
        try {
            var card = runtime.create("", Map.of("title", "Card"), 255);
            var first = runtime.apply(runtime.apply(card, PRIORITY, 255, true), STATUS, 255, true);
            var second = runtime.apply(runtime.apply(card, STATUS, 255, true), PRIORITY, 255, true);
            assertEquals("é🙂", first.text());
            assertEquals(first.text(), second.text());
            assertEquals(Map.of("title", "Card", "field:Priority", "High", "field:Status", "Open"),
                    first.values());
            assertEquals(first.values(), second.values());

            var type = runtime.create("", Map.of("title", "Type"), 150);
            var project = runtime.create("", Map.of(), 0);
            assertThrows(PolyglotException.class, () -> runtime.apply(type, STATUS, 150, false));
            assertThrows(PolyglotException.class, () -> runtime.apply(project, STATUS, 0, false));

            var page = runtime.create("Original", Map.of("title", "Page"), 255);
            var updated = runtime.replacePageContent(page, "Updated page", "New content");
            var merged = runtime.apply(page, updated.state(), 255, false);
            assertEquals("New content", merged.text());
            assertEquals(Map.of("title", "Updated page"), merged.values());
        } finally {
            runtime.close();
        }
    }
}
