"""POLYMAT local gateway candidate. Python 3 standard library only."""
import os, json, hmac, time, threading, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
TOKEN=os.environ.get("DAKI_GATEWAY_TOKEN","")
ORIGIN=os.environ.get("DAKI_ALLOWED_ORIGIN","")
MODEL=os.environ.get("DAKI_OLLAMA_MODEL","qwen2.5:0.5b")
PATH="/v1/polymat"
LOCK=threading.BoundedSemaphore(1)
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,status,data):
        body=json.dumps(data,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header("Vary","Origin")
        if self.headers.get("Origin")==ORIGIN:
            self.send_header("Access-Control-Allow-Origin",ORIGIN)
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def allowed(self):
        return self.headers.get("Origin") in (None,ORIGIN) and hmac.compare_digest(self.headers.get("Authorization","").encode(),("Bearer "+TOKEN).encode())
    def do_OPTIONS(self):
        if self.path not in (PATH,PATH+"/status") or self.headers.get("Origin")!=ORIGIN:
            return self.reply(403,{"error":"forbidden"})
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin",ORIGIN)
        self.send_header("Access-Control-Allow-Methods","GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers","Authorization, Content-Type")
        self.send_header("Vary","Origin")
        self.end_headers()
    def do_GET(self):
        if not self.allowed(): return self.reply(403,{"error":"forbidden"})
        if self.path!=PATH+"/status": return self.reply(404,{"error":"not found"})
        self.reply(200,{"schema":"polymat-gateway-status/1","provider":"ollama"})
    def do_POST(self):
        if not self.allowed(): return self.reply(403,{"error":"forbidden"})
        if self.path!=PATH: return self.reply(404,{"error":"not found"})
        try:
            n=int(self.headers.get("Content-Length","0"))
            if not 0<n<=32768: return self.reply(413,{"error":"size"})
            d=json.loads(self.rfile.read(n))
            q=d["question"]
            if not isinstance(q,str) or not 0<len(q)<=2000: raise ValueError()
        except (ValueError,KeyError,TypeError):
            return self.reply(400,{"error":"invalid request"})
        if not LOCK.acquire(False): return self.reply(429,{"error":"busy"})
        try:
            messages=[{"role":"system","content":"Ты DAKI, интерфейс POLYMAT. Отвечай по-русски, различай факты и гипотезы, не утверждай непроверенные действия."}]
            for item in d.get("history",[])[-4:]:
                if isinstance(item,dict) and item.get("role") in ("user","assistant") and isinstance(item.get("content"),str):
                    messages.append({"role":item["role"],"content":item["content"][:3000]})
            messages.append({"role":"user","content":q})
            req=urllib.request.Request("http://127.0.0.1:11434/api/chat",data=json.dumps({"model":MODEL,"messages":messages,"stream":False,"options":{"num_predict":512}}).encode(),headers={"Content-Type":"application/json"})
            with urllib.request.urlopen(req,timeout=25) as response:
                answer=json.loads(response.read(262144))["message"]["content"]
            if not isinstance(answer,str) or not answer.strip(): raise ValueError()
            self.reply(200,{"answer":answer[:12000]})
        except Exception:
            self.reply(502,{"error":"local model unavailable"})
        finally: LOCK.release()
if __name__=="__main__":
    if len(TOKEN)<32 or not ORIGIN.startswith("https://"):
        raise SystemExit("Set DAKI_GATEWAY_TOKEN (32+ characters) and DAKI_ALLOWED_ORIGIN (HTTPS origin)")
    ThreadingHTTPServer(("127.0.0.1",8787),Handler).serve_forever()
