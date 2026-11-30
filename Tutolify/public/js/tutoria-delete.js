import { getJson } from './http.js';
const dialog=document.querySelector('#delete-dialog');
const confirmButton=dialog.querySelector('[data-dialog-confirm]');
const cancelButton=dialog.querySelector('[data-dialog-cancel]');
const errorBox=dialog.querySelector('#delete-error');
let trigger;
for(const button of document.querySelectorAll('[data-delete-tutoria]'))button.addEventListener('click',()=>{trigger=button;errorBox.hidden=true;dialog.showModal();});
cancelButton.addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>trigger?.focus());
dialog.addEventListener('cancel',event=>{if(confirmButton.disabled)event.preventDefault();});
dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  event.preventDefault();
  if(cancelButton.disabled)return;
  (document.activeElement===cancelButton?confirmButton:cancelButton).focus();
});
confirmButton.addEventListener('click',async()=>{
  if(confirmButton.disabled)return;confirmButton.disabled=true;cancelButton.disabled=true;
  try{const {token}=await getJson('/api/csrf');await getJson('/api/tutorias/'+trigger.dataset.deleteTutoria,{method:'DELETE',headers:{'X-CSRF-Token':token}});location.reload();}
  catch(error){errorBox.textContent=error.message;errorBox.hidden=false;}
  finally{confirmButton.disabled=false;cancelButton.disabled=false;}
});
