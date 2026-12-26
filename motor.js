// Reglas del menú. Sin interfaz: se puede probar por separado.
const Motor = (() => {
  const GRUPOS = {verduras:'Verduras',hidratos:'Hidratos de carbono',legumbres:'Legumbres',huevos:'Huevo',pescado:'Pescado',carne:'Carne',pollo:'Pollo o pavo',otros:'Otros',salsas:'Salsas'};
  const DIAS = ['Lunes','Martes','Miércoles','Jueves','Viernes'];
  const BIT = {legumbres:1,hidratos:2,verduras:4,pescado:8,carne:16,huevos:32,pollo:64,otros:0,salsas:0};
  const plano = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const clave = s => plano(s).split(/\s+/).map(w=>w.replace(/(?<=[^aeiou])es$|s$/,'')).join(' ');
  const mascara = r => r ? r.grupos.reduce((m,g)=>m|(BIT[g]||0),0) : 0;
  // Reparto de las 5 comidas: legumbres, hidratos, verduras, pescado y una repetida que no sea pescado.
  const PERM = [];
  (function p(a,resto){ if(!resto.length) return PERM.push(a); resto.forEach((x,i)=>p([...a,x],resto.filter((_,j)=>j!==i))); })([],[1,2,4,8,7]);
  function fallosReparto(ms){ let b=9; for(const q of PERM){ let f=0; for(let i=0;i<5;i++) if(!(ms[i]&q[i])) f++; if(f<b){b=f; if(!b) break;} } return b; }

  // ctx: {tiempo:[10], domingo, recientes:{id:semanas}}. Huecos 0-4 comidas, 5-9 cenas.
  const congelado = (r,i,ctx) => !!r && r.congelado>=2 && !delDomingo(r,i,ctx);
  const delDomingo = (r,i,ctx) => !!r && ctx.domingo && i<2 && r.aguanta;
  function pegaTiempo(r,i,ctx){ return !(congelado(r,i,ctx)||delDomingo(r,i,ctx)) && r.tarda==='mucho' && ctx.tiempo[i]==='poco'; }

  function coste(m,ctx){
    let c=0; const ms=m.map(r=>r?r._m:0);
    c+=fallosReparto(ms)*300;
    let peces=0; for(let i=0;i<5;i++) if(ms[i]&8) peces++;
    if(peces>1) c+=(peces-1)*250;
    for(let i=0;i<10;i++){ const r=m[i]; if(!r){c+=1000;continue;}
      if(pegaTiempo(r,i,ctx)) c+=100;
      if(ctx.domingo&&i<2&&!r.aguanta) c+=congelado(r,i,ctx)?25:110;
      if(congelado(r,i,ctx)) c+=ctx.tiempo[i]==='poco'?-30:12;
      const w=ctx.recientes&&ctx.recientes[r.id]; if(w) c+=w===1?28:12;
      for(let j=0;j<i;j++){ const s=m[j]; if(!s) continue;
        if(s.id===r.id) c+=1300;
        else if(s._b&&s._b===r._b) c+=i-j===5?200:(i<5)===(j<5)?40:18;
      }
      if(i>=5){ const l=m[i-5]; if(l){ if(l.grupos[0]===r.grupos[0]) c+=130; else if(l._m&r._m) c+=45; }
        for(let j=5;j<i;j++) if(m[j]&&m[j].grupos[0]===r.grupos[0]) c+=j===i-1?34:22; }
    }
    return c;
  }
  const prepara = rs => rs.map(r=>({...r,_m:mascara(r),_b:clave(r.base)}));
  function generar(recetas,ctx,fijos=[],azar=Math.random){
    const R=prepara(recetas), id=new Map(R.map(r=>[r.id,r]));
    const pc=R.filter(r=>r.comida&&!r.finde), pn=R.filter(r=>r.cena&&!r.finde), pool=i=>i<5?pc:pn;
    const de=a=>a.length?a[azar()*a.length|0]:null, libres=[...Array(10).keys()].filter(i=>!(fijos[i]&&id.has(fijos[i])));
    let mejor=null,mc=Infinity;
    for(let v=0;v<5;v++){
      const cats=PERM[azar()*PERM.length|0];
      let m=Array.from({length:10},(_,i)=>libres.includes(i)?(i<5?de(pc.filter(r=>r._m&cats[i])):de(pn)):id.get(fijos[i])), c=coste(m,ctx);
      if(c<mc){mc=c;mejor=m.slice();}
      if(!libres.length) break;
      for(let k=0,N=5000;k<N;k++){ const T=60*(1-k/N)+.5,n=m.slice(),i=de(libres);
        if(azar()<.35){ const j=de(libres.filter(x=>(x<5)===(i<5))); [n[i],n[j]]=[n[j],n[i]]; }
        else n[i]=azar()<.04?null:de(pool(i));
        const d=coste(n,ctx); if(d<=c||azar()<Math.exp((c-d)/T)){m=n;c=d; if(c<mc){mc=c;mejor=m.slice();}}
      }
    }
    return mejor.map(r=>r?r.id:null);
  }
  function alternativas(recetas,ctx,ids,i){
    const R=prepara(recetas), id=new Map(R.map(r=>[r.id,r])), m=ids.map(x=>id.get(x)||null);
    return R.filter(r=>(i<5?r.comida:r.cena)&&!r.finde&&!ids.includes(r.id)).map(r=>{const n=m.slice();n[i]=r;return{id:r.id,c:coste(n,ctx)};}).sort((a,b)=>a.c-b.c).map(x=>x.id);
  }
  // Segundo paso: a cada primero le busca un segundo, y al revés. Las cremas pueden repetirse para dos días.
  const pareja = r => r&&r.plato==='segundo'?'primero':r&&r.plato==='primero'?'segundo':null;
  function costePareja(r,i,p,con,ctx){ // p: platos principales, con: acompañamientos ya puestos
    const main=p[i], j=i<5?i+5:i-5, otros=[p[j],con[j]].filter(Boolean); let c=0;
    if(p.some(x=>x&&x.id===r.id)) c+=1300;
    const n=con.filter((x,k)=>x&&k!==i&&x.id===r.id).length; if(n) c+=n*(r.congelado>=2&&r.congelado<2*(n+1)?120:45);
    if(pegaTiempo(r,i,ctx)) c+=100;
    if(ctx.domingo&&i<2&&!r.aguanta) c+=congelado(r,i,ctx)?10:110;
    if(congelado(r,i,ctx)) c+=ctx.tiempo[i]==='poco'?-20:10;
    if(r._b&&r._b===main._b) c+=200; if(r.grupos[0]===main.grupos[0]) c+=90;
    if(i<5&&r._m&8) c+=250;
    if((r._m&main._m)&2) c+=40;
    for(const o of otros){ if(o.id===r.id) c+=300; else if(r._b&&r._b===o._b) c+=200; else if(r.grupos[0]===o.grupos[0]) c+=r.plato==='primero'?25:80; }
    const w=ctx.recientes&&ctx.recientes[r.id]; if(w) c+=w===1?12:5;
    return c;
  }
  const opciones=(R,i,p)=>{const t=pareja(p[i]);return t?R.filter(r=>r.plato===t&&(i<5?r.comida:r.cena)&&!r.finde&&r.id!==p[i].id):[];};
  // fijos[i]: id que se respeta, false para dejarlo sin acompañar, undefined para elegir.
  function acompana(recetas,ctx,ids,fijos=[],azar=Math.random){
    const R=prepara(recetas), id=new Map(R.map(r=>[r.id,r])), p=ids.map(x=>id.get(x)||null);
    const libre=i=>p[i]&&pareja(p[i])&&!(fijos[i]===false||id.has(fijos[i])); let mejor=null,mc=Infinity;
    for(let v=0;v<12;v++){ const con=p.map((_,i)=>id.get(fijos[i])||null);
      for(let paso=0;paso<2;paso++) for(let i=0;i<10;i++) if(libre(i)){ let b=null,bc=900; con[i]=null;
        for(const r of opciones(R,i,p)){ const c=costePareja(r,i,p,con,ctx)+azar()*20; if(c<bc){bc=c;b=r;} } con[i]=b; }
      let c=0; con.forEach((r,i)=>{ if(libre(i)) c+=r?costePareja(r,i,p,con.map((x,k)=>k===i?null:x),ctx):900; });
      if(c<mc){mc=c;mejor=con;} }
    return mejor.map((r,i)=>r?r.id:null);
  }
  function alternativasPareja(recetas,ctx,ids,cons,i){
    const R=prepara(recetas), id=new Map(R.map(r=>[r.id,r])), p=ids.map(x=>id.get(x)||null), con=cons.map((x,k)=>k===i?null:id.get(x)||null);
    return opciones(R,i,p).filter(r=>r.id!==cons[i]).map(r=>({id:r.id,c:costePareja(r,i,p,con,ctx)})).sort((a,b)=>a.c-b.c).map(x=>x.id);
  }
  function avisos(recetas,ctx,ids,cons=[]){
    const id=new Map(prepara(recetas).map(r=>[r.id,r])), m=ids.map(x=>id.get(x)||null), out=[], ms=m.map(r=>r?r._m:0);
    const vac=m.map((r,i)=>r?null:`${DIAS[i%5].toLowerCase()} (${i<5?'comida':'cena'})`).filter(Boolean);
    if(vac.length) out.push(`Sin plato: ${vac.join(', ')}. Faltan recetas que encajen ahí.`);
    for(const g of ['legumbres','hidratos','verduras','pescado']) if(!ms.slice(0,5).some(x=>x&BIT[g])) out.push(`Falta un día de ${GRUPOS[g].toLowerCase()} en las comidas.`);
    if(!vac.length&&fallosReparto(ms)&&!out.length) out.push('Las comidas no completan el reparto: legumbres, hidratos, verduras, pescado y una repetida.');
    if(ms.slice(0,5).filter(x=>x&8).length>1) out.push('Hay más de una comida con pescado.');
    m.forEach((r,i)=>{ if(!r) return; const d=DIAS[i%5], q=i<5?'comida':'cena';
      if(pegaTiempo(r,i,ctx)) out.push(`${d}, ${q}: ${r.nombre} tarda mucho y ese día tienes poco tiempo.`);
      if(ctx.domingo&&i<2&&!r.aguanta&&!congelado(r,i,ctx)) out.push(`${d}: ${r.nombre} no aguanta 2 días en la nevera, no sirve para cocinarlo el domingo.`);
      if(i>=5&&m[i-5]&&(m[i-5].grupos[0]===r.grupos[0]||(r._b&&r._b===m[i-5]._b))) out.push(`${d}: la comida y la cena se parecen.`);
      if(ids.indexOf(r.id)<i) out.push(`${r.nombre} sale dos veces.`);
      const t=pareja(r), a=id.get(cons[i]);
      if(t&&!a&&cons[i]!==false) out.push(`${d}, ${q}: ${r.nombre} necesita un ${t} y no hay ninguno que encaje.`);
      if(a){ if(pegaTiempo(a,i,ctx)) out.push(`${d}, ${q}: ${a.nombre} tarda mucho y ese día tienes poco tiempo.`);
        if(ctx.domingo&&i<2&&!a.aguanta&&!congelado(a,i,ctx)) out.push(`${d}: ${a.nombre} no aguanta 2 días en la nevera, no sirve para cocinarlo el domingo.`);
        const k=i<5?i+5:i-5; if(m[k]&&(a.id===m[k].id||(a._b&&a._b===m[k]._b))&&i>=5) out.push(`${d}: la comida y la cena se parecen.`); }
    });
    return out;
  }
  // Congelador: envases es la lista de raciones de cada envase, p. ej. [2,2,1].
  const suma=e=>e.reduce((a,b)=>a+b,0), reparte=n=>[...Array(Math.floor(n/2)).fill(2),...(n%2?[1]:[])];
  function saca(env,n=2){ const e=[...env].sort((a,b)=>b-a); if(suma(e)<n) return null; if(e.includes(n)) return [n];
    const chicos=[]; let t=0; for(const x of e) if(x<n&&t+x<=n){chicos.push(x);t+=x;} if(t===n) return chicos;
    const grande=e.filter(x=>x>n).pop(); if(grande) return [grande]; const o=[];t=0; for(const x of e){o.push(x);t+=x;if(t>=n)break;} return o; }
  const quita=(env,q)=>{const e=[...env];for(const x of q){const i=e.indexOf(x);if(i>=0)e.splice(i,1);}return e;};
  function envTexto(env){ const c={}; env.forEach(x=>c[x]=(c[x]||0)+1); const t=Object.keys(c).sort((a,b)=>b-a).map((k,i)=>`${c[k]} ${i?'':c[k]===1?'envase ':'envases '}de ${k}`); return t.length>1?t.slice(0,-1).join(', ')+' y '+t[t.length-1]:t[0]||''; }
  function normal(r){ const a=v=>(Array.isArray(v)?v:String(v||'').split('\n')).map(x=>String(x).trim()).filter(Boolean).slice(0,80);
    let g=a(r.grupos).map(plano).filter(x=>x in GRUPOS); g=[...new Set(g)]; if(!g.length) g=['otros'];
    const min=+r.minutos||0, w=String(r.url||'').trim(), u=/^[\w-]+(\.[\w-]+)+(\/|$)/.test(w)?'https://'+w:w, env=(Array.isArray(r.envases)?r.envases.map(x=>Math.round(+x)).filter(x=>x>0&&x<=20):reparte(Math.max(0,Math.round(+r.congelado)||0))).slice(0,60).sort((a,b)=>b-a); const o={nombre:String(r.nombre||'').trim().slice(0,120),grupos:g,comida:!!r.comida,cena:!!r.cena,finde:!!r.finde,plato:['unico','primero','segundo'].includes(r.plato)?r.plato:'unico',base:String(r.base||'').trim().slice(0,60),tarda:r.tarda==='poco'||r.tarda==='mucho'?r.tarda:min>0&&min<=25?'poco':'mucho',aguanta:!!r.aguanta,congelable:!!r.congelable,raciones:Math.max(0,Math.min(20,Math.round(+r.raciones)||0)),envases:env,congelado:suma(env),ingredientes:a(r.ingredientes),pasos:a(r.pasos),notas:String(r.notas||'').trim().slice(0,1000),url:/^https?:\/\//.test(u)?u:''};
    return o; }
  const FR={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3};
  const num=v=>{ if(v>=20) return String(Math.round(v)); const e=Math.floor(v+.02), f=Object.keys(FR).find(k=>Math.abs(FR[k]-(v-e))<.03);
    if(f) return (e?e+' y ':'')+f; return Math.abs(v-e)<.03?String(e):String(Math.max(.1,Math.round(v*10)/10)).replace('.',','); };
  const N='(?:\\d+(?:[.,]\\d+)?(?:\\s*/\\s*\\d+)?(?:\\s*y\\s*[½¼¾⅓⅔]|\\s*[½¼¾⅓⅔])?|[½¼¾⅓⅔])';
  const valor=t=>{ let v=0; t=t.replace(/[½¼¾⅓⅔]/g,c=>{v+=FR[c];return '';}).replace(/\by\b/,'').trim();
    if(t.includes('/')){ const [a,b]=t.split('/'); return v+a/b; } return v+(t?+t.replace(',','.'):0); };
  // Adapta las cantidades de una línea. No toca los tamaños de envase entre paréntesis, como "(345 gr sin escurrir)".
  function escala(linea,f){ if(!f||Math.abs(f-1)<.01) return linea;
    const por=t=>num(valor(t)*f);
    const yaKg=new RegExp('^\\s*\\d+\\s*(?:kg|l|litros?|kilos?)\\s+y\\s+[½¼¾]','i');
    const trozo=t=>{ if(yaKg.test(t)) return t.replace(/^(\s*)(\d+)\s*(\S+)\s+y\s+([½¼¾])/,(_,e,a,u,b)=>e+num((+a+FR[b])*f)+' '+u);
      return t.replace(new RegExp(`^(\\s*(?:unos |unas )?)(${N})(?:(\\s*-\\s*)(${N}))?`,'i'),(_,e,a,g,b)=>e+por(a)+(b?g+por(b):'')); };
    return linea.split(/(\([^)]*\))/).map(t=>{
      if(t[0]==='(') return t.includes('+')?'('+t.slice(1,-1).split('+').map(trozo).join('+')+')':t;
      return t.split(/(\s+o\s+|\s+\+\s+)/i).map(trozo).join('');
    }).join(''); }
  return {escala,GRUPOS,DIAS,plano,pareja,generar,acompana,alternativas,alternativasPareja,avisos,normal,reparte,saca,quita,envTexto,congelado,delDomingo,coste,prepara};
})();
if(typeof module!=='undefined') module.exports=Motor;
