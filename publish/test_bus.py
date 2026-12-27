import concurrent.futures, json, os, pathlib, subprocess, sys, tempfile
bus=pathlib.Path(__file__).with_name('bus.py')
with tempfile.TemporaryDirectory() as d:
    def invoke(action, agent='writer', data='', ok=True):
        proc=subprocess.run([sys.executable,str(bus),*action.split(),'--by',agent],
               env=dict(os.environ,ONEBLOCK_STATE=d),input=data,text=True,capture_output=True,timeout=20)
        if ok is None: return proc.returncode
        assert (proc.returncode==0)==ok,(action,proc.stderr)
        if ok: return json.loads(proc.stdout)
    assert invoke('open',data='试拼')[0]['ticket']==1
    actors=['builder','reviewer']
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        results=list(pool.map(lambda a:invoke('claim 1',a,ok=None),actors))
    assert sorted(results)==[0,2]
    winner=actors[results.index(0)]
    invoke('reply 1',data='看第 8 步')
    invoke('done 1',data='not owner',ok=False)
    invoke('reply 1',data='#street=invalid',ok=False)
    invoke('handoff 1',winner,'请复核')
    invoke('claim 1')
    invoke('done 1',data='复核完毕')
    assert invoke('list')[0]['state']=='done'
    invoke('reopen 1',data='有更新')
    assert len(invoke('show 1'))==7 and len(invoke('events --after 5'))==2
    assert invoke('list')[0]['state']=='ready'
    print('two concurrent agents, reassignment, reply, cursor and reopen OK')
