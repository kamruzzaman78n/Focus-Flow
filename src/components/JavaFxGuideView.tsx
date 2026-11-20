import React, { useState } from 'react';
import { Check, Copy, FileCode, GraduationCap, Terminal } from 'lucide-react';

const POWERSHELL_VERIFY_CMDS = `# Step 1: Open PowerShell in VS Code (Ctrl + ~) on Windows 10/11
java -version
javac -version
mvn -version
code --list-extensions

# Step 2: Create Focus Flow Maven project folder structure
mkdir FOCUS-FLOW
cd FOCUS-FLOW
mkdir -Force src/main/java/com/focusflow/controller
mkdir -Force src/main/java/com/focusflow/model
mkdir -Force src/main/java/com/focusflow/service
mkdir -Force src/main/java/com/focusflow/database
mkdir -Force src/main/java/com/focusflow/util
mkdir -Force src/main/resources/fxml
mkdir -Force src/main/resources/css
mkdir -Force src/main/resources/images
mkdir -Force src/main/resources/icons
mkdir -Force src/main/resources/fonts
mkdir -Force src/main/resources/music

# Step 3: Build & Launch the First JavaFX 21 Window
mvn clean compile
mvn javafx:run`;

const POM_XML_CODE = `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <groupId>com.focusflow</groupId>
    <artifactId>focus-flow</artifactId>
    <version>1.0.0</version>
    <name>Focus Flow</name>

    <properties>
        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
        <maven.compiler.source>21</maven.compiler.source>
        <maven.compiler.target>21</maven.compiler.target>
        <javafx.version>21.0.4</javafx.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.openjfx</groupId>
            <artifactId>javafx-controls</artifactId>
            <version>\${javafx.version}</version>
        </dependency>
        <dependency>
            <groupId>org.openjfx</groupId>
            <artifactId>javafx-fxml</artifactId>
            <version>\${javafx.version}</version>
        </dependency>
        <dependency>
            <groupId>org.openjfx</groupId>
            <artifactId>javafx-media</artifactId>
            <version>\${javafx.version}</version>
        </dependency>
        <dependency>
            <groupId>org.xerial</groupId>
            <artifactId>sqlite-jdbc</artifactId>
            <version>3.46.1.0</version>
        </dependency>
        <dependency>
            <groupId>com.google.code.gson</groupId>
            <artifactId>gson</artifactId>
            <version>2.11.0</version>
        </dependency>
        <dependency>
            <groupId>com.github.librepdf</groupId>
            <artifactId>openpdf</artifactId>
            <version>2.0.3</version>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-compiler-plugin</artifactId>
                <version>3.13.0</version>
                <configuration>
                    <release>21</release>
                </configuration>
            </plugin>
            <plugin>
                <groupId>org.openjfx</groupId>
                <artifactId>javafx-maven-plugin</artifactId>
                <version>0.0.8</version>
                <configuration>
                    <mainClass>com.focusflow.Main</mainClass>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>`;

const MAIN_JAVA_CODE = `// File Path: FOCUS-FLOW/src/main/java/com/focusflow/Main.java
package com.focusflow;

import javafx.application.Application;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.layout.BorderPane;
import javafx.scene.layout.VBox;
import javafx.stage.Stage;

public class Main extends Application {

    @Override
    public void start(Stage primaryStage) {
        BorderPane root = new BorderPane();
        root.setStyle("-fx-background-color: #0b1120;");

        VBox centerCard = new VBox(16);
        centerCard.setAlignment(Pos.CENTER);
        centerCard.setPadding(new Insets(40));

        Label title = new Label("FOCUS FLOW — Desktop Environment Ready");
        title.setStyle("-fx-text-fill: #f8fafc; -fx-font-size: 26px; -fx-font-weight: bold;");

        Label status = new Label("Java " + System.getProperty("java.version") + " | JavaFX 21 | Maven Configured");
        status.setStyle("-fx-text-fill: #94a3b8; -fx-font-size: 14px;");

        Button verifyBtn = new Button("Verify JavaFX Event Thread");
        verifyBtn.setStyle("-fx-background-color: #4f46e5; -fx-text-fill: white; -fx-font-weight: bold; -fx-padding: 10 22; -fx-background-radius: 8;");
        verifyBtn.setOnAction(e -> status.setText("Phase 1 Passed: JavaFX Application Thread Responded Successfully!"));

        centerCard.getChildren().addAll(title, status, verifyBtn);
        root.setCenter(centerCard);

        Scene scene = new Scene(root, 1024, 680);
        primaryStage.setTitle("Focus Flow — Smart Productivity & Digital Wellness");
        primaryStage.setScene(scene);
        primaryStage.show();
    }

    public static void main(String[] args) {
        launch(args);
    }
}`;

