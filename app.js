{
const {GRUPOS,DIAS,plano}=Motor, $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const COL={legumbres:'#f2a65a',hidratos:'#ffd95c',verduras:'#a5d66f',pescado:'#86cdee',carne:'#f79d92',huevos:'#fff0b0',pollo:'#fbbf8f',otros:'#d3c7f2',salsas:'#e8b4d4'};
const P='fill="none" stroke="#141b3c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"';
const DIB={legumbres:`<g transform="rotate(-38 50 50)"><path ${P} d="M4 50C20 26 80 26 96 50 80 74 20 74 4 50zM96 50c4 0 6-3 7-7"/><circle ${P} cx="29" cy="50" r="8"/><circle ${P} cx="50" cy="50" r="10"/><circle ${P} cx="71" cy="50" r="8"/></g>`,hidratos:`<path ${P} d="M50 95V20M50 45C30 45 28 28 28 22c14 0 22 8 22 23zm0 0c20 0 22-17 22-23-14 0-22 8-22 23zm0 26C30 71 28 54 28 48c14 0 22 8 22 23zm0 0c20 0 22-17 22-23-14 0-22 8-22 23z"/>`,verduras:`<path ${P} d="M15 85C10 40 40 12 88 12c2 48-24 80-73 73zm0 0L62 38"/>`,pescado:`<path ${P} d="M8 50c18-30 48-30 66 0-18 30-48 30-66 0zm66 0 20-20v40zM28 45h1"/>`,carne:`<path ${P} d="M30 32C18 34 9 28 8 18c10-2 20 2 24 10M70 32c12 2 21-4 22-14-10-2-20 2-24 10M30 32c4-8 12-11 20-11s16 3 20 11c3 9 1 19-2 27M30 32c-3 9-1 19 2 27M32 59c-6 4-8 10-7 15 2 9 13 14 25 14s23-5 25-14c1-5-1-11-7-15-5-3-11-4-18-4s-13 1-18 4zM40 41v1M60 41v1M41 71v2M59 71v2"/>`,pollo:`<path ${P} d="M12 44c2 26 16 38 36 38 22 0 34-14 34-34V32c0-9-6-14-13-14s-13 5-13 13c0 12-8 17-18 17-10 0-18-2-26-4zM82 30l11 5-11 5M62 18c-1-7 4-10 7-6 3-5 9-2 8 5M70 31v1M42 82v11M56 81v12M30 58c4 9 16 11 24 3"/>`,huevos:`<path ${P} d="M50 10c18 0 32 30 32 48S68 90 50 90 18 76 18 58s14-48 32-48z"/>`,otros:`<path ${P} d="M12 50h76c0 22-16 36-38 36S12 72 12 50zM35 35c-6-8 6-12 0-20m22 20c-6-8 6-12 0-20"/>`};
const dib=g=>`<svg viewBox="0 0 100 100" aria-hidden="true">${DIB[g]||DIB.otros}</svg>`;
// Por defecto, poco tiempo en las comidas de martes y jueves y en las cenas de lunes y miércoles.
const T0=['mucho','poco','mucho','poco','mucho','poco','mucho','poco','mucho','mucho'], TUP=[true,true,true,true,false], SINP=[false,false,false,false,true], FRI=[true,false,false,false,false]; // El lunes no se puede calentar la comida. De lunes a jueves se come de tupper; el viernes, en casa y sin pescado.
const TN={poco:'Poco tiempo',mucho:'Con tiempo'}, TR={poco:'Se tarda poco',mucho:'Se tarda mucho'}, PL={unico:'Plato único',primero:'Primer plato',segundo:'Segundo plato'}, CU={comida:'Solo comida',cena:'Solo cena',ambas:'Comida y cena',no:'No entra en el menú'}, TE={verano:'De verano',invierno:'De invierno'};
const cuando=r=>r.comida?(r.cena?'ambas':'comida'):r.cena?'cena':'no', servir=r=>r.grupos[0]==='salsas'||!r.comida?'':PL[r.plato]+(r.cena&&r.plato!=='unico'?' en la comida':''), deCuando=v=>({comida:v==='comida'||v==='ambas',cena:v==='cena'||v==='ambas'});

let tab='menu',lunes=inicio(),editando=null,borradores=[],abierto=null;
let listo=false;const D={recetas:new Map(),menus:new Map(),pendientes:new Map(),congelador:new Map(),compra:new Map(),ajustes:{},puesto:{},nocomp:{},grande:[]};
const clave=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function inicio(){const d=new Date();d.setHours(12,0,0,0);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w+(w>=5?7:0));return d;}
const mas=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
// Los platos "solo si hay en el congelador" también valen si están, con el mismo nombre, en Carne, pescado y otros.
const viva=r=>r?.soloCong?{...r,enLista:[...D.congelador.values()].some(c=>plano(c.nombre)===plano(r.nombre)&&(c.paq?.length||c.duda))}:r;
const recetas=()=>[...D.recetas.values()].map(viva).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
const {raiz}=Motor, R=id=>viva(D.recetas.get(id))||(String(id).includes('~')?Motor.variante(viva(D.recetas.get(raiz(id))),id.split('~')[1]):undefined);
const lista=a=>a.length>1?a.slice(0,-1).join(', ')+' o '+a[a.length-1]:a[0]||'';
const conQue=r=>r.unicoCon?.length&&(r.comida||Motor.siempre(r))?(Motor.siempre(r)?'Siempre con ':'Plato único con ')+lista(r.unicoCon.map(x=>Motor.con(x)[0].toLowerCase())):'';
// Al abrir un cuadro no se marca ningún botón. Tocar fuera equivale a cancelar.
// Con una ventana abierta, la página de detrás se queda fija (en el iPhone no basta con overflow:hidden) y al cerrarla vuelve a donde estaba.
let fondo=null;
function sujeta(){if(fondo!==null)return;fondo=scrollY;const h=document.documentElement;h.style.overflowY=innerWidth>h.clientWidth?'scroll':'';Object.assign(document.body.style,{position:'fixed',top:-fondo+'px',left:0,right:0});}
function suelta(){if(fondo===null||document.querySelector('dialog[open]'))return;const y=fondo;fondo=null;document.documentElement.style.overflowY='';Object.assign(document.body.style,{position:'',top:'',left:'',right:''});scrollTo({top:y,behavior:'instant'});}
function muestra(d){sujeta();d.showModal();d.focus({preventScroll:true});}
document.querySelectorAll('dialog').forEach(d=>{const fuera=e=>{const r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};let empezo=false;
  d.addEventListener('pointerdown',e=>empezo=fuera(e));d.addEventListener('click',e=>{if(!empezo||!fuera(e))return;empezo=false;if(d.id==='ed'){if(!sinGuardar())$('ecan').click();}else{d.returnValue='';d.close();}});d.addEventListener('close',suelta);d.addEventListener('close',()=>setTimeout(preguntaCompra,60));});
let tt,td,dicho=false;function toast(t,ms=3500){dicho=true;clearTimeout(td);td=setTimeout(()=>dicho=false,900);$('toast').textContent=t;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,ms);}

function guarda(path,data,borrar){const [c,id]=path.split('/');Datos.pon(c,id,borrar?null:data);return Promise.resolve();}
const limpia=r=>{const {id,enLista,...x}=r;return x;};
const conEnv=(r,env)=>({...r,envases:[...env].sort((a,b)=>b-a),congelado:env.reduce((a,b)=>a+b,0)});
// De dónde sale un envase (pozo): el id de la receta o, si se congeló ya con el extra, el de la variante ("receta~pollo", en envCon). Un segundo con algo añadido, o lo que va siempre con algo, también vale de los de la receta sola.
const envDe=y=>{const r=D.recetas.get(raiz(y));return(y.includes('~')?r?.envCon?.[y.split('~')[1]]:r?.envases)||[];};
const pozos=id=>{const b=raiz(id);const r=D.recetas.get(b);return id===b?[b]:!r||!Motor.deSola(r)?[id]:envDe(id).length?[id,b]:[b];};
const pozoDe=(id,n)=>pozos(id).find(y=>Motor.saca(envDe(y),n));
const conPozo=(r,y,env)=>{const x=y.split('~')[1];if(!x)return conEnv(r,env);const {envCon,...z}=r,c={...envCon,[x]:[...env].sort((a,b)=>b-a)};if(!env.length)delete c[x];return Object.keys(c).length?{...z,envCon:c}:z;};
const ponEnv=(y,env)=>ponReceta(conPozo(R(raiz(y)),y,env));
// La receta con los envases de los que puede salir para n personas.
const RC=(id,n)=>{const r=R(id),y=r&&pozoDe(id,n);return y?conEnv(r,envDe(y)):r;};
// Un nombre escrito a mano que es una receta con uno de sus extras: "crema con pollo", "Crema pollo".
const sinCon=t=>plano(t).split(/[^a-z0-9ñ]+/).filter(w=>w&&w!=='con'&&w!=='y').map(w=>w.replace(/s$/,'')).sort().join(' ');
const conExtra=t=>{const l=Motor.variantes(recetas()).filter(r=>r.id.includes('~'));return l.find(r=>plano(r.nombre)===plano(t))||l.find(r=>sinCon(r.nombre)===sinCon(t));};
const congTxt=r=>[r.congelado?Motor.envTexto(r.envases):'',...Object.entries(r.envCon||{}).map(([x,e])=>`${Motor.envTexto(e)} con ${Motor.con(x)[0].toLowerCase()}`)].filter(Boolean).join('; ');
// Primero se guarda y luego se pinta: un fallo al pintar no puede impedir que se guarde.
const ponReceta=r=>{D.recetas.set(r.id,r);const g=guarda('recetas/'+r.id,limpia(r)).catch(()=>{});try{pinta();}catch(e){setTimeout(()=>{throw e;});}return g;};

// Lista para marcar qué platos se hicieron. marcados: todos (true) o una lista de ids. o.otros: nombres sueltos ya apuntados; o.cancela: el segundo botón cierra sin tocar nada. Devuelve {ids, otros} con lo marcado (otros: nombres que no son del recetario), vacíos si no se guarda nada, o null si se cierra.
async function pregunta(titulo,nota,boton,ids,marcados,o={}){$('memno').value=o.cancela?'':'no';$('memno').textContent=o.cancela?'Cancelar':'No guardar nada';const d=$('mem');$('memt').textContent=titulo;$('memn').textContent=nota;$('memsi').textContent=boton;
  $('meml').innerHTML=ids.map(x=>`<label class="ck"><input type="checkbox" value="${esc(x)}"${marcados===true||marcados.includes(x)?' checked':''}>${esc(R(x).nombre)}</label>`).join('')+(o.otros||[]).map(x=>`<label class="ck"><input type="checkbox" value="${esc(x)}" data-otro checked>${esc(x)}</label>`).join('');
  $('memt2').value='';$('memo').hidden=false;$('memq').hidden=true;
  d.returnValue='';muestra(d);const v=await new Promise(ok=>d.onclose=()=>ok(d.returnValue));
  const m=x=>[...$('meml').querySelectorAll('input:checked')].filter(e=>('otro' in e.dataset)===x).map(e=>e.value);
  return v==='si'?{ids:m(false),otros:m(true)}:v==='no'?{ids:[],otros:[]}:null;}
// "¿Habéis hecho otra?": si ya está en las recetas se marca; si no, pregunta si se quiere añadir y abre el editor encima, sin perder lo marcado.
function apunta(v,nombre,otro){let e=[...$('meml').querySelectorAll('input')].find(e=>('otro' in e.dataset)===otro&&(otro?plano(e.value)===plano(v):e.value===v));
  if(!e){$('meml').insertAdjacentHTML('beforeend',`<label class="ck"><input type="checkbox" value="${esc(v)}"${otro?' data-otro':''}>${esc(nombre)}</label>`);e=$('meml').lastElementChild.firstElementChild;}
  e.checked=true;$('memt2').value='';$('memo').hidden=false;$('memq').hidden=true;e.parentElement.scrollIntoView({block:'nearest'});}
function otra(){const t=$('memt2').value.trim().replace(/\s+/g,' ');if(!t){$('memt2').focus();return;}
  const enLista=[...$('meml').querySelectorAll('input:not([data-otro])')].find(e=>plano(R(e.value)?.nombre||'')===plano(t)),r=recetas().find(x=>plano(x.nombre)===plano(t))||conExtra(t);
  if(enLista||r){apunta(enLista?.value||r.id,r?.nombre||t,false);return;}
  $('memqt').textContent=`¿Quieres añadir «${t}» a tus recetas?`;$('memo').hidden=true;$('memq').hidden=false;$('memq').scrollIntoView({block:'center'});}
$('memmas').onclick=otra;
// Con algo escrito y sin añadir, guardar pregunta antes por ello. El Intro del teclado también llega aquí.
$('memsi').onclick=e=>{if($('memt2').value.trim()){e.preventDefault();otra();}};
$('memqn').onclick=()=>{const t=$('memt2').value.trim().replace(/\s+/g,' ');apunta(t,t,true);};
$('memqs').onclick=()=>{const t=$('memt2').value.trim().replace(/\s+/g,' ');edita(null);$('e-nombre').value=t;editando.alGuardar=r=>apunta(r.id,r.nombre,false);};
const juntaOtros=(a,b)=>[...(a||[]),...b].filter((x,i,l)=>l.findIndex(y=>plano(y)===plano(x))===i);
const unicos=l=>[...new Set(l)].filter(R);
// Una semana guardada antes de que acabara (memoEl, el día en que se guardó) puede tener platos de días posteriores sin marcar: siguen pendientes de confirmar.
const pendientes=(k,m)=>m.memo&&m.memoEl?m.platos.flatMap((p,i)=>clave(mas(new Date(k+'T12:00'),i%5))>m.memoEl?partes(p).map(x=>x.id):[]).filter(x=>!m.memo.includes(x)):[];
// Lo que cuenta como comido en otra semana: lo confirmado y, si no se ha confirmado, todo su menú.
const comido=(k,m)=>m.memo?[...m.memo,...pendientes(k,m)]:[...(m.antes||[]),...m.platos.flatMap(partes).map(x=>x.id)];
const deMenu=m=>unicos([...(m.antes||[]),...m.platos.flatMap(partes).map(x=>x.id),...(m.memo||[])]);
function ponMemo(k,memo,otros,memoEl){const {memoEl:_,...m}=D.menus.get(k),x={...m,memo,otros,...(memoEl?{memoEl}:{})};D.menus.set(k,x);guarda('menus/'+k,x).catch(()=>{});}
// Pregunta qué se hizo en cada semana ya pasada y sin confirmar. Devuelve false si se cierra sin contestar.
async function confirma(){const hoy=clave(inicio()),este=clave(lunes);for(const [k,m] of [...D.menus].filter(([k,m])=>k<hoy&&k!==este&&m?.platos?.some(Boolean)&&(!m.memo||pendientes(k,m).some(R))).sort()){
  const ids=deMenu(m);if(!ids.length)continue;
  const v=await pregunta(`¿Qué hicisteis la semana del ${new Date(k+'T12:00').toLocaleDateString('es-ES',{day:'numeric',month:'long'})}?`,'Desmarca lo que no llegasteis a hacer. Solo guardo en la memoria lo marcado, para no repetirlo pronto.','Guardar lo marcado',ids,m.memo?comido(k,m):true);if(!v)return false;
  ponMemo(k,v.ids,juntaOtros(m.otros,v.otros));}
  return true;}
function semana(k=clave(lunes)){const m=D.menus.get(k);return{platos:m?.platos?.length===10?m.platos.map((p,i)=>{if(!p)return null;const {con,...x}=p;return con&&(i<5||con.hecho)?{...x,con:{...con}}:x;}):Array(10).fill(null),
  tiempo:m?.tiempo?.length===10?[...m.tiempo]:[...T0],domingo:m?.domingo??D.ajustes.domingo??true,gente:m?.gente?.length===10?[...m.gente]:Array(10).fill(2),tupper:m?.tupper?.length===5?[...m.tupper]:[...TUP],sinPescado:m?.sinPescado?.length===5?[...m.sinPescado]:[...SINP],sinCalentar:m?.sinCalentar?.length===5?[...m.sinCalentar]:m?.platos?.some(Boolean)?null:[...FRI],congelados:m?.congelados??1,antes:[...(m?.antes||[])],otros:[...(m?.otros||[])],vistos:[...(m?.vistos||[])],memo:m?.memo&&[...m.memo],memoEl:m?.memoEl};}
// Personas para las que se cocina un plato: lo que se haya puesto en el plato o, si no, los que comen ese día.
const para=(s,i,p)=>p?.pers||s.gente[i]||2;
// vistos: lo que se ha descartado al rehacer o borrar esta semana, para no volver a proponerlo. Si la semana ya está guardada (memo) y se cambia un plato, el nuevo ocupa su sitio en lo guardado.
function ponSemana(s){const k=clave(lunes),v=(D.menus.get(k)?.platos||[]).flatMap(partes),n=s.platos.flatMap(partes),esta=(l,x)=>l.some(y=>y.id===x);
  if(s.memo)s.memo=unicos([...s.memo.filter(x=>!esta(v,x)||esta(n,x)||s.antes.includes(x)),...n.filter(x=>!esta(v,x.id)||x.hecho&&!v.some(y=>y.id===x.id&&y.hecho)).map(x=>x.id)]);
  const d={platos:s.platos,tiempo:s.tiempo,domingo:s.domingo,gente:s.gente,tupper:s.tupper,sinPescado:s.sinPescado,sinCalentar:s.sinCalentar,congelados:s.congelados,antes:s.antes,otros:s.otros,...(s.vistos?.length?{vistos:s.vistos}:{}),...(s.memo?{memo:s.memo,...(s.memoEl?{memoEl:s.memoEl}:{})}:{})},f=firma();D.menus.set(k,d);if(firma()!==f)porPreguntar=!!firma();setTimeout(preguntaCompra,60);pinta();guarda('menus/'+k,d).catch(()=>{});}
