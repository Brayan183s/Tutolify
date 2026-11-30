import JSZip from 'jszip';
export async function wordXml(bytes) { const zip=await JSZip.loadAsync(bytes,{checkCRC32:true});return zip.file('word/document.xml').async('string'); }
export function xmlText(xml) {
 return [...xml.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:br\s*\/>/g)].map(m=>m[0].startsWith('<w:br')?'\n':m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&')).join('');
}
