import { getJson } from './http.js';
const dialog=document.querySelector('#canalizacion-dialog');
const confirmButton=dialog.querySelector('[data-dialog-confirm]'),cancelButton=dialog.querySelector('[data-dialog-cancel]'),errorBox=dialog.querySelector('[data-dialog-error]');
let trigger;
for(const button of document.querySelectorAll('[data-delete-canalizacion]'))button.addEventListener('click',()=>{trigger=button;errorBox.hidden=true;dialog.showModal();});
cancelButton.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>trigger?.focus());
dialog.addEventListener('cancel',event=>{if(confirmButton.disabled)event.preventDefault();});
dialog.addEventListener('keydown',event=>{if(event.key!=='Tab')return;event.preventDefault();if(cancelButton.disabled)return;(document.activeElement===cancelButton?confirmButton:cancelButton).focus();});
confirmButton.addEventListener('click',async()=>{
  if(confirmButton.disabled)return;confirmButton.disabled=true;cancelButton.disabled=true;
  try{const {token}=await getJson('/api/csrf');await getJson('/api/canalizaciones/'+trigger.dataset.deleteCanalizacion,{method:'DELETE',headers:{'X-CSRF-Token':token}});location.reload();}
  catch(error){errorBox.textContent=error.message;errorBox.hidden=false;}finally{confirmButton.disabled=false;cancelButton.disabled=false;}
});
