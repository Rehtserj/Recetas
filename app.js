{
const {GRUPOS,DIAS,plano}=Motor, $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const COL={legumbres:'#f2a65a',hidratos:'#ffd95c',verduras:'#a5d66f',pescado:'#86cdee',carne:'#f79d92',huevos:'#fff0b0',otros:'#d3c7f2'};
const P='fill="none" stroke="#141b3c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"';
const DIB={legumbres:`<path ${P} d="M15 70C10 30 45 10 60 30s25 10 27 32-30 34-45 18-22 8-27-10z"/>`,hidratos:`<path ${P} d="M50 95V20M50 45C30 45 28 28 28 22c14 0 22 8 22 23zm0 0c20 0 22-17 22-23-14 0-22 8-22 23zm0 26C30 71 28 54 28 48c14 0 22 8 22 23zm0 0c20 0 22-17 22-23-14 0-22 8-22 23z"/>`,verduras:`<path ${P} d="M15 85C10 40 40 12 88 12c2 48-24 80-73 73zm0 0L62 38"/>`,pescado:`<path ${P} d="M8 50c18-30 48-30 66 0-18 30-48 30-66 0zm66 0 20-20v40zM28 45h1"/>`,carne:`<path ${P} d="M40 62C20 40 38 10 62 14s34 34 12 50c-10 7-24 6-34-2zm0 0L20 82m-8-4 14 14"/>`,huevos:`<path ${P} d="M50 10c18 0 32 30 32 48S68 90 50 90 18 76 18 58s14-48 32-48z"/>`,otros:`<path ${P} d="M12 50h76c0 22-16 36-38 36S12 72 12 50zM35 35c-6-8 6-12 0-20m22 20c-6-8 6-12 0-20"/>`};
const dib=g=>`<svg viewBox="0 0 100 100" aria-hidden="true">${DIB[g]||DIB.otros}</svg>`;
const T0=Array(10).fill('mucho');
const TN={poco:'Poco tiempo',mucho:'Con tiempo'}, TR={poco:'Se tarda poco',mucho:'Se tarda mucho'}, PL={unico:'Plato único',primero:'Primer plato',segundo:'Segundo plato'}, CU={comida:'Solo comida',cena:'Solo cena',ambas:'Comida y cena',no:'No entra en el menú'};
const cuando=r=>r.comida?(r.cena?'ambas':'comida'):r.cena?'cena':'no', deCuando=v=>({comida:v==='comida'||v==='ambas',cena:v==='cena'||v==='ambas'});
const ops=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${k}"${v===k?' selected':''}>${t}</option>`).join('');
let tab='menu',lunes=inicio(),editando=null,borradores=[],abierto=null;
let listo=false;const D={recetas:new Map(),menus:new Map(),pendientes:new Map(),ajustes:{}};
const clave=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function inicio(){const d=new Date();d.setHours(12,0,0,0);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w+(w>=5?7:0));return d;}
const mas=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
const recetas=()=>[...D.recetas.values()].sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
const R=id=>D.recetas.get(id);
let tt;function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,3500);}

function guarda(path,data,borrar){const [c,id]=path.split('/');Datos.pon(c,id,borrar?null:data);return Promise.resolve();}
const limpia=r=>{const {id,...x}=r;return x;};
const ponReceta=r=>{D.recetas.set(r.id,r);pinta();return guarda('recetas/'+r.id,limpia(r)).catch(()=>{});};

function semana(k=clave(lunes)){const m=D.menus.get(k);return{platos:m?.platos?.length===10?m.platos.map(p=>p?{...p,...(p.con?{con:{...p.con}}:{})}:null):Array(10).fill(null),
  tiempo:m?.tiempo?.length===10?[...m.tiempo]:[...(D.ajustes.tiempo||T0)],domingo:m?.domingo??D.ajustes.domingo??true};}
function ponSemana(s){const k=clave(lunes),d={platos:s.platos,tiempo:s.tiempo,domingo:s.domingo};D.menus.set(k,d);pinta();guarda('menus/'+k,d).catch(()=>{});}
const partes=p=>p?[p,p.con].filter(x=>x&&x.id):[], idsDe=s=>s.platos.map(p=>p?.id||null), consDe=s=>s.platos.map(p=>p?.con?p.con.id||false:null);
function contexto(s){const rec={};for(const n of[2,1]){const m=D.menus.get(clave(mas(lunes,-7*n)));m?.platos?.forEach(p=>partes(p).forEach(x=>rec[x.id]=n));}return{tiempo:s.tiempo,domingo:s.domingo,recientes:rec};}
const usables=s=>recetas().map(r=>{const n=s.platos.flatMap(partes).filter(p=>p.id===r.id&&p.hecho&&p.cong).length;return n?{...r,congelado:r.congelado+2*n}:r;});

