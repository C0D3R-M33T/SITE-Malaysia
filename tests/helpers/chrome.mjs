/** Real Chrome/CDP test driver. No browser emulation or fabricated assertions. */
import {spawn, spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {promises as fs} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const MIME = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.csv':'text/csv; charset=utf-8','.md':'text/plain; charset=utf-8'};

export async function launchChrome(directory, output) {
  directory=path.resolve(directory); output=path.resolve(output);
  await fs.mkdir(output,{recursive:true});
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'site-product-browser-'));
  const profile=path.join(temp,'profile'),downloads=path.join(temp,'downloads');
  await fs.mkdir(downloads);
  const requests=[],errors=[],consoleErrors=[],dialogs=[];
  let executable=process.env.CHROME_PATH;
  if(!executable) executable=process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':spawnSync('sh',['-c','command -v google-chrome || command -v chromium || command -v chromium-browser'],{encoding:'utf8'}).stdout.trim();
  await fs.access(executable);
  const server=createServer(async(req,res)=>{
    try {
      if(req.method!=='GET'){res.writeHead(405);res.end();return;}
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      const file=path.resolve(directory,pathname.replace(/^\/+/, '')||'index.html');
      if(!file.startsWith(directory+path.sep)) throw new Error('Outside test publish directory');
      const real=await fs.realpath(file);
      if(!real.startsWith(directory+path.sep)) throw new Error('Symlink outside publish directory');
      const data=await fs.readFile(real);
      res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Content-Length':data.length,'X-Content-Type-Options':'nosniff'});
      for(let i=0;i<data.length;i+=65536)if(!res.write(data.subarray(i,i+65536)))await new Promise(resolve=>res.once('drain',resolve));
      res.end();
    }catch(_){res.writeHead(404);res.end('Not found');}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const chrome=spawn(executable,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:['ignore','ignore','pipe']});
  let log='',port;
  chrome.stderr.on('data',chunk=>{log+=chunk;});
  for(let i=0;i<200;i++){try{port=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);break;}catch(_){await pause(100);}}
  if(!port){chrome.kill();server.close();throw new Error('Chrome CDP startup failed: '+log.slice(-500));}
  const version=await(await fetch('http://127.0.0.1:'+port+'/json/version')).json();delete version.webSocketDebuggerUrl;
  const target=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
  const socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  const pending=new Map();let sequence=0,acceptDialogs=true;
  function command(method,params={}){const id=++sequence;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(id);reject(new Error('CDP timeout '+method));},30000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});}
  socket.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')consoleErrors.push(m.params.args.map(x=>x.value||x.description));else if(m.method==='Network.requestWillBeSent')requests.push({method:m.params.request.method,url:m.params.request.url});else if(m.method==='Page.javascriptDialogOpening'){dialogs.push({...m.params,accepted:acceptDialogs});command('Page.handleJavaScriptDialog',{accept:acceptDialogs}).catch(()=>{});}});
  async function evaluate(expression){const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
  async function waitFor(expression, timeout = 20000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      try {
        if (await evaluate(expression)) return true;
      } catch (error) {
        const changingContext = /Inspected target navigated or closed|Cannot find context with specified id|Execution context was destroyed/;
        if (socket.readyState !== WebSocket.OPEN || !changingContext.test(error.message)) throw error;
      }
      await pause(80);
    }
    throw new Error('Condition not reached: ' + expression);
  }
  async function click(selector){let point,last;for(let i=0;i<18;i++){await evaluate(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({block:'center',behavior:'instant'})`);await pause(70);last=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return {missing:true};const r=e.getBoundingClientRect(),p={x:r.x+r.width/2,y:r.y+r.height/2},hit=document.elementFromPoint(p.x,p.y);return{point:p,ready:r.width>0&&r.height>0&&(hit===e||e.contains(hit)),hit:hit?.id||hit?.tagName,rect:r.toJSON()};})()`);if(last.ready){point=last.point;break;}}if(!point)throw new Error('Control not actionable '+selector+': '+JSON.stringify(last));await command('Input.dispatchMouseEvent',{type:'mouseMoved',...point});await command('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});await command('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});await pause(40);}
  async function control(id,value,event='change'){await evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e)throw new Error('Missing control '+${JSON.stringify(id)});${typeof value==='boolean'?'e.checked='+value:'e.value='+JSON.stringify(value)};e.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}));})()`);await pause(40);}
  async function screenshot(name){const r=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile(path.join(output,name),Buffer.from(r.data,'base64'));}
  async function upload(selector,file){const dom=await command('DOM.getDocument',{depth:0});const n=await command('DOM.querySelector',{nodeId:dom.root.nodeId,selector});await command('DOM.setFileInputFiles',{nodeId:n.nodeId,files:[path.resolve(file)]});}
  async function viewport(width,height,mobile=false){await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await pause(100);}
  async function close(){try{await command('Browser.close');}catch(_){}socket.close();chrome.kill();await Promise.race([new Promise(resolve=>chrome.once('exit',resolve)),pause(1500)]);await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true,maxRetries:6,retryDelay:200});}
  await command('Runtime.enable');await command('Page.enable');await command('Network.enable');await command('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads,eventsEnabled:true});await viewport(1440,1000);
  return {command,evaluate,waitFor,click,control,screenshot,upload,viewport,close,requests,errors,consoleErrors,dialogs,downloads,temp,version,base:'http://127.0.0.1:'+server.address().port,acceptDialogs:value=>{acceptDialogs=value;}};
}