const PHASES_ROADMAP = [
  {
    phase: 'Phase 1',
    title: 'Environment Verification & First JavaFX 21 Window',
    objective: 'Verify JDK 21, Apache Maven, and VS Code Java extensions on Windows 10/11, configure pom.xml, and open the initial styled desktop stage.',
    files: 'pom.xml · src/main/java/com/focusflow/Main.java · README.md',
  },
  {
    phase: 'Phase 2',
    title: 'Main MVC Shell, FXML Navigation & Dark/Light CSS',
    objective: 'Build BorderPane sidebar + top breadcrumb bar + view switcher with JavaFX CSS variables.',
    files: 'controller/MainController.java · resources/fxml/MainLayout.fxml · resources/css/style.css',
  },
  {
    phase: 'Phase 3',
    title: 'Drift-Free Timestamp Pomodoro Service',
    objective: 'Implement ScheduledExecutorService + Platform.runLater() computing remainingMillis = targetEpoch - System.currentTimeMillis().',
    files: 'service/PomodoroService.java · controller/PomodoroController.java',
  },
  {
    phase: 'Phase 4',
    title: 'Royalty-Free Local Audio Studio',
    objective: 'Integrate javafx.scene.media.MediaPlayer with volume slider and automatic session-end pause.',
    files: 'service/AudioStudioService.java · resources/music/*.wav',
  },
  {
    phase: 'Phase 5',
    title: 'SQLite 10-Table Schema & Task Manager DAO',
    objective: 'Initialize focusflow.db with foreign keys, PreparedStatement CRUD, and transaction rollback protection.',
    files: 'database/DatabaseManager.java · database/TaskDAO.java · model/Task.java',
  },
  {
    phase: 'Phase 6',
    title: 'Safe Windows Hosts-File Website Blocker',
    objective: 'Backup drivers\\etc\\hosts to hosts.focusflow.bak, request UAC elevation, and edit only FOCUS_FLOW_MANAGED markers.',
    files: 'service/WindowsHostsBlockerService.java · service/BlockerPlatformStrategy.java',
  },
  {
    phase: 'Phase 7–10',
    title: 'Calendar, Habits, Goals, OpenPDF Analytics, Study Coach & jpackage',
    objective: 'Complete calendar/habit/goal modules, OpenPDF report export, HTTP client with offline fallback, and Windows .exe packaging via jpackage.',
    files: 'service/PdfReportService.java · service/GeminiStudyService.java · jpackage build script',
  },
];

