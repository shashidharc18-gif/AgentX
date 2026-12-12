from pathlib import Path
import sys, os, threading, webbrowser, socket
from concurrent.futures import ThreadPoolExecutor
from dotenv import load_dotenv
import uvicorn

root=Path(__file__).resolve().parent
os.chdir(root)
load_dotenv(root/'.env',encoding='utf-8-sig')
import agents as a
from app import app

def probe(name):
    result,status=a.invoke(name,a.Draft,"Extract required and preferred skills verbatim. manual_review must be [].","Python required. SQL preferred.")
    if result is not None:
        pairs={(s.skill.lower(),s.priority) for s in result.requirements}
        status="PASS" if pairs=={("python","required"),("sql","preferred")} and len(result.requirements)==2 else "incorrect skills"
    print(name,status,flush=True)
    return name,status=="PASS"

if __name__=='__main__':
    with socket.socket() as s:
        try: s.bind(('127.0.0.1',8001))
        except OSError: sys.exit('Port 8001 busy. Stop the previous server with Ctrl+C and retry.')
    print('Checking configured providers with a synthetic job description...',flush=True)
    with ThreadPoolExecutor(2) as pool:
        a.ENABLED[:]=[name for name,ok in pool.map(probe,list(a.ENABLED)) if ok]
    a.KEY=bool(a.ENABLED)
    import app as backend
    backend.version='demo1:'+('|'.join(n+':'+a.PROVIDERS[n][1] for n in a.ENABLED) or 'offline')
    print('Active providers:',', '.join(a.ENABLED) or 'Offline rules only',flush=True)
    threading.Timer(2,webbrowser.open,args=['http://127.0.0.1:8001/']).start()
    uvicorn.run(app,host='127.0.0.1',port=8001)
