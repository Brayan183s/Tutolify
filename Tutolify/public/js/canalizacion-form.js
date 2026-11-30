import { validateCanalizacion } from './canalizacion-validacion.js';
import { getJson,showPageError } from './http.js';
const form=document.querySelector('#canalizacion-form'),editing=Boolean(form.dataset.id);
const fields=editing?['alumno_id','area_apoyo_id','motivo','estatus']:['alumno_id','area_apoyo_id','motivo'];
const button=form.querySelector('[type=submit]'),label=button.textContent;
function errors(campos){for(const id of fields){const control=document.getElementById(id),message=document.getElementById(id+'-error');message.textContent=campos[id]||'';message.hidden=!campos[id];control.setAttribute('aria-invalid',String(Boolean(campos[id])));}const first=fields.find(id=>campos[id]);if(first)document.getElementById(first).focus();}
for(const id of fields)document.getElementById(id).addEventListener('input',()=>{
  const control=document.getElementById(id);if(control.getAttribute('aria-invalid')!=='true')return;
  const areas=[...document.getElementById('area_apoyo_id').options].map(o=>Number(o.value)).filter(Boolean);
  const {campos}=validateCanalizacion(Object.fromEntries(fields.map(key=>[key,document.getElementById(key).value])),areas,editing);
  const message=document.getElementById(id+'-error');message.textContent=campos[id]||'';message.hidden=!campos[id];control.setAttribute('aria-invalid',String(Boolean(campos[id])));
});
form.addEventListener('submit',async event=>{
  event.preventDefault();if(button.disabled)return;document.querySelector('#page-error').hidden=true;
  const areas=[...document.getElementById('area_apoyo_id').options].map(o=>Number(o.value)).filter(Boolean);
  const {value,campos}=validateCanalizacion(Object.fromEntries(fields.map(id=>[id,document.getElementById(id).value])),areas,editing);errors(campos);if(Object.keys(campos).length)return;
  button.disabled=true;button.textContent='Guardando…';
  try{const {token}=await getJson('/api/csrf');const r=await fetch('/api/canalizaciones'+(editing?'/'+form.dataset.id:''),{method:editing?'PUT':'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify(value)});if(r.status===401){location.replace('/login');return;}const data=await r.json();if(!r.ok){errors(data.campos||{});throw new Error(data.error);}location.assign('/alumnos/'+data.canalizacion.alumno_id);}
  catch(error){showPageError(error);}finally{button.disabled=false;button.textContent=label;}
});
