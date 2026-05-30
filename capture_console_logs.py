import os
import subprocess
import time
import http.server
import socketserver
import threading
import sys

PORT = 8012
DIRECTORY = "."

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)
    def log_message(self, format, *args):
        # Suppress request logging to keep output clean
        pass

def start_server():
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"Serving at port {PORT}")
        httpd.serve_forever()

def main():
    sys.stdout.reconfigure(encoding='utf-8')
    
    # Start server in a separate thread
    server_thread = threading.Thread(target=start_server, daemon=True)
    server_thread.start()
    time.sleep(1) # wait for server to start
    
    # Path to Edge
    edge_paths = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"
    ]
    edge_exe = None
    for p in edge_paths:
        if os.path.exists(p):
            edge_exe = p
            break
            
    if not edge_exe:
        print("Microsoft Edge executable not found in standard paths.")
        return
        
    print(f"Found Edge: {edge_exe}")
    
    # Setup log directory
    profile_dir = os.path.abspath("scratch/edge_profile")
    if not os.path.exists(profile_dir):
        os.makedirs(profile_dir)
        
    log_file = os.path.join(profile_dir, "chrome_debug.log")
    if os.path.exists(log_file):
        try:
            os.remove(log_file)
        except Exception:
            pass
            
    # Launch Edge in headless mode with logging enabled
    cmd = [
        edge_exe,
        "--headless",
        "--disable-gpu",
        "--enable-logging",
        "--log-level=0",
        f"--user-data-dir={profile_dir}",
        f"http://localhost:{PORT}/index.html"
    ]
    
    print("Launching Edge...")
    process = subprocess.Popen(cmd)
    
    # Wait for the page to load and execute JS
    time.sleep(5)
    
    # Terminate Edge
    print("Closing Edge...")
    process.terminate()
    try:
        process.wait(timeout=2)
    except subprocess.TimeoutExpired:
        process.kill()
        
    # Read and print the log file
    if os.path.exists(log_file):
        print("\n--- Console Logs & Debug Output ---")
        with open(log_file, "r", encoding="utf-8", errors="ignore") as f:
            log_content = f.read()
            # Filter and print relevant JS logs (errors, console messages)
            for line in log_content.splitlines():
                if "CONSOLE" in line or "Error" in line or "Exception" in line or "Uncaught" in line:
                    print(line)
    else:
        print("No log file found. Logging might not have been captured.")

if __name__ == "__main__":
    main()