function etiquetas(r,i,s,p){if(p?.hecho)return['Hecho'];const c=contexto(s),n=p?.pers||2,t=[Motor.delDomingo(r,i,c)?'Del domingo':Motor.congelado(r,i,c)&&n<=2?'Del congelador':TR[r.tarda]];if(n!==2)t.push('Para '+n);return t;}
function hueco(i,s){const p=s.platos[i],r=p&&R(p.id),q=i<5?'Comida':'Cena';
  const sel=`<select data-tiempo="${i}" aria-label="Tiempo para la ${q.toLowerCase()} del ${DIAS[i%5].toLowerCase()}">${Object.entries(TN).map(([k,v])=>`<option value="${k}"${s.tiempo[i]===k?' selected':''}>${v}</option>`).join('')}</select>`;
  if(!r) return `<div class="tile no"><div class="th"><span>${q}</span>${sel}</div><button data-hueco="${i}"><strong>${p?'Receta borrada':'Elegir plato'}</strong></button></div>`;
  const ls=partes(p).map(x=>({x,r:R(x.id)})).filter(o=>o.r).sort((a,b)=>(a.r.plato==='segundo')-(b.r.plato==='segundo')), hecho=ls.every(o=>o.x.hecho);
  return `<div class="tile${hecho?' ok':''}" style="--c:${COL[r.grupos[0]]}">${dib(r.grupos[0])}<div class="th"><span>${q}</span>${sel}</div><button data-hueco="${i}">${ls.map(o=>`<strong>${esc(o.r.nombre)}</strong><span class="tags">${etiquetas(o.r,i,s,o.x).map(x=>`<span>${x}</span>`).join('')}</span>`).join('')}${p.fijo&&!hecho?'<span class="tags"><span>Fijado</span></span>':''}</button></div>`;}