const partes=p=>p?[p,p.con].filter(x=>x&&x.id):[], idsDe=s=>s.platos.map(p=>p?.id||null), consDe=s=>s.platos.map(p=>p?.con?p.con.id||false:null);
// Lo elegido a mano en cada plato (deCong): true, del congelador; false, se cocina. Sin el campo, lo decide el motor.
const elige=s=>{const o={};s.platos.forEach((p,i)=>partes(p).forEach(x=>{if(typeof x.deCong==='boolean')(o[i]=o[i]||{})[raiz(x.id)]=x.deCong;}));return o;};
// ¿Este plato sale del congelador? Para más de 2 personas, solo si se ha dicho a mano.
const delCong=(s,i,x,r=RC(x.id,para(s,i,x)),n=para(s,i,x))=>(n<=2||x.deCong===true)&&Motor.congelado(r,i,{...s,elige:elige(s),gente:Array(10).fill(n)});
// Envases de una receta que no están ya contados para otro hueco.
const libres=(i,id,n)=>{const sc=sacas().filter(x=>!x.fuera&&!(x.k===clave(lunes)&&x.i===i)),l=pozos(id).map(y=>Motor.quita(envDe(y),sc.filter(x=>x.pozo===y).flatMap(x=>x.q)));return l.find(e=>Motor.saca(e,n))||l[0];};
// Lo comido en la semana de antes o lo previsto en la de después.
const vecina=n=>{const k=clave(mas(lunes,n)),m=D.menus.get(k);return m?.platos?comido(k,m):[];};
function contexto(s){const k0=clave(lunes),men=[...D.menus].filter(([k,m])=>k!==k0&&m?.platos).map(([k,m])=>[Math.max(1,Math.round(Math.abs(new Date(k)-new Date(k0))/6048e5)),comido(k,m)]);
  // antes: lo que ya se hizo de un menú de esta misma semana que luego se rehízo.
  if(s.antes.length)men.push([1,s.antes]);
  // Lo mismo, pero con el día exacto, para que una favorita no salga en menos de dos semanas. De lo hecho antes de rehacer una semana no se sabe el día.
  const cer=[...D.menus].filter(([k,m])=>k!==k0&&m?.platos).map(([k,m])=>[Math.round((new Date(k)-new Date(k0))/6048e5),[...(m.antes||[]).map(x=>[x,null]),...m.platos.flatMap((p,i)=>partes(p).map(x=>[x.id,i%5])),...(m.memo||[]).filter(x=>!m.antes?.includes(x)&&!m.platos.some(p=>partes(p).some(y=>y.id===x))).map(x=>[x,null])].filter(([x])=>comido(k,m).includes(x))]);
  if(s.antes.length)cer.push([0,s.antes.map(x=>[x,null])]);
  return{elige:elige(s),cercanas:Motor.cercanas(cer),tiempo:s.tiempo,domingo:s.domingo,gente:s.gente,tupper:s.tupper,sinPescado:s.sinPescado,sinCalentar:s.sinCalentar,congelados:s.congelados,recientes:Motor.memoria(recetas(),men),extrasCerca:Motor.extrasCerca(recetas(),[...vecina(-7),...s.antes],vecina(7)),temporada:Motor.temporada(mas(lunes,2))};}
// memo: ids que se hicieron de verdad esa semana, según lo que se contesta al hacer el menú siguiente. Sin memo, la semana está sin confirmar.
// Semanas (su lunes) en las que se ha hecho una receta, de la más reciente a la más antigua.
const veces=id=>[...D.menus].filter(([k,m])=>{const es=x=>raiz(x)===raiz(id);return m?.memo?m.memo.some(es):m?.antes?.some(es)||m?.platos?.some(p=>partes(p).some(x=>es(x.id)&&x.hecho));}).map(([k])=>k).sort().reverse();
function salidas(id){const v=veces(id);if(!v.length)return'Todavía no consta que la hayáis hecho';const f=new Date(v[0]+'T12:00').toLocaleDateString('es',{day:'numeric',month:'long',year:'numeric'});return`Hecha en ${v.length} ${v.length===1?'semana':'semanas'}. La última, la del ${f}`;}
// Platos congelados de las semanas en curso, por orden: qué envases salen y qué día hay que sacarlos (la comida, 2 días antes; la cena, el día antes).
function sacas(){const hoy=clave(new Date()),quedan={},o=[];for(const k of [...D.menus.keys()].sort()){const l=new Date(k+'T12:00');if(clave(mas(l,4))<hoy)continue;const s=semana(k);
  for(let j=0;j<10;j++){const i=(j>>1)+(j%2)*5,dia=mas(l,i%5);if(clave(dia)<hoy)continue;
    for(const x of partes(s.platos[i])){const r=R(x.id),n=para(s,i,x);if(!r||x.hecho)continue;if(x.sacado){o.push({k,i,id:x.id,q:x.sacado,fuera:true});continue;}const ps=pozos(x.id).map(y=>[y,quedan[y]||envDe(y)]),[y,env]=ps.find(([,e])=>Motor.saca(e,n))||ps[0];
      if(!delCong(s,i,x,conEnv(r,env)))continue;const q=Motor.saca(env,n);if(!q){if(r.enLista)o.push({k,i,id:x.id,pozo:y,q:[],texto:R(raiz(y)).nombre,dia,cuando:mas(dia,i<5?-2:-1),fuera:false});continue;}quedan[y]=Motor.quita(env,q);
      o.push({k,i,id:x.id,pozo:y,q,texto:`${R(y).nombre} (${q.join('+')})`,dia,cuando:mas(dia,i<5?-2:-1),fuera:false});}}}
  return o;}
const COPO='<svg class="copo" viewBox="0 0 24 24" role="img" aria-label="Congelado"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.5l3 3 3-3M9 20.5l3-3 3 3M3 11l4.2-1.2L6 5.6M21 13l-4.2 1.2 1.2 4.2M3 13l4.2 1.2L6 18.4M21 11l-4.2-1.2L18 5.6"/></svg>';
// El copo va pegado a la última palabra, para que no se quede solo en otra línea.
const conCopo=n=>{const w=n.split(' '),u=w.pop();return`${esc(w.join(' '))} <span style="white-space:nowrap">${esc(u)}${COPO}</span>`;};
const SIQUEDA='Apuntado. Si era lo último, quítalo de la lista del congelador.';
// "Ya está fuera": el envase sale de la lista del congelador y queda apuntado en el plato (sacado). Si ya estaba, lo devuelve.
function ponFuera(k,i,id){const m=D.menus.get(k),s=semana(k),x=partes(s.platos[i]).find(p=>p.id===id),r=R(raiz(id));if(!m||!x||!r)return;let y,env,t;
  if(x.sacado){y=x.pozo||r.id;env=[...envDe(y),...x.sacado];t=`Vuelve al congelador: ${R(y).nombre}${x.sacado.length?` (${x.sacado.join('+')})`:''}.`;delete x.sacado;delete x.pozo;if(x.crudo?.plato){sacaCosas(x.crudo.plato.q,true);t=`Vuelve al congelador: ${textoQ(x.crudo.plato.q)}.`;eligeCrudo(s,i,id,c=>delete c.plato);}}
  else{const h=sacas().find(h=>h.k===k&&h.i===i&&h.id===id);if(!h)return;y=h.pozo;env=Motor.quita(envDe(y),h.q);x.sacado=h.q;if(y!==r.id)x.pozo=y;t=h.q.length?`Quitado del congelador: ${h.texto}.`:SIQUEDA;if(!h.q.length)t=sacaSolo(s,i,id,r)||t;}
  const d={...m,platos:s.platos};D.menus.set(k,d);ponReceta(conPozo(r,y,env));guarda('menus/'+k,d).catch(()=>{});toast(t);}
// Un plato "solo si hay en el congelador" con los paquetes apuntados: salen de la lista los que hacen falta. Sin apuntar cuánto, no se toca.
function sacaSolo(s,i,id,r){const [ci,c]=[...D.congelador].find(([,c])=>plano(c.nombre)===plano(r.nombre)&&c.paq?.length)||[];if(!c)return'';const q=Compra.paquetes([{id:ci,...c,p:0}],null,para(s,i,partes(s.platos[i]).find(p=>p.id===id))).q.map(x=>[ci,x]);eligeCrudo(s,i,id,x=>x.plato={e:'fuera',q});sacaCosas(q);return`Quitado del congelador: ${textoQ(q)}.`;}
// Carne, pescado y otros (sin cocinar) que piden los platos de las semanas en curso. En el plato queda apuntado en crudo: {clave del ingrediente: {e, q}}, con e 'cong' (se coge del congelador), 'comprar' o 'fuera' (ya se ha sacado) y q los paquetes [[id, cuánto]]. Sin apuntar, todavía no se ha elegido.
// de: los paquetes que se proponen; no se cuentan dos veces. Lo elegido va primero y, después, por orden de días. gente: para cuántos, si se está cambiando al hacer la compra.
const cosasCong=()=>{const sol=new Set(recetas().filter(r=>r.soloCong).map(r=>plano(r.nombre)));return[...D.congelador].map(([id,x])=>({id,tipo:'otros',unidad:'',...x,paq:Array.isArray(x.paq)?x.paq:[]})).filter(x=>x.nombre&&(x.paq.length||x.duda)&&!sol.has(plano(x.nombre)));};
const cuantoCosa=(c,q)=>q.length?` (${q.join(' + ')}${c?.unidad==='g'?' g':''})`:'', textoQ=q=>[...new Set(q.map(x=>x[0]))].map(id=>{const c=D.congelador.get(id);return(c?.nombre||'')+cuantoCosa(c,q.filter(x=>x[0]===id&&x[1]).map(x=>x[1]));}).filter(Boolean).join(' y ');
function crudos(gente={}){const cosas=cosasCong();if(!cosas.length)return[];const hoy=clave(new Date()),sc=sacas(),o=[],quedan=new Map(cosas.map(c=>[c.id,c.paq]));
  for(const k of [...D.menus.keys()].sort()){const l=new Date(k+'T12:00');if(clave(mas(l,4))<hoy)continue;const s=semana(k),c={...s,elige:elige(s)};
    for(const {p,i,r} of porCocinar(s,sc.filter(x=>x.k===k)).sort((a,b)=>a.i%5-b.i%5||a.i-b.i)){const dia=mas(l,i%5);if(clave(dia)<hoy)continue;const pers=gente[k+i+p.id]||para(s,i,p);
      for(const n of Compra.necesita(r,cosas)){const x=p.crudo?.[n.clave];if(x?.e==='fuera')continue;o.push({...n,k,i,id:p.id,r,pers,g:n.g&&n.g*(r.raciones?pers/r.raciones:1),e:x?.e,q:x?.q,dia,cuando:Motor.delDomingo(r,i,c)?mas(l,-2):mas(dia,i<5?-2:-1)});}}}
  const libre=n=>n.l.map(c=>({...c,paq:quedan.get(c.id)})).filter(c=>c.paq.length||c.duda&&!D.congelador.get(c.id).paq?.length);
  for(const e of['cong',undefined,'comprar'])for(const n of o.filter(n=>n.e===e)){const suyos=n.q?.length&&n.q.every(([id,x])=>quedan.get(id)?.includes(x)),d=suyos?null:Compra.paquetes(libre(n),n.g,n.pers);n.de=suyos?n.q:d?d.q.length?d.q.map(x=>[d.id,x]):[[d.id,0]]:null;
    if(n.de&&e!=='comprar')for(const [id,x] of n.de)quedan.set(id,Motor.quita(quedan.get(id),[x]));}
  return o.filter(n=>n.de);}
const eligeCrudo=(s,i,id,f)=>{const x=partes(s.platos[i]).find(p=>p.id===id);if(!x)return false;const c={...x.crudo};f(c);if(Object.keys(c).length)x.crudo=c;else delete x.crudo;return true;};
const sacaCosas=(q,mete)=>{for(const id of new Set(q.map(x=>x[0]))){const c=D.congelador.get(id),v=q.filter(x=>x[0]===id&&x[1]).map(x=>x[1]);if(!c||!v.length)continue;const n={...c,paq:mete?[...(c.paq||[]),...v].sort((a,b)=>b-a):Motor.quita(c.paq||[],v)};D.congelador.set(id,n);guarda('congelador/'+id,n).catch(()=>{});}};
const enCompra=(n,cl=n.k+'|'+n.id)=>deLista().filter(x=>!x.hecho&&!x.fuera&&x.de?.[cl]&&Compra.clave(x.nombre)===n.clave);
// Apunta lo elegido para un ingrediente de un plato. Si se compra, entra en la lista; si sale del congelador, se quita de ella lo que era para ese plato.
function ponCrudo(n,e,q){const m=D.menus.get(n.k),s=semana(n.k);if(!m||!eligeCrudo(s,n.i,n.id,c=>{if(e)c[n.clave]={e,...(q&&{q})};else delete c[n.clave];}))return;
  const cl=n.k+'|'+n.id;if(e==='fuera')sacaCosas(q);if(e==='fuera'||e==='cong')enCompra(n).forEach(x=>{const b=sobra(x,[cl]);ponCompra(x.id,b.sobra?olvidada(x):b.queda);});
  if(e==='comprar'&&!enCompra(n).length){const x=Compra.suma([{nombre:n.r.nombre,clave:cl,ingredientes:n.r.ingredientes,f:n.r.raciones?n.pers/n.r.raciones:1}]).find(x=>x.clave===n.clave);apuntaCompra(x||{nombre:D.congelador.get(n.de[0][0]).nombre,algo:true,por:{[cl]:{cants:[],algo:true}}});toast(`${x?.nombre||D.congelador.get(n.de[0][0]).nombre}: apuntado en la compra.`);}
  if(e==='fuera')toast(q.some(x=>x[1])?`Quitado del congelador: ${textoQ(q)}.`:SIQUEDA);
  const d={...m,platos:s.platos};D.menus.set(n.k,d);guarda('menus/'+n.k,d).catch(()=>{});pinta();}
// Vuelve a meter en el congelador lo que se había sacado para un plato.
function vuelveCrudo(k,i,id,cl){const m=D.menus.get(k),s=semana(k);let q;if(!m||!eligeCrudo(s,i,id,c=>{q=c[cl]?.q||[];delete c[cl];}))return;sacaCosas(q,true);const d={...m,platos:s.platos};D.menus.set(k,d);guarda('menus/'+k,d).catch(()=>{});toast(`Vuelve al congelador: ${textoQ(q)}.`);pinta();}
const varios=n=>n.l.reduce((a,c)=>a+Math.max(1,new Set(c.paq).size),0)>1||n.l[0].paq.length>n.de.length;
// Elegir qué paquetes se sacan cuando no son los que propone la app (ventana fu).
let fu=null;
function abreFuera(n){fu=n;const de=n.de.map(x=>x.join());$('fut').textContent=n.r.nombre;$('ful').innerHTML=n.l.flatMap(c=>(c.paq.length?c.paq:[0]).map(x=>{const a=de.indexOf([c.id,x].join());if(a>=0)de.splice(a,1);return`<li><label class="ck"><input type="checkbox" data-fu="${esc(c.id)}" value="${x}"${a>=0?' checked':''}><span><b>${esc(c.nombre)}</b></span><span class="cant">${x?x+(c.unidad==='g'?' g':''):'Sin apuntar cuánto'}</span></label></li>`;})).join('');botonFuera();muestra($('fu'));}
const marcados=()=>[...$('ful').querySelectorAll('input:checked')].map(e=>[e.dataset.fu,+e.value]), botonFuera=()=>{$('fusi').disabled=$('fucoge').disabled=!marcados().length;};
$('ful').onchange=botonFuera;$('fusi').onclick=()=>{const q=marcados();$('fu').close();ponCrudo(fu,'fuera',q);rever();};$('fucoge').onclick=()=>{const q=marcados();$('fu').close();ponCrudo(fu,'cong',q);rever();};
// Si se estaba en la ficha de un plato, la vuelve a pintar.
const rever=()=>{if($('ver').open&&abierto?.id)ver(abierto.id,abierto.i,undefined,abierto.k);};
const diaSaca=n=>`${n.i<5?'comida':'cena'} ${clave(n.dia)===clave(new Date())?'de hoy':clave(n.dia)===clave(mas(new Date(),1))?'de mañana':'del '+DIAS[n.i%5].toLowerCase()}`;
let avisoCrudo=[],fichaCrudo=[];
function tocaCrudo(b,l){const n=l[b.dataset.n];if(!n)return;const e=b.dataset.cru;if(e==='otro')return abreFuera(n);ponCrudo(n,e,e==='comprar'?undefined:n.de);rever();}
// Los envases que ya cuentan para una semana anterior no se vuelven a ofrecer en las siguientes.
const usables=s=>{const k0=clave(lunes),antes=sacas().filter(x=>x.k<k0&&!x.fuera);return Motor.variantes(recetas().map(r=>{const v=s.platos.flatMap(partes).filter(p=>raiz(p.id)===r.id&&(p.sacado||p.hecho&&p.cong)).map(p=>[p.pozo||r.id,p.sacado||p.sale||[2]]),q=antes.filter(x=>raiz(x.pozo)===r.id);
  for(const y of new Set([...q.map(x=>x.pozo),...v.map(x=>x[0])]))r=conPozo(r,y,[...Motor.quita(envDe(y),q.filter(x=>x.pozo===y).flatMap(x=>x.q)),...v.filter(x=>x[0]===y).flatMap(x=>x[1])]);
  return v.some(x=>x[1].length)?r:r.soloCong&&s.platos.flatMap(partes).some(p=>raiz(p.id)===r.id&&(p.sacado||p.hecho))?{...r,enLista:true}:r;}));};

function etiquetas(r,i,s,p){if(p?.hecho)return['Hecho'];const c=contexto(s),n=para(s,i,p),t=[Motor.delDomingo(r,i,c)?'Del domingo':Motor.congelado(r,i,c)&&n<=2?'Del congelador':TR[r.tarda]];if(n!==2)t.push('Para '+n);return t;}
// En el menú, cada plato lleva solo su nombre y si se cocina el domingo; lo demás está al tocarlo.
function hueco(i,s,hs=[]){const p=s.platos[i],r=p&&R(p.id),q=i<5?'Comida':'Cena';
  if(!s.gente[i]) return `<div class="tile no"><div class="th"><span>${q}</span></div><button data-fuera><strong>Nadie en casa</strong></button></div>`;
  const sel=`<select data-tiempo="${i}" aria-label="Tiempo para la ${q.toLowerCase()} del ${DIAS[i%5].toLowerCase()}">${Object.entries(TN).map(([k,v])=>`<option value="${k}"${s.tiempo[i]===k?' selected':''}>${v}</option>`).join('')}</select>`;
  if(!r) return `<div class="tile no"><div class="th"><span>${q}</span>${sel}</div><button data-hueco="${i}"><strong>${p?'Receta borrada':'Elegir plato'}</strong></button></div>`;
  const ls=partes(p).map(x=>({x,r:R(x.id)})).filter(o=>o.r).sort((a,b)=>(a.r.plato==='segundo')-(b.r.plato==='segundo')), hecho=ls.every(o=>o.x.hecho);
  const dom=ls.map(o=>!o.x.hecho&&Motor.delDomingo(o.r,i,{...s,elige:elige(s)}));
  return `<div class="tile${hecho?' ok':''}${ls.length>1?' dos2':''}" style="--c:${COL[ls[0].r.grupos[0]]}">${ls.length>1?'':dib(r.grupos[0])}<div class="th"><span>${q}</span>${sel}</div><button data-hueco="${i}">${ls.map((o,k)=>`${ls.length>1?`<span class="seg" style="--c:${COL[o.r.grupos[0]]}">`:''}<strong>${hs.some(h=>h.i===i&&h.id===o.x.id)?conCopo(o.r.nombre):esc(o.r.nombre)}</strong>${dom[k]&&!(k===0&&dom[1])?`<span class="tags"><span>${dom[0]&&dom[1]?'Los dos del domingo':'Del domingo'}</span></span>`:''}${ls.length>1?'</span>':''}`).join('')}</button></div>`;}
