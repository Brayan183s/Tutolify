import { appPath } from './app-path.mjs';
import fs from 'node:fs/promises';
import { form } from './uploads.mjs';
export const alumnoBody={nombre_completo:'Ana Sofía Martínez López',correo:'ana@itszn.edu.mx',telefono:'4981234567',carrera_id:1,semestre:1,grupo:'A'};
export const tutoriaBody={alumno_id:1,tipo:'entrevista_inicial',fecha:'2026-01-15',observaciones:'Observaciones de seguridad'};
export const canalizacionBody={alumno_id:1,area_apoyo_id:1,motivo:'Motivo de revisión de seguridad'};
export function apiInventory({tutoria,canalizacion,ficha}={}) {
 return [
  ['GET','/csrf',200,'public'],['POST','/login',200,'public'],['GET','/yo',200],
  ['GET','/alumnos',200],['GET','/inicio/resumen',200],['GET','/expedientes',200],['GET','/tutorias',200],['GET','/canalizaciones',200],
  ['GET','/alumnos/:id',200,'owned','/alumnos/1'],['PUT','/alumnos/:id',200,'owned','/alumnos/1',{body:alumnoBody}],
  ['GET','/alumnos/:id/tutorias',200,'owned','/alumnos/1/tutorias'],['GET','/alumnos/:id/expediente',200,'owned','/alumnos/1/expediente'],
  ['POST','/fichas',400],['POST','/alumnos/:id/ficha',201,'owned','/alumnos/2/ficha',{upload:true}],['GET','/fichas/:id/descargar',200,'owned','/fichas/'+ficha+'/descargar'],
  ['POST','/tutorias',201,'create','/tutorias',{body:tutoriaBody}],['PUT','/tutorias/:id',200,'owned','/tutorias/'+tutoria,{body:tutoriaBody}],
  ['POST','/canalizaciones',201,'create','/canalizaciones',{body:canalizacionBody}],['GET','/canalizaciones/:id',200,'owned','/canalizaciones/'+canalizacion],['PUT','/canalizaciones/:id',200,'owned','/canalizaciones/'+canalizacion,{body:{...canalizacionBody,estatus:'pendiente'}}],['GET','/canalizaciones/:id/formato.docx',200,'owned','/canalizaciones/'+canalizacion+'/formato.docx'],
  ['DELETE','/tutorias/:id',204,'owned','/tutorias/'+tutoria],['DELETE','/canalizaciones/:id',204,'owned','/canalizaciones/'+canalizacion],['POST','/logout',204],
 ].map(([method,path,status,scope='session',url=path,options={}])=>({method,path:'/api'+path,url:'/api'+url,status,scope,options}));
}
export async function declaredApiRoutes(){
 const app=await fs.readFile(appPath('src/app.js'),'utf8');const routes=[];
 for(const [,name] of app.matchAll(/app\.use\('\/api',\s*(\w+)\(/g)){
  if(name==='rateLimit')continue;
  const imports=[...app.matchAll(/import \{([^}]+)\} from '([^']+)'/g)];const entry=imports.find(m=>m[1].split(',').some(s=>s.trim()===name));
  const source=await fs.readFile(appPath('src',entry[2].replace(/^\.\//,'')),'utf8');const start=source.indexOf('export function '+name+'(');const end=source.indexOf('\nexport function ',start+1);const section=source.slice(start,end<0?undefined:end);
  for(const [,method,path] of section.matchAll(/router\.(get|post|put|delete)\('([^']+)'/g))routes.push(method.toUpperCase()+' /api'+path);
 }
 return routes.sort();
}
export async function preparedResources(client){
 const t=await (await client.request('/api/tutorias',{method:'POST',body:tutoriaBody})).json();
 const c=await (await client.request('/api/canalizaciones',{method:'POST',body:canalizacionBody})).json();
 const f=await (await client.request('/api/alumnos/1/ficha',{method:'POST',rawBody:form()})).json();
 return {tutoria:t.tutoria.id,canalizacion:c.canalizacion.id,ficha:f.id};
}
