package com.focusflow;

import com.focusflow.database.DatabaseManager;
import com.focusflow.service.PomodoroService;
import javafx.application.Application;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.layout.BorderPane;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.Region;
import javafx.scene.layout.VBox;
import javafx.stage.Stage;

import java.net.URL;

/**
 * Focus Flow — Smart Productivity & Digital Wellness Desktop Application.
 * Entry point verifying Java 21, JavaFX 21, SQLite JDBC, and Timestamp Pomodoro Timer.
 */
public class Main extends Application {

    private PomodoroService pomodoroService;

    @Override
    public void start(Stage primaryStage) {
        DatabaseManager.initializeDatabase();

        BorderPane root = new BorderPane();
        root.getStyleClass().add("app-root");

        // Left Sidebar Navigation
        VBox sidebar = new VBox(10);
        sidebar.setPadding(new Insets(24, 16, 24, 16));
        sidebar.setPrefWidth(250);
        sidebar.getStyleClass().add("sidebar");

        Label brandTitle = new Label("Focus Flow");
        brandTitle.getStyleClass().add("brand-title");

        Label navDashboard = new Label("Dashboard");
        navDashboard.getStyleClass().add("nav-item-active");
        Label navPomodoro = new Label("Pomodoro Timer");
        navPomodoro.getStyleClass().add("nav-item");
        Label navTasks = new Label("Task Manager");
        navTasks.getStyleClass().add("nav-item");
        Label navBlocker = new Label("Website Blocker");
        navBlocker.getStyleClass().add("nav-item");
        Label navAnalytics = new Label("Analytics & PDF");
        navAnalytics.getStyleClass().add("nav-item");

        sidebar.getChildren().addAll(
                brandTitle,
                navDashboard,
                navPomodoro,
                navTasks,
                navBlocker,
                navAnalytics
        );

        // Top Header Bar
        HBox topBar = new HBox(16);
        topBar.setAlignment(Pos.CENTER_LEFT);
        topBar.setPadding(new Insets(16, 28, 16, 28));
        topBar.getStyleClass().add("top-bar");

        Label breadcrumb = new Label("Focus Flow / Workspace / Phase 1 Verified");
        breadcrumb.getStyleClass().add("breadcrumb-label");

        Region spacer = new Region();
        HBox.setHgrow(spacer, Priority.ALWAYS);

        Label runtimeInfo = new Label("Java " + System.getProperty("java.version") + " · SQLite Ready");
        runtimeInfo.getStyleClass().add("meta-label");

        topBar.getChildren().addAll(breadcrumb, spacer, runtimeInfo);

        // Main Workspace Content
        VBox content = new VBox(20);
        content.setPadding(new Insets(32));
        content.setAlignment(Pos.TOP_LEFT);

        Label welcomeHeading = new Label("Welcome back to Focus Flow");
        welcomeHeading.getStyleClass().add("page-heading");

        Label subtitle = new Label(
                "JavaFX 21 desktop stage, dark navy stylesheet, SQLite focusflow.db schema, and ScheduledExecutorService timer are active."
        );
        subtitle.setWrapText(true);
        subtitle.getStyleClass().add("body-muted");

        // Live Timestamp-Accurate Pomodoro Preview Card
        VBox timerCard = new VBox(16);
        timerCard.setPadding(new Insets(24));
        timerCard.getStyleClass().add("surface-card");

        Label timerTitle = new Label("Smart Pomodoro Session (Timestamp-Accurate)");
        timerTitle.getStyleClass().add("card-title");

        Label countdownLabel = new Label("25:00");
        countdownLabel.getStyleClass().add("timer-readout");

        pomodoroService = new PomodoroService(25 * 60, formatted -> countdownLabel.setText(formatted), () -> {
            countdownLabel.setText("00:00");
        });

        Button startBtn = new Button("Start Focus");
        startBtn.getStyleClass().add("primary-btn");
        startBtn.setOnAction(e -> pomodoroService.start());

        Button pauseBtn = new Button("Pause");
        pauseBtn.getStyleClass().add("secondary-btn");
        pauseBtn.setOnAction(e -> pomodoroService.pause());

        Button resetBtn = new Button("Reset");
        resetBtn.getStyleClass().add("secondary-btn");
        resetBtn.setOnAction(e -> pomodoroService.reset(25 * 60));

        HBox controls = new HBox(12, startBtn, pauseBtn, resetBtn);
        timerCard.getChildren().addAll(timerTitle, countdownLabel, controls);

        content.getChildren().addAll(welcomeHeading, subtitle, timerCard);

        BorderPane centerWrapper = new BorderPane();
        centerWrapper.setTop(topBar);
        centerWrapper.setCenter(content);

        root.setLeft(sidebar);
        root.setCenter(centerWrapper);

        Scene scene = new Scene(root, 1200, 760);
        URL cssUrl = getClass().getResource("/css/style.css");
        if (cssUrl != null) {
            scene.getStylesheets().add(cssUrl.toExternalForm());
        }

        primaryStage.setTitle("Focus Flow — Smart Productivity & Digital Wellness");
        primaryStage.setMinWidth(960);
        primaryStage.setMinHeight(640);
        primaryStage.setScene(scene);
        primaryStage.show();
    }

    @Override
    public void stop() {
        if (pomodoroService != null) {
            pomodoroService.shutdown();
        }
    }

    public static void main(String[] args) {
        launch(args);
    }
}