export const JavaFxGuideView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'phase1' | 'roadmap' | 'bsc-report'>('phase1');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyBlock = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Java 21 &amp; JavaFX 21 VS Code Blueprint + BSc Report
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Beginner-friendly Windows 10/11 setup, copy-ready Maven JavaFX source files (also saved
            in <code className="font-mono">/java-desktop</code>), and BSc Software Development
            documentation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/FOCUS-FLOW-Complete-Project.zip"
            download="FOCUS-FLOW-Complete-Project.zip"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Download Project ZIP</span>
          </a>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('phase1')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'phase1'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Phase 1 Setup &amp; Code
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('roadmap')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'roadmap'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Phases 1–10 Architecture
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bsc-report')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'bsc-report'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              26-Section BSc Thesis Guide
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'phase1' && (
        <div className="space-y-6">
          {/* Step 1 PowerShell Verification */}
          <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  01. Verify Java 21, Maven &amp; VS Code on Windows 10/11 (PowerShell)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => copyBlock('ps', POWERSHELL_VERIFY_CMDS)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {copiedId === 'ps' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'ps' ? 'Copied' : 'Copy Commands'}</span>
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Install <strong>JDK 21 (Temurin or Oracle)</strong>, <strong>Apache Maven 3.9+</strong>
              , and the <strong>Extension Pack for Java</strong> (`vscjava.vscode-java-pack`) inside
              Visual Studio Code. Open the integrated PowerShell terminal (`Ctrl + ~`) and run:
            </p>

            <pre className="p-4 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed">
              {POWERSHELL_VERIFY_CMDS}
            </pre>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-400 pt-2">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <strong className="text-slate-900 dark:text-slate-100 block">
                  Expected Output:
                </strong>
                <p>• java -version &amp; javac -version display version 21.0.x</p>
                <p>• mvn -version shows Apache Maven 3.9.x using Java 21</p>
                <p>• mvn javafx:run opens a 1024x680 dark navy desktop window</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <strong className="text-slate-900 dark:text-slate-100 block">
                  Common Beginner Errors &amp; Solutions:
                </strong>
                <p>
                  • <em>&quot;mvn is not recognized&quot;</em>: Add Maven&apos;s{' '}
                  <code className="font-mono">bin</code> folder to Windows System PATH and restart
                  VS Code.
                </p>
                <p>
                  • <em>&quot;JavaFX runtime components are missing&quot;</em>: Always launch via{' '}
                  <code className="font-mono">mvn javafx:run</code> so the JavaFX Maven plugin sets
                  module-path automatically.
                </p>
              </div>
            </div>
          </section>

          {/* pom.xml */}
          <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  02. Exact File: FOCUS-FLOW/pom.xml
                </h2>
              </div>
              <button
                type="button"
                onClick={() => copyBlock('pom', POM_XML_CODE)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {copiedId === 'pom' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'pom' ? 'Copied' : 'Copy pom.xml'}</span>
              </button>
            </div>
            <pre className="p-4 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed max-h-96">
              {POM_XML_CODE}
            </pre>
          </section>

          {/* Main.java */}
          <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  03. Exact File: FOCUS-FLOW/src/main/java/com/focusflow/Main.java
                </h2>
              </div>
              <button
                type="button"
                onClick={() => copyBlock('main', MAIN_JAVA_CODE)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {copiedId === 'main' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'main' ? 'Copied' : 'Copy Main.java'}</span>
              </button>
            </div>
            <pre className="p-4 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed">
              {MAIN_JAVA_CODE}
            </pre>
          </section>
        </div>
      )}

      {activeTab === 'roadmap' && (
        <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
          {PHASES_ROADMAP.map((item) => (
            <div key={item.phase} className="py-4 space-y-1">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.phase}: {item.title}
                </h3>
                <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                  {item.files}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.objective}
              </p>
            </div>
          ))}
        </section>
      )}

      {activeTab === 'bsc-report' && (
        <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              University BSc Software Development Report Structure (26 Academic Sections)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <strong className="text-slate-900 dark:text-slate-100 block">
                Chapters 1–9: Problem Formulation &amp; Requirements
              </strong>
              <p>1. Project Title: Focus Flow — Smart Productivity &amp; Digital Wellness Suite</p>
              <p>2–6. Abstract, Introduction, Problem Statement, Motivation, Objectives</p>
              <p>7–8. Scope (Windows 10/11 primary, modular OS blocker interface) &amp; Related Systems</p>
              <p>9–11. Hardware/Software Requirements, Functional (16 modules) &amp; Non-Functional Requirements</p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <strong className="text-slate-900 dark:text-slate-100 block">
                Chapters 12–18: MVC Architecture &amp; 10-Table ER Schema
              </strong>
              <p>12. Layered MVC Architecture (Controller, Service, DAO, SQLite)</p>
              <p>13–15. Use Case, Pomodoro Activity, and OOP Class Diagrams</p>
              <p>16. ER Diagram: Users (1:N) Tasks, Sessions, Habits, Goals, Notes + Settings, Achievements, BlockedWebsites, DailyStatistics</p>
              <p>17–18. Level-0/Level-1 Data Flow Diagrams &amp; Dark/Light UI Wireframes</p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 md:col-span-2">
              <strong className="text-slate-900 dark:text-slate-100 block">
                Chapters 19–26: Verification, Limitations &amp; User Manual
              </strong>
              <p>
                19–21. Implementation Details (Timestamp drift elimination, SQLite ACID transactions,
                PreparedStatement SQL-injection prevention), Unit/Integration Test Cases, and
                Observed Results.
              </p>
              <p>
                22–26. Honest Limitations (hosts-file scope vs. DNS-over-HTTPS / mobile apps),
                Future macOS/Linux `/etc/hosts` adapters, Conclusion, IEEE References, and Step-by-Step
                Student User Manual.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
