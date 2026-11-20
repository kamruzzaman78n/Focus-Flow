# FOCUS FLOW — Smart Productivity & Digital Wellness Desktop Application

University BSc Software Development Project built with **Java 21**, **JavaFX 21**, **Apache Maven**, **SQLite (JDBC)**, **Gson**, and **OpenPDF**.

## 1. Windows 10 / 11 Prerequisites & Verification (PowerShell)

Open **PowerShell** in Visual Studio Code (`Ctrl + ~`) and run:

```powershell
java -version
javac -version
mvn -version
code --list-extensions
```

Expected output:
- `java -version` and `javac -version` report **21.x.x**
- `mvn -version` reports **Apache Maven 3.9+** running on Java 21
- VS Code extensions include `vscjava.vscode-java-pack` (Extension Pack for Java)

## 2. Folder Structure

```text
focus-flow/
├── pom.xml
├── README.md
└── src/
    └── main/
        ├── java/
        │   └── com/
        │       └── focusflow/
        │           ├── Main.java
        │           ├── controller/
        │           ├── model/
        │           ├── service/
        │           │   └── PomodoroService.java
        │           ├── database/
        │           │   └── DatabaseManager.java
        │           └── util/
        └── resources/
            ├── fxml/
            ├── css/
            │   └── style.css
            ├── images/
            ├── icons/
            ├── fonts/
            └── music/
```

## 3. Build and Run Commands

From inside the `java-desktop` (or `focus-flow`) directory:

```powershell
# Compile and verify dependencies
mvn clean compile

# Launch the JavaFX 21 Desktop Window
mvn javafx:run
```

## 4. Environment Variable for Gemini Study Assistant

Never hardcode API keys in Java source files or SQLite tables. Configure in PowerShell before launching:

```powershell
$env:GEMINI_API_KEY="your_api_key_here"
mvn javafx:run
```