// Todos los cuadros de la semana miden lo que necesita el más alto.
function iguala(){const b=$('board');if(!b.offsetWidth)return;b.style.setProperty('--alto','92px');b.style.setProperty('--alto',Math.max(92,...[...b.querySelectorAll('.tile')].map(t=>t.offsetHeight))+'px');}
new ResizeObserver(iguala).observe($('board'));document.fonts?.ready.then(iguala);
// Platos de una semana que piden ingredientes: sin los hechos ni los que salen del congelador (de estos, solo lo que se les añade). hs, las sacas de esa semana.
const porCocinar=(s,hs)=>s.platos.flatMap((q,i)=>partes(q).map(p=>({p,i,r:R(p.id)}))).filter(x=>x.r&&!x.p.hecho).map(x=>!x.p.sacado&&!delCong(s,x.i,x.p)?x:x.p.id.includes('~')&&(x.p.sacado?x.p.pozo:(hs.find(h=>h.i===x.i&&h.id===x.p.id)?.pozo||pozoDe(x.p.id,para(s,x.i,x.p))))!==x.p.id?{...x,r:{...x.r,raciones:0,ingredientes:[Motor.con(x.p.id.split('~')[1])[0]]}}:null).filter(Boolean);
function pintaMenu(){const s=semana(),fin=mas(lunes,4),f=(d,o)=>d.toLocaleDateString('es-ES',o);
  $('semana').textContent=lunes.getMonth()===fin.getMonth()?`${lunes.getDate()} al ${f(fin,{day:'numeric',month:'long'})}`:`${f(lunes,{day:'numeric',month:'short'})} al ${f(fin,{day:'numeric',month:'short'})}`;
  $('domingo').checked=s.domingo;
  const sc=sacas(),hs=sc.filter(x=>x.k===clave(lunes)),hoy=clave(new Date()),ya=sc.filter(x=>!x.fuera&&clave(x.cuando)<=hoy);avisoCrudo=crudos().filter(x=>x.e!=='comprar'&&clave(x.cuando)<=hoy);
  $('sacar').hidden=!ya.length&&!avisoCrudo.length;$('sacar').innerHTML=ya.length||avisoCrudo.length?`<h2>${COPO} Hoy toca sacar del congelador</h2>${ya.map(x=>`<div class="row"><span><b>${esc(x.texto)}</b><br>Para la ${diaSaca(x)}</span><button data-fuera-k="${x.k}" data-i="${x.i}" data-id="${esc(x.id)}">Ya está fuera</button></div>`).join('')}${avisoCrudo.map((x,n)=>`<div class="cru"><span><b>${esc(textoQ(x.de))}</b><br>${esc(x.r.nombre)}, ${diaSaca(x)}</span><div class="row"><button data-cru="fuera" data-n="${n}">Ya está fuera</button>${varios(x)?`<button data-cru="otro" data-n="${n}">Otro paquete</button>`:''}${x.e?'':`<button data-cru="comprar" data-n="${n}">Lo compro</button>`}</div></div>`).join('')}`:'';
  $('board').innerHTML=DIAS.map((d,i)=>`<div class="day"><div class="dh"><b>${d}</b><span class="soft">${f(mas(lunes,i),{day:'numeric',month:'short'})}</span></div>${hueco(i,s,hs)}${hueco(i+5,s,hs)}</div>`).join('');iguala();
  const hay=s.platos.some(Boolean);$('gen').textContent=hay?'Rehacer el menú':'Hacer el menú';$('gen').disabled=!D.recetas.size;
  // Guardar, solo cuando la semana ya ha empezado: antes no hay nada hecho que apuntar.
  $('fin').hidden=!hay;$('guardas').hidden=clave(lunes)>hoy;$('guardas').textContent=s.memo?'✓ Semana guardada':'Guardar semana';
  $('otros').hidden=!s.otros.length;$('otros').textContent='También hicisteis: '+s.otros.join(', ');
  $('avisos').hidden=!hay;$('compra').hidden=!hay;if(!hay)return;
  const a=[...Motor.avisos(usables(s),contexto(s),idsDe(s),consDe(s)),...s.platos.flatMap((p,i)=>clave(mas(lunes,i%5))<=hoy?[]:partes(p).filter(x=>!x.hecho&&!x.sacado).map(x=>R(x.id)).filter(r=>r?.soloCong&&!r.enLista&&!r.congelado).map(r=>`${DIAS[i%5]}, ${i<5?'comida':'cena'}: ${r.nombre} solo sale si hay en el congelador y no queda.`)),
    ...s.platos.flatMap((p,i)=>clave(mas(lunes,i%5))<hoy?[]:partes(p).filter(x=>x.deCong===true&&!x.hecho&&!x.sacado&&R(x.id)&&!R(x.id).soloCong&&!hs.some(h=>h.i===i&&h.id===x.id)).map(x=>`${DIAS[i%5]}, ${i<5?'comida':'cena'}: ${R(x.id).nombre} iba a salir del congelador y no queda bastante.`))];
  // Solo sale si algo no encaja con las reglas.
  $('avisos').hidden=!a.length;$('avisos').innerHTML=`<h3>Para revisar</h3><ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
  const lista=porCocinar(s,hs),con=lista.filter(x=>x.r.ingredientes.length),sin=lista.filter(x=>!x.r.ingredientes.length);
  $('compra').innerHTML=`<details><summary style="min-height:44px;cursor:pointer"><b>Ingredientes de la semana</b></summary>${con.map(x=>`<h3 style="margin-top:12px">${esc(x.r.nombre)}${x.r.raciones?`, para ${para(s,x.i,x.p)}`:''}</h3><ul class="ing">${x.r.ingredientes.map(g=>`<li>${esc(Motor.escala(g,x.r.raciones?para(s,x.i,x.p)/x.r.raciones:1))}</li>`).join('')}</ul>`).join('')}${sin.length?`<p class="soft" style="margin-top:12px">Sin ingredientes apuntados: ${sin.map(x=>esc(x.r.nombre)).join(', ')}.</p>`:''}<button id="copia" style="margin-top:12px">Copiar la lista</button></details>`;
  $('copia').onclick=()=>{const t=con.map(x=>x.r.nombre+(x.r.raciones?', para '+para(s,x.i,x.p):'')+'\n'+x.r.ingredientes.map(g=>'- '+Motor.escala(g,x.r.raciones?para(s,x.i,x.p)/x.r.raciones:1)).join('\n')).concat(sin.length?['Sin ingredientes apuntados: '+sin.map(x=>x.r.nombre).join(', ')]:[]).join('\n\n');navigator.clipboard.writeText(t).then(()=>toast('Lista copiada.'),()=>toast('No se ha podido copiar.'));};
}
let ver1='todas';
const COR='<svg class="cor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.5a5 5 0 0 1 9.5-2.2 5 5 0 0 1 9.5 2.2c0 3.5-2.5 7-9.5 12z"/></svg>';
const TIPOS={todas:'Todas',favorita:'Favoritas',comida:'Comidas',cena:'Cenas',finde:'Fin de semana',nunca:'Sin hacer'};
function pintaRecetas(){const b=plano($('busca').value);
  $('tipos').innerHTML=Object.entries(TIPOS).map(([k,v])=>`<button data-tipo="${k}" aria-pressed="${k===ver1}">${v}</button>`).join('');
  const l=recetas().filter(r=>(ver1==='todas'||(ver1==='nunca'?cuando(r)!=='no'&&!veces(r.id).length:r[ver1]))&&(!b||plano([r.nombre,r.base,...r.ingredientes].join(' ')).includes(b)));
  $('nrec').textContent=l.length===D.recetas.size?`${l.length} recetas`:`${l.length} de ${D.recetas.size} recetas`;
  const gs=Object.keys(GRUPOS).map(g=>[g,l.filter(r=>r.grupos[0]===g)]).filter(x=>x[1].length);
  $('indice').innerHTML=gs.length>1?gs.map(([g,x])=>`<button data-ir="${g}" style="--c:${COL[g]}">${GRUPOS[g]} <span>${x.length}</span></button>`).join(''):'';
  $('recs').innerHTML=gs.map(([g,x])=>`<section class="cat" id="cat-${g}"><h3 style="--c:${COL[g]}">${GRUPOS[g]}${dib(g)}</h3><ul>${x.map(r=>`<li><button data-receta="${esc(r.id)}"><b>${esc(r.nombre)}</b><span class="soft">${[servir(r),conQue(r),cuando(r)==='no'?'':CU[cuando(r)],TR[r.tarda],r.soloCong?'Solo si hay en el congelador':'',r.finde?'Solo fin de semana':'',TE[r.temporada],congTxt(r)?`Congelado: ${congTxt(r)}`:'',r.url?(esVideo(r.url)?'Con vídeo':'Con enlace'):'',r.ingredientes.length?'':'Falta la receta'].filter(Boolean).join(' · ')}</span></button><button class="fav" data-fav="${esc(r.id)}" aria-pressed="${!!r.favorita}" aria-label="Favorita: ${esc(r.nombre)}">${COR}</button></li>`).join('')}</ul></section>`).join('')||`<p class="empty">${ver1==='nunca'&&!b?'Ya habéis hecho todas las recetas.':ver1==='favorita'&&!b?'Todavía no has marcado ninguna favorita. Toca el corazón que hay a la derecha de cada receta.':ver1==='finde'&&!b?'Todavía no has marcado ninguna receta así. Se marca con el botón Editar de cada receta.':'Ninguna receta coincide.'}</p>`;}
// Registro aparte de los platos: paq son los paquetes con lo que lleva cada uno, [3,2]; sin paquetes y con duda, no se sabe cuánto hay.
const TC={carne:'Carne',pescado:'Pescado',otros:'Otros'};
const paqTexto=c=>c.paq.length?c.paq.map(n=>c.unidad==='g'?n+' g':n).join(' + '):c.duda?'Sin apuntar cuánto':'No queda';
function pintaCosas(){const l=[...D.congelador].map(([id,c])=>({id,nombre:'',tipo:'otros',unidad:'',...c,paq:Array.isArray(c.paq)?c.paq:[]})).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')),hay=c=>c.paq.length||c.duda,
  li=c=>`<li><button data-cosa="${esc(c.id)}"><b>${esc(c.nombre)}</b><span>${paqTexto(c)}</span></button></li>`, fin=l.filter(c=>!hay(c));
  $('cosas').innerHTML=(Object.entries(TC).map(([k,t])=>[t,l.filter(c=>c.tipo===k&&hay(c))]).filter(([,x])=>x.length).map(([t,x])=>`<h3>${t}</h3><ul class="cosas">${x.map(li).join('')}</ul>`).join('')||'<p class="empty">Todavía no has apuntado nada.</p>')+(fin.length?`<details><summary>Se ha acabado (${fin.length})</summary><ul class="cosas">${fin.map(li).join('')}</ul></details>`:'');}
// Lista de la compra. Cada cosa: nombre, cants [[cuánto, unidad]], txt (cantidad escrita que no se entiende), algo (alguna receta no dice cuánto), de (lo que pide cada plato del menú: {"lunes|receta": {cants, algo}}), mano (también se apuntó a mano), hecho (comprado) y fuera (ya no está en la lista: se guarda para sugerirla al escribir).
const LAPIZ='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/></svg>';
const deLista=()=>[...D.compra].map(([id,x])=>({id,...x})).filter(x=>x.nombre), porNombre=(a,b)=>a.nombre.localeCompare(b.nombre,'es');
const ponCompra=(id,x)=>{if(x){const {id:_,...y}=x;D.compra.set(id,y);guarda('compra/'+id,y).catch(()=>{});}else{D.compra.delete(id);guarda('compra/'+id,null,true).catch(()=>{});}};
const olvidada=x=>({nombre:x.nombre,fuera:true,...(x.ocas&&{ocas:true}),...(x.super?.length&&{super:x.super})});
// La lista de la compra grande (D.grande): [{nombre, grupo, super:[…]}], en el orden en que se ve. El súper de una cosa se guarda ahí si está en ella; si no, en la propia compra. Sin súper, vale en cualquiera.
let grMapa=[null];
const enGrande=n=>{if(grMapa[0]!==D.grande)grMapa=[D.grande,new Map(D.grande.map(x=>[Compra.estricta(x.nombre),x]))];return grMapa[1].get(Compra.estricta(n));};
const superDe=x=>enGrande(x.nombre)?.super||(enGrande(x.nombre)?[]:x.super||[]);
// Dos cosas distintas de la lista grande (aceitunas pequeñas y grandes) no se juntan nunca; lo demás, si es lo mismo.
const misma=(a,b)=>Compra.estricta(a)===Compra.estricta(b)||Compra.clave(a)===Compra.clave(b)&&!(enGrande(a)&&enGrande(b));
// Suma a lo que ya está pendiente. Si estaba comprado o fuera, empieza de cero.
function apuntaCompra(x){const e=Compra.estricta(x.nombre),y=deLista().filter(y=>misma(y.nombre,x.nombre)).sort((a,b)=>(!!a.hecho+2*!!a.fuera)-(!!b.hecho+2*!!b.fuera)||(Compra.estricta(b.nombre)===e)-(Compra.estricta(a.nombre)===e))[0],vivo=y&&!y.hecho&&!y.fuera;
  const z={nombre:vivo?y.nombre:x.nombre,cants:Compra.junta(vivo?y.cants||[]:[],x.cants||[])};if(vivo&&y.txt)z.txt=y.txt;if(vivo&&y.algo||x.algo)z.algo=true;if(vivo&&(y.mano||!y.de)||x.mano)z.mano=true;if(y?.super?.length)z.super=y.super;
  // preg: añadido a mano y sin estar en Compra Mes, así que se pregunta si se guarda allí. ocas: ya se dijo que es ocasional, y no se vuelve a preguntar.
  if(y?.ocas)z.ocas=true;else if(x.mano&&!enMes(x.nombre)||vivo&&y.preg)z.preg=true;
  if(vivo&&y.de||x.por){z.de={...(vivo&&y.de)};for(const [q,v] of Object.entries(x.por||{})){const a=z.de[q];z.de[q]={cants:Compra.junta(a?.cants||[],v.cants),...((a?.algo||v.algo)&&{algo:true})};}}
  ponCompra(y?.id||'k'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),z);return vivo&&!x.cants?.length;}
// Lo apuntado a mano que ya está en el congelador. En lo que viene del menú no se avisa: allí ya se ha elegido.
const tengo=x=>{if(x.hecho||x.de&&!x.mano)return'';const l=cosasCong().filter(c=>Compra.sirve(c,x.nombre,{suelto:true})!==null);return l.length?`<div class="hayc"><span>${COPO} Hay ${esc(l.map(c=>c.nombre+cuantoCosa(c,c.paq)).join(', '))}</span><button data-notc="${esc(x.id)}">No lo compro</button></div>`:'';};
// ¿Está ya en Compra Mes, aunque sea escrito de otra forma?
const enMes=n=>D.grande.some(x=>misma(x.nombre,n)), porDecidir=()=>deLista().filter(x=>x.preg&&!x.fuera&&!enMes(x.nombre)).sort(porNombre);
function pintaPreg(){const l=porDecidir();$('cpreg').hidden=!l.length;$('cpreg').innerHTML=l.length?`<h3>¿Lo guardo en Compra Mes?</h3>${l.map(x=>`<div class="row"><b>${esc(x.nombre)}</b><button class="pri" data-psi="${esc(x.id)}" aria-label="Guardar ${esc(x.nombre)} en Compra Mes">Sí</button><button data-pno="${esc(x.id)}" aria-label="${esc(x.nombre)} es ocasional">Es ocasional</button></div>`).join('')}`:'';}
// Apartado que se propone: el de algo que se llame parecido o, si no, el que suene a lo que es. Vacío si no se sabe.
const SUENA=[[/fruta|verdura/,/^(manzana|pera|platano|naranja|limon|uva|fresa|kiwi|melon|sandia|melocoton|ciruela|pina|tomate|lechuga|pimiento|pepino|calabacin|calabaza|berenjena|zanahoria|puerro|champinon|seta|boniato|rucula|canonigo|apio|remolacha|nabo|jengibre)(e?s)?$/],[/lacteo|queso/,/^(yogur|leche|mantequilla|margarina|nata|kefir|cuajada|natilla|flan|huevo|burrata|mozzarella|parmesano|feta)(e?s)?$/],[/carne|embutido/,/^(pollo|pavo|ternera|cerdo|lomo|jamon|chorizo|salchichon|fuet|hamburguesa|costilla|chuleta|solomillo|pechuga|filete|albondiga|mortadela)(e?s)?$/],[/pescado/,/^(salmon|merluza|bacalao|atun|gamba|langostino|calamar|dorada|lubina|mejillon)(e?s)?$/],[/bebida/,/^(agua|cerveza|vino|zumo|refresco|tonica|gaseosa|cava)(e?s)?$/],[/cafe|cacao/,/^(cafe|te|infusion|manzanilla|cacao|chocolate)(e?s)?$/],[/higiene/,/^(champu|gel|jabon|crema|desodorante|colonia|cepillo|maquinilla|algodon|tirita|protector)(e?s)?$/],[/limpieza/,/^(lejia|detergente|suavizante|estropajo|bayeta|fregona|escoba|limpia\w*|friegasuelos|amoniaco|bolsa|papel|servilleta|ambientador|guante)(e?s)?$/],[/especia|aceite/,/^(pimienta|pimenton|comino|canela|curry|tomillo|romero|laurel|harina|levadura|aceite|vinagre|azucar|sal)(e?s)?$/],[/pasta|legumbre|arroz/,/^(arroz|pasta|macarron|espagueti|fideo|alubia|judia|quinoa|cuscus|lasana)(e?s)?$/],[/fruto/,/^(almendra|avellana|cacahuete|pistacho|anacardo|nuez|nueces|pasa|datil)(e?s)?$/],[/desayuno/,/^(galleta|cereal|avena|miel|magdalena|bizcocho|tostada)(e?s)?$/],[/salsa/,/^(mayonesa|mostaza|salsa|alioli|pesto)(e?s)?$/],[/^pan/,/^(pan|panecillo|barra|tortita|pico|baguette)(e?s)?$/]];
function apartado(n){const w=Compra.clave(n).split(' '),l=plano(n).split(' '),s=SUENA.find(([g,q])=>q.test(l[0])&&grupos().some(x=>g.test(plano(x)))),suena=s&&grupos().find(x=>s[0].test(plano(x)));
  // Con una sola palabra («Tomates») manda lo que es; con más («Tomate frito»), lo que ya hay que empieza igual.
  return l.length<2&&suena||D.grande.find(x=>Compra.estricta(x.nombre.split(' ')[0])===Compra.estricta(l[0]))?.grupo||suena||D.grande.find(x=>Compra.clave(x.nombre).split(' ').some(y=>y.length>3&&w.includes(y)))?.grupo||'';}
// Al elegir un súper (superVer) salen primero sus cosas y luego las que valen en cualquiera.
let superVer='';
const pendiente=()=>deLista().filter(x=>!x.fuera&&!x.hecho&&(!superVer||!superDe(x).length||superDe(x).includes(superVer)));
const supers=()=>[...new Set([...D.grande,...deLista()].flatMap(x=>x.super||[]))].sort((a,b)=>a.localeCompare(b,'es'));
function pintaLista(){pintaPreg();const l=deLista().filter(x=>!x.fuera).sort(porNombre),h=l.filter(x=>x.hecho),ss=[...new Set(l.flatMap(superDe))].sort((a,b)=>a.localeCompare(b,'es'));if(!ss.includes(superVer))superVer='';
  const todo=l.filter(x=>!x.hecho),v=pendiente().sort(porNombre),
  li=x=>`<li${x.hecho?' class="hecho"':''}><label class="ck"><input type="checkbox" data-comp="${esc(x.id)}"${x.hecho?' checked':''}><span><b>${esc(x.nombre)}</b>${superDe(x).length?`<small>${esc(superDe(x).join(' o '))}</small>`:''}</span><span class="cant">${esc(Compra.texto(x))}</span></label><button data-ced="${esc(x.id)}" aria-label="Cambiar ${esc(x.nombre)}">${LAPIZ}</button>${tengo(x)}</li>`,
  ul=(t,y)=>y.length?`${t?`<h3 style="margin-top:14px">${esc(t)}</h3>`:''}<ul class="clis">${y.map(li).join('')}</ul>`:'',otras=todo.length-v.length;
  $('clista').innerHTML=(ss.length?`<div id="csuper" role="group" aria-label="Súper">${['',...ss].map(x=>`<button data-sup="${esc(x)}" aria-pressed="${x===superVer}">${esc(x||'Todo')}</button>`).join('')}</div>`:'')+(l.length&&(v.length||!todo.length)?`<div class="row sp todo"><span></span><button id="ctodo">${v.length?'Marcar todo':'Desmarcar todo'}</button></div>`:'')+(v.length?superVer?ul('De '+superVer,v.filter(x=>superDe(x).length))+ul('En cualquier súper',v.filter(x=>!superDe(x).length)):ul('',v):`<p class="empty">${otras?'No queda nada para '+esc(superVer)+'.':h.length?'Ya está todo comprado.':'No hay nada en la lista.'}</p>`)+(otras?`<p class="soft" style="margin-top:12px">${otras===1?'Queda 1 cosa':`Quedan ${otras} cosas`} de otros súper.</p>`:'')+(h.length?`<div class="row sp"><h3>Comprado</h3><button id="climpia">${todo.length?'Quitar lo comprado':'Borrar la lista'}</button></div><ul class="clis">${h.map(li).join('')}</ul>`:'');}
// Pastillas para elegir súper, con un campo para escribir otro.
const ponSups=(d,sel)=>$(d).innerHTML=supers().map(x=>`<label class="pil"><input type="checkbox" value="${esc(x)}"${sel.includes(x)?' checked':''}>${esc(x)}</label>`).join('')+'<input type="text" maxlength="30" placeholder="Otro súper" aria-label="Otro súper" autocomplete="off">';
const leeSups=d=>{const t=$(d).querySelector('[type=text]').value.trim().replace(/\s+/g,' '),ya=supers().find(x=>plano(x)===plano(t));return[...new Set([...[...$(d).querySelectorAll(':checked')].map(e=>e.value),...(t?[ya||t[0].toUpperCase()+t.slice(1)]:[])])];};
// «Compra Mes», la compra grande (ventana gr). Lo marcado (grSi, nombres) se guarda en este móvil hasta que se añade, por si se cierra a medias.
const GRSI='recetas-app-grande';let grSi=new Set();try{grSi=new Set(JSON.parse(localStorage.getItem(GRSI))||[]);}catch{}
const guardaSi=()=>{try{localStorage.setItem(GRSI,JSON.stringify([...grSi]));}catch{}};
const guardaGrande=()=>guarda('ajustes/grande',{cosas:D.grande}).catch(()=>{}), grupos=()=>[...new Set(D.grande.map(x=>x.grupo))], elegidas=()=>D.grande.filter(x=>grSi.has(x.nombre));
function botonGR(){const n=elegidas().length;$('grl').querySelectorAll('[data-grg]').forEach(e=>{const l=D.grande.filter(x=>x.grupo===e.dataset.grg);e.checked=l.every(x=>grSi.has(x.nombre));e.indeterminate=!e.checked&&l.some(x=>grSi.has(x.nombre));});$('grsi').disabled=$('grno').disabled=!n;$('grno').textContent=n?`Añadir solo esto (${n})`:'Añadir solo esto';}
function pintaGR(){const l=deLista().filter(x=>!x.fuera&&!x.hecho),y=$('gr').scrollTop;
  $('grl').innerHTML=grupos().map(g=>`<label class="ck csem"><input type="checkbox" data-grg="${esc(g)}"><h3>${esc(g)}</h3></label><ul class="clis">${D.grande.filter(x=>x.grupo===g).map(x=>{const t=[(x.super||[]).join(' o '),l.some(z=>Compra.estricta(z.nombre)===Compra.estricta(x.nombre))?'Ya en la lista':''].filter(Boolean).join('. ');return`<li><label class="ck"><input type="checkbox" data-grc="${esc(x.nombre)}"${grSi.has(x.nombre)?' checked':''}><span><b>${esc(x.nombre)}</b>${t?`<small>${esc(t)}</small>`:''}</span></label><button data-gre="${esc(x.nombre)}" aria-label="Cambiar ${esc(x.nombre)}">${LAPIZ}</button></li>`;}).join('')}</ul>`).join('')||'<p class="empty">Añade aquí lo que soléis necesitar.</p>';
  botonGR();$('gr').scrollTop=y;}
function abreGrande(){pintaGR();muestra($('gr'));}
// de: el id de algo de la lista de la compra que se pasa a Compra Mes.
let grEd=null,grDe=null;
function editaGR(nombre,de=null){const z=de&&D.compra.get(de),x=D.grande.find(x=>x.nombre===nombre)||(z?{nombre:z.nombre,grupo:apartado(z.nombre),super:z.super}:undefined);grEd=z?null:x?.nombre||null;grDe=z?de:null;$('gct').textContent=grEd?'Cambiar':'Añadir a Compra Mes';$('gc-nombre').value=x?.nombre||'';$('gcerr').textContent='';$('gcquita').hidden=!grEd;
  $('gc-grupo').innerHTML=(z&&!x.grupo?'<option value="-" selected disabled>Elige apartado</option>':'')+grupos().map(g=>`<option${g===x?.grupo?' selected':''}>${esc(g)}</option>`).join('')+'<option value="">Otro apartado…</option>';$('gc-otro').value='';$('gc-otrol').hidden=!!$('gc-grupo').value;ponSups('gc-sup',x?.super||[]);muestra($('gc'));}
// Sugerencias: lo que se ha apuntado alguna vez y los ingredientes de las recetas. Se busca por el principio de cualquier palabra de lo último que se escribe.
const trozos=()=>Compra.aMano($('cq').value);
function sugiere(){const t=$('cq').value,u=/[,\n]\s*$/.test(t)?null:trozos().at(-1),b=u?plano(u.nombre):'',m=new Map();
  if(b)for(const x of [...deLista().map(x=>({n:x.nombre,id:x.id,est:!x.fuera&&!x.hecho})),...D.grande.map(x=>({n:x.nombre})),...recetas().flatMap(r=>r.ingredientes).flatMap(Compra.lee).map(x=>({n:x.nombre}))]){const k=enGrande(x.n)?'='+Compra.estricta(x.n):Compra.clave(x.n);if(!m.has(k)&&(' '+plano(x.n).replace(/[^a-z0-9]+/g,' ')).includes(' '+b))m.set(k,x);}
  const l=[...m.values()].sort((x,y)=>!!y.id-!!x.id||!plano(x.n).startsWith(b)-!plano(y.n).startsWith(b)||x.n.localeCompare(y.n,'es')).slice(0,6);
  $('csug').hidden=!l.length;$('csug').innerHTML=l.map(x=>`<div><button type="button" data-sug="${esc(x.n)}">${esc(x.n)}${x.est?' <span class="soft">ya en la lista</span>':''}</button>${x.id&&!x.est?`<button type="button" data-olv="${esc(x.id)}" aria-label="No sugerir más ${esc(x.n)}">✕</button>`:''}</div>`).join('');}
function apuntaMano(l){if(!l.length){$('cq').focus();return;}const ya=l.filter(x=>apuntaCompra({...x,mano:true}));$('cq').value='';sugiere();pintaLista();$('cq').focus();toast(ya.length===l.length?`${l.map(x=>x.nombre).join(', ')}: ya estaba en la lista.`:`Añadido: ${l.filter(x=>!ya.includes(x)).map(x=>x.nombre).join(', ')}.`,2000);}
let comp=null;
function editaCompra(id){const x=D.compra.get(id);if(!x)return;comp={id,cant:Compra.texto({...x,algo:false})};$('ci-nombre').value=x.nombre;$('ci-cant').value=comp.cant;ponSups('ci-sup',superDe(x));$('cimes').hidden=enMes(x.nombre);muestra($('ci'));}
// Completar la compra con los menús. cm: los platos de las semanas en curso y, en el segundo paso, los ingredientes ya sumados.
let cm=null;
const paraCM=(k,s,x)=>({k,i:x.i,id:x.p.id,r:x.r,pers:para(s,x.i,x.p),antes:para(s,x.i,x.p),ya:!!D.puesto[k]?.includes(x.p.id),adapta:x.r.raciones>0&&x.r.ingredientes.some(g=>Motor.escala(g,2)!==g)});
// gr: lo elegido de la compra grande, que se añade a la vez. Devuelve false si no hay platos.
function abreCompra(gr){const hoy=clave(new Date()),sc=sacas(),platos=[...D.menus.keys()].sort().flatMap(k=>{const l=new Date(k+'T12:00');if(clave(mas(l,4))<hoy)return[];const s=semana(k);
    return porCocinar(s,sc.filter(x=>x.k===k)).filter(x=>clave(mas(l,x.i%5))>=hoy).sort((a,b)=>a.i%5-b.i%5||a.i-b.i).map(x=>paraCM(k,s,x));});
  if(!platos.length)return false;
  const k=platos.find(x=>!x.ya)?.k;platos.forEach(x=>x.si=x.k===k&&!x.ya);cm={platos,cosas:null,gr:gr?.length?gr:null};pintaCM();muestra($('cm'));return true;}
const cuantas=n=>n===1?'Añadida 1 cosa a la lista.':`Añadidas ${n} cosas a la lista.`;
function ponGrande(l){l.forEach(x=>{apuntaCompra({nombre:x.nombre,cants:[],mano:true});grSi.delete(x.nombre);});guardaSi();}
// De la compra grande, lo que no está también entre los ingredientes marcados.
const soloGR=()=>(cm.gr||[]).filter(g=>!cm.cosas?.some(x=>x.si&&misma(x.nombre,g.nombre)));
// Cuando el menú cambia y sus platos ya estaban en la compra. quitar: platos añadidos que ya no se cocinan; poner: los que han entrado en su lugar (D.nocomp, los que no se quisieron añadir, no cuentan); bajas: lo que cambia en la lista. Lo comprado no se toca.
const clavePl=x=>x.k+'|'+x.id;
function desfase(){const hoy=clave(new Date()),quitar=[],poner=[];let sc;
  for(const k of Object.keys(D.puesto).sort()){const l=new Date(k+'T12:00'),pasado=i=>clave(mas(l,i%5))<hoy;if(pasado(4)||!D.puesto[k].length)continue;sc=sc||sacas();const s=semana(k),pc=porCocinar(s,sc.filter(x=>x.k===k)),
      vale=new Set([...pc.map(x=>x.p.id),...s.antes,...s.platos.flatMap((p,i)=>partes(p).filter(x=>x.hecho||pasado(i)).map(x=>x.id))]);
    quitar.push(...D.puesto[k].filter(id=>!vale.has(id)).map(id=>({k,id})));if(D.nocomp[k])poner.push(...pc.filter(x=>!pasado(x.i)).map(x=>paraCM(k,s,x)).filter(x=>!x.ya&&!D.nocomp[k].includes(x.id)));}
  const ks=quitar.map(clavePl),bajas=ks.length?deLista().filter(x=>!x.hecho&&!x.fuera&&ks.some(k=>x.de?.[k])).map(x=>({x,...sobra(x,ks),platos:quitar.filter(q=>x.de[clavePl(q)]).map(q=>R(q.id)?.nombre).filter(Boolean)})):[];
  return{quitar,poner,bajas,hay:poner.length>0||bajas.some(cambiaTxt)};}
const sobra=(x,ks)=>{const r=Compra.resta(x,ks);return{queda:r.x,sobra:r.sobra};}, cuanto=x=>Compra.texto(x.cants?.length||x.txt?{...x,algo:false}:x), cambiaTxt=b=>b.sobra||cuanto(b.x)!==cuanto(b.queda);
const firma=()=>{const d=desfase();return d.hay?JSON.stringify([d.quitar,d.poner.map(clavePl)]):'';};
// Se pregunta al cerrar la ficha, una vez por cambio. Si el cambio acaba de sacar un mensaje, no lo tapa: queda el aviso fijo de arriba.
let porPreguntar=false;
function preguntaCompra(){if(!porPreguntar||document.querySelector('dialog[open]'))return;porPreguntar=false;if(!dicho)abreActualiza();}
function avisaCompra(){const hay=desfase().hay;document.querySelectorAll('.cdes').forEach(e=>{e.hidden=!hay;e.innerHTML=hay?'<span>La compra no coincide con el menú.</span><button class="pri" data-act="si">Actualizar</button><button data-act="no" aria-label="Dejar la compra como está">✕</button>':'';});}
function abreActualiza(){const d=desfase();if(!d.hay)return;d.poner.forEach(x=>x.si=true);cm={platos:d.poner,cosas:null,act:d};pintaCM();muestra($('cm'));}
const guardaPuesto=()=>{const este=clave(mas(new Date(),-7)),vale=o=>Object.fromEntries(Object.entries(o).filter(([k,l])=>k>=este&&l));D.puesto=vale(D.puesto);D.nocomp=vale(D.nocomp);guarda('ajustes/compra',{puesto:D.puesto,no:D.nocomp}).catch(()=>{});};
// Apunta qué platos están ya en la compra y cuáles no se han querido añadir.
function apuntaPuesto(quitar,si,no){const pu={...D.puesto},nc={...D.nocomp};for(const x of quitar)pu[x.k]=(pu[x.k]||[]).filter(id=>id!==x.id);
  for(const x of si){pu[x.k]=[...new Set([...(pu[x.k]||[]),x.id])];nc[x.k]=(nc[x.k]||[]).filter(id=>id!==x.id);}
  for(const x of no)if(pu[x.k]?.length||nc[x.k])nc[x.k]=[...new Set([...(nc[x.k]||[]),x.id])];D.puesto=pu;D.nocomp=nc;guardaPuesto();}
function dejaCompra(){const d=desfase();apuntaPuesto(d.quitar,[],d.poner);pinta();}
const semTxt=k=>{const l=new Date(k+'T12:00'),f=mas(l,4),m={day:'numeric',month:'long'};return k===clave(mas(new Date(),-((new Date().getDay()+6)%7)))?'Esta semana':`Semana del ${l.getMonth()===f.getMonth()?l.getDate():l.toLocaleDateString('es-ES',m)} al ${f.toLocaleDateString('es-ES',m)}`;};
// Casilla de cada semana: marca todos sus platos menos los ya añadidos (o todos, si ya lo están). A medias, sale con una raya.
const deSem=k=>{const l=cm.platos.filter(x=>x.k===k),v=l.filter(x=>!x.ya);return v.length?v:l;};
// Un ingrediente que ya está en el congelador: cong, un apartado por plato, con c si se coge de ahí. aComprar: lo que queda por comprar, sin esos platos.
const quedaCM=x=>Object.keys(x.por).some(cl=>!x.cong.some(c=>c.c&&c.cl===cl));
function aComprar(x){const f=x.cong.filter(c=>c.c).map(c=>c.cl);if(!f.length)return x;const por=Object.fromEntries(Object.entries(x.por).filter(([cl])=>!f.includes(cl)));return{...x,por,cants:Object.values(por).reduce((a,p)=>Compra.junta(a,p.cants),[]),algo:Object.values(por).some(p=>p.algo)};}
const congCM=(x,n)=>x.cong.length?`<div class="hayc eli">${x.cong.map((c,j)=>`<div><span>${COPO} ${esc(textoQ(c.ns.flatMap(y=>y.de)))}${Object.keys(x.por).length>1?`<small>${esc(c.ns[0].r.nombre)}</small>`:''}</span><button data-cmg="${n}" data-j="${j}" data-v="1" aria-pressed="${c.c}">Del congelador</button><button data-cmg="${n}" data-j="${j}" data-v="" aria-pressed="${!c.c&&x.si}">Lo compro</button></div>`).join('')}</div>`:'';
function botonCM(){$('cml').querySelectorAll('[data-cmk]').forEach(e=>{const l=deSem(e.dataset.cmk);e.checked=l.every(x=>x.si);e.indeterminate=!e.checked&&cm.platos.some(x=>x.k===e.dataset.cmk&&x.si);});const n=cm.cosas?cm.cosas.filter(x=>x.si).length:cm.platos.filter(x=>x.si).length;const cg=!!cm.cosas?.some(x=>x.cong.some(c=>c.c));const g=soloGR().length;$('cmsi').disabled=!n&&!cm.act&&!cg&&!g;$('cmsi').textContent=cm.act&&(!n||cm.cosas)?n?`Actualizar y añadir ${n}`:'Actualizar la compra':cm.cosas||g&&!n?n+g?`Añadir ${n+g} a la lista`:cg?'Guardar':'Añadir a la lista':'Ver ingredientes';$('cmno').textContent=cm.cosas||cm.gr?'Atrás':cm.act?'Ahora no':'Cancelar';}
function pintaCM(){const c=cm.cosas;$('cmt').textContent=c?'¿Qué tienes que comprar?':cm.act?'¿Actualizo la compra?':'¿Qué vas a cocinar?';const ba=cm.act?.bajas.filter(cambiaTxt)||[];
  if(!c)$('cml').innerHTML=(ba.length?`<h3>Ya no hace falta</h3><ul class="clis">${ba.map(b=>`<li><span class="quita"><b>${esc(b.x.nombre)}</b><small>${esc(b.platos.join(', '))}</small></span><span class="cant">${esc([cuanto(b.x),b.sobra?'':cuanto(b.queda)].filter(Boolean).join(' → '))}</span></li>`).join('')}</ul>`:'')+(cm.act&&cm.platos.length?'<h3>Platos nuevos</h3>':'')+[...new Set(cm.platos.map(x=>x.k))].map((k,_,ks)=>`${cm.act&&ks.length<2?'':ks.length>1?`<label class="ck csem"><input type="checkbox" data-cmk="${k}"><h3>${semTxt(k)}</h3></label>`:`<h3>${semTxt(k)}</h3>`}<ul class="clis">${cm.platos.map((x,n)=>x.k!==k?'':`<li><label class="ck"><input type="checkbox" data-cmp="${n}"${x.si?' checked':''}><span><b>${esc(x.r.nombre)}</b><small>${DIAS[x.i%5]}, ${x.i<5?'comida':'cena'}${x.ya?'. Ya añadido':''}${x.r.ingredientes.length?'':'. Sin ingredientes apuntados'}</small></span></label>${x.adapta?`<div class="step" role="group" aria-label="Para cuántos: ${esc(x.r.nombre)}"><button data-cmn="-1" data-n="${n}" aria-label="Una persona menos"${x.pers<2?' disabled':''}>−</button><b aria-live="polite">${x.pers}</b><button data-cmn="1" data-n="${n}" aria-label="Una persona más"${x.pers>19?' disabled':''}>+</button></div>`:''}</li>`).join('')}</ul>`).join('')+(new Set(cm.platos.map(x=>x.k)).size>1||cm.act?'':'<p class="soft" style="margin-top:12px">Si compras para más semanas, haz antes su menú y saldrán aquí.</p>');
  else{const sin=cm.platos.filter(x=>x.si&&!x.r.ingredientes.length).map(x=>x.r.nombre),hay=deLista().filter(x=>!x.hecho&&!x.fuera).map(x=>{const b=cm.act?.bajas.find(b=>b.x.id===x.id);return b?b.sobra?null:b.queda:x;}).filter(Boolean),
    li=(x,n)=>{const e=hay.find(y=>misma(y.nombre,x.nombre)),t=e&&Compra.texto(e);return`<li><label class="ck"><input type="checkbox" data-cmc="${n}"${x.si?' checked':''}><span><b>${esc(x.nombre)}</b><small>${x.de.map(d=>esc(d.plato)+(x.de.length>1||d.alt?` (${[x.de.length>1?d.cants.map(q=>Compra.mira(q,true)).join(' + ')||'sin cantidad':'',esc(d.alt)].filter(Boolean).join(', ')})`:'')).join(', ')}${e?`. <b>Ya en la lista${t?': '+esc(t):''}</b>`:''}${cm.gr?.some(g=>misma(g.nombre,x.nombre))?'. <b>En Compra Mes</b>':''}</small></span><span class="cant">${esc(quedaCM(x)?Compra.texto(aComprar(x)):'')}</span></label>${congCM(x,n)}</li>`;},
    ul=d=>{const l=c.map((x,n)=>x.despensa===d?li(x,n):'').join('');return l&&`${d?'<h3>De despensa</h3>':''}<ul class="clis">${l}</ul>`;};
    $('cml').innerHTML=ul(false)+ul(true)+(sin.length?`<p class="soft" style="margin-top:12px">Sin ingredientes apuntados: ${sin.map(esc).join(', ')}.</p>`:'');}
  if(cm.gr)$('cml').insertAdjacentHTML('afterbegin',`<p class="soft" style="margin-top:4px">${cm.gr.length===1?'Se añade también 1 cosa':`Se añaden también las ${cm.gr.length} cosas`} de Compra Mes.</p>`);
  botonCM();$('cm').scrollTop=0;}
function acabaCM(){const ng=soloGR().length;ponGrande(cm.gr||[]);const l=(cm.cosas||[]).filter(x=>x.si).map(aComprar),su=cm.platos.filter(x=>x.si),act=cm.act;
  act?.bajas.forEach(b=>ponCompra(b.x.id,b.sobra?olvidada(b.x):b.queda));l.forEach(apuntaCompra);
  // Las raciones elegidas se quedan en el plato del menú, para que la receta y "Hecho" salgan ya con ellas.
  for(const k of new Set(su.map(x=>x.k))){const v=su.filter(x=>x.k===k&&x.pers!==x.antes),m=D.menus.get(k);if(!m||!v.length)continue;const s=semana(k);let hay=false;for(const x of v){const p=partes(s.platos[x.i]).find(p=>p.id===x.id);if(p&&!p.hecho){p.pers=x.pers;hay=true;}}
    if(hay){const d={...m,platos:s.platos};D.menus.set(k,d);guarda('menus/'+k,d).catch(()=>{});}}
  // Lo que se coge del congelador y lo que se compra queda apuntado en cada plato, para avisar (o no) de sacarlo.
  let cg=0;const el=(cm.cosas||[]).flatMap(x=>x.cong.flatMap(c=>c.ns.map(n=>({n,e:c.c?'cong':x.si?'comprar':''})))).filter(x=>x.e);
  for(const k of new Set(el.map(x=>x.n.k))){const m=D.menus.get(k),s=semana(k);if(!m)continue;for(const {n,e} of el.filter(x=>x.n.k===k)){eligeCrudo(s,n.i,n.id,c=>c[n.clave]=e==='cong'?{e,q:n.de}:{e});if(e==='cong'){cg++;const cl=n.k+'|'+n.id;enCompra(n).forEach(x=>{const b=sobra(x,[cl]);ponCompra(x.id,b.sobra?olvidada(x):b.queda);});}}
    const d={...m,platos:s.platos};D.menus.set(k,d);guarda('menus/'+k,d).catch(()=>{});}
  if(su.length||act)apuntaPuesto(act?.quitar||[],su,cm.platos.filter(x=>!x.si&&!x.ya));
  $('cm').close();pinta();toast(act?'Compra actualizada.':!l.length&&cg&&!ng?'Apuntado. Te avisaré cuando toque sacarlo.':cuantas(l.length+ng));}
let cosa=null;
function editaCosa(id=null){cosa=id;const c=D.congelador.get(id)||{nombre:'',tipo:'carne',unidad:'',paq:[]},n=c.paq||[];$('cot').textContent=c.nombre||'Añadir al congelador';$('co-nombre').value=c.nombre;$('co-tipo').value=c.tipo;$('co-unidad').value=c.unidad||'';$('co-paq').value=n.join('+');$('coerr').textContent='';
  $('cosaca').innerHTML=n.length?'<span>Sacar un paquete:</span>'+[...new Set(n)].map(x=>`<button type="button" data-saca="${x}">${c.unidad==='g'?x+' g':'De '+x}</button>`).join(''):'';$('coborra').hidden=!id;$('coya').hidden=true;if(!id)pintaYa();if(!$('co').open)muestra($('co'));}
const ponCosa=(id,c)=>{if(c)D.congelador.set(id,c);else D.congelador.delete(id);pintaCosas();guarda('congelador/'+id,c,!c).catch(()=>{});};
function pintaCong(){pintaCosas();const c=recetas().flatMap(r=>[r,...Object.keys(r.envCon||{}).map(x=>conEnv(Motor.variante(r,x),r.envCon[x]))]).filter(r=>r.congelado>0);
  $('cong').innerHTML=c.map(r=>`<section class="cong"><div class="row sp"><h3>${esc(r.nombre)}</h3><b>${r.congelado===1?'1 ración':r.congelado+' raciones'}</b></div>${[...new Set(r.envases)].map(n=>{const k=r.envases.filter(x=>x===n).length;return`<div class="env"><span><span class="tapers" aria-hidden="true">${`<i>${n}</i>`.repeat(Math.min(k,8))}</span>${k===1?'1 envase':k+' envases'} de ${n===1?'1 ración':n+' raciones'}</span><span class="step"><button data-cong="-1" data-n="${n}" data-id="${esc(r.id)}" aria-label="Quitar un envase de ${n} de ${esc(r.nombre)}">−</button><button data-cong="1" data-n="${n}" data-id="${esc(r.id)}" aria-label="Añadir un envase de ${n} de ${esc(r.nombre)}">+</button></span></div>`;}).join('')}${r.congelado<2?'<p class="soft">No llega para los dos, así que el menú no lo usará solo.</p>':''}</section>`).join('')||'<p class="empty">El congelador está vacío. Elige arriba un plato y añade sus envases.</p>';}
function pintaPend(){const p=[...D.pendientes.entries()];$('pend').innerHTML=p.length?`<h3>Enlaces guardados</h3><div class="list">${p.map(([id,x])=>`<div><a href="${/^https:\/\//.test(x.url)?esc(x.url):'#'}" style="overflow-wrap:anywhere">${esc(x.url)}</a><span class="row"><button data-usa="${esc(id)}">Usar</button><button data-pend="${esc(id)}">Quitar</button></span></div>`).join('')}</div>`:'';}
function pintaBorr(){$('borr').innerHTML=borradores.length?`<h3>Revisa antes de guardar</h3><div class="cards">${borradores.map((r,i)=>`<div class="tile" style="--c:${COL[r.grupos[0]]}">${dib(r.grupos[0])}<button data-borr="${i}"><strong>${esc(r.nombre||'Sin nombre')}</strong><span class="tags"><span>${r.grupos.map(x=>GRUPOS[x]).join(' y ')}</span><span>Revisar y guardar</span></span></button></div>`).join('')}</div>`:'';}
function pinta(){if(!listo)return;$('estado').hidden=true;
  for(const t of['menu','lista','recetas','congelador','anadir'])$('s-'+t).hidden=t!==tab;
  document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===tab));
  avisaCompra();if(tab==='menu')pintaMenu();if(tab==='lista')pintaLista();if(tab==='recetas')pintaRecetas();if(tab==='congelador')pintaCong();if(tab==='anadir'){pintaPend();pintaBorr();}}

// Detalle de receta y de hueco
// k: 0 el plato que cuenta para el reparto de la semana, 1 su acompañante
const esVideo=u=>/instagram\.com|instagr\.am|tiktok\.com|youtu\.?be|facebook\.com|fb\.watch|vimeo\.com/i.test(u);
const parte=(s,i,k)=>k?s.platos[i]?.con:s.platos[i];
// Etiquetas de la ficha, con su dibujo: lo que hay que saber del plato de un vistazo.
const ICO={plato:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',mas:'M12 5v14M5 12h14',sol:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',luna:'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',reloj:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2',tupper:'M3 6h18v4H3zM5 10l1 9h12l1-9',nevera:'M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM6 10h12M9 6v1.5M9 13v3',copo:'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9',frio:'M14 14V5a2 2 0 0 0-4 0v9a4 4 0 1 0 4 0z',dias:'M4 6h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4'};
const etiq=l=>l.filter(x=>x&&x[1]).map(([d,t])=>`<li>${d?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[d]}"/></svg>`:''}${esc(t)}</li>`).join('');
const datos=r=>etiq([['plato',servir(r)&&PL[r.plato]],[cuando(r)==='cena'?'luna':'sol',CU[cuando(r)]],['reloj',r.tarda==='mucho'?'Mucho tiempo':'Poco tiempo'],r.soloCong&&['copo','Solo si hay en el congelador'],r.finde&&['dias','Fines de semana'],['dias',TE[r.temporada]],r.tupper?['tupper','Tupper']:['','Sin tupper'],r.comida&&r.frio&&['frio','En frío'],r.aguanta&&['nevera','2 días en nevera'],r.congelable&&['copo','Se congela'],['mas',conQue(r)]]);
// En la ficha: lo congelado que sirve para el plato, para elegir si se coge o se compra, y lo que ya está fuera.
function crudoFicha(i,p){const k=clave(lunes);fichaCrudo=crudos().filter(n=>n.k===k&&n.i===i&&n.id===p.id);
  return fichaCrudo.map((n,x)=>`<div class="cruf"><b>${COPO} ${esc(textoQ(n.de))}</b><div class="row"><button data-cru="cong" data-n="${x}" aria-pressed="${n.e==='cong'}">Del congelador</button><button data-cru="comprar" data-n="${x}" aria-pressed="${n.e==='comprar'}">Lo compro</button>${n.e==='comprar'?'':`${varios(n)?`<button data-cru="otro" data-n="${x}">Otro paquete</button>`:''}<button data-cru="fuera" data-n="${x}">Ya está fuera</button>`}</div></div>`).join('')+Object.entries(p.sacado?{}:p.crudo||{}).filter(([,c])=>c.e==='fuera').map(([cl,c])=>`<div class="cruf"><b>Ya fuera: ${esc(textoQ(c.q))}</b><div class="row"><button data-cruv="${esc(cl)}">Volver a meterlo en el congelador</button></div></div>`).join('');}
function ver(id,i=null,pers,k=0){const s=semana(),h=i!==null?s.platos[i]:null,p=h&&parte(s,i,k),d=$('ver');let r=R(id);if(!r)return elegir(i,k);
  pers=pers||(i===null?2:para(s,i,p));if(p)r=RC(id,pers);abierto={id,i,pers,k};const f=r.raciones?pers/r.raciones:1,cant=r.ingredientes.some(g=>Motor.escala(g,2)!==g),come=i===null?2:s.gente[i]||2,cong=p&&!p.sacado&&delCong(s,i,p,r,pers),sitio=!p||p.hecho||p.sacado||r.soloCong?'':cong?'cocinar':Motor.saca(libres(i,id,pers),pers)?'decong':'',falta=h&&!h.con?.id&&Motor.pareja(R(h.id),i);
  const b=R(raiz(id)),ops=p&&!partes(h).some(x=>x.hecho)?b.unicoCon||[]:[];
  const ls=h?[[h,0],[h.con,1]].filter(([x])=>x?.id&&R(x.id)).sort((a,b)=>(R(a[0].id).plato==='segundo')-(R(b[0].id).plato==='segundo')):[];
  d.innerHTML=`<div class="fi" style="--c:${COL[r.grupos[0]]}"><div class="fcab">${dib(r.grupos[0])}<div class="fbar"><span>${h?`${i<5?'Comida':'Cena'} del ${DIAS[i%5].toLowerCase()}`:r.grupos.map(x=>GRUPOS[x]).join(' y ')}</span><button data-x="editar">Editar</button><button data-x="cerrar" aria-label="Cerrar">✕</button></div><h2>${esc(r.nombre)}</h2></div>
  ${ls.length>1?`<div class="par">${ls.map(([x,n])=>`<button data-k="${n}" aria-pressed="${n===k}">${R(x.id).plato==='segundo'?'Segundo':'Primero'}: ${esc(R(x.id).nombre)}</button>`).join('')}</div>`:''}
  <ul class="datos">${datos(r)}</ul><p class="soft">${salidas(r.id)}.</p>
  ${congTxt(r)?`<p><b>En el congelador:</b> ${congTxt(r)}</p>`:r.soloCong?`<p>${r.enLista?'Hay en el congelador.':'Ahora no hay en el congelador, así que no sale en el menú.'}</p>`:''}
  ${/^https?:\/\//.test(r.url)?`<p><a class="enlace" href="${esc(r.url)}" target="_blank" rel="noopener">${esVideo(r.url)?'Ver el vídeo':'Ver la receta en la web'}</a></p>`:''}
  ${p?`<div class="row">${p.hecho?'<button data-x="deshacer">Marcar como no hecho</button>':`<button class="pri" data-x="otro">Elígeme otro</button><button data-x="cambiar">Lo elijo yo</button>${cong&&Motor.saca(r.envases,pers)?`<button data-x="hecho" data-n="-2">Hecho, saco ${Motor.envTexto(Motor.saca(r.envases,pers)||[])}</button>`:p.sacado?'<button data-x="hecho" data-n="0">Hecho</button><button data-x="meter">Volver a meterlo en el congelador</button>':`<button data-x="hecho" data-n="${r.congelable&&pers>come?pers-come:0}">Hecho para ${pers}${r.congelable&&pers>come?`, congelo ${pers-come}`:''}</button>`}${sitio?`<button data-x="${sitio}">${sitio==='cocinar'?'Mejor lo cocino':'Cogerlo del congelador'}</button>`:''}<button data-x="mover">Cambiar de día</button>`}<button data-x="fijar">${h.fijo?'Soltar':'Fijar este día'}</button>${falta?`<button data-x="pareja">Añadir un ${falta}</button>`:''}</div>`:''}
  ${ops.length?`<div><b>${Motor.siempre(b)?'¿Con qué?':'¿Le pones algo?'}</b><div class="row" style="margin-top:4px">${[...(Motor.siempre(b)?[]:[[raiz(id),i<5?`No, ${PL[b.plato].toLowerCase()}`:'No']]),...ops.map(x=>[raiz(id)+'~'+x,Motor.con(x)[0]])].map(([v,t])=>`<button data-var="${esc(v)}" aria-pressed="${v===id}">${esc(t)}</button>`).join('')}</div></div>`:''}
  ${p&&!p.hecho?crudoFicha(i,p):''}
  <section class="ficha ing">${!cant?'<h3>Ingredientes</h3>':`<div class="row sp"><h3>Ingredientes</h3><div class="step"><button data-x="menos" aria-label="Una persona menos"${pers<2?' disabled':''}>−</button><b aria-live="polite">${pers} ${pers===1?'persona':'personas'}</b><button data-x="mas" aria-label="Una persona más"${pers>19?' disabled':''}>+</button></div></div>`}
  ${r.ingredientes.length?`${!cant?'':!r.raciones?'<p class="soft">No sé para cuántas personas es la receta original, así que las cantidades no cambian. Indícalo en Editar.</p>':pers!==r.raciones?`<p class="soft">Cantidades adaptadas: la original es para ${r.raciones}.</p>`:''}<ul class="ings${r.ingredientes.length>5?' dosc':''}">${r.ingredientes.map(g=>/:$/.test(g)?`<li class="sub">${esc(g)}</li>`:`<li>${esc(Motor.escala(g,f))}</li>`).join('')}</ul>`:'<p class="soft">Sin rellenar. Añádelos en Editar.</p>'}</section>
  <section class="ficha"><h3>Pasos</h3>${r.pasos.length?`${r.raciones&&pers!==r.raciones&&r.pasos.some(x=>/\d\s*(g|gr|kg|ml|l)\b|cucharad|vaso/i.test(x))?`<p class="soft">Las cantidades de los pasos son para ${r.raciones}.</p>`:''}<ol class="pasos">${r.pasos.map(g=>/^salsa:?$/i.test(g)?`<li class="sub">${esc(g)}</li>`:`<li>${esc(g)}</li>`).join('')}</ol>`:'<p class="soft">Sin rellenar. Añádelos en Editar.</p>'}</section>
  ${r.notas?`<p><b>Notas:</b> ${esc(r.notas)}</p>`:''}</div>`;
  if(!d.open)muestra(d);}
const alternativas=(s,i,k)=>k?Motor.alternativasPareja(usables(s),contexto(s),idsDe(s),consDe(s),i):Motor.alternativas(usables(s),contexto(s),idsDe(s),consDe(s),i);
function elegir(i,k=0){abierto={id:null,i,k};const s=semana(),x=parte(s,i,k),d=$('ver'),t=k?Motor.pareja(R(s.platos[i].id),i):null,
  mejores=alternativas(s,i,k),resto=Motor.variantes(recetas()).filter(r=>(r.comida||r.cena)&&!mejores.includes(r.id)&&r.id!==x?.id&&!Motor.siempre(r)&&(!k||r.plato!=='unico')).map(r=>r.id),alt=[...mejores,...resto];
  d.innerHTML=`<div class="row sp"><h2>${k?`Un ${t} para la`:'Elige la'} ${i<5?'comida':'cena'} del ${DIAS[i%5].toLowerCase()}</h2><button data-x="cerrar">Cerrar</button></div><p class="soft" style="margin-top:6px">Primero, los que mejor encajan con el resto de la semana.</p><input id="altb" type="search" placeholder="Buscar entre todas tus recetas" aria-label="Buscar plato" style="margin-top:12px"><div class="cards" id="alts"></div>${x?.id?`<button data-x="vaciar" style="margin-top:14px">${k?'Sin acompañar':'Dejar vacío'}</button>`:''}`;
  const p=()=>{const b=plano($('altb').value);$('alts').innerHTML=(b?alt:mejores).map(R).filter(r=>!b||plano(r.nombre+' '+r.base).includes(b)).slice(0,24).map(r=>`<div class="tile" style="--c:${COL[r.grupos[0]]}">${dib(r.grupos[0])}<button data-pon="${esc(r.id)}"><strong>${esc(r.nombre)}</strong><span class="tags">${i<5?`<span>${PL[r.plato]}</span>`:''}${r.finde?'<span>Fin de semana</span>':''}${r.temporada?`<span>${TE[r.temporada]}</span>`:''}${etiquetas(r,i,s).map(x=>`<span>${x}</span>`).join('')}</span></button></div>`).join('')||'<p>No hay más recetas para este hueco.</p>';};
  p();$('altb').oninput=p;if(!d.open)muestra(d);}
// Cambia un plato. Si es el principal, conserva el acompañante cuando sigue sirviendo y si no busca otro.
function pon(i,k,id,fijo,dc){const s=semana(),h=s.platos[i],ant=partes(h).find(x=>raiz(x.id)===raiz(id)),fuera=ant?.sacado,pozo=ant?.pozo,crudo=ant?.crudo;if(dc===undefined&&(ant?.deCong===false||pozos(id).some(y=>envDe(y).length)))dc=ant?.deCong;devuelve(parte(s,i,k));
  if(k)h.con={id};else{const c=h?.con,q=Motor.pareja(R(id),i),sirve=c?.id&&q&&R(c.id)?.plato===q&&raiz(c.id)!==raiz(id);if(c&&!sirve)devuelve(c);s.platos[i]={id,...(sirve?{con:c}:{})};if(!sirve&&q)busca2(s,i);}
  if(fuera)Object.assign(parte(s,i,k),{sacado:fuera},pozo&&{pozo});if(crudo)parte(s,i,k).crudo=crudo;if(dc!==undefined)parte(s,i,k).deCong=dc;if(fijo)s.platos[i].fijo=true;ponSemana(s);return s;}
// Al elegir un plato a mano: si hay en el congelador, pregunta si se coge de ahí o se cocina.
function eligePlato(i,k,id){const s=semana(),r=R(id),n=s.gente[i]||2,hay=!partes(s.platos[i]).some(x=>raiz(x.id)===raiz(id)&&x.sacado)&&pozoDe(id,n),l=hay?libres(i,id,n):[],si=!!hay&&!!Motor.saca(l,n);
  if(!si||r.soloCong){pon(i,k,id,true,si?true:hay&&!r.soloCong?false:undefined);$('ver').close();if(hay&&!si)toast(`${r.nombre}: lo que hay en el congelador ya está contado para otro día.`,5000);return;}
  abierto={id,i,k};$('ver').innerHTML=`<div class="row sp"><h2>${esc(r.nombre)}</h2><button data-x="cerrar">Cerrar</button></div><p style="margin-top:10px">Hay ${Motor.envTexto(l)} en el congelador. ¿Lo coges de ahí?</p><div class="row" style="margin-top:14px"><button class="pri" data-cg="1">Sí, del congelador</button><button data-cg="0">No, lo cocino</button></div>`;$('ver').scrollTop=0;$('ver').focus();}
function busca2(s,i){const c=Motor.acompana(usables(s),contexto(s),idsDe(s),consDe(s),i);if(c)s.platos[i].con={id:c};else delete s.platos[i].con;}
// Intercambia la comida (o la cena) de dos días, con sus dos platos si los tiene. El tiempo, el tupper y las personas son del día y no se mueven.
const canje=(s,i,j)=>{const n={...s,platos:[...s.platos]};[n.platos[i],n.platos[j]]=[n.platos[j],n.platos[i]];return n;};
const nombres=p=>partes(p).map(x=>R(x.id)?.nombre).filter(Boolean).join(' y ');
function mover(i){const s=semana(),d=$('ver'),q=i<5?'comida':'cena',av=n=>Motor.avisos(usables(n),contexto(n),idsDe(n),consDe(n)),antes=new Set(av(s));abierto={id:s.platos[i].id,i,k:0};
  const l=DIAS.map((_,x)=>x+(i<5?0:5)).filter(j=>j!==i&&s.gente[j]&&!partes(s.platos[j]).some(x=>x.hecho));
  d.innerHTML=`<div class="row sp"><h2>¿Con qué día la cambias?</h2><button data-x="cerrar">Cerrar</button></div><p style="margin-top:6px"><b>${DIAS[i%5]}, ${q}:</b> ${esc(nombres(s.platos[i]))}</p><div class="lista" style="max-height:none;margin-top:12px">${l.map(j=>{const ojo=av(canje(s,i,j)).filter(t=>!antes.has(t));return`<button data-mueve="${j}" class="dia2"><b>${DIAS[j%5]}</b><span>${esc(nombres(s.platos[j]))||'Sin plato'}</span>${ojo.length?`<span class="soft">Ojo: ${esc(ojo.slice(0,2).join(' '))}</span>`:''}</button>`;}).join('')||'<p style="padding:12px">No hay otro día con el que cambiarla.</p>'}</div>`;if(!d.open)muestra(d);d.scrollTop=0;}
const vistos={};
function otro(i,k){const s=semana(),x=parte(s,i,k),c=clave(lunes)+i+k,v=vistos[c]=vistos[c]||new Set();v.add(x.id);
  let l=alternativas(s,i,k).filter(z=>raiz(z)!==raiz(x.id)).slice(0,12),n=l.filter(id=>!v.has(id));if(!l.length)return toast('No hay más recetas para este hueco.');if(!n.length){v.clear();v.add(x.id);n=l;}
  const id=n[0];pon(i,k,id,s.platos[i].fijo);ver(id,i,undefined,k);}
function raciones(n){const {id,i,pers,k}=abierto,v=pers+n;if(i!==null){const s=semana(),x=parte(s,i,k);if(x&&!x.hecho){x.pers=v;ponSemana(s);}}ver(id,i,v,k);$('ver').querySelector(`[data-x=${n<0?'menos':'mas'}]`)?.focus();}
$('ver').addEventListener('close',()=>abierto=null);
$('ver').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const {id,i,k,pers}=abierto,s=semana();
  if(b.dataset.cru)return tocaCrudo(b,fichaCrudo);if(b.dataset.cruv){vuelveCrudo(clave(lunes),i,id,b.dataset.cruv);rever();return;}
  if(b.dataset.mueve){const j=+b.dataset.mueve,n=canje(s,i,j);ponSemana(n);$('ver').close();toast(`${DIAS[j%5]}: ${nombres(n.platos[j])}. ${DIAS[i%5]}: ${nombres(n.platos[i])||'sin plato'}.`,5000);return;}
  if(b.dataset.pon)return eligePlato(i,k,b.dataset.pon);
  if(b.dataset.cg){pon(i,k,id,true,b.dataset.cg==='1');$('ver').close();return;}
  if(b.dataset.var){if(b.dataset.var!==id){pon(i,0,b.dataset.var,true);ver(b.dataset.var,i,undefined,0);}return;}
  if(b.dataset.k){const n=+b.dataset.k;ver(parte(s,i,n).id,i,undefined,n);return;}
  switch(b.dataset.x){case'menos':raciones(-1);break;case'mas':raciones(1);break;case'cerrar':$('ver').close();break;
    case'otro':otro(i,k);break;case'cambiar':elegir(i,k);break;case'mover':mover(i);break;case'pareja':elegir(i,1);break;
    case'vaciar':devuelve(parte(s,i,k));if(k)s.platos[i].con={id:null};else{devuelve(s.platos[i]?.con);s.platos[i]=null;}ponSemana(s);$('ver').close();break;
    case'cocinar':case'decong':parte(s,i,k).deCong=b.dataset.x==='decong';s.platos[i].fijo=true;ponSemana(s);ver(id,i,undefined,k);break;
    case'fijar':s.platos[i].fijo=!s.platos[i].fijo;ponSemana(s);ver(id,i,undefined,k);break;
    case'hecho':{const usa=crudos().filter(x=>x.k===clave(lunes)&&x.i===i&&x.id===id&&x.e==='cong').flatMap(x=>{eligeCrudo(s,i,id,c=>c[x.clave]={e:'fuera',q:x.de});return x.de;});sacaCosas(usa);const n=+b.dataset.n,r=R(raiz(id)),solo=r.enLista&&n>=0&&!parte(s,i,k).sacado?sacaSolo(s,i,id,r):'',y=n<0&&pozoDe(id,pers)||r.id,sale=n<0?Motor.saca(envDe(y),pers)||[]:[],entra=n>0?Motor.reparte(n):[];Object.assign(parte(s,i,k),{hecho:true,cong:n<0,sale,entra},y!==r.id&&{pozo:y});if(n)ponEnv(y,[...Motor.quita(envDe(y),sale),...entra]);ponSemana(s);$('ver').close();toast(n>0?`Hecho. Al congelador: ${Motor.envTexto(entra)}. Si lo repartes de otra forma, cámbialo en Congelador.`:n<0?`Hecho. Sale del congelador: ${Motor.envTexto(sale)}.`:usa.some(x=>x[1])?`Hecho. Quitado del congelador: ${textoQ(usa)}.`:solo?'Hecho. '+solo:r.enLista&&!parte(s,i,k).crudo?.plato?SIQUEDA:'Hecho.');break;}
    case'meter':ponFuera(clave(lunes),i,id);ver(id,i,undefined,k);break;
    case'deshacer':{const x=parte(s,i,k);devuelve(x);for(const c of['hecho','cong','sale','entra'])delete x[c];if(!x.sacado)delete x.pozo;ponSemana(s);ver(id,i,undefined,k);break;}
    case'editar':{const v={id,i,pers,k};$('ver').close();edita(R(raiz(id)));editando.vuelve=v;break;}}});
