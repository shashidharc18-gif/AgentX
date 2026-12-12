from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from contextlib import closing
import hashlib, sqlite3, json, uuid, os
from fastapi import Request, Depends, FastAPI, UploadFile, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as HTTPError
import agents as a

app=FastAPI(title='TalentLens AI')
_origins=[o.strip() for o in os.getenv('UI_ORIGIN','http://localhost:5173,http://127.0.0.1:5173,http://localhost:8001,http://127.0.0.1:8001').split(',') if o.strip()]
app.add_middleware(CORSMiddleware,allow_origins=_origins,allow_methods=['GET','POST'],allow_headers=['*'],expose_headers=['X-Extraction'])
base='/api/v1'
db=os.getenv('TALENT_DB','talent.sqlite')
def store(key,value=None):
    with closing(sqlite3.connect(db,timeout=15)) as c:
        c.execute('create table if not exists items (k text primary key,v text)')
        if value is not None:
            c.execute('insert or replace into items values(?,?)',(key,json.dumps(value)))
            c.commit()
            return value
        row=c.execute('select v from items where k=?',(key,)).fetchone()
        return json.loads(row[0]) if row else None

def load(kind,key):
    x=store(kind+key)
    if not x: raise HTTPException(404,'Record not found')
    return x
def uid(): return uuid.uuid4().hex
def error(n,msg,field=None):
    code={400:'malformed_request',404:'not_found',409:'no_ready_files',413:'file_too_large',422:'invalid_input',500:'internal_error'}.get(n,'request_error')
    return JSONResponse({'error':dict(code=code,message=msg,field=field)},status_code=n)
@app.exception_handler(HTTPError)
async def http_error(req,exc): return error(exc.status_code,exc.detail)
@app.exception_handler(RequestValidationError)
async def invalid(req,exc):
    e=exc.errors()[0]
    return error(400 if e['type']=='json_invalid' else 422,e['msg'],'.'.join(map(str,e['loc'][1:])) or None)
@app.exception_handler(Exception)
async def unexpected(req,exc): return error(500,'Unexpected server error')

version='v3:'+ (a.MODEL if a.KEY else 'offline')
@app.post(base+'/requirements')
def requirements(job:a.Job):
    key='jd:'+version+hashlib.sha256(job.jd.encode()).hexdigest()
    cached=store(key)
    if cached: return cached
    result=a.draft(job.jd).model_dump()
    if a.KEY and any(x.startswith('Local dictionary') for x in result['manual_review']):
        return result
    return store(key,result)

def parse(item):
    ext,data=item
    if ext not in ('pdf','txt'): return {'status':'failed','error':'unsupported'},[],None
    key='cache:'+version+ext+hashlib.sha256(data).hexdigest()
    cached=store(key)
    if cached: return cached
    try:
        lines=a.pages_of(data,ext)
        parsed,mode=a.extract(lines)
    except Exception:
        return {'status':'failed','error':'unreadable'},[],None
    values=parsed.model_dump()
    missing=[k for k,v in values.items() if not v]
    missing.extend(f'roles[{i}].{k}' for i,r in enumerate(values['roles']) for k in ('start','end') if not r[k])
    out=[dict(status='ready',missing=missing,**values),lines,mode]
    return store(key,out) if mode!='local-fallback' else out

def public(batch,status=200):
    return JSONResponse({k:batch[k] for k in ('batch_id','files')},status_code=status,headers={'X-Extraction':','.join(batch['modes'])})
async def validate_parts(request:Request):
    if set(await request.form()) - {'files'}:
        raise HTTPException(422,'Only files parts are allowed')

@app.post(base+'/batches',status_code=201,dependencies=[Depends(validate_parts)])
def upload(files:list[UploadFile]):
    if not 1<=len(files)<=20: raise HTTPException(422,'Choose 1 to 20 resumes')
    inputs=[]
    for f in files:
        data=f.file.read(5242881)
        if len(data)>5242880: raise HTTPException(413,'Each file must be at most 5 MiB')
        inputs.append(((f.filename or '').rsplit('.',1)[-1].lower(),data))
    batch=dict(batch_id=uid(),files=[],lines={},modes=[])
    with ThreadPoolExecutor(max_workers=3) as pool:
        results=dict(zip(dict.fromkeys(inputs),pool.map(parse,dict.fromkeys(inputs))))
    for i,item in enumerate(inputs):
        result,lines,mode=results[item]
        cid=f'c{i+1:02}'
        batch['files'].append(dict(candidate_id=cid,file_index=i,**result))
        batch['lines'][cid]=lines
        if mode and mode not in batch['modes']: batch['modes'].append(mode)
    return public(store('batch:'+batch['batch_id'],batch),201)
@app.get(base+'/batches/{batch_id}')
def batch_info(batch_id:str): return public(load('batch:',batch_id))
@app.post(base+'/batches/{batch_id}/runs',status_code=201)
def evaluate(batch_id:str,review:a.Review):
    batch=load('batch:',batch_id)
    ranked,failed=a.rank(batch,review)
    if not ranked: raise HTTPException(409,'No readable files. Upload a text PDF or UTF-8 TXT.')
    key=uid()
    return store('run:'+key,dict(run_id=key,batch_id=batch_id,review=review.model_dump(),ranked=ranked,failed=failed))
@app.get(base+'/runs/{run_id}')
def get_run(run_id:str): return load('run:',run_id)
@app.get(base+'/runs/{run_id}/reports/{candidate_id}')
def get_report(run_id:str,candidate_id:str):
    run=get_run(run_id)
    for f in load('batch:',run['batch_id'])['files']:
        if f['candidate_id']==candidate_id: return a.report(run,f)
    raise HTTPException(404,'Candidate not found')
if Path('dist/index.html').exists(): app.mount('/',StaticFiles(directory='dist',html=True))

