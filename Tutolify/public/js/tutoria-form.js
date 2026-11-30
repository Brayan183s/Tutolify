import { validateTutoria } from './atencion-validacion.js';
import { getJson,showPageError } from './http.js';
const form=document.querySelector('#tutoria-form');
const fields=['alumno_id','tipo','fecha','observaciones'];
const button=form.querySelector('[type=submit]'),label=button.textContent;
function errors(campos){
  for(const id of fields){const control=document.getElementById(id),msg=document.getElementById(id+'-error');control.setAttribute('aria-invalid',String(Boolean(campos[id])));msg.textContent=campos[id]||'';msg.hidden=!campos[id];}
  const first=fields.find(id=>campos[id]);if(first)document.getElementById(first).focus();
}
form.addEventListener('submit',async event=>{
  event.preventDefault();if(button.disabled)return;
  document.querySelector('#page-error').hidden=true;
  const {value,campos}=validateTutoria(Object.fromEntries(fields.map(id=>[id,document.getElementById(id).value])));errors(campos);if(Object.keys(campos).length)return;
  button.disabled=true;button.textContent='Guardando…';
  try{
    const {token}=await getJson('/api/csrf');
    const r=await fetch('/api/tutorias'+(form.dataset.id?'/'+form.dataset.id:''),{method:form.dataset.id?'PUT':'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify(value)});
    if(r.status===401){location.replace('/login');return;}
    const data=await r.json();if(!r.ok){errors(data.campos||{});throw new Error(data.error);}
    location.assign('/alumnos/'+data.tutoria.alumno_id);
  }catch(error){showPageError(error);}finally{button.disabled=false;button.textContent=label;}
});