function devuelve(p){const y=p?.hecho&&R(raiz(p.id))&&(p.pozo||raiz(p.id));if(y&&(p.sale?.length||p.entra?.length))ponEnv(y,[...Motor.quita(envDe(y),p.entra||[]),...(p.sale||[])]);}

// Editor
$('e-cat').innerHTML=Object.entries(GRUPOS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('e-grupos').innerHTML=Object.entries(GRUPOS).filter(([k])=>k!=='otros'&&k!=='salsas').map(([k,v])=>`<label class="pil"><input type="checkbox" id="eg-${k}">${v}</label>`).join('');
const conOtros=()=>[...document.querySelectorAll('#ec-otros input')];
// Cada lista de opciones se ve como botones; el select oculto guarda el valor.
document.querySelectorAll('[data-para]').forEach(d=>{const x=$(d.dataset.para);d.innerHTML=[...x.options].map(o=>`<label class="pil"><input type="radio" name="p-${x.id}" value="${o.value}">${o.text}</label>`).join('');d.onchange=e=>{x.value=e.target.value;verCon();cambia();};});
function pintaPils(){document.querySelectorAll('[data-para]').forEach(d=>d.querySelectorAll('input').forEach(e=>e.checked=e.value===$(d.dataset.para).value));}
// Lo elegido en cada apartado, a la vista sin abrirlo.
function resumen(){const r=leeForm(),n=(k,u,p)=>k?`${k} ${k===1?u:p}`:'',pon=(id,l,no)=>$('r-'+id).textContent=l.filter(Boolean).join(' · ')||no;
  pon('b-que',[r.grupos.map(g=>GRUPOS[g]).join(' y '),r.base],'');pon('b-cuando',[CU[cuando(r)],r.comida?PL[r.plato]:'',conQue(r),TE[r.temporada],r.finde?'Solo fines de semana':'',r.soloCong?'Solo si hay en el congelador':''],'');
  pon('b-guardar',[TR[r.tarda],r.tupper?'Tupper':'Sin tupper',r.comida&&r.frio?'En frío':'',r.aguanta?'2 días':'',r.congelable?'Se congela':''],'');
  pon('b-receta',[n(r.ingredientes.length,'ingrediente','ingredientes'),n(r.pasos.length,'paso','pasos'),r.raciones?`Para ${r.raciones}`:''],'Sin rellenar');pon('b-mas',[r.url?(esVideo(r.url)?'Con vídeo':'Con enlace'):'',r.notas?'Con notas':''],'Sin rellenar');}
const TXT=['nombre','base','tarda','plato','temporada','raciones','ingredientes','pasos','notas','url'],SI=['finde','soloCong','aguanta','congelable','tupper','frio'];
function edita(r,borr=null){editando={id:r?.id||null,borr,cambiado:false};r=r||{grupos:[],comida:true,cena:true,tupper:true,ingredientes:[],pasos:[]};
  for(const k of TXT)$('e-'+k).value=Array.isArray(r[k])?r[k].join('\n'):r[k]||(k==='tarda'?'poco':k==='plato'?'unico':'');for(const k of SI)$('e-'+k).checked=k==='tupper'?r[k]!==false:k==='frio'?Motor.esFrio(r):!!r[k];$('e-cat').value=r.grupos[0]||'verduras';for(const k in GRUPOS)if($('eg-'+k))$('eg-'+k).checked=r.grupos.slice(1).includes(k);
  $('e-cuando').value=cuando(r);for(const x in Motor.CON)$('ec-'+x).checked=!!r.unicoCon?.includes(x);$('ec-otros').innerHTML='';$('ec-otro').value='';(r.unicoCon||[]).filter(x=>!Motor.CON[x]).forEach(ponCon);verCon();$('etit').textContent=editando.id?'Editar receta':borr!==null?'Revisar receta':'Nueva receta';$('edel').hidden=!editando.id;$('edel').textContent='Borrar receta';$('eerr').textContent='';pintaPils();resumen();document.querySelectorAll('.bl').forEach(b=>b.open=!editando.id&&b.id==='b-que');$('erec').hidden=true;muestra($('ed'));encaja();$('ed').scrollTop=0;if(borr!==null)apuntaBorr();}
// Lo escrito a medias se conserva en este móvil hasta guardar o cancelar. Si la app se cierra, al abrirla vuelve el editor tal como estaba.
const BORR='recetas-app-editando';
function apuntaBorr(){try{localStorage.setItem(BORR,JSON.stringify({id:editando.id,nueva:editando.borr!==null,r:leeForm()}));}catch{}}
function olvidaBorr(){try{localStorage.removeItem(BORR);}catch{}}
function cambia(){editando.cambiado=true;$('eerr').textContent='';resumen();apuntaBorr();crece();}
function recupera(){let b;try{b=JSON.parse(localStorage.getItem(BORR));}catch{}if(!b?.r||document.querySelector('dialog[open]'))return;
  const r=Motor.normal(b.r);if(b.nueva){borradores.push(r);pinta();edita(r,borradores.length-1);}else edita(D.recetas.has(b.id)?{...r,id:b.id}:r);
  editando.cambiado=true;apuntaBorr();$('erec').hidden=false;$('b-receta').open=true;crece();}
// Con cambios, tocar fuera no cierra el editor: avisa.
function sinGuardar(){if(!editando?.cambiado)return false;$('eerr').textContent='Tienes cambios sin guardar. Pulsa Guardar o Cancelar.';return true;}
$('ed').addEventListener('cancel',e=>{if(sinGuardar())e.preventDefault();});
// Los cuadros de texto crecen con lo escrito, para que no haya un desplazamiento dentro de otro.
function crece(){const y=$('ed').scrollTop;for(const k of['e-ingredientes','e-pasos']){const t=$(k);if(!t.offsetParent)continue;t.style.height='auto';t.style.height=t.scrollHeight+3+'px';}$('ed').scrollTop=y;}
$('b-receta').addEventListener('toggle',crece);
// Con el teclado abierto, el editor ocupa solo lo que queda a la vista, así Guardar nunca queda debajo.
function encaja(){const d=$('ed'),v=window.visualViewport;if(!v||!d.open)return;const t=v.scale<1.05&&innerHeight-v.height>120;Object.assign(d.style,t?{top:v.offsetTop+6+'px',bottom:'auto',marginTop:0,maxHeight:v.height-12+'px'}:{top:'',bottom:'',marginTop:'',maxHeight:''});}
window.visualViewport?.addEventListener('scroll',encaja);
window.visualViewport?.addEventListener('resize',()=>{encaja();const a=document.activeElement;if($('ed').open&&$('ed').contains(a)&&a.matches('input,textarea')&&a.offsetHeight<$('ed').clientHeight/2)a.scrollIntoView({block:'nearest'});});
// Al cerrarse el teclado, el iPhone puede dejar la pantalla corrida y los toques caen en otro sitio: se recoloca.
$('ed').addEventListener('focusout',()=>setTimeout(()=>{if(fondo===null||document.activeElement?.matches('input,textarea,select'))return;scrollTo(0,0);encaja();},150));
// "Otra cosa": lo que se escribe pasa a ser un botón más, ya marcado. Si es uno de los de la lista, marca ese.
function pilCon(t){$('ec-otros').insertAdjacentHTML('beforeend',`<label class="pil"><input type="checkbox" value="${esc(t)}" checked>${esc(t)}</label>`);}
function ponCon(t){const y=conOtros().find(e=>plano(e.value)===plano(t));if(y)y.checked=true;else pilCon(t[0].toUpperCase()+t.slice(1));}
function masCon(){const [t]=Motor.limpiaCon([$('ec-otro').value]);$('ec-otro').value='';if(!t)return;if(Motor.CON[t])$('ec-'+t).checked=true;else ponCon(t);cambia();}
$('ec-mas').onclick=()=>{masCon();$('ec-otro').focus();};$('ec-otro').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();masCon();}};
function verCon(){$('l-frio').hidden=$('l-plato').hidden=!deCuando($('e-cuando').value).comida;const u=$('e-plato').value==='unico';$('l-con').hidden=u?$('e-cuando').value==='no':$('l-plato').hidden;$('t-con').textContent=u?'Siempre con una de estas cosas':'Plato único si le pongo';}
function leeForm(){const c=$('e-cat').value,o={grupos:[c,...Object.keys(GRUPOS).filter(k=>k!==c&&$('eg-'+k)?.checked)]};for(const k of TXT)o[k]=$('e-'+k).value;for(const k of SI)o[k]=$('e-'+k).checked;Object.assign(o,deCuando($('e-cuando').value));
  o.unicoCon=[...Object.keys(Motor.CON).filter(x=>$('ec-'+x).checked),...conOtros().filter(e=>e.checked).map(e=>e.value),$('ec-otro').value];o.envases=editando.id?R(editando.id)?.envases||[]:[];o.envCon=editando.id?R(editando.id)?.envCon:null;o.favorita=!!(editando.id&&R(editando.id)?.favorita);return Motor.normal(o);}
