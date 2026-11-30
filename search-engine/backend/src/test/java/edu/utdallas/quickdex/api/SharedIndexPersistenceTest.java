package edu.utdallas.quickdex.api;

import static org.junit.jupiter.api.Assertions.*;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class SharedIndexPersistenceTest {
    @TempDir Path dir;
    private final HttpClient client = HttpClient.newHttpClient();
    private EngineServer server;

    private HttpResponse<String> call(String method, String path, String body) throws Exception {
        URI uri = URI.create("http://localhost:" + server.port() + path);
        return client.send(HttpRequest.newBuilder(uri)
                .method(method, HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }

    private void start() throws Exception {
        server = EngineServer.start(0, null, dir.resolve("state.properties"));
    }

    @Test
    void deletionAndClickRankingSurviveRestartAndManualReadditionStartsFresh() throws Exception {
        String clicked = "https://en.wikipedia.org/wiki/Software_design";
        String deleted = "https://en.wikipedia.org/wiki/Software_architecture";
        String clickQuery = "?url=" + URLEncoder.encode(clicked, StandardCharsets.UTF_8);
        String deleteQuery = "?url=" + URLEncoder.encode(deleted, StandardCharsets.UTF_8);
        start();
        try {
            assertTrue(call("POST", "/click" + clickQuery, "").body().contains("\"clicks\":1"));
            assertTrue(call("POST", "/click" + deleteQuery, "").body().contains("\"clicks\":1"));
            assertEquals(200, call("DELETE", "/pages" + deleteQuery, "").statusCode());
        } finally {
            server.stop();
        }
        start();
        try {
            String first = call("GET", "/search?q=software&order=clicks&limit=1", "").body();
            assertTrue(first.contains("\"url\":\"" + clicked + "\""), first);
            assertTrue(call("POST", "/click" + clickQuery, "").body().contains("\"clicks\":2"));
            assertTrue(call("POST", "/pages?source=online", deleted + " Software architecture").body().contains("\"added\":0"));
            assertEquals(404, call("POST", "/click" + deleteQuery, "").statusCode());
            assertFalse(call("GET", "/search?q=software&limit=1000", "").body().contains("\"url\":\"" + deleted + "\""));
            assertTrue(call("POST", "/pages", deleted + " Software architecture").body().contains("\"added\":1"));
            assertTrue(call("POST", "/click" + deleteQuery, "").body().contains("\"clicks\":1"));
        } finally {
            server.stop();
        }
        start();
        try {
            assertTrue(call("POST", "/click" + deleteQuery, "").body().contains("\"clicks\":2"));
        } finally {
            server.stop();
        }
    }

    @Test
    void failedWritesLeaveTheLiveIndexAndSavedCountsIntact() throws Exception {
        start();
        Path file = dir.resolve("state.properties");
        String query = "?url=https://en.wikipedia.org/wiki/Software_design";
        try {
            assertTrue(call("POST", "/click" + query, "").body().contains("\"clicks\":1"));
            Path original = Files.move(file, dir.resolve("original"));
            Files.createDirectory(file); // A snapshot cannot atomically replace a directory.
            assertEquals(503, call("POST", "/click" + query, "").statusCode());
            assertEquals(503, call("DELETE", "/pages" + query, "").statusCode());
            Files.delete(file);
            Files.move(original, file);
            assertTrue(call("POST", "/click" + query, "").body().contains("\"clicks\":2"));
        } finally {
            server.stop();
        }
    }
}
