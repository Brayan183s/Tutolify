import { appFileURL } from './app-path.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
const { ROOT } = await import(appFileURL('src/config.js'));

export const testUploadDirectory = path.join(ROOT, 'storage', 'test-fichas');
export const uuidFile = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(pdf|docx?|png|jpe?g)$/;

function makePdf() {
  let text = '%PDF-1.4\n';
  const stream = 'BT /F1 12 Tf 30 180 Td (Ficha de identificacion - Tutolify) Tj ET';
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 240] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
  const offsets = [0];
  for (const [index, object] of objects.entries()) { offsets.push(text.length); text += `${index+1} 0 obj\n${object}\nendobj\n`; }
  const start = text.length;
  text += 'xref\n0 6\n0000000000 65535 f \n';
  for (const offset of offsets.slice(1)) text += String(offset).padStart(10,'0') + ' 00000 n \n';
  text += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(text,'ascii');
}
export const pdf = makePdf();
export const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1kAAAAASUVORK5CYII=', 'base64');
export const jpg = Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9','hex');
export const doc = Buffer.concat([Buffer.from('d0cf11e0a1b11ae1','hex'),Buffer.alloc(504)]);
export async function docx() {
  const zip = new JSZip();
  zip.file('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>');
  zip.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Ficha de prueba</w:t></w:r></w:p></w:body></w:document>');
  return zip.generateAsync({type:'nodebuffer'});
}

export function form(options={}) {
  const {filename='identificacion.pdf',bytes=pdf,file=true}=options;
  const requisitada=Object.hasOwn(options,'requisitada') ? options.requisitada : '1';
  const data = new FormData();
  if (file) data.append('archivo',new Blob([bytes],{type:'application/octet-stream'}),filename);
  if (requisitada !== undefined) data.append('requisitada',requisitada);
  return data;
}
export async function snapshotFiles() {
  await fs.mkdir(testUploadDirectory,{recursive:true});
  return new Set(await fs.readdir(testUploadDirectory));
}
export async function cleanupCreatedFiles(before) {
  for (const name of await fs.readdir(testUploadDirectory)) {
    if (before.has(name)) continue;
    assert.match(name,uuidFile,'Solo se eliminan archivos UUID creados durante esta prueba.');
    const target=path.resolve(testUploadDirectory,name);
    assert.equal(path.dirname(target),path.resolve(testUploadDirectory));
    await fs.unlink(target);
  }
}
