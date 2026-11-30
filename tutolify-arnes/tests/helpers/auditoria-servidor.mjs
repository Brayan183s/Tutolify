import { appFileURL } from './app-path.mjs';
// Proceso aislado para medir la memoria del servidor sin mezclarla con el cliente.
const { createApp } = await import(appFileURL('src/app.js'));
const { loadConfig } = await import(appFileURL('src/config.js'));
import assert from 'node:assert/strict';
const config = loadConfig();
assert.equal(config.test,true);assert.equal(config.db.database,'tutolify_test');
const app = await createApp({config});
const server=app.listen(0,'127.0.0.1',()=>process.send({tipo:'listo',url:'http://127.0.0.1:'+server.address().port,maxUploadBytes:config.maxUploadBytes}));
let baseline=process.memoryUsage(),peak={...baseline};
const sample=()=>{const current=process.memoryUsage();for(const key of Object.keys(current))peak[key]=Math.max(peak[key],current[key]);};
const timer=setInterval(sample,25);
process.on('message',async message=>{
 if(message==='medir'){baseline=process.memoryUsage();peak={...baseline};process.send({tipo:'midiendo',baseline});}
 if(message==='resultado'){sample();process.send({tipo:'memoria',baseline,peak,final:process.memoryUsage()});}
 if(message==='cerrar'){clearInterval(timer);server.close(async()=>{await app.locals.close();process.exit(0);});}
});