$('ef').onsubmit=e=>{e.preventDefault();const r=leeForm();if(!r.nombre){$('eerr').textContent='Ponle un nombre.';return;}
  if(!editando.id&&recetas().some(x=>plano(x.nombre)===plano(r.nombre))){$('eerr').textContent='Ya tienes una receta con ese nombre. Cámbialo para guardar esta aparte.';return;}
  r.id=editando.id||'r-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);if(editando.borr!==null)borradores.splice(editando.borr,1);
  ponReceta(r).then(()=>toast('Receta guardada.'));olvidaBorr();const v=editando.vuelve,al=editando.alGuardar;$('ed').close();if(v)ver(v.id,v.i,v.pers,v.k);al?.(r);};
$('ef').oninput=cambia;
$('ecan').onclick=()=>{const v=editando.vuelve;$('ed').close();if(v)ver(v.id,v.i,v.pers,v.k);};
$('ed').addEventListener('close',()=>{editando=null;olvidaBorr();});
$('edel').onclick=()=>{if($('edel').textContent==='Borrar receta'){$('edel').textContent='Sí, borrarla del todo';return;}const id=editando.id;D.recetas.delete(id);guarda('recetas/'+id,null,true).then(()=>toast('Receta borrada.')).catch(()=>{});$('ed').close();pinta();};

