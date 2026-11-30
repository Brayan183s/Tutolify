import { Document,Packer,Paragraph,TextRun,AlignmentType,HeadingLevel } from 'docx';
import { fechaLabel } from '../views/tutorias.js';
export async function formatoWord(c) {
  const line=(label,value)=>new Paragraph({spacing:{after:200},children:[new TextRun({text:label+': ',bold:true}),...value.split('\n').flatMap((text,index)=>index?[new TextRun({break:1}),new TextRun(text)]:[new TextRun(text)])]});
  const doc=new Document({creator:'Tutolify',title:'Formato de canalización',description:'Solicitud de atención a un área de apoyo del ITSZN',
    styles:{default:{document:{run:{font:'Times New Roman',size:24,color:'000000'},paragraph:{spacing:{line:300}}}},paragraphStyles:[{id:'Title',name:'Title',basedOn:'Normal',next:'Normal',run:{font:'Times New Roman',size:32,bold:true,color:'000000'},paragraph:{spacing:{before:240,after:480}}}]},
    sections:[{properties:{page:{size:{width:12240,height:15840},margin:{top:1080,bottom:1080,left:1080,right:1080}}},children:[
      new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:240},children:[new TextRun({text:'INSTITUTO TECNOLÓGICO SUPERIOR ZACATECAS NORTE',bold:true,size:26})]}),
      new Paragraph({text:'FORMATO DE CANALIZACIÓN',heading:HeadingLevel.TITLE,alignment:AlignmentType.CENTER}),
      line('Alumno',c.alumno_nombre),line('Número de control',c.numero_control),line('Carrera',c.carrera),line('Semestre / Grupo',`${c.semestre} / ${c.grupo}`),line('Área de apoyo',c.area),line('Fecha',fechaLabel(c.fecha)),line('Tutor',c.tutor_nombre),line('Motivo',c.motivo),
      new Paragraph({spacing:{before:720,after:160},alignment:AlignmentType.CENTER,children:[new TextRun('__________________________     __________________________')]}),
      new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun('Tutor                         Recibe — Área de apoyo')]}),
    ]}]});
  return Packer.toBuffer(doc);
}
