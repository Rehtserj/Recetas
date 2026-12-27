// Guarda todo en datos.json, dentro de un repositorio privado de GitHub.
// La clave vive solo en este móvil (localStorage) y viaja únicamente a api.github.com.
const Datos = (() => {
  const COLS=['recetas','menus','pendientes','ajustes','congelador','compra'], K='recetas-app';
  const lee=k=>{try{return JSON.parse(localStorage.getItem(K+k));}catch{return null;}}, pon=(k,v)=>{try{v===null?localStorage.removeItem(K+k):localStorage.setItem(K+k,JSON.stringify(v));}catch{}};
  let cfg=lee('-clave'), base=lee('-base'), ops=lee('-ops')||[], oyentes=[], aviso=()=>{}, tarea=null, reloj=null;
  const b64=s=>{const b=new TextEncoder().encode(s);let o='';for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(o);};
  const txt=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
  async function api(ruta,o={}){let r;
    try{r=await fetch(`https://api.github.com/repos/${cfg.repo}/contents/${ruta}`,{...o,cache:'no-store',headers:{Authorization:'Bearer '+cfg.clave,Accept:'application/vnd.github+json'}});}catch{throw{code:'red'};}
    if(r.status===401||(r.status===403&&r.headers.get('x-ratelimit-remaining')!=='0'))throw{code:'clave'};
    if(r.status===404)throw{code:'no'};if(r.status===409||r.status===422)throw{code:'choque'};if(!r.ok)throw{code:'red'};return r.status===204?null:r.json();}
  const vacio=()=>Object.fromEntries(COLS.map(c=>[c,{}]));
  function aplica(d,os){const n={...vacio(),...d};for(const o of os){n[o.c]={...n[o.c]};if(o.v===null)delete n[o.c][o.id];else n[o.c][o.id]=o.v;}return n;}
  const actual=()=>aplica(base||{},ops), avisa=()=>{const d=actual();oyentes.forEach(f=>f(d));};
  async function baja(){try{const j=await api('datos.json');return{sha:j.sha,d:JSON.parse(txt(j.content))};}catch(e){if(e.code==='no'){await api('');return{sha:undefined,d:vacio()};}throw e;}}
  // Lee lo último, añade solo lo cambiado aquí y guarda. Si el otro móvil guardó a la vez, se repite.
  async function sincroniza(){if(!cfg)return;for(let v=0;v<5;v++){const{sha,d}=await baja();const n=ops.length;
      if(n){try{await api('datos.json',{method:'PUT',body:JSON.stringify({message:'Actualizar datos',content:b64(JSON.stringify(aplica(d,ops),null,1)),sha})});}catch(e){if(e.code==='choque'){await new Promise(s=>setTimeout(s,300*(v+1)));continue;}throw e;}
        base=aplica(d,ops.slice(0,n));ops=ops.slice(n);pon('-ops',ops);}
      else base=d;
      pon('-base',base);avisa();if(!ops.length)return;}
    throw{code:'red'};}
  function ya(){return tarea=(tarea||Promise.resolve()).then(sincroniza).then(()=>aviso(null),e=>aviso(e.code||'red'));}
  function luego(){clearTimeout(reloj);reloj=setTimeout(ya,900);}
  addEventListener('online',ya);document.addEventListener('visibilitychange',()=>{if(cfg)ya();});setInterval(()=>{if(cfg&&!document.hidden)ya();},30000);
  return {
    hay:()=>!!cfg, repo:()=>cfg?.repo, pendientes:()=>ops.length,
    async conecta(repo,clave){const antes=cfg;cfg={repo,clave};try{const{d}=await baja();base=aplica(d,[]);pon('-base',base);pon('-clave',cfg);avisa();}catch(e){cfg=antes;throw e;}},
    olvida(){cfg=null;base=null;ops=[];for(const k of['-clave','-base','-ops'])pon(k,null);},
    enlace:()=>location.origin+location.pathname+'#c='+b64(JSON.stringify(cfg)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),
    deEnlace(h){try{const j=JSON.parse(txt(h.replace(/^#c=/,'').replace(/-/g,'+').replace(/_/g,'/')));return j.repo&&j.clave?j:null;}catch{return null;}},
    escucha(f,g){oyentes.push(f);aviso=g;if(base)f(actual());ya();},
    pon(c,id,v){ops.push({c,id,v});pon('-ops',ops);luego();},
    // Lectura de webs: la hace una tarea de GitHub en el repositorio de datos.
    async pideWeb(url){const id='e'+Date.now().toString(36);await api(`enlaces/${id}.json`,{method:'PUT',body:JSON.stringify({message:'Leer una receta',content:b64(JSON.stringify({url}))})});return id;},
    async esperaWeb(id,ms=150000){const t=Date.now();while(Date.now()-t<ms){await new Promise(s=>setTimeout(s,6000));try{const j=await api(`leidas/${id}.json`);return JSON.parse(txt(j.content));}catch(e){if(e.code!=='no'&&e.code!=='red')throw e;}}throw{code:'tarda'};}
  };
})();