// Añadir desde una web o un texto
const esIG=u=>/instagram\.com|instagr\.am|tiktok\.com|facebook\.com/i.test(u);
const verIG=()=>$('ig').hidden=!esIG($('aurl').value);
const di=(t,mal)=>{$('aest').textContent=t;$('aest').className=mal?'err':'';};
$('aurl').oninput=()=>{verIG();recuerda();};$('atxt').oninput=()=>recuerda();
function vaciaForm(){$('aurl').value='';$('atxt').value='';verIG();recuerda();}
$('leer').onclick=async()=>{const url=$('aurl').value.trim(),txt=$('atxt').value.trim();
  if(!url&&!txt)return di('Pega un enlace o el texto de la receta.',1);
  if(url&&!/^https?:\/\/\S+$/.test(url))return di('El enlace tiene que empezar por https:// y no llevar espacios.',1);
  if(esIG(url)&&!txt)return di('Pega también la descripción del vídeo.',1);
  $('leer').disabled=true;
  try{let r;if(txt)r=Lector.interpreta(txt);
    else{di('Abriendo la web. Suele tardar entre medio minuto y un minuto…');r=await Datos.esperaWeb(await Datos.pideWeb(url));
      if(r.error)throw{code:r.error};}
    r=Motor.normal({...Lector.clasifica({...r,ingredientes:r.ingredientes||[],pasos:r.pasos||[]}),url});
    borradores.push(r);vaciaForm();di(r.ingredientes.length?'Lista para revisar. Comprueba el tipo de plato, si es primero, segundo o único, y el tiempo.':'He guardado el texto, pero no reconozco los ingredientes. Complétalos a mano.');
    if(txt&&!r.ingredientes.length)r.notas=txt.slice(0,1000);
    pinta();if(!$('ed').open)edita(r,borradores.length-1); // Si mientras tanto se ha abierto otra receta, no se pisa: queda en la lista de abajo.
  }catch(e){di({'sin-receta':'Esa web no trae la receta en un formato que se pueda leer. Copia su texto y pégalo aquí.','no-abre':'Esa web no deja abrirla. Copia el texto de la receta y pégalo aquí.',tarda:'Está tardando demasiado. Copia el texto de la receta y pégalo aquí.',clave:'La clave ya no sirve. Vuelve a conectar este móvil.'}[e?.code]||'No hay conexión. Inténtalo otra vez.',1);}
  $('leer').disabled=false;};
