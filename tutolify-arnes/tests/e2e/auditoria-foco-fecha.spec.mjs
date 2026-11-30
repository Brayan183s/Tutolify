import { test,expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { resetTestDatabase } from '../helpers/api.mjs';
import { loginAs } from '../helpers/browser.mjs';

test('T-AUD-02 el campo fecha conserva el anillo de foco en todos sus segmentos y calendario',async({page})=>{
  resetTestDatabase();await loginAs(page);
  const results=[];
  try {
    for(const path of ['/alumnos/1/tutorias/nueva','/tutorias/1/editar']) {
      await page.goto(path);
      for(const width of [390,768,1280]) {
        await page.setViewportSize({width,height:900});
        await page.getByLabel('Tipo de atención',{exact:true}).focus();
        let segments=0;
        for(let i=0;i<8;i++) {
          await page.keyboard.press('Tab');
          const focus=await page.evaluate(()=>{
            const el=document.activeElement;
            return {id:el.id,outline:getComputedStyle(el).outlineStyle,within:el.matches(':focus-within'),visible:el.matches(':focus-visible')};
          });
          if(focus.id!=='fecha')break;
          segments++;results.push({path,width,segmento:segments,...focus});
          await page.screenshot({path:`evidencias/auditoria/foco-fecha-${path.includes('editar')?'editar':'nueva'}-${width}-${segments}.png`});
          expect(focus.outline,'anillo en segmento/calendario '+segments+' a '+width).toBe('solid');
        }
        expect(segments).toBeGreaterThanOrEqual(3);
      }
    }
  }finally{await fs.writeFile('evidencias/auditoria/foco-fecha.json',JSON.stringify(results,null,2));}
});
