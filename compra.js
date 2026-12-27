// Entiende las líneas de ingredientes y suma lo que piden varias recetas. Sin interfaz (Compra.*).
const Compra = (() => {
  const M=typeof Motor==='undefined'?require('./motor.js'):Motor, {plano,NUM:N,valor,num}=M;
  const UNI={g:'g|gr|grs|gramos?',kg:'kgs?|kilos?|kilogramos?',ml:'ml|mililitros?',cl:'cl',l:'l|lt|litros?',cucharadita:'cucharaditas?|cdtas?',cucharada:'cucharadas?|cdas?',vaso:'vasos?|vasitos?',taza:'tazas?',bote:'botes?',lata:'latas?',paquete:'paquetes?',sobre:'sobres?',bolsa:'bolsas?',brik:'briks?',tarro:'tarros?',diente:'dientes?',lámina:'l[aá]minas?',loncha:'lonchas?',docena:'docenas?',
    vago:'chorr(?:it)?os?|pizcas?|trocitos?|gotas?|puñados?|poc[oa]s?|poquit[oa]s?'};
  const POR={kg:[1000,'g'],cl:[10,'ml'],l:[1000,'ml'],docena:[12,'']}, ENV='bote|lata|paquete|sobre|bolsa|brik|tarro'.split('|');
  const U=Object.values(UNI).join('|'), deU=t=>Object.keys(UNI).find(k=>new RegExp(`^(?:${UNI[k]})$`,'i').test(t));
  const FRAC={'1/2':'½','1/4':'¼','3/4':'¾','1/3':'⅓','2/3':'⅔'};
  const arregla=t=>t.replace(/(^|[^\d/])([123])\/([234])(?![\d/])/g,(x,a,b,c)=>FRAC[b+'/'+c]?a+FRAC[b+'/'+c]:x).replace(/\bmedi[oa](?=\s)/i,'½').replace(/^(\s*)un[oa]?(?=\s)/i,'$11').trim();
  const INI=new RegExp(`^(?:un[oa]s\\s+|aprox\\.?\\s+)?(${N})(?:\\s*(?:-|a|o)\\s*(${N}))?(?:\\s*(${U})(?!\\p{L})\\.?(?:\\s+y\\s+([½¼¾]))?|(?=\\s|$))\\s*`,'iu');
  const FIN=new RegExp(`^(.*\\S)\\s+x?\\s*(${N})\\s*(?:(${U})\\.?)?$`,'iu'), SOLO=new RegExp(`^(?:un[oa]s\\s+)?(${U})(?!\\p{L})\\s+`,'iu');
  const mide=(n,u)=>{if(u==='vago')return{n:null,u:''};const p=POR[u];return p?{n:n*p[0],u:p[1]}:{n,u:u||''};};
  // Separa la cantidad del resto: "1 kg y ¼ de calabacines" → {n:1250,u:'g',resto:'calabacines'}. De "4-5" se queda con el mayor.
  function cantidad(linea,alFinal){const t=arregla(linea);let m=INI.exec(t),r;
    if(m&&(r=Math.max(valor(m[1]),m[2]?valor(m[2]):0)+(m[4]?valor(m[4]):0))>0)r={...mide(r,m[3]&&deU(m[3])),resto:t.slice(m[0].length)};
    else if(alFinal&&(m=FIN.exec(t))&&valor(m[2])>0)r={...mide(valor(m[2]),m[3]&&deU(m[3])),resto:m[1]};
    else if((m=SOLO.exec(t))&&(ENV.includes(deU(m[1]))||deU(m[1])==='vago'))r={...mide(1,deU(m[1])),resto:t.slice(m[0].length)};
    else return{n:null,u:'',resto:t};
    if(ENV.includes(r.u))r.resto=r.resto.replace(/^(?:pequeñ|grande|median)\p{L}*\s+/iu,'');
    r.resto=r.resto.replace(/^del?\s+/i,'');return r;}
  // Dos nombres con la misma clave son la misma cosa: "Tomates" y "tomates rojos", "Taquitos jamón" y "Jamón taquitos".
  const FUERA=/^(de|del|la|el|los|las|a|para|al|poc[oa]|poquit[oa]|median[oa]s?|pequen[oa]s?|grandes?|gord[oa]s?|fresc[oa]s?|pelad[oa]s?|limpi[oa]s?|madur[oa]s?|multiusos|italianos?|enter[oa]s?|trocead[oa]s?|opcional)$/;
  const SEGUN={cebolla:/^picad/,ajo:/^picad/,perejil:/^picad/,tomat:/^(picad|rallad|roj|pera)/,zanahoria:/^rallad/,huevo:/^dur/};
  const raizDe=w=>w.length<4?w:w.replace(/ces$/,'z').replace(/(e?s|e)$/,'');
  function clave(nombre){const w=plano(nombre.replace(/\([^)]*\)/g,' ')).split(/[^a-z0-9]+/).filter(Boolean),b=w.filter(x=>!FUERA.test(x)),r=b.length?b:w,c=raizDe(r[0]||'');
    return[...new Set(r.filter((x,i)=>!i||!SEGUN[c]?.test(x)).map(raizDe))].sort().join(' ');}
  const DESP=/^(sal|pimienta|aceit|vinagr|oregano|azucar|pimenton|agua|perejil|eneldo|comino|canela|laurel|especia|ajo polvo|agua caldo|aceit oliva|gruesa sal)$/;
  const NOES=/^(si|para|al|a|opcional|mejor|que|no|en|sin|con|o|se)\s/i;
  // Lo que hay que comprar por una línea de receta: [{nombre, alt, n, u}]. n es null si no dice cuánto.
  function lee(linea){let t=String(linea||'').trim();if(!t||/:$/.test(t))return[];
    const par=[...t.matchAll(/\(([^)]*)\)/g)].map(m=>m[1]);t=t.replace(/\([^)]*\)/g,' ').replace(/\s+/g,' ').trim();
    const [uno,...mas]=t.replace(/(\d),(\d)/g,'$1.$2').split(/\s*,\s*/),o=[];let c=cantidad(uno);
    let nom=c.resto.split(/\.(?:\s|$)/)[0].trim();
    if(c.n===null&&nom===uno.replace(/\.$/,''))for(const p of par){const q=cantidad(p);if(q.n!==null&&!q.resto)c={...q};}
    const [prim,...ys]=nom.split(/\s+y\s+(?=[\d½¼¾⅓⅔])/);nom=prim;
    const sueltos=c.n===null&&(mas.length||/^sal\s+y\s/i.test(nom))&&!mas.some(x=>NOES.test(x))?nom.split(/\s+y\s+/):[nom];
    for(const x of sueltos){const a=c.n===null?[x]:x.split(/\s+o\s+/),q=x===nom?c:cantidad(x),n=(x===nom?a[0]:q.resto).trim();if(!n)continue;const glu=par.find(p=>/gluten/i.test(p));
      const d={nombre:n[0].toUpperCase()+n.slice(1).replace(/\p{Lu}{4,}/gu,w=>w.toLowerCase())+(glu&&!/gluten/i.test(n)?` (${glu})`:''),alt:[a.length>1?'o '+a.slice(1).join(' o '):'',par.some(p=>/^opcional$/i.test(p.trim()))?'opcional':''].filter(Boolean).join(', '),n:q.n,u:q.u};if(d.u===''&&d.n!==null&&clave(d.nombre)==='ajo')d.u='diente';if(d.u==='g'&&clave(d.nombre)==='lech')d.u='ml';if(clave(d.nombre)!=='agua')o.push(d);}
    for(const x of ys)o.push(...lee(x));
    for(const x of mas)if(/^[\d½¼¾⅓⅔]/.test(x)||c.n===null&&!NOES.test(x)&&x)for(const y of x.split(/\s+y\s+/))o.push(...lee(y));
    return o;}
  const kilos=(n,a,b)=>n>=999?String(Math.round(n/10)/100).replace('.',',')+' '+b:(n<20?Math.ceil(n-.02):Math.round(n/5)*5)+' '+a;
  // Texto de una cantidad. Para comprar, las piezas van enteras (½ cebolla es 1); con exacta, tal cual.
  function mira([n,u],exacta){if(u==='g')return kilos(n,'g','kg');if(u==='ml')return kilos(n,'ml','l');
    const v=exacta||['vaso','taza','cucharada','cucharadita'].includes(u)?num(n):String(Math.ceil(n-.03));return u?v+' '+u+(n>1.02&&v!=='1'?'s':''):v;}
  const junta=(a,b)=>{const o=a.map(x=>[...x]);for(const [n,u] of b){const y=o.find(x=>x[1]===u);if(y)y[0]+=n;else o.push([n,u]);}return o;};
  const texto=x=>[x.txt,...(x.cants||[]).map(c=>mira(c))].filter(Boolean).join(' + ')+(x.algo&&(x.txt||x.cants?.length)?' y algo más':'');
  // Quita de una cosa de la lista lo que pedían unos platos (sus claves en de). Si ya no la pide nadie ni se apuntó a mano, sobra.
  function resta(x,claves){const de={...x.de},cants=(x.cants||[]).map(c=>[...c]);for(const k of claves){for(const [n,u] of de[k]?.cants||[]){const y=cants.find(c=>c[1]===u);if(y)y[0]-=n;}delete de[k];}
    const {algo,...z}=x,r={...z,de,cants:cants.filter(c=>c[0]>.01)};if(Object.values(de).some(d=>d.algo))r.algo=true;return{x:r,sobra:!r.mano&&!r.txt&&!r.cants.length&&!Object.keys(de).length};}
  // platos: [{nombre, clave, ingredientes, f}], con f lo que hay que multiplicar. Devuelve cada cosa una vez, con todo sumado y de qué platos sale.
  function suma(platos){const m=new Map();for(const p of platos)for(const g of p.ingredientes)for(const x of lee(g)){const k=clave(x.nombre),y=m.get(k)||{clave:k,nombre:x.nombre,cants:[],algo:false,de:[],por:{},despensa:DESP.test(k)};m.set(k,y);
      const c=x.n===null?[]:[[x.n*p.f,x.u]];y.cants=junta(y.cants,c);if(!c.length)y.algo=true;if(p.clave){const q=y.por[p.clave]||={cants:[]};q.cants=junta(q.cants,c);if(!c.length)q.algo=true;}
      if(!/gluten/i.test(y.nombre)&&(x.nombre.length<y.nombre.length||/gluten/i.test(x.nombre)))y.nombre=x.nombre;
      const d=y.de.find(z=>z.plato===p.nombre)||(y.de.push({plato:p.nombre,cants:[],alt:''}),y.de.at(-1));d.cants=junta(d.cants,c);d.alt=d.alt||x.alt;}
    return[...m.values()].sort((a,b)=>a.despensa-b.despensa||a.nombre.localeCompare(b.nombre,'es'));}
  // Lo escrito a mano: "leche, 2 kg de patatas" → [{nombre, cants}]. El nombre se respeta tal cual.
  const aMano=t=>String(t||'').replace(/(\d),(\d)/g,'$1.$2').split(/\s*[,\n]\s*/).map(x=>{const c=cantidad(x,true),r=c.resto.trim();return{nombre:r&&r[0].toUpperCase()+r.slice(1),cants:c.n===null?[]:[[c.n,c.u]]};}).filter(x=>x.nombre);
  // Una cantidad sola: "1 kg + 2" → {cants}. Si no se entiende, se guarda el texto.
  function soloCant(t){t=t.trim();const l=t.split(/\s*\+\s*/).filter(Boolean).map(x=>cantidad(x.replace(/(\d),(\d)/g,'$1.$2')));return l.every(c=>c.n!==null&&!c.resto)?{cants:junta([],l.map(c=>[c.n,c.u])),txt:''}:{cants:[],txt:t};}
  return {lee,clave,suma,resta,junta,texto,mira,aMano,soloCant};
})();
if(typeof module!=='undefined')module.exports=Compra;
