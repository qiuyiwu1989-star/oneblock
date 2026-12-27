#!/usr/bin/env python3
"""OneBlock. A trusted SSH account shares a durable project inbox across runs."""
import argparse, datetime, getpass, json, os, pathlib, re, sqlite3, sys
def run():
    os.umask(0o077)
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("action",choices="list events show open claim reply handoff done reopen".split())
    p.add_argument("ticket",type=int,nargs="?")
    p.add_argument("--by",default=os.environ.get("ONEBLOCK_AGENT"))
    p.add_argument("--text",help="Omit to read the message from stdin")
    p.add_argument("--after",type=int,default=0,help="last seen event ID")
    a=p.parse_args()
    if (a.action not in ('open','list','events')) != (a.ticket is not None):
        p.error("show/claim/reply/handoff/done/reopen need a ticket number")
    folder=pathlib.Path(os.environ.get('ONEBLOCK_STATE',pathlib.Path.home()/'.local/state/oneblock'))
    folder.mkdir(mode=0o700,parents=True,exist_ok=True)
    db=sqlite3.connect(folder/'bus.sqlite',timeout=15)
    db.row_factory=sqlite3.Row
    db.executescript("""
    CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY, title TEXT, state TEXT, owner TEXT, changed TEXT);
    CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, ticket INTEGER, at TEXT, actor TEXT, action TEXT, body TEXT);
    CREATE INDEX IF NOT EXISTS thread ON events(ticket,id);
    """)
    def out(rows):
        print(json.dumps([dict(x) for x in rows],ensure_ascii=False,indent=2))
    if a.action=='list':
        return out(db.execute('SELECT * FROM tickets ORDER BY state="done",changed DESC,id DESC'))
    if a.action=='events':
        return out(db.execute('SELECT * FROM events WHERE id>? ORDER BY id LIMIT 200',(a.after,)))
    if a.action=='show':
        return out(db.execute('SELECT * FROM events WHERE ticket=? ORDER BY id',(a.ticket,)))
    if not re.fullmatch(r'[\w.-]{1,42}',a.by or ''):
        p.error('set --by to your agent name')
    msg=a.text if a.text is not None else ('' if a.action=='claim' else sys.stdin.read(12001))
    if (not msg.strip() and a.action!='claim') or len(msg)>12000:
        p.error('message must be 1–12000 characters')
    if re.search(r'(?i)(?:#street=|[?&](?:access_token|token|receipt)=|github_pat_|gh[pousr]_|-----BEGIN .*PRIVATE KEY|authorization:\s*bearer|sk-[a-z0-9_-]{20})',msg):
        p.error('Remove credentials, receipts and invitation links before sending.')
    actor=getpass.getuser()+'/'+a.by
    with db:
        db.execute('BEGIN IMMEDIATE')
        now=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
        n=a.ticket
        if a.action=='open':
            n=db.execute("INSERT INTO tickets VALUES(NULL,?,'ready',NULL,?)",(msg.strip().splitlines()[0][:120],now)).lastrowid
        else:
            row=db.execute('SELECT * FROM tickets WHERE id=?',(n,)).fetchone()
            if not row: p.error('unknown ticket')
            state,owner=row['state'],row['owner']
            if a.action=='claim' and state=='ready':
                state,owner='doing',actor
            elif a.action in ('handoff','done') and owner==actor and state=='doing':
                state,owner=('ready' if a.action=='handoff' else 'done'),None
            elif a.action=='reopen' and state=='done':
                state='ready'
            elif a.action!='reply':
                p.error('ticket changed or owned by another agent. Read the thread first.')
            db.execute('UPDATE tickets SET state=?,owner=?,changed=? WHERE id=?',(state,owner,now,n))
        event=db.execute("INSERT INTO events VALUES(NULL,?,?,?,?,?)",(n,now,actor,a.action,msg.strip())).lastrowid
    out(db.execute('SELECT * FROM events WHERE id=?',(event,)))
if __name__=='__main__':
    run()
