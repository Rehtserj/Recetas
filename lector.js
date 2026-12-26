// Convierte un texto pegado (web o descripción de Instagram) en receta y propone su clasificación.
const Lector = (() => {
  const plano=Motor.plano, hay=Motor.hay, CL=Motor.CL;
  function clasifica(r){const n=plano(r.nombre),t=r.ingredientes.map(plano),g=[];
    for(const k in CL)if(hay(n,CL[k]))g.push(k);
    if(!g.length)for(const k in CL)if(t.some(x=>hay(x,CL[k])))g.push(k);
    const grupos=g.length?g.slice(0,2):['otros'];
    let b='';for(const k of grupos)b=b||hay(n,CL[k]||[])||t.map(x=>hay(x,CL[k]||[])).find(Boolean)||'';
    const plato=/\b(crema|sopa|gazpacho|salmorejo|pure|menestra|ensalada|consome)\b/.test(n)&&!grupos.some(x=>['pescado','carne','pollo','legumbres'].includes(x))?'primero':['pescado','carne','pollo'].includes(grupos[0])&&!grupos.some(x=>['hidratos','legumbres','verduras'].includes(x))?'segundo':'unico';
    return{...r,plato,grupos,base:b||'',comida:grupos.some(x=>['legumbres','hidratos','verduras','pescado'].includes(x)),cena:!grupos.includes('legumbres')};}
  const limpia=s=>s.replace(/^\s*(?:\d\uFE0F?\u20E3)+/u,'').replace(/[\p{Extended_Pictographic}\uFE0F\u20E3\u200D]/gu,' ').replace(/#[\p{L}\d_]+/gu,' ').replace(/^\s*(?:[-–—•·*▪✓✔➡→>]+|\d+\s*[.)ºª]-?|paso\s*\d+\s*[:.-]?)\s*/i,'').replace(/\s+/g,' ').trim();
  const CAN=/^(?:\d|[½¼¾]|un[ao]?\s|media\s|medio\s|sal\b|aceite\b|pimienta\b|al gusto|una pizca)/i, VERB=/^(?:se\s|en una?\s|en el\s|cuando\b|mientras\b|despu[eé]s\b|luego\b|primero\b|una vez\b|por [uú]ltimo|finalmente|\p{L}+(?:ar|er|ir|mos|amos|a|e)\s)/iu;
  function interpreta(texto){const L=texto.replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean);let modo='',nombre='',ing=[],pas=[];const resto=[];
    for(const raw of L){const p=plano(raw).replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
      const mi=/^(?:los )?ingredientes?\b/.exec(p),mp=/^(?:elaboracion|preparacion|pasos|instrucciones|modo de preparacion|como se hace|como hacerl[oa]|procedimiento|paso a paso)\b/.exec(p);
      if((mi||mp)&&(p.length<60||/:/.test(raw))){modo=mi?'i':'p';const c=raw.split(':').slice(1).join(':');if(c.trim()&&!/^\s*para\s/i.test(c))for(const x of modo==='i'?c.split(/,(?!\d)/):[c]){const y=limpia(x);if(y)(modo==='i'?ing:pas).push(y);}continue;}
      if(/^(tiempo|raciones|comensales|dificultad|guarda|sigueme|comenta|comparte|para \d+ personas)\b/.test(plano(raw))||/^\s*[#@]/.test(raw))continue;
      const l=limpia(raw);if(!l)continue;if(!nombre&&!modo){nombre=l.replace(/[:.!¡]+$/,'').replace(/^¡/,'').slice(0,90);continue;}
      if(modo==='i')ing.push(l);else if(modo==='p')pas.push(l);else resto.push([raw,l]);}
    if(!ing.length)for(const[raw,l]of resto)if(CAN.test(l)&&l.length<90)ing.push(l);else if(ing.length&&(VERB.test(l)||l.length>40))pas.push(l);
    const t=plano(texto),m=/(\d+)\s*(?:min\b|minutos)/.exec(t),h=/(\d+)\s*(?:h\b|horas?\b)/.exec(t),r=/(?:para|raciones:?|comensales:?)\s*(\d{1,2})\b(?!\s*(?:min|h\b|g))/.exec(t)||/(\d{1,2})\s*(?:raciones|personas|comensales|pers\b)/.exec(t);
    const tt=/(?:tiempo|listo en|en solo|en)\D{0,20}?(\d+)\s*min/.exec(t);
    return{nombre,ingredientes:ing,pasos:pas,minutos:tt?+tt[1]:0,raciones:r?+r[1]:0};}
  return{interpreta,clasifica};
})();
if(typeof module!=='undefined')module.exports=Lector;
