package edu.utdallas.quickdex.api;

import edu.utdallas.quickdex.Input;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.nio.channels.Channels;
import java.nio.channels.FileChannel;
import java.nio.channels.OverlappingFileLockException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.util.HashMap;
import java.util.Map;
import java.util.Properties;

/** One entry per shared URL with saved clicks or an outstanding deletion. */
final class SharedIndexFile implements Closeable {
    private static final String DELETED = "deleted";
    private final Path file;
    // A separate lock file keeps the same identity when the snapshot is replaced.
    private final FileChannel lockChannel;
    private Properties entries = new Properties();

    SharedIndexFile(Path path) throws IOException {
        file = path.toAbsolutePath().normalize();
        Files.createDirectories(file.getParent());
        lockChannel = FileChannel.open(file.resolveSibling(file.getFileName() + ".lock"),
                StandardOpenOption.CREATE, StandardOpenOption.WRITE);
        try {
            if (lockChannel.tryLock() == null) {
                throw new IOException("Another engine is using " + file);
            }
            try (InputStream input = Files.newInputStream(file)) {
                entries.load(input);
            } catch (NoSuchFileException firstRun) {
                return;
            }
            for (String url : entries.stringPropertyNames()) {
                if (!Input.isPageUrl(url) || (!isDeleted(url) && Integer.parseInt(entries.getProperty(url)) < 0)) {
                    throw new IOException("Invalid entry in " + file);
                }
            }
        } catch (IllegalArgumentException | OverlappingFileLockException e) {
            lockChannel.close();
            throw new IOException("Cannot open shared index state " + file, e);
        } catch (IOException e) {
            lockChannel.close();
            throw e;
        }
    }

    Map<String, Integer> savedClicks() {
        Map<String, Integer> counts = new HashMap<>();
        for (String url : entries.stringPropertyNames()) {
            if (!isDeleted(url)) counts.put(url, Integer.parseInt(entries.getProperty(url)));
        }
        return counts;
    }

    boolean isDeleted(String url) {
        return DELETED.equals(entries.getProperty(url));
    }

    void saveDeletion(String url) throws IOException {
        Properties next = (Properties) entries.clone();
        next.setProperty(url, DELETED);
        save(next);
    }

    void saveClicks(String url, int count) throws IOException {
        Properties next = (Properties) entries.clone();
        next.setProperty(url, Integer.toString(count));
        save(next);
    }

    void restorePages(Iterable<String> urls) throws IOException {
        Properties next = null;
        for (String url : urls) {
            if (isDeleted(url)) {
                if (next == null) next = (Properties) entries.clone();
                next.remove(url);
            }
        }
        if (next != null) save(next);
    }

    // Called under the shared index lock, before publishing the associated model change.
    private void save(Properties next) throws IOException {
        if (!lockChannel.isOpen()) throw new IOException("The state file is closed");
        Path temp = Files.createTempFile(file.getParent(), ".quickdex-", ".tmp");
        try {
            try (FileChannel output = FileChannel.open(temp, StandardOpenOption.WRITE)) {
                next.store(Channels.newOutputStream(output), "Cyberminer shared URL clicks and deletions");
                output.force(true);
            }
            Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            entries = next;
        } finally {
            Files.deleteIfExists(temp);
        }
    }

    @Override
    public void close() throws IOException {
        lockChannel.close();
    }
}
