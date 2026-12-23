// Локальный просмотр: node serve.js
const http=require('http'),fs=require('fs'),p=require('path');
http.createServer((q,r)=>{const f=p.join(__dirname,p.basename(q.url.split('?')[0])||'index.html');fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','cache-control':'no-store'});r.end(d)})}).listen(5178,'127.0.0.1');
