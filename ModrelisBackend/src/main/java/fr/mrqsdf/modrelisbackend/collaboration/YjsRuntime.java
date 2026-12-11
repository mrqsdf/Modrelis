package fr.mrqsdf.modrelisbackend.collaboration;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;
import jakarta.annotation.PreDestroy;
import org.graalvm.polyglot.Context;
import org.graalvm.polyglot.Value;
import org.graalvm.polyglot.proxy.ProxyExecutable;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Map;

@Component
public class YjsRuntime {
    private static final HexFormat HEX = HexFormat.of();
    private static final Gson JSON = new Gson();

    private final Context context;
    private final Value runtime;

    public YjsRuntime() throws IOException {
        var resource = new ClassPathResource("collaboration/yjs-runtime.js");
        String source = resource.getContentAsString(StandardCharsets.UTF_8);

        context = Context.newBuilder("js").build();
        var random = new SecureRandom();

        try {
            context.getBindings("js").putMember("randomUInt",
                    (ProxyExecutable) args -> Integer.toUnsignedLong(random.nextInt()));

            context.eval("js", """
                    globalThis.crypto = {
                      getRandomValues(values) {
                        for (let i = 0; i < values.length; i++) {
                          values[i] = randomUInt();
                        }
                        return values;
                      }
                    };
                    """);
            context.eval("js", source);
            runtime = context.getBindings("js").getMember("ModrelisYjs");
        } catch (RuntimeException e) {
            context.close();
            throw e;
        }
    }

    public synchronized Snapshot create(String description, Map<String, String> values, int titleLimit) {
        return snapshot(runtime.invokeMember("create", description == null ? "" : description,
                JSON.toJson(values), titleLimit));
    }

    public synchronized Snapshot apply(Snapshot previous, byte[] patch, int titleLimit, boolean includeFields) {
        return snapshot(runtime.invokeMember(
                "apply", HEX.formatHex(previous.state()), HEX.formatHex(patch), titleLimit, includeFields));
    }

    synchronized Snapshot replacePageContent(Snapshot snapshot, String title, String description) {
        return snapshot(runtime.invokeMember("replacePageContent", HEX.formatHex(snapshot.state()), title, description));
    }

    private Snapshot snapshot(Value result) {
        return new Snapshot(
                HEX.parseHex(result.getMember("state").asString()),
                result.getMember("text").asString(),
                Map.copyOf(JSON.fromJson(result.getMember("values").asString(),
                        new TypeToken<Map<String, String>>() {})));
    }

    @PreDestroy
    synchronized void close() {
        context.close();
    }

    public record Snapshot(byte[] state, String text, Map<String, String> values) {}
}