$('luego').onclick=()=>{const u=$('aurl').value.trim();if(!/^https?:\/\/\S+$/.test(u))return di('Pega antes un enlace.',1);const id='p-'+Date.now().toString(36),x={url:u};D.pendientes.set(id,x);guarda('pendientes/'+id,x);toast('Enlace guardado.');$('aurl').value='';di('');verIG();recuerda();pinta();};

// Eventos
$('nav').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;pinta();}};
// Deslizar hacia los lados pasa a la pestaña de al lado. No cuenta si empieza en el borde (ahí el móvil vuelve atrás), en un campo de texto o en algo que ya se desliza.
{const orden=[...$('nav').children].map(b=>b.dataset.t);let ini=null;
const sueDesliza=e=>{for(;e&&e!==document.body;e=e.parentElement)if(e.scrollWidth>e.clientWidth+4&&/auto|scroll/.test(getComputedStyle(e).overflowX))return true;return false;};
document.addEventListener('touchstart',e=>{const t=e.touches[0];ini=e.touches.length===1&&listo&&!$('nav').hidden&&!document.querySelector('dialog[open]')&&!e.target.closest('input,textarea')&&t.clientX>24&&t.clientX<innerWidth-24&&!sueDesliza(e.target)?{x:t.clientX,y:t.clientY,t:Date.now()}:null;},{passive:true});
document.addEventListener('touchcancel',()=>ini=null);
document.addEventListener('touchend',e=>{if(!ini)return;const a=ini,t=e.changedTouches[0],dx=t.clientX-a.x,dy=t.clientY-a.y;ini=null;if(Math.abs(dx)<60||Math.abs(dx)<2*Math.abs(dy)||Date.now()-a.t>700)return;
  const s=orden[orden.indexOf(tab)+(dx<0?1:-1)];if(!s)return;tab=s;pinta();scrollTo(0,0);$('nav').querySelector(`[data-t=${s}]`)?.scrollIntoView({block:'nearest',inline:'nearest'});
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$('s-'+s).animate([{transform:`translateX(${dx<0?28:-28}px)`,opacity:.3},{transform:'none',opacity:1}],{duration:180,easing:'ease-out'});},{passive:true});}
$('prev').onclick=()=>{lunes=mas(lunes,-7);pinta();};$('next').onclick=()=>{lunes=mas(lunes,7);pinta();};
// Rellena los huecos de la semana dejando como están los que diga queda.
function rellena(s,queda,gastar=[]){const {ids,cons:con,usos,sobran}=Motor.generarGastando(usables(s),{...contexto({...s,platos:s.platos.map((p,i)=>queda[i]?p:null)}),gastaEn:porComer(s),evita:s.vistos},gastar,s.platos.map((p,i)=>queda[i]?p.id:null),s.platos.map((p,i)=>queda[i]&&p.con?p.con.id||false:undefined));
  s.platos=ids.map((id,i)=>!id?null:queda[i]?{...s.platos[i],...(!s.platos[i].con&&con[i]?{con:{id:con[i]}}:{})}:{id,...(con[i]?{con:{id:con[i]}}:{})});return{usos,sobran};}
// Huecos en los que todavía se puede gastar algo: ni pasados ni hechos.
const porComer=s=>{const hoy=clave(new Date());return s.platos.map((p,i)=>clave(mas(lunes,i%5))>=hoy&&!partes(p).some(x=>x.hecho));};
// Pregunta qué ingredientes se quieren gastar (ventana gas). Devuelve la lista, vacía si ninguno, o null si se cierra. Si alguno no está en ninguna receta, lo dice una vez antes de seguir.
// Si hay platos elegidos a mano, aquí mismo se decide si se quedan (gasfi).
async function queGastar(s){const mios=unicos(s.platos.flatMap(p=>p?.fijo&&!yaHecho(p)?partes(p).map(x=>x.id):[])).map(x=>R(x).nombre);$('gasf').hidden=!mios.length;$('gasfi').checked=true;$('gasft').textContent='Dejar lo que elegisteis vosotros: '+mios.join(', ');
  if(!porComer(s).some(Boolean))return[];const d=$('gas'),us=usables(s),c=contexto(s);let visto='';$('gasi').value='';$('gase').hidden=true;
  $('gassi').onclick=e=>{const l=Motor.parteGastar($('gasi').value),no=Motor.sinReceta(us,c,l);if(!no.length||visto===no.join())return;e.preventDefault();visto=no.join();$('gase').textContent=`Ninguna receta que pueda salir esta semana lleva ${lista(no)}. Cámbialo o sigue sin ello.`;$('gase').hidden=false;};
  d.returnValue='';muestra(d);const v=await new Promise(ok=>d.onclose=()=>ok(d.returnValue));return v==='si'?Motor.parteGastar($('gasi').value):v==='no'?[]:null;}
function cuentaGasto({usos,sobran}){const t=usos.map(u=>`${u.texto[0].toUpperCase()+u.texto.slice(1)}: ${DIAS[u.i%5].toLowerCase()}, ${u.i<5?'comida':'cena'}, ${R(u.id).nombre}.`);if(sobran.length)t.push(`No he encontrado hueco para ${lista(sobran)}.`);if(t.length)toast(t.join(' '),t.length>1?9000:6000);}
const yaHecho=p=>partes(p).some(x=>x.hecho||x.sacado);
// Apunta los platos que se descartan, los últimos al final.
const descarta=(s,ids)=>{const l=[...new Set(ids.map(raiz))];s.vistos=[...s.vistos.filter(x=>!l.includes(x)),...l].slice(-30);};
$('gen').onclick=async()=>{if(!await confirma())return;const vale=p=>!!p&&!!R(p.id);
  let s=semana(),v={ids:[],otros:[]};const ids=unicos(s.platos.flatMap(p=>vale(p)&&yaHecho(p)?[]:partes(p).map(x=>x.id)));
  // Con solo platos elegidos a mano todavía no hay menú que rehacer: no pregunta.
  if(ids.length&&s.platos.some(p=>vale(p)&&!p.fijo&&!yaHecho(p))){v=await pregunta('¿Qué habéis hecho de este menú?','Desmarca lo que no hayáis hecho. Lo marcado lo guardo en la memoria, para no repetirlo pronto.','Guardar y seguir',ids,s.memo||true);if(!v)return;s=semana();}
  // Un menú hecho antes de que existiera "Sin calentar" no lo lleva (null): al rehacerlo toma lo de una semana nueva.
  s.sinCalentar=s.sinCalentar||[...FRI];const g=await queGastar(s);if(!g)return;
  const q=s.platos.map(p=>vale(p)&&(yaHecho(p)||!!p.fijo&&$('gasfi').checked)),fuera=s.platos.flatMap((p,i)=>q[i]?[]:partes(p).map(x=>x.id)),todos=s.platos.flatMap(partes).map(x=>x.id);
  // De lo marcado, lo que sigue en el menú no se apunta: ya se preguntará por ello. El menú nuevo queda sin confirmar.
  s.antes=unicos([...s.antes.filter(x=>!s.memo||s.memo.includes(x)),...(s.memo||[]).filter(x=>!todos.includes(x)),...v.ids.filter(x=>!todos.includes(x)||fuera.includes(x))]);s.otros=juntaOtros(s.otros,v.otros);s.memo=s.memoEl=undefined;
  descarta(s,fuera);const r=rellena(s,q,g);ponSemana(s);cuentaGasto(r);};
// Guardar lo hecho sin rehacer el menú. Se puede volver a abrir para corregirlo.
$('guardas').onclick=async()=>{const k=clave(lunes),m=D.menus.get(k),v=await pregunta('¿Qué habéis hecho esta semana?','Desmarca lo que no hayáis hecho. Lo marcado lo guardo en la memoria, para no repetirlo pronto.','Guardar semana',deMenu(m),m.memo||true,{otros:m.otros,cancela:true});
  if(!v)return;ponMemo(k,v.ids,juntaOtros([],v.otros),clave(new Date()));pinta();toast('Semana guardada.');};
// Borrar el menú de la semana para hacerlo de cero: nada de lo borrado cuenta como comido. Se conservan los ajustes de la semana.
$('borras').onclick=async()=>{const d=$('bo'),s0=semana(),h=s0.platos.flatMap(partes).filter(x=>x.hecho).length,f=s0.platos.flatMap(partes).some(x=>x.sacado&&!x.hecho);
  $('bon').textContent=['Se quitan todos los platos, también los que elegisteis vosotros, y no contarán como comidos.',h?`Hay ${h} ${h===1?'marcado como hecho, que también se borra':'marcados como hechos, que también se borran'}.`:'',f?'Lo que ya sacasteis del congelador sigue fuera.':''].filter(Boolean).join(' ');
  d.returnValue='';muestra(d);if(await new Promise(ok=>d.onclose=()=>ok(d.returnValue))!=='si')return;
  const s=semana(),ps=s.platos.flatMap(partes);ps.forEach(devuelve);descarta(s,ps.map(x=>x.id));s.platos=Array(10).fill(null);s.antes=[];s.otros=[];s.memo=s.memoEl=undefined;
  // La compra se revisa cuando haya menú nuevo, no con la semana vacía.
  ponSemana(s);porPreguntar=false;toast('Semana borrada. Ya puedes hacer el menú de cero.');};
$('quien').onclick=()=>{const s=semana(),o=(i,q)=>{const p=s.platos[i],h=partes(p).some(x=>x.hecho);return`<select data-gente="${i}" aria-label="${q} del ${DIAS[i%5].toLowerCase()}"${h?' disabled':''}>${[[2,'2 personas'],[1,'1 persona'],[0,'Nadie']].map(([v,t])=>`<option value="${v}"${s.gente[i]===v?' selected':''}>${t}</option>`).join('')}</select>`;};
  $('semc').value=s.congelados;$('seml').innerHTML=DIAS.map((d,i)=>`<div class="row sp dia"><h3>${d}</h3><label class="ck"><input type="checkbox" data-sinpez="${i}"${s.sinPescado[i]?' checked':''}>Sin pescado</label></div><div class="dos"><div><span class="soft">Comida</span>${o(i,'Comida')}<label class="ck"><input type="checkbox" data-tupper="${i}"${s.tupper[i]?' checked':''}>De tupper</label><label class="ck"><input type="checkbox" data-sincal="${i}"${s.sinCalentar?.[i]?' checked':''}>Sin calentar</label></div><div><span class="soft">Cena</span>${o(i+5,'Cena')}</div></div>`).join('');$('sem').returnValue='';muestra($('sem'));};
$('sem').onclose=()=>{if($('sem').returnValue!=='si')return;const s=semana(),hay=s.platos.some(Boolean);$('seml').querySelectorAll('select:not(:disabled)').forEach(e=>{const i=+e.dataset.gente;s.gente[i]=+e.value;if(!s.gente[i])s.platos[i]=null;});
  $('seml').querySelectorAll('[data-tupper]').forEach(e=>s.tupper[+e.dataset.tupper]=e.checked);
  $('seml').querySelectorAll('[data-sinpez]').forEach(e=>s.sinPescado[+e.dataset.sinpez]=e.checked);
  const sc=[...$('seml').querySelectorAll('[data-sincal]')].map(e=>e.checked),frios=[0,1,2,3,4].filter(i=>sc[i]&&!s.sinCalentar?.[i]);if(s.sinCalentar||frios.length)s.sinCalentar=sc;
  const cong=+$('semc').value,cambia=cong!==s.congelados;s.congelados=cong;
  // Si alguien vuelve a comer en casa, solo se elige plato para ese hueco.
  if(hay&&s.platos.some((p,i)=>!p&&s.gente[i]))rellena(s,s.platos.map(p=>!!p&&!!R(p.id)));
  // En los días que ahora no se puede calentar, cambia lo que no se tome en frío.
  const enfria=hay&&frios.length>0&&reajusta(s,semana(),frios);if(!(hay&&cambia&&ajustaCongelados(s))&&!enfria)toast('Semana guardada.');ponSemana(s);};
// Al cambiar el tiempo de un día o lo del domingo, cambia los platos que ya no encajan. No toca lo hecho, lo fijado ni los días pasados.
const intocables=s=>{const hoy=clave(new Date());return s.platos.map((p,i)=>!p||!R(p.id)||!!p.fijo||partes(p).some(x=>x.hecho||x.sacado)||clave(mas(lunes,i%5))<hoy);};
function reajusta(s,antes,dias){const quieto=intocables(s);return aplicaCambios(s,Motor.ajusta(usables(s),contexto(s),contexto(antes),idsDe(s),consDe(s),dias,quieto),quieto);}
// Al cambiar cuántos platos del congelador se quieren, mete o quita solo los que hacen falta.
function ajustaCongelados(s){const quieto=intocables(s),us=usables(s),c=contexto(s),ids=idsDe(s),cons=consDe(s),n=Motor.cuentaCongelados(us,ids,cons,c);if(quieto.every(Boolean)||n===c.congelados||n<2&&c.congelados===1)return false;
  const hecho=aplicaCambios(s,Motor.cambiaPocos(us,c,ids,cons,[],quieto),quieto),q=Motor.cuentaCongelados(us,idsDe(s),consDe(s),c);if(q<c.congelados&&c.congelados>1){toast(q?`Con los platos preparados que hay en el congelador solo encajan ${q}.`:'No hay platos preparados en el congelador que encajen.',6000);return true;}return hecho;}
function aplicaCambios(s,n,quieto){if(!n)return false;const ids=idsDe(s),cons=consDe(s),nuevos=[];
  n.ids.forEach((id,i)=>{const p=s.platos[i],c=n.cons[i]||null;if(quieto[i]||!id||id===ids[i]&&c===(cons[i]||null))return;
    const con=!c?(n.cons[i]===false&&Motor.pareja(R(id),i)?{id:null}:null):p.con?.id===c?p.con:{id:c};
    s.platos[i]={...(id===ids[i]?p:{id})};if(con)s.platos[i].con=con;else delete s.platos[i].con;nuevos.push(`${DIAS[i%5]}, ${i<5?'comida':'cena'}: ${partes(s.platos[i]).map(x=>R(x.id).nombre).join(' y ')}`);});
  if(nuevos.length)toast(`He cambiado ${nuevos.join('. ')}.`,nuevos.length>2?9000:6000);return nuevos.length>0;}
const ponAjustes=s=>{D.ajustes={domingo:s.domingo};guarda('ajustes/general',D.ajustes).catch(()=>{});};
$('domingo').onchange=e=>{const s=semana();s.domingo=e.target.checked;reajusta(s,semana(),[0,1]);ponAjustes(s);ponSemana(s);};
$('s-menu').addEventListener('click',e=>{const c=e.target.closest('[data-cru]');if(c)return tocaCrudo(c,avisoCrudo);const b=e.target.closest('[data-fuera-k]');if(b)ponFuera(b.dataset.fueraK,+b.dataset.i,b.dataset.id);});
// Si la app se queda abierta de un día para otro, el aviso se pone al día al volver a ella.
let dia=clave(new Date());document.addEventListener('visibilitychange',()=>{const h=clave(new Date());if(!document.hidden&&listo&&h!==dia){dia=h;pinta();}});
$('board').addEventListener('change',e=>{const i=e.target.dataset.tiempo;if(i===undefined)return;const s=semana();s.tiempo[i]=e.target.value;reajusta(s,semana(),[+i]);ponAjustes(s);ponSemana(s);document.querySelector(`[data-tiempo="${i}"]`)?.focus();});
$('board').addEventListener('click',e=>{if(e.target.closest('[data-fuera]'))return $('quien').click();const b=e.target.closest('[data-hueco]');if(!b)return;const i=+b.dataset.hueco,p=semana().platos[i];p&&R(p.id)?ver(p.id,i):elegir(i,0);});
$('recs').onclick=e=>{const f=e.target.closest('[data-fav]');if(f){const r=R(f.dataset.fav),v=!r.favorita,y=scrollY;ponReceta({...r,favorita:v});scrollTo(0,y);[...$('recs').querySelectorAll('[data-fav]')].find(x=>x.dataset.fav===r.id)?.focus({preventScroll:true});toast(v?`${r.nombre}: favorita.`:`${r.nombre}: ya no es favorita.`);return;}
  const b=e.target.closest('[data-receta]');if(b)ver(b.dataset.receta);};
$('busca').oninput=()=>pintaRecetas();
$('tipos').onclick=e=>{const t=e.target.closest('[data-tipo]');if(t){ver1=t.dataset.tipo;pintaRecetas();$('tipos').querySelector(`[data-tipo=${ver1}]`).focus();}};
$('indice').onclick=e=>{const t=e.target.closest('[data-ir]');if(t)$('cat-'+t.dataset.ir).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});};
// Botón de subir: sale en la lista de recetas al bajar más de media pantalla.
const veSubir=()=>{$('subir').hidden=scrollY<innerHeight/2;};addEventListener('scroll',veSubir,{passive:true});
$('subir').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
$('nueva').onclick=()=>edita(null);
// Al añadir, la lista enseña solo los nombres; lo que se escriba en Paquetes se suma a lo que ya haya.
const cosaDe=n=>[...D.congelador].find(([,c])=>plano(c.nombre)===plano(n));
function pintaYa(){const t=$('co-nombre').value.trim(),b=plano(t),l=cosa?[]:[...D.congelador].map(([id,c])=>[id,c.nombre]).filter(([,n])=>!b||plano(n).includes(b)).sort((x,y)=>x[1].localeCompare(y[1],'es'));
  $('coya').hidden=!!cosa;$('coya').innerHTML=l.map(([id,n])=>`<button type="button" data-ya="${esc(id)}">${esc(n)}</button>`).join('')+`<button type="button" data-ya="">${t?`Otro: añadir «${esc(t)}» como nuevo`:'Otro: escribir uno nuevo'}</button>`;}
