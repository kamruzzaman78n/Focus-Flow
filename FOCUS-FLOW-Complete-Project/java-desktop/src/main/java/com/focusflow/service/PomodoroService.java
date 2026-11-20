package com.focusflow.service;

import javafx.application.Platform;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

/**
 * Drift-free Pomodoro countdown service using wall-clock epoch timestamps
 * and ScheduledExecutorService + JavaFX Platform.runLater().
 */
public class PomodoroService {

    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread thread = new Thread(r, "focusflow-pomodoro-timer");
        thread.setDaemon(true);
        return thread;
    });

    private ScheduledFuture<?> activeTask;
    private long remainingMillis;
    private long targetEndEpochMillis;
    private boolean running = false;

    private final Consumer<String> onTickFormatted;
    private final Runnable onComplete;

    public PomodoroService(long initialSeconds, Consumer<String> onTickFormatted, Runnable onComplete) {
        this.remainingMillis = initialSeconds * 1000L;
        this.onTickFormatted = onTickFormatted;
        this.onComplete = onComplete;
    }

    public synchronized void start() {
        if (running || remainingMillis <= 0) {
            return;
        }
        running = true;
        targetEndEpochMillis = System.currentTimeMillis() + remainingMillis;

        activeTask = scheduler.scheduleAtFixedRate(() -> {
            long now = System.currentTimeMillis();
            long left = Math.max(0L, targetEndEpochMillis - now);
            remainingMillis = left;

            String formatted = formatMillis(left);
            Platform.runLater(() -> onTickFormatted.accept(formatted));

            if (left == 0L) {
                pause();
                Platform.runLater(onComplete);
            }
        }, 0, 200, TimeUnit.MILLISECONDS);
    }

    public synchronized void pause() {
        if (!running) {
            return;
        }
        running = false;
        remainingMillis = Math.max(0L, targetEndEpochMillis - System.currentTimeMillis());
        if (activeTask != null) {
            activeTask.cancel(false);
            activeTask = null;
        }
    }

    public synchronized void reset(long durationSeconds) {
        pause();
        remainingMillis = durationSeconds * 1000L;
        String formatted = formatMillis(remainingMillis);
        Platform.runLater(() -> onTickFormatted.accept(formatted));
    }

    public void shutdown() {
        pause();
        scheduler.shutdownNow();
    }

    private static String formatMillis(long millis) {
        long totalSeconds = (millis + 999L) / 1000L;
        long minutes = totalSeconds / 60L;
        long seconds = totalSeconds % 60L;
        return String.format("%02d:%02d", minutes, seconds);
    }
}
