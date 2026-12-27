#!/usr/bin/env python3
"""Private loopback desk for the existing OneBlock queue, optionally over SSH."""
import argparse
import json
import os
from pathlib import Path
import re
import secrets
import shlex
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import webbrowser

BASE = Path(__file__).resolve().parent
ACTIONS = {'open', 'list', 'show', 'claim', 'reply', 'handoff', 'done', 'reopen'}

def perform(payload, remote):
    action = payload.get('action')
    number = payload.get('ticket')
    name = payload.get('by', '')
    text = payload.get('text', '')
    if not isinstance(action, str) or action not in ACTIONS:
        raise ValueError('请选择任务操作。')
    args = [action]
    if action not in ('list', 'open'):
        if type(number) is not int or not 0 < number < 2**53:
            raise ValueError('请选择任务。')
        args.append(str(number))
    if action not in ('list', 'show'):
        if not isinstance(name, str) or not re.fullmatch(r'[\w.-]{1,42}', name):
            raise ValueError('先填写协作名，可用汉字、字母、数字、下划线、点和短横线。')
        args.extend(['--by', name])
    if not isinstance(text, str) or len(text) > 12000:
        raise ValueError('每次最多写 12000 个字符。')
    if remote:
        endpoint = os.environ['ONEBLOCK_TARGET']
        socket = os.environ['ONEBLOCK_SOCKET']
        ssh = ['ssh','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ForwardAgent=no',
               '-o','ClearAllForwardings=yes','-o','ConnectTimeout=6','-S',socket]
        check = subprocess.run(ssh+['-O','check',endpoint],capture_output=True,timeout=10)
        if check.returncode:
            raise ValueError('SSH 会话已结束。请重新连接服务器。未切换到本机。')
        command = ssh + [endpoint,'cd /opt/oneblock/current && python3 publish/bus.py '+shlex.join(args)]
    else:
        command = [sys.executable, str(BASE/'bus.py'), *args]
    r = subprocess.run(command, input=text, capture_output=True, text=True, timeout=25)
    if r.returncode:
        for key, reason in [('ticket changed','任务状态已更新或认领者不同。请刷新后查看。'),
                            ('credentials','请移除凭据、回执或邀请后再发送。'),
                            ('message must','请先填写交接内容。')]:
            if key in r.stderr:
                raise ValueError(reason)
        raise ValueError('队列暂时不可用，请确认连接和部署状态。发送前先刷新核对。')
    return json.loads(r.stdout)

class Panel(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def respond(self, status, body, kind='application/json'):
        self.send_response(status)
        self.send_header('Content-Type', kind+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        assets = {'/':('desk.html','text/html'),'/desk.css':('desk.css','text/css'),'/desk.js':('desk.js','text/javascript')}
        if self.headers.get('Host') != self.server.authority or self.path not in assets:
            return self.respond(404,b'{}')
        name,mime = assets[self.path]
        self.respond(200,(BASE/name).read_bytes(),mime)

    def do_POST(self):
        if (self.path != '/queue' or self.headers.get('Host') != self.server.authority
            or self.headers.get('Origin') != 'http://'+self.server.authority
            or self.headers.get_content_type() != 'application/json'
            or self.headers.get('X-Desk') != self.server.key):
            return self.respond(403,b'{}')
        try:
            length = int(self.headers.get('Content-Length',0))
            if not 0 < length <= 85000: return self.respond(413,b'{}')
            self.connection.settimeout(10)
            data = json.loads(self.rfile.read(length))
            if not isinstance(data,dict): return self.respond(400,b'{}')
            rows = perform(data,self.server.remote)
            self.respond(200,json.dumps(dict(remote=self.server.remote,rows=rows),ensure_ascii=False).encode())
        except (OSError, subprocess.SubprocessError, json.JSONDecodeError, RecursionError):
            self.respond(503,b'{}')
        except ValueError as exc:
            self.respond(409,json.dumps(dict(error=str(exc))).encode())

def start(remote=False):
    server = ThreadingHTTPServer(('127.0.0.1',0),Panel)
    server.authority = '127.0.0.1:'+str(server.server_port)
    server.key = secrets.token_urlsafe(32)
    server.remote = remote
    return server

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--remote',action='store_true')
    opts=parser.parse_args()
    if opts.remote and not all(os.getenv(k) for k in ('ONEBLOCK_SOCKET','ONEBLOCK_TARGET')):
        parser.error('Configure ONEBLOCK_SOCKET and ONEBLOCK_TARGET for an existing SSH session.')
    with start(opts.remote) as srv:
        print('服务器队列' if opts.remote else '本机队列', '· 保留这个终端，按 Ctrl+C 关闭。',flush=True)
        url='http://'+srv.authority+'/#'+srv.key
        if sys.platform=='darwin':
            subprocess.run(['open',url],check=True)
        else:
            webbrowser.open(url)
        try: srv.serve_forever()
        except KeyboardInterrupt: pass