function pintaMenu(){const s=semana(),fin=mas(lunes,4),f=(d,o)=>d.toLocaleDateString('es-ES',o);
  $('semana').textContent=lunes.getMonth()===fin.getMonth()?`${lunes.getDate()} al ${f(fin,{day:'numeric',month:'long'})}`:`${f(lunes,{day:'numeric',month:'short'})} al ${f(fin,{day:'numeric',month:'short'})}`;
  $('domingo').checked=s.domingo;
  $('board').innerHTML=DIAS.map((d,i)=>`<div class="day"><div class="dh"><b>${d}</b><span class="soft">${f(mas(lunes,i),{day:'numeric',month:'short'})}</span></div>${hueco(i,s)}${hueco(i+5,s)}</div>`).join('');
  const hay=s.platos.some(Boolean);$('gen').textContent=hay?'Rehacer el menú':'Hacer el menú';$('gen').disabled=!D.recetas.size;
  $('avisos').hidden=!hay;$('compra').hidden=!hay;if(!hay)return;
  const a=Motor.avisos(usables(s),contexto(s),idsDe(s),consDe(s)), dom=s.domingo?[...new Set([0,1].flatMap(i=>partes(s.platos[i]).map(p=>R(p.id))))].filter(r=>r&&r.aguanta):[];
  $('avisos').innerHTML=(a.length?`<h3>Para revisar</h3><ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<b>El menú cumple todas tus reglas.</b>')+(dom.length?`<p style="margin-top:8px"><b>El domingo cocinas:</b> ${dom.map(r=>esc(r.nombre)).join(', ')}.</p>`:'');
  const c=contexto(s),lista=s.platos.flatMap((q,i)=>partes(q).map(p=>({p,i,r:R(p.id)}))).filter(x=>x.r&&!x.p.hecho&&((x.p.pers||2)>2||!Motor.congelado(x.r,x.i,c))),con=lista.filter(x=>x.r.ingredientes.length),sin=lista.filter(x=>!x.r.ingredientes.length);
  $('compra').innerHTML=`<details><summary style="min-height:44px;cursor:pointer"><b>Ingredientes de la semana</b></summary>${con.map(x=>`<h3 style="margin-top:12px">${esc(x.r.nombre)}${x.r.raciones?`, para ${x.p.pers||2}`:''}</h3><ul class="ing">${x.r.ingredientes.map(g=>`<li>${esc(Motor.escala(g,x.r.raciones?(x.p.pers||2)/x.r.raciones:1))}</li>`).join('')}</ul>`).join('')}${sin.length?`<p class="soft" style="margin-top:12px">Sin ingredientes apuntados: ${sin.map(x=>esc(x.r.nombre)).join(', ')}.</p>`:''}<button id="copia" style="margin-top:12px">Copiar la lista</button></details>`;
  $('copia').onclick=()=>{const t=con.map(x=>x.r.nombre+(x.r.raciones?', para '+(x.p.pers||2):'')+'\n'+x.r.ingredientes.map(g=>'- '+Motor.escala(g,x.r.raciones?(x.p.pers||2)/x.r.raciones:1)).join('\n')).concat(sin.length?['Sin ingredientes apuntados: '+sin.map(x=>x.r.nombre).join(', ')]:[]).join('\n\n');navigator.clipboard.writeText(t).then(()=>toast('Lista copiada.'),()=>toast('No se ha podido copiar.'));};
}
function pintaRecetas(){const b=plano($('busca').value),g=$('filtro').value;
  const l=recetas().filter(r=>(!g||({sin:!r.ingredientes.length,finde:r.finde,comida:r.comida&&!r.cena,cena:r.cena&&!r.comida}[g]??r.grupos.includes(g)))&&(!b||plano([r.nombre,r.base,...r.ingredientes].join(' ')).includes(b)));
  $('nrec').textContent=l.length===D.recetas.size?`${l.length} recetas`:`${l.length} de ${D.recetas.size} recetas`;
  $('recs').innerHTML=l.map(r=>`<div class="tile" style="--c:${COL[r.grupos[0]]}">${dib(r.grupos[0])}<button data-receta="${esc(r.id)}"><strong>${esc(r.nombre)}</strong><span class="tags"><span>${r.grupos.map(x=>GRUPOS[x]).join(' y ')}</span><span>${PL[r.plato]}</span><span>${TR[r.tarda]}</span>${r.finde?'<span>Fin de semana</span>':''}${r.congelado?`<span>${r.congelado===1?'1 ración congelada':r.congelado+' raciones congeladas'}</span>`:''}${r.ingredientes.length?'':'<span>Solo el nombre</span>'}</span></button></div>`).join('')||'<p class="empty">Ninguna receta coincide.</p>';}
function pintaCong(){const l=recetas(),c=l.filter(r=>r.congelado>0),v=$('congsel').value;
  $('congsel').innerHTML=[...l.filter(r=>r.congelable),...l.filter(r=>!r.congelable)].map(r=>`<option value="${esc(r.id)}">${esc(r.nombre)}</option>`).join('');if(v)$('congsel').value=v;$('congadd').disabled=!l.length;
  $('cong').innerHTML=c.map(r=>`<div><span><b>${esc(r.nombre)}</b><br><span class="soft">${r.congelado===1?'1 ración, no llega para los dos':r.congelado+' raciones'}</span></span><span class="step"><button data-cong="-1" data-id="${esc(r.id)}" aria-label="Quitar una de ${esc(r.nombre)}">−</button><b>${r.congelado}</b><button data-cong="1" data-id="${esc(r.id)}" aria-label="Añadir una de ${esc(r.nombre)}">+</button></span></div>`).join('')||'<div>El congelador está vacío. Elige arriba un plato y añádelo.</div>';}
function pintaPend(){const p=[...D.pendientes.entries()];$('pend').innerHTML=p.length?`<h3>Enlaces guardados</h3><div class="list">${p.map(([id,x])=>`<div><a href="${/^https:\/\//.test(x.url)?esc(x.url):'#'}" style="overflow-wrap:anywhere">${esc(x.url)}</a><span class="row"><button data-usa="${esc(id)}">Usar</button><button data-pend="${esc(id)}">Quitar</button></span></div>`).join('')}</div>`:'';}
function pintaBorr(){$('borr').innerHTML=borradores.length?`<h3>Revisa antes de guardar</h3><div class="cards">${borradores.map((r,i)=>`<div class="tile" style="--c:${COL[r.grupos[0]]}">${dib(r.grupos[0])}<button data-borr="${i}"><strong>${esc(r.nombre||'Sin nombre')}</strong><span class="tags"><span>${r.grupos.map(x=>GRUPOS[x]).join(' y ')}</span><span>Revisar y guardar</span></span></button></div>`).join('')}</div>`:'';}
function pinta(){if(!listo)return;$('estado').hidden=true;
  for(const t of['menu','recetas','congelador','anadir'])$('s-'+t).hidden=t!==tab;
  document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===tab));
  if(tab==='menu')pintaMenu();if(tab==='recetas')pintaRecetas();if(tab==='congelador')pintaCong();if(tab==='anadir'){pintaPend();pintaBorr();}}

// Detalle de receta y de hueco
// k: 0 el plato que cuenta para el reparto de la semana, 1 su acompañante
const parte=(s,i,k)=>k?s.platos[i]?.con:s.platos[i];
function ver(id,i=null,pers,k=0){const s=semana(),h=i!==null?s.platos[i]:null,p=h&&parte(s,i,k),r=R(id),d=$('ver');if(!r)return elegir(i,k);
  pers=pers||p?.pers||2;abierto={id,i,pers,k};const f=r.raciones?pers/r.raciones:1,cong=p&&pers<=2&&Motor.congelado(r,i,contexto(s)),falta=h&&!h.con?.id&&Motor.pareja(R(h.id));
  const ls=h?[[h,0],[h.con,1]].filter(([x])=>x?.id&&R(x.id)).sort((a,b)=>(R(a[0].id).plato==='segundo')-(R(b[0].id).plato==='segundo')):[];
  d.innerHTML=`<div class="row sp">${h?`<b>${i<5?'Comida':'Cena'} del ${DIAS[i%5].toLowerCase()}</b>`:'<span></span>'}<button data-x="cerrar">Cerrar</button></div>
  ${ls.length>1?`<div class="row" style="margin:6px 0 14px">${ls.map(([x,n])=>`<button data-k="${n}" aria-pressed="${n===k}">${R(x.id).plato==='segundo'?'Segundo':'Primero'}: ${esc(R(x.id).nombre)}</button>`).join('')}</div>`:''}
  <h2>${esc(r.nombre)}</h2>
  <p class="soft" style="margin-top:6px">${r.grupos.map(x=>GRUPOS[x]).join(' y ')}${r.aguanta?' · Aguanta 2 días':''}${r.congelable?' · Se puede congelar':''}</p>
  ${p?`<div class="row" style="margin-top:14px">${p.hecho?'<button data-x="deshacer">Marcar como no hecho</button>':`<button class="pri" data-x="otro">Elígeme otro</button><button data-x="cambiar">Lo elijo yo</button>${cong?'<button data-x="hecho" data-n="-2">Hecho, del congelador</button>':`<button data-x="hecho" data-n="${r.congelable&&pers>2?pers-2:0}">Hecho para ${pers}${r.congelable&&pers>2?`, congelo ${pers-2}`:''}</button>`}`}<button data-x="fijar">${h.fijo?'Soltar':'Fijar este día'}</button>${falta?`<button data-x="pareja">Añadir un ${falta}</button>`:''}</div>`:''}
  <div style="margin-top:16px">
  <div><b>Raciones que quiero hacer</b><div class="step" style="margin-top:4px"><button data-x="menos" aria-label="Una ración menos"${pers<2?' disabled':''}>−</button><b aria-live="polite">${pers}</b><button data-x="mas" aria-label="Una ración más"${pers>19?' disabled':''}>+</button></div></div></div>
  ${r.ingredientes.length?`<h3 style="margin-top:16px">Ingredientes${r.raciones?' para '+pers:''}</h3>${r.raciones?(pers!==r.raciones?`<p class="soft">Adaptados de la receta original, que es para ${r.raciones}.</p>`:''):'<p class="soft">No sé para cuántas raciones es esta receta, así que no puedo adaptarla. Pulsa "Editar la receta" e indícalo.</p>'}<ul class="ing">${r.ingredientes.map(g=>`<li>${esc(Motor.escala(g,f))}</li>`).join('')}</ul>`:'<p style="margin-top:16px">Esta receta solo tiene el nombre. Pulsa "Editar la receta" para apuntar los ingredientes y los pasos.</p>'}
  ${r.pasos.length?`<h3 style="margin-top:16px">Pasos</h3>${r.raciones&&pers!==r.raciones&&r.pasos.some(x=>/\d\s*(g|gr|kg|ml|l)\b|cucharad|vaso/i.test(x))?`<p class="soft">Las cantidades que aparecen dentro de los pasos son las originales, para ${r.raciones}.</p>`:''}<ol>${r.pasos.map(g=>`<li>${esc(g)}</li>`).join('')}</ol>`:''}
  ${r.notas?`<p style="margin-top:12px"><b>Notas:</b> ${esc(r.notas)}</p>`:''}${/^https:\/\//.test(r.url)?`<p style="margin-top:12px"><a href="${esc(r.url)}">Ver el original</a></p>`:''}
  <h3 style="margin-top:22px">Cómo la usa el menú</h3><div class="g2" style="margin-top:10px"><label class="f" style="margin:0">Tiempo de preparación<select id="v-tarda">${ops(TR,r.tarda)}</select></label>
  <label class="f" style="margin:0">Cómo se sirve<select id="v-plato">${ops(PL,r.plato)}</select></label>
  <label class="f" style="margin:0">Cuándo la tomamos<select id="v-cuando">${ops(CU,cuando(r))}</select></label>
  <label class="ck"><input type="checkbox" id="v-finde"${r.finde?' checked':''}>Solo fines de semana</label></div>
  <div class="row" style="margin-top:18px"><button data-x="editar">Editar la receta</button></div>`;
  if(!d.open)d.showModal();}
const alternativas=(s,i,k)=>k?Motor.alternativasPareja(usables(s),contexto(s),idsDe(s),consDe(s),i):Motor.alternativas(usables(s),contexto(s),idsDe(s),i);
function elegir(i,k=0){abierto={id:null,i,k};const s=semana(),x=parte(s,i,k),d=$('ver'),t=k?Motor.pareja(R(s.platos[i].id)):null,
  mejores=alternativas(s,i,k),resto=recetas().filter(r=>(r.comida||r.cena)&&!mejores.includes(r.id)&&r.id!==x?.id&&(!k||r.plato!=='unico')).map(r=>r.id),alt=[...mejores,...resto];
  d.innerHTML=`<div class="row sp"><h2>${k?`Un ${t} para la`:'Elige la'} ${i<5?'comida':'cena'} del ${DIAS[i%5].toLowerCase()}</h2><button data-x="cerrar">Cerrar</button></div><p class="soft" style="margin-top:6px">Primero, los que mejor encajan con el resto de la semana.</p><input id="altb" type="search" placeholder="Buscar entre todas tus recetas" aria-label="Buscar plato" style="margin-top:12px"><div class="cards" id="alts"></div>${x?.id?`<button data-x="vaciar" style="margin-top:14px">${k?'Sin acompañar':'Dejar vacío'}</button>`:''}`;
  const p=()=>{const b=plano($('altb').value);$('alts').innerHTML=(b?alt:mejores).map(R).filter(r=>!b||plano(r.nombre+' '+r.base).includes(b)).slice(0,24).map(r=>`<div class="tile" style="--c:${COL[r.grupos[0]]}">${dib(r.grupos[0])}<button data-pon="${esc(r.id)}"><strong>${esc(r.nombre)}</strong><span class="tags"><span>${PL[r.plato]}</span>${r.finde?'<span>Fin de semana</span>':''}${etiquetas(r,i,s).map(x=>`<span>${x}</span>`).join('')}</span></button></div>`).join('')||'<p>No hay más recetas para este hueco.</p>';};
  p();$('altb').oninput=p;if(!d.open)d.showModal();}
// Cambia un plato. Si es el principal, conserva el acompañante cuando sigue sirviendo y si no busca otro.
function pon(i,k,id,fijo){const s=semana(),h=s.platos[i];devuelve(parte(s,i,k));
  if(k)h.con={id};else{const c=h?.con,q=Motor.pareja(R(id)),sirve=c?.id&&q&&R(c.id)?.plato===q&&c.id!==id;if(c&&!sirve)devuelve(c);s.platos[i]={id,...(sirve?{con:c}:{})};if(!sirve&&q)busca2(s,i);}
  if(fijo)s.platos[i].fijo=true;ponSemana(s);return s;}
function busca2(s,i){const fijos=consDe(s).map((c,n)=>n===i?undefined:c||false),c=Motor.acompana(usables(s),contexto(s),idsDe(s),fijos)[i];if(c)s.platos[i].con={id:c};else delete s.platos[i].con;}
const vistos={};
function otro(i,k){const s=semana(),x=parte(s,i,k),c=clave(lunes)+i+k,v=vistos[c]=vistos[c]||new Set();v.add(x.id);
  let l=alternativas(s,i,k).slice(0,12),n=l.filter(id=>!v.has(id));if(!l.length)return toast('No hay más recetas para este hueco.');if(!n.length){v.clear();v.add(x.id);n=l;}
  const id=n[0];pon(i,k,id,s.platos[i].fijo);ver(id,i,undefined,k);}
$('ver').addEventListener('change',e=>{const t=e.target,v=t.value,c={'v-tarda':{tarda:v},'v-plato':{plato:v},'v-cuando':deCuando(v),'v-finde':{finde:t.checked}}[t.id];if(!c)return;const {id,i,pers,k}=abierto;ponReceta({...R(id),...c});toast('Guardado.');ver(id,i,pers,k);$(t.id).focus();});
function raciones(n){const {id,i,pers,k}=abierto,v=pers+n;if(i!==null){const s=semana(),x=parte(s,i,k);if(x&&!x.hecho){x.pers=v;ponSemana(s);}}ver(id,i,v,k);$('ver').querySelector(`[data-x=${n<0?'menos':'mas'}]`)?.focus();}
$('ver').addEventListener('close',()=>abierto=null);
$('ver').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const {id,i,k}=abierto,s=semana();
  if(b.dataset.pon){pon(i,k,b.dataset.pon,true);$('ver').close();return;}
  if(b.dataset.k){const n=+b.dataset.k;ver(parte(s,i,n).id,i,undefined,n);return;}
  switch(b.dataset.x){case'menos':raciones(-1);break;case'mas':raciones(1);break;case'cerrar':$('ver').close();break;
    case'otro':otro(i,k);break;case'cambiar':elegir(i,k);break;case'pareja':elegir(i,1);break;
    case'vaciar':devuelve(parte(s,i,k));if(k)s.platos[i].con={id:null};else{devuelve(s.platos[i]?.con);s.platos[i]=null;}ponSemana(s);$('ver').close();break;
    case'fijar':s.platos[i].fijo=!s.platos[i].fijo;ponSemana(s);ver(id,i,undefined,k);break;
    case'hecho':{const n=+b.dataset.n;Object.assign(parte(s,i,k),{hecho:true,cong:n<0,delta:n});if(n)ponReceta({...R(id),congelado:Math.max(0,R(id).congelado+n)});ponSemana(s);$('ver').close();toast(n>0?`Hecho. ${n} raciones al congelador.`:n<0?'Hecho. Dos raciones menos en el congelador.':'Hecho.');break;}
    case'deshacer':{const x=parte(s,i,k);devuelve(x);for(const c of['hecho','cong','delta'])delete x[c];ponSemana(s);ver(id,i,undefined,k);break;}
    case'editar':$('ver').close();edita(R(id));break;}});
function devuelve(p){if(p?.hecho&&p.delta&&R(p.id))ponReceta({...R(p.id),congelado:Math.max(0,R(p.id).congelado-p.delta)});}

// Editor
$('e-grupos').innerHTML=Object.entries(GRUPOS).map(([k,v])=>`<label class="ck"><input type="checkbox" id="eg-${k}">${v}</label>`).join('');
const TXT=['nombre','base','tarda','plato','raciones','ingredientes','pasos','notas','url'],SI=['finde','aguanta','congelable'];
function edita(r,borr=null){editando={id:r?.id||null,borr};r=r||{grupos:[],comida:true,cena:true,ingredientes:[],pasos:[]};
  for(const k of TXT)$('e-'+k).value=Array.isArray(r[k])?r[k].join('\n'):r[k]||(k==='tarda'?'poco':k==='plato'?'unico':'');for(const k of SI)$('e-'+k).checked=!!r[k];for(const k in GRUPOS)$('eg-'+k).checked=r.grupos.includes(k);
  $('e-cuando').value=cuando(r);$('etit').textContent=editando.id?'Editar receta':borr!==null?'Revisar receta':'Nueva receta';$('edel').hidden=!editando.id;$('edel').textContent='Borrar receta';$('eerr').textContent='';$('ed').showModal();}
function leeForm(){const o={grupos:Object.keys(GRUPOS).filter(k=>$('eg-'+k).checked)};for(const k of TXT)o[k]=$('e-'+k).value;for(const k of SI)o[k]=$('e-'+k).checked;Object.assign(o,deCuando($('e-cuando').value));
  const v=editando.id?R(editando.id):null;o.congelado=v?.congelado||0;const main=v?.grupos[0]||borradores[editando.borr]?.grupos[0];if(o.grupos.includes(main))o.grupos=[main,...o.grupos.filter(x=>x!==main)];return Motor.normal(o);}
$('ef').onsubmit=e=>{e.preventDefault();const r=leeForm();if(!r.nombre){$('eerr').textContent='Ponle un nombre.';return;}if(!$('ef').querySelector('#e-grupos input:checked')){$('eerr').textContent='Marca al menos un tipo de plato.';return;}
  if(!editando.id&&recetas().some(x=>plano(x.nombre)===plano(r.nombre))){$('eerr').textContent='Ya tienes una receta con ese nombre. Cámbialo para guardar esta aparte.';return;}
  r.id=editando.id||'r-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);if(editando.borr!==null)borradores.splice(editando.borr,1);
  ponReceta(r).then(()=>toast('Receta guardada.'));$('ed').close();};
$('ecan').onclick=()=>$('ed').close();
$('ed').addEventListener('close',()=>editando=null);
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
    pinta();edita(r,borradores.length-1);
  }catch(e){di({'sin-receta':'Esa web no trae la receta en un formato que se pueda leer. Copia su texto y pégalo aquí.','no-abre':'Esa web no deja abrirla. Copia el texto de la receta y pégalo aquí.',tarda:'Está tardando demasiado. Copia el texto de la receta y pégalo aquí.',clave:'La clave ya no sirve. Vuelve a conectar este móvil.'}[e?.code]||'No hay conexión. Inténtalo otra vez.',1);}
  $('leer').disabled=false;};
$('luego').onclick=()=>{const u=$('aurl').value.trim();if(!/^https?:\/\/\S+$/.test(u))return di('Pega antes un enlace.',1);const id='p-'+Date.now().toString(36),x={url:u};D.pendientes.set(id,x);guarda('pendientes/'+id,x);toast('Enlace guardado.');$('aurl').value='';di('');verIG();recuerda();pinta();};

// Eventos
$('nav').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;pinta();}};
$('prev').onclick=()=>{lunes=mas(lunes,-7);pinta();};$('next').onclick=()=>{lunes=mas(lunes,7);pinta();};
$('gen').onclick=()=>{const s=semana(),queda=s.platos.map(p=>!!p&&!!R(p.id)&&(p.fijo||partes(p).some(x=>x.hecho))),u=usables(s),c=contexto(s);
  const ids=Motor.generar(u,c,s.platos.map((p,i)=>queda[i]?p.id:null)),con=Motor.acompana(u,c,ids,s.platos.map((p,i)=>queda[i]?(p.con?p.con.id||false:undefined):undefined));
  s.platos=ids.map((id,i)=>!id?null:queda[i]?{...s.platos[i],...(!s.platos[i].con&&con[i]?{con:{id:con[i]}}:{})}:{id,...(con[i]?{con:{id:con[i]}}:{})});ponSemana(s);};
const ponAjustes=s=>{D.ajustes={tiempo:s.tiempo,domingo:s.domingo};guarda('ajustes/general',D.ajustes).catch(()=>{});};
$('domingo').onchange=e=>{const s=semana();s.domingo=e.target.checked;ponAjustes(s);ponSemana(s);};
$('board').addEventListener('change',e=>{const i=e.target.dataset.tiempo;if(i===undefined)return;const s=semana();s.tiempo[i]=e.target.value;ponAjustes(s);ponSemana(s);document.querySelector(`[data-tiempo="${i}"]`)?.focus();});
$('board').addEventListener('click',e=>{const b=e.target.closest('[data-hueco]');if(!b)return;const i=+b.dataset.hueco,p=semana().platos[i];p&&R(p.id)?ver(p.id,i):elegir(i,0);});
$('recs').onclick=e=>{const b=e.target.closest('[data-receta]');if(b)ver(b.dataset.receta);};
$('busca').oninput=$('filtro').onchange=()=>pintaRecetas();
$('nueva').onclick=()=>edita(null);
$('congadd').onclick=()=>{const r=R($('congsel').value);if(r){ponReceta({...r,congelado:r.congelado+2});toast(`${r.nombre}: dos raciones más en el congelador.`);}};
$('cong').onclick=e=>{const b=e.target.closest('[data-cong]');if(b){const r=R(b.dataset.id);ponReceta({...r,congelado:Math.max(0,r.congelado+ +b.dataset.cong)});}};
$('pend').onclick=e=>{const u=D.pendientes.get(e.target.dataset.usa);if(u){$('aurl').value=u.url;verIG();recuerda();$('aurl').focus();return;}const id=e.target.dataset.pend;if(id){D.pendientes.delete(id);guarda('pendientes/'+id,null,true).catch(()=>{});pinta();}};
$('borr').onclick=e=>{const b=e.target.closest('[data-borr]');if(b)edita(borradores[b.dataset.borr],+b.dataset.borr);};
$('filtro').innerHTML='<option value="">Todos los tipos</option>'+Object.entries(GRUPOS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')+'<option value="comida">Solo comida</option><option value="cena">Solo cena</option><option value="finde">Solo fines de semana</option><option value="sin">Solo tienen el nombre</option>';

// Lo que estabas pegando se conserva si cierras la página
function recuerda(){try{localStorage.setItem('recetas-app-borrador',JSON.stringify({u:$('aurl').value,t:$('atxt').value}));}catch{}}
try{const b=JSON.parse(localStorage.getItem('recetas-app-borrador'));if(b){$('aurl').value=b.u;$('atxt').value=b.t;verIG();}}catch{}

// Conexión de este móvil
function abre(){$('conectar').hidden=true;$('nav').hidden=false;$('pie').hidden=false;
  Datos.escucha(d=>{D.recetas=new Map(Object.entries(d.recetas).map(([id,x])=>[id,{...Motor.normal(x),id}]));D.menus=new Map(Object.entries(d.menus));D.pendientes=new Map(Object.entries(d.pendientes));D.ajustes=d.ajustes.general||{};
    listo=true;if(document.activeElement?.dataset?.tiempo!==undefined)setTimeout(pinta,300);else pinta();},
  e=>{$('sync').textContent=e==='clave'?'La clave ha caducado o no sirve. Desconecta este móvil y vuelve a conectarlo.':e==='no'?'No encuentro el repositorio de datos.':e?(Datos.pendientes()?'Sin conexión. Los cambios se guardarán al volver.':'Sin conexión.'):'Guardado y compartido.';$('sync').className=e==='clave'||e==='no'?'err':'soft';if(e&&!listo)$('estado').textContent=$('sync').textContent;});}
function pide(){$('estado').hidden=true;$('conectar').hidden=false;$('nav').hidden=true;$('pie').hidden=true;for(const t of['menu','recetas','congelador','anadir'])$('s-'+t).hidden=true;}
async function conecta(repo,clave){$('cest').className='soft';$('cest').textContent='Conectando…';try{await Datos.conecta(repo,clave);$('cclave').value='';$('cest').textContent='';abre();return true;}catch(e){pide();$('cest').className='err';$('cest').textContent={clave:'Esa clave no sirve. Revisa que esté completa.',no:'No encuentro ese repositorio con esta clave. Revisa el nombre y que la clave tenga permiso para él.'}[e?.code]||'No hay conexión. Inténtalo otra vez.';}}
$('cf').onsubmit=e=>{e.preventDefault();conecta($('crepo').value.trim(),$('cclave').value.trim());};
$('invita').onclick=()=>navigator.clipboard.writeText(Datos.enlace()).then(()=>toast('Enlace copiado. Envíalo solo a tu pareja: da acceso a vuestros datos.'),()=>toast('No se ha podido copiar.'));
$('sal').onclick=()=>{if($('sal').textContent==='Desconectar este móvil'){$('sal').textContent=Datos.pendientes()?'Hay cambios sin guardar. ¿Desconectar?':'Sí, desconectar';return;}Datos.olvida();location.reload();};
const inv=location.hash.startsWith('#c=')?Datos.deEnlace(location.hash):null;
if(location.hash.startsWith('#c='))history.replaceState(null,'',location.pathname);
if(inv)conecta(inv.repo,inv.clave);else if(Datos.hay())abre();else pide();
}