$('co-nombre').oninput=pintaYa;$('co-nombre').onfocus=()=>{if(!cosa&&!cosaDe($('co-nombre').value))pintaYa();};
$('coya').onclick=e=>{const b=e.target.closest('[data-ya]');if(!b)return;const c=D.congelador.get(b.dataset.ya);$('coya').hidden=true;if(c){$('co-nombre').value=c.nombre;$('co-tipo').value=c.tipo;$('co-unidad').value=c.unidad||'';}(c||$('co-nombre').value.trim()?$('co-paq'):$('co-nombre')).focus();if(!c&&!$('co-nombre').value.trim())$('coya').hidden=true;};
$('cf2').onsubmit=e=>{e.preventDefault();apuntaMano(trozos());};$('cq').oninput=sugiere;
$('csug').onclick=e=>{const o=e.target.closest('[data-olv]');if(o){ponCompra(o.dataset.olv,null);sugiere();$('cq').focus();return;}const b=e.target.closest('[data-sug]');if(b){const l=trozos();l.at(-1).nombre=b.dataset.sug;apuntaMano(l);}};
$('clista').onchange=e=>{const id=e.target.dataset.comp,x=D.compra.get(id);if(!x)return;const {hecho,...y}=x;ponCompra(id,e.target.checked?{...y,hecho:true}:y);pintaLista();};
$('clista').onclick=e=>{const su=e.target.closest('[data-sup]');if(su){const y=$('csuper').scrollLeft;superVer=su.dataset.sup;pintaLista();$('csuper').scrollLeft=y;return;}const t=e.target.closest('[data-notc]');if(t){const x=D.compra.get(t.dataset.notc);if(x)ponCompra(t.dataset.notc,olvidada(x));pintaLista();return;}if(e.target.id==='ctodo'){const l=deLista().filter(x=>!x.fuera),v=pendiente();(v.length?v:l).forEach(({hecho,...x})=>ponCompra(x.id,v.length?{...x,hecho:true}:x));pintaLista();return;}
  if(e.target.id==='climpia'){deLista().filter(x=>x.hecho&&!x.fuera).forEach(x=>ponCompra(x.id,olvidada(x)));pintaLista();return;}const b=e.target.closest('[data-ced]');if(b)editaCompra(b.dataset.ced);};
$('cif').onsubmit=e=>{e.preventDefault();const x=D.compra.get(comp.id),n=$('ci-nombre').value.trim(),t=$('ci-cant').value.trim();if(!n)return $('ci-nombre').focus();if(x){const {txt,cants,algo,...y}=x,q=t===comp.cant?{txt,cants,algo}:Compra.soloCant(t),z={...y,nombre:n,cants:q.cants||[]};if(q.txt)z.txt=q.txt;if(q.algo)z.algo=true;const su=leeSups('ci-sup'),g=enGrande(n);delete z.super;if(g){if(g.super?.join()!==su.join()){D.grande=D.grande.map(y=>y===g?{...g,super:su}:y);guardaGrande();}}else if(su.length)z.super=su;ponCompra(comp.id,z);}$('ci').close();pintaLista();};
$('cican').onclick=()=>$('ci').close();$('ciquita').onclick=()=>{const x=D.compra.get(comp.id);if(x)ponCompra(comp.id,olvidada(x));$('ci').close();pintaLista();};
$('cgrande').onclick=abreGrande;$('grnueva').onclick=()=>editaGR(null);
$('grl').onchange=e=>{const d=e.target.dataset;for(const x of D.grande)if(d.grg!==undefined?x.grupo===d.grg:x.nombre===d.grc)grSi[e.target.checked?'add':'delete'](x.nombre);if(d.grg!==undefined)$('grl').querySelectorAll('[data-grc]').forEach(y=>y.checked=grSi.has(y.dataset.grc));guardaSi();botonGR();};
$('grl').onclick=e=>{const b=e.target.closest('[data-gre]');if(b)editaGR(b.dataset.gre);};
$('grno').onclick=()=>{const l=elegidas();ponGrande(l);$('gr').close();pinta();toast(cuantas(l.length));};
$('grsi').onclick=()=>{const l=elegidas();$('gr').close();if(!abreCompra(l))toast('No hay platos por hacer en el menú. Haz antes el menú o añade solo esto.',5000);};
$('gc-grupo').onchange=()=>{$('gc-otrol').hidden=!!$('gc-grupo').value;if(!$('gc-grupo').value)$('gc-otro').focus();};$('gccan').onclick=()=>$('gc').close();
$('gcquita').onclick=()=>{D.grande=D.grande.filter(x=>x.nombre!==grEd);grSi.delete(grEd);guardaSi();guardaGrande();$('gc').close();pintaGR();};
$('gcf').onsubmit=e=>{e.preventDefault();const nombre=$('gc-nombre').value.trim().replace(/\s+/g,' '),grupo=$('gc-grupo').value==='-'?'':$('gc-grupo').value||$('gc-otro').value.trim().replace(/\s+/g,' '),ya=enGrande(nombre);
  if(!nombre||!grupo||ya&&ya.nombre!==grEd){$('gcerr').textContent=!nombre?'Escribe qué es.':!grupo?'Elige el apartado.':`«${ya.nombre}» ya está en la lista.`;return;}
  const su=leeSups('gc-sup'),x={nombre,grupo,...(su.length&&{super:su})},i=D.grande.findIndex(y=>y.nombre===grEd),l=D.grande.slice();
  // Lo que cambia de apartado, o es nuevo, va al final del suyo.
  if(i>=0&&l[i].grupo===grupo)l[i]=x;else{if(i>=0)l.splice(i,1);const u=l.findLastIndex(y=>y.grupo===grupo);l.splice(u<0?l.length:u+1,0,x);}
  if(grDe){const {preg,ocas,super:_,...y}=D.compra.get(grDe)||{};if(y.nombre)ponCompra(grDe,{...y,nombre});}else if(grEd===null||grSi.delete(grEd))grSi.add(nombre);guardaSi();D.grande=l;guardaGrande();$('gc').close();pintaGR();$('grl').querySelector(`[data-grc="${CSS.escape(nombre)}"]`)?.scrollIntoView({block:'nearest'});pintaLista();if(grDe)toast(`${nombre}: guardado en Compra Mes.`);};
$('cpreg').onclick=e=>{const {psi,pno}=e.target.dataset;if(psi)editaGR(null,psi);if(pno){const {preg,...x}=D.compra.get(pno)||{};if(x.nombre)ponCompra(pno,{...x,ocas:true});pintaLista();}};
$('cimes').onclick=()=>{$('ci').close();editaGR(null,comp.id);};
$('cmenu').onclick=()=>{if(!abreCompra())toast('No hay platos por hacer en el menú. Hazlo primero en Menú.');};$('cmno').onclick=()=>{if(!cm.cosas){const g=cm.gr;$('cm').close();if(g)abreGrande();return;}cm.cosas=null;pintaCM();};
$('cml').onchange=e=>{const d=e.target.dataset;if(d.cmk){(e.target.checked?deSem(d.cmk):cm.platos.filter(x=>x.k===d.cmk)).forEach(x=>x.si=e.target.checked);$('cml').querySelectorAll('[data-cmp]').forEach(y=>y.checked=cm.platos[y.dataset.cmp].si);botonCM();return;}const x=d.cmp!==undefined?cm.platos[d.cmp]:cm.cosas?.[d.cmc];if(x){x.si=e.target.checked;if(x.cong?.length){if(x.si&&!quedaCM(x))x.cong.forEach(c=>c.c=false);repintaCM();}else botonCM();}};
const repintaCM=()=>{const y=$('cm').scrollTop;pintaCM();$('cm').scrollTop=y;};
$('cml').onclick=e=>{const g=e.target.closest('[data-cmg]');if(g){const x=cm.cosas[g.dataset.cmg];x.cong[g.dataset.j].c=!!g.dataset.v;x.si=g.dataset.v?x.si&&quedaCM(x):true;repintaCM();$('cml').querySelector(`[data-cmg="${g.dataset.cmg}"][data-j="${g.dataset.j}"][data-v="${g.dataset.v}"]`).focus({preventScroll:true});return;}const b=e.target.closest('[data-cmn]');if(!b)return;const x=cm.platos[b.dataset.n],[a,t,c]=b.parentElement.children;x.pers+=+b.dataset.cmn;t.textContent=x.pers;a.disabled=x.pers<2;c.disabled=x.pers>19;if(!x.si){x.si=true;$('cml').querySelector(`[data-cmp="${b.dataset.n}"]`).checked=true;botonCM();}};
document.querySelectorAll('.cdes').forEach(e=>e.onclick=e=>{const a=e.target.dataset.act;if(a==='si')abreActualiza();else if(a==='no')dejaCompra();});
// Al actualizar, sale ya marcado lo que estaba sin comprar para el plato quitado y el nuevo también lleva.
$('cmsi').onclick=()=>{if(cm.cosas||(cm.act||cm.gr)&&!cm.platos.some(x=>x.si))return acabaCM();cm.cosas=Compra.suma(cm.platos.filter(x=>x.si).map(x=>({nombre:x.r.nombre,clave:clavePl(x),ingredientes:x.r.ingredientes,f:x.r.raciones?x.pers/x.r.raciones:1})));const falta=new Set(cm.act?.bajas.map(b=>Compra.clave(b.x.nombre))),cr=crudos(Object.fromEntries(cm.platos.map(x=>[x.k+x.i+x.id,x.pers])));cm.cosas.forEach(x=>{x.cong=Object.keys(x.por).map(cl=>{const ns=cr.filter(n=>n.clave===x.clave&&n.k+'|'+n.id===cl&&cm.platos.some(p=>p.si&&p.k===n.k&&p.i===n.i&&p.id===n.id));return ns.length&&{cl,ns,c:ns.every(n=>n.e==='cong')};}).filter(Boolean);x.si=(falta.has(x.clave)||!!cm.gr?.some(g=>misma(g.nombre,x.nombre)))&&quedaCM(x);});pintaCM();};
$('cosanueva').onclick=()=>editaCosa();
$('cosas').onclick=e=>{const b=e.target.closest('[data-cosa]');if(b)editaCosa(b.dataset.cosa);};
$('cosaca').onclick=e=>{const b=e.target.closest('[data-saca]');if(!b)return;const c=D.congelador.get(cosa);if(!c)return;const x={...c,paq:Motor.quita(c.paq,[+b.dataset.saca])};$('co').close();ponCosa(cosa,x);toast(`${c.nombre}: has sacado ${b.dataset.saca}${c.unidad==='g'?' g':''}. ${x.paq.length?'Queda '+paqTexto(x):'No queda más'}.`);};
$('cof').onsubmit=e=>{e.preventDefault();const nombre=$('co-nombre').value.trim(),t=$('co-paq').value.trim(),paq=t?t.split(/\s*\+\s*|\s+/).filter(Boolean).map(Number):[];
  if(!nombre||paq.some(n=>!(n>0&&n<=10000))){$('coerr').textContent=nombre?'Escribe solo números, separados por +. Por ejemplo, 3+2.':'Escribe qué es.';return;}
  const ya=!cosa&&cosaDe(nombre);if(ya){if(!paq.length){$('coerr').textContent='Escribe los paquetes que añades.';return;}ponCosa(ya[0],{...ya[1],paq:[...(ya[1].paq||[]),...paq].sort((a,b)=>b-a),duda:false});$('co').close();toast(`${ya[1].nombre}: añadido ${paq.join(' + ')}.`);return;}
  const nuevo=!cosa;ponCosa(cosa||'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),{nombre,tipo:$('co-tipo').value,unidad:$('co-unidad').value,paq,duda:!paq.length&&(nuevo||!!D.congelador.get(cosa)?.duda)});$('co').close();toast('Congelador guardado.');};
$('cocan').onclick=()=>$('co').close();
$('coborra').onclick=()=>{ponCosa(cosa,null);$('co').close();toast('Quitado de la lista.');};
// Buscador de platos para el congelador. congid: el elegido; 'otro' si se escribe uno nuevo.
let congid=null;
function pintaBusca(){const t=$('congq').value.trim(),b=plano(t).split(/\s+/),rs=recetas(),ya=new Set(rs.map(r=>plano(r.nombre))),se=r=>R(raiz(r.id)).congelable,l=Motor.variantes(rs).filter(r=>!r.id.includes('~')||(t||se(r))&&!ya.has(plano(r.nombre))).filter(r=>b.every(w=>plano(r.nombre).includes(w))).sort((x,y)=>se(y)-se(x));
  $('congr').innerHTML=l.map(r=>`<button type="button" data-plato="${esc(r.id)}">${esc(r.nombre)}</button>`).join('')+(t&&(ya.has(plano(t))||conExtra(t))?'':`<button type="button" data-plato="otro">${t?`Otro: añadir «${esc(t)}» como nuevo`:'Otro: escribir uno nuevo'}</button>`);$('congr').hidden=false;}
$('congcat').innerHTML=Object.entries(GRUPOS).filter(([k])=>k!=='salsas').map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('congq').onfocus=()=>{if(!congid)pintaBusca();};
$('congq').oninput=()=>{if(congid==='otro'&&$('congq').value)return;congid=null;$('congnuevo').hidden=true;$('congq').placeholder='Buscar un plato';pintaBusca();};
$('congr').onclick=e=>{const b=e.target.closest('[data-plato]');if(!b)return;congid=b.dataset.plato;$('congr').hidden=true;$('congnuevo').hidden=congid!=='otro';
  if(congid==='otro'){$('congq').placeholder='Escribe el nombre';$('congq').focus();}else{$('congq').value=R(congid).nombre;$('congadd').focus();}};
function limpiaBusca(){congid=null;$('congq').value='';$('congq').placeholder='Buscar un plato';$('congr').hidden=true;$('congnuevo').hidden=true;}
$('congq').addEventListener('search',()=>{if(!$('congq').value){limpiaBusca();pintaBusca();}});
$('congadd').onclick=()=>{const t=$('congq').value.trim(),n=+$('congn').value;let r=recetas().find(x=>plano(x.nombre)===plano(t))||(congid&&congid!=='otro'?R(congid):null)||(t?conExtra(t):null);const nuevo=!r&&congid==='otro'&&t;
  if(!r&&!nuevo){toast(congid==='otro'?'Escribe el nombre del plato.':'Elige un plato de la lista o pulsa Otro.');if(congid!=='otro')pintaBusca();return;}
  if(nuevo)r={...Motor.normal({nombre:t,grupos:[$('congcat').value],comida:true,cena:true,congelable:true,tarda:'poco'}),id:'r-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)};
  if(nuevo)ponReceta(conEnv(r,[n]));else ponEnv(r.id,[...envDe(r.id),n]);limpiaBusca();toast(`${r.nombre}: 1 envase de ${n} al congelador.${nuevo?' También está en Recetas, por si quieres completarla.':''}`);};
$('cong').onclick=e=>{const b=e.target.closest('[data-cong]');if(b){const y=b.dataset.id,n=+b.dataset.n;ponEnv(y,+b.dataset.cong>0?[...envDe(y),n]:Motor.quita(envDe(y),[n]));document.querySelector(`[data-cong="${b.dataset.cong}"][data-n="${n}"][data-id="${b.dataset.id}"]`)?.focus();}};
$('pend').onclick=e=>{const u=D.pendientes.get(e.target.dataset.usa);if(u){$('aurl').value=u.url;verIG();recuerda();$('aurl').focus();return;}const id=e.target.dataset.pend;if(id){D.pendientes.delete(id);guarda('pendientes/'+id,null,true).catch(()=>{});pinta();}};
$('borr').onclick=e=>{const b=e.target.closest('[data-borr]');if(b)edita(borradores[b.dataset.borr],+b.dataset.borr);};

// Lo que estabas pegando se conserva si cierras la página
function recuerda(){try{localStorage.setItem('recetas-app-borrador',JSON.stringify({u:$('aurl').value,t:$('atxt').value}));}catch{}}
try{const b=JSON.parse(localStorage.getItem('recetas-app-borrador'));if(b){$('aurl').value=b.u;$('atxt').value=b.t;verIG();}}catch{}

// Conexión de este móvil
let recuperado=false;
function abre(){$('conectar').hidden=true;$('nav').hidden=false;$('pie').hidden=false;
  Datos.escucha(d=>{D.recetas=new Map(Object.entries(d.recetas).map(([id,x])=>[id,{...Motor.normal(x),id}]));D.menus=new Map(Object.entries(d.menus));D.pendientes=new Map(Object.entries(d.pendientes));D.congelador=new Map(Object.entries(d.congelador||{}));D.ajustes=d.ajustes.general||{};D.compra=new Map(Object.entries(d.compra||{}));D.puesto=d.ajustes.compra?.puesto||{};D.grande=d.ajustes.grande?.cosas||[];D.nocomp=d.ajustes.compra?.no||{};
    listo=true;if(document.activeElement?.dataset?.tiempo!==undefined)setTimeout(pinta,300);else pinta();if(!recuperado){recuperado=true;recupera();}},
  e=>{$('sync').textContent=e==='clave'?'La clave ha caducado o no sirve. Desconecta este móvil y vuelve a conectarlo.':e==='no'?'No encuentro el repositorio de datos.':e?(Datos.pendientes()?'Sin conexión. Los cambios se guardarán al volver.':'Sin conexión.'):'Guardado y compartido.';$('sync').className=e==='clave'||e==='no'?'err':'soft';if(e&&!listo)$('estado').textContent=$('sync').textContent;});}
function pide(){$('estado').hidden=true;$('conectar').hidden=false;$('nav').hidden=true;$('pie').hidden=true;for(const t of['menu','lista','recetas','congelador','anadir'])$('s-'+t).hidden=true;}
async function conecta(repo,clave){$('cest').className='soft';$('cest').textContent='Conectando…';try{await Datos.conecta(repo,clave);$('cclave').value='';$('cest').textContent='';abre();return true;}catch(e){pide();$('cest').className='err';$('cest').textContent={clave:'Esa clave no sirve. Revisa que esté completa.',no:'No encuentro ese repositorio con esta clave. Revisa el nombre y que la clave tenga permiso para él.'}[e?.code]||'No hay conexión. Inténtalo otra vez.';}}
// El repositorio se deduce de la dirección: usuario.github.io → usuario/recetas-datos.
{const u=location.hostname.match(/^([\w-]+)\.github\.io$/);if(u)$('crepo').value=u[1]+'/recetas-datos';else $('cotro').open=true;}
// En el iPhone, la app instalada no comparte datos con Safari: hay que conectarla desde el icono.
const instalada=navigator.standalone||matchMedia('(display-mode:standalone)').matches;$('antesins').hidden=!('standalone'in navigator)||!navigator.maxTouchPoints||instalada;
$('cf').onsubmit=e=>{e.preventDefault();const v=$('cclave').value.trim(),i=v.indexOf('#c='),l=i>=0?Datos.deEnlace(v.slice(i)):null;if(i>=0&&!l){$('cest').className='err';$('cest').textContent='Ese enlace está incompleto. Cópialo otra vez.';return;}
  if(l)conecta(l.repo,l.clave);else conecta($('crepo').value.trim(),v);};
$('invita').onclick=()=>navigator.clipboard.writeText(Datos.enlace()).then(()=>toast('Enlace copiado. Envíalo solo a tu pareja: da acceso a vuestros datos.'),()=>toast('No se ha podido copiar.'));
$('sal').onclick=()=>{if($('sal').textContent==='Desconectar este móvil'){$('sal').textContent=Datos.pendientes()?'Hay cambios sin guardar. ¿Desconectar?':'Sí, desconectar';return;}Datos.olvida();location.reload();};
const inv=location.hash.startsWith('#c=')?Datos.deEnlace(location.hash):null;
if(location.hash.startsWith('#c='))history.replaceState(null,'',location.pathname);
if(inv)conecta(inv.repo,inv.clave);else if(Datos.hay())abre();else pide();
}
