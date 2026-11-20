import os
from flask import Flask, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
from app.models.database import init_db
from app.routes.api_routes import api_bp

load_dotenv()

def create_app():
    app = Flask(__name__, static_folder="../dist", static_url_path="")
    CORS(app)

    # Initialize SQLite database
    init_db()

    # Register API routes
    app.register_blueprint(api_bp, url_prefix='/api')

    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve_frontend(path):
        if path and os.path.exists(os.path.join(app.static_folder, path)):
            return send_from_directory(app.static_folder, path)
        return send_from_directory(app.static_folder, 'index.html')

    return app

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    app = create_app()
    print(f"Focus Flow Flask Backend running on http://127.0.0.1:{port}")
    app.run(host="0.0.0.0", port=port, debug=True)
