#!/bin/zsh
set -eu
cd -- "${0:A:h}"
exec python3 - <<'PY'
import os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import webbrowser
os.chdir("web/dist")
httpd=ThreadingHTTPServer(("127.0.0.1",0),SimpleHTTPRequestHandler)
address=f"http://127.0.0.1:{httpd.server_port}/"
print("Taktatlas Berlin", address, flush=True)
print("Stoppen / Stop: Ctrl+C",flush=True)
webbrowser.open(address)
try:httpd.serve_forever()
except KeyboardInterrupt:pass
finally:httpd.server_close()
PY
