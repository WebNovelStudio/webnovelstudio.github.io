// 이 작업자는 검색기에서 제공하는 고정 모델만 읽는다. 외부 코드 및 OCR 서비스는 호출하지 않는다.
importScripts('tesseract-core-lstm.js');
const runtime=TesseractCore({locateFile:file=>new URL(file,self.location.href).href});
let lang='',api;
const loaded=new Set();
async function setup(mod,code) {
  if (!['eng','chi_sim','chi_tra','vie','jpn'].includes(code)) throw Error();
  if (api && lang===code) return;
  if (api) {api.End();lang="";}
  const file=code+'.traineddata';
  if (!loaded.has(file)) {
    const r=await fetch(file+'.gz',{credentials:'omit'});
    if (!r.ok) throw Error();
    const compressed=new Uint8Array(await r.arrayBuffer());
    const model=compressed[0]===31 && compressed[1]===139 ?
      new Uint8Array(await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : compressed;
    mod.FS.writeFile('/'+file,model);
    loaded.add(file);
  }
  api ||= new mod.TessBaseAPI();
  if(api.Init(null,code,1,undefined)===-1)throw Error();
  lang=code;
}
self.onmessage=async({data:{image,language}})=>{
  try {
    const pic=await createImageBitmap(new Blob([image]));
    const w=pic.width,h=pic.height;
    if(w*h>2100000 || h<8 || w<8 || h>3100 || w>4800) {pic.close();throw Error();}
    const scale=Math.min(h<45?3:2,Math.sqrt(2800000/(w*h)));
    const canvas=new OffscreenCanvas(Math.ceil(w*scale)+24,Math.ceil(h*scale)+24);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(pic,12,12,Math.round(w*scale),Math.round(h*scale));pic.close();
    const blob=await canvas.convertToBlob({type:'image/png'});
    const mod=await runtime;
    await setup(mod,language);
    mod.FS.writeFile('/input',new Uint8Array(await blob.arrayBuffer()));
    try {
      api.SetVariable('tessedit_pageseg_mode', w/h>=5 ? '7':'6');
      api.SetVariable('user_defined_dpi','300');
      if(api.SetImageFile(1,0)===1)throw Error();
      api.Recognize(null);
      let text=api.GetUTF8Text().trim();
      if(language.startsWith('chi')||language==='jpn')
        text=text.replace(/(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}、，。！？]) +(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}、，。！？])/gu,'');
      const confidence=api.MeanTextConf();
      if(confidence<75 || !/[\p{L}\p{N}]/u.test(text) || text.length>4096 || text.includes('\ufffd')) throw Error();
      self.postMessage({text,confidence});
    } finally {api.Clear();mod.FS.unlink('/input');}
  } catch {self.postMessage({text:''});}
};
