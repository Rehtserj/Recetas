// Reglas del menú. Sin interfaz: se puede probar por separado.
const Motor = (() => {
  const GRUPOS = {verduras:'Verduras',hidratos:'Hidratos de carbono',legumbres:'Legumbres',huevos:'Huevo',pescado:'Pescado',carne:'Carne',pollo:'Pollo o pavo',otros:'Otros',salsas:'Salsas'};
  const DIAS = ['Lunes','Martes','Miércoles','Jueves','Viernes'];
  const BIT = {legumbres:1,hidratos:2,verduras:4,pescado:8,carne:16,huevos:32,pollo:64,otros:0,salsas:0};
  const plano = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  // Para comparar ingredientes: las salchichas a secas, las frescas y las de perrito son tres cosas distintas, así que las frescas y las de perrito pasan a ser una sola palabra.
  const junta = s => plano(s).replace(/\bsalchichas? (?:de |para )?(?:hot ?dogs?|perritos?)\b/g,'salchichaperrito').replace(/\bsalchichas?((?: de [a-z]+)?) frescas?\b/g,'salchichafresca$1');
  const clave = s => plano(s).split(/\s+/).map(w=>w.replace(/(?<=[^aeiou])es$|s$/,'')).join(' ');
  const mascara = r => r ? r.grupos.reduce((m,g)=>m|(BIT[g]||0),0) : 0;
  // Reparto de las comidas: cuenta cada plato, también el que acompaña. Hace falta al menos uno de legumbres,
  // hidratos, verduras y pescado; el pescado, un solo día; los días que sobran repiten cualquiera de los otros tres.
  function faltan(ms,c=1){ if(c>8) return 0; let b=1+faltan(ms,c*2); for(let i=0;b&&i<ms.length;i++) if(ms[i]&c){ const x=ms[i]; ms[i]=0; b=Math.min(b,faltan(ms,c*2)); ms[i]=x; } return b; }
  const masCon=(m,con,i)=>(m[i]?m[i]._m:0)|(con[i]?con[i]._m:0);
  function costeReparto(m,con){ const ms=[], hoy=[]; if(m[4]) for(let i=0;i<4;i++) for(const r of [m[i],con[i]]) if(r) hoy.push(r._m); // los cuatro tipos, de lunes a jueves; el viernes, la comida que repite
    let peces=0,c=0; const n={legumbres:0,hidratos:0,verduras:0};
    for(let i=0;i<5;i++){ if(m[i]){ms.push(m[i]._m);if(m[i].grupos[0] in n)n[m[i].grupos[0]]++;} if(con[i]) ms.push(con[i]._m); const x=masCon(m,con,i); if(x&8) peces++; if(m[i]&&!(x&15)) c+=300; }
    c+=faltan(ms)*300; if(hoy.length) c+=faltan(hoy)*120; if(peces>1) c+=(peces-1)*250; for(const g in n) if(n[g]>2) c+=(n[g]-2)*30; return c; }

  // ctx: {tiempo:[10], domingo, recientes:{id:semanas sin salir}, temporada, gente:[10] con los que comen en casa (0, nadie), tupper:[5] comidas que se llevan en tupper, sinPescado:[5] días sin pescado en la comida ni en la cena, sinCalentar:[5] comidas que no se pueden calentar}. Huecos 0-4 comidas, 5-9 cenas.
  const comen = (ctx,i) => ctx.gente?.[i]??2;
  // Para uno solo cuenta si hay un envase de 1, para no descongelar de más.
  // soloCong: solo sale si hay en el congelador. enLista (lo calcula la app): está en el registro de carne, pescado y otros, sin saber cuántas raciones son.
  // ctx.elige[hueco][receta]: lo que se ha dicho a mano, true si se coge del congelador y false si se cocina. Si falta, se decide solo.
  const aMano = (r,i,ctx) => ctx.elige?.[i]?.[raiz(r.id)];
  const congelado = (r,i,ctx) => { if(!r) return false; const e=aMano(r,i,ctx); return e===true?!!r.enLista||!!saca(r.envases||[],comen(ctx,i)):(e!==false||!!r.soloCong)&&siCabe(r,i,ctx); };
  const siCabe = (r,i,ctx) => (!!r.enLista||(comen(ctx,i)===1?!!r.envases?.includes(1):r.congelado>=2)) && !delDomingo(r,i,ctx);
  // Plato preparado que gasta uno de los congelados de la semana. Los «solo si hay» no cuentan: son un plato más, de poco tiempo.
  const preparado = (r,i,ctx) => !r?.soloCong&&congelado(r,i,ctx);
  const noHay = (r,i,ctx) => !!r.soloCong&&!congelado(r,i,ctx);
  const delDomingo = (r,i,ctx) => !!r && !r.soloCong && ctx.domingo && i<2 && r.aguanta && aMano(r,i,ctx)!==true;
  function pegaTiempo(r,i,ctx){ return !(congelado(r,i,ctx)||delDomingo(r,i,ctx)) && r.tarda==='mucho' && ctx.tiempo[i]==='poco'; }

  const sinTupper = (r,i,ctx) => i<5&&!!ctx.tupper?.[i]&&r.tupper===false;
  // Se toma en frío: lo que diga la receta y, si aún no lo dice, lo que parezca por el nombre.
  const FRIO = /\bensalad(a|illa)s?\b|^empanada\b|\b(gazpacho|salmorejo|ajoblanco|vichyssoise|asadilla|sushi|poke|ceviche|carpaccio|marinado|hummus|tabule|melon)\b|\btortilla de patata|\bhuevos? rellenos?\b/;
  const esFrio = r => typeof r.frio==='boolean'?r.frio:FRIO.test(plano(r.nombre||''));
  const noFrio = (r,i,ctx) => i<5&&!!ctx.sinCalentar?.[i]&&!esFrio(r);
  const pezNo = (r,i,ctx) => !!ctx.sinPescado?.[i%5]&&r.grupos.includes('pescado');

  function coste(m,ctx){ let c=0;
    for(let i=0;i<10;i++){ const r=m[i]; if(!r){if(comen(ctx,i)) c+=1000;continue;}
      if(pegaTiempo(r,i,ctx)) c+=100;
      if(noHay(r,i,ctx)) c+=1500;
      if(sinTupper(r,i,ctx)) c+=180;
      if(noFrio(r,i,ctx)) c+=1500;
      if(pezNo(r,i,ctx)) c+=500;
      if(ctx.domingo&&i<2&&!r.aguanta) c+=congelado(r,i,ctx)?25:110;
      if(preparado(r,i,ctx)) c+=ctx.tiempo[i]==='poco'?-30:12;
      c+=costeMemoria(ctx.recientes?.[r._r],r.favorita)+costeEvita(r,ctx); if(cerca(r,i,ctx)) c+=1500;
      for(let j=0;j<i;j++){ const s=m[j]; if(!s) continue;
        if(s._r===r._r) c+=1300;
        else if(s._b&&s._b===r._b) c+=i-j===5?200:(i<5)===(j<5)?40:18;
      }
      if(i>=5){ const l=m[i-5]; if(l){ if(l.grupos[0]===r.grupos[0]) c+=130; else if(l._m&r._m) c+=45; }
        for(let j=5;j<i;j++) if(m[j]&&m[j].grupos[0]===r.grupos[0]) c+=j===i-1?34:22; }
    }
    return c;
  }
  // Verano: de mayo a septiembre. Invierno: de octubre a abril.
  const temporada = fecha => { const m=fecha.getMonth(); return m>=4&&m<=8?'verano':'invierno'; };
  const deTemporada = (r,ctx) => !r.temporada||!ctx.temporada||r.temporada===ctx.temporada;
  // Un plato único con algo en unicoCon va siempre con una de esas cosas: sola no sale, solo sus variantes.
  const siempre = r => r.plato==='unico'&&!!r.unicoCon?.length;
  const entra = (r,i,ctx) => (i<5?r.comida:r.cena)&&!siempre(r)&&!r.finde&&(!r.soloCong||!!r.enLista||r.congelado>0)&&deTemporada(r,ctx);
  // Memoria de otras semanas. menus: [[semanas de distancia, [ids]]]. Da a cada receta las semanas que hace que no sale;
  // la que nunca ha salido cuenta como si llevara esperando más que todo el historial.
  function memoria(recetas,menus){ const h=menus.reduce((a,[n])=>Math.max(a,n),0), o={}; if(!h) return o; for(const r of recetas) o[r.id]=h+5; for(const [n,ids] of menus) for(const y of ids){ const x=raiz(y); if(x in o) o[x]=Math.min(o[x],n); } return o; }
  // Recién servido cuesta mucho; cuanto más tiempo lleva sin salir, más se favorece.
  // Una favorita se recupera antes y además lleva ventaja: así sale cada 3 o 4 semanas, más que el resto. Su límite es "cerca".
  const VENTAJA = 25;
  const costeMemoria = (w,fav) => fav?(w?45*Math.exp(-(w-2)/1.5):0)-VENTAJA-2*Math.min(w||0,30):w?110*Math.exp(-(w-1)/3)-2*Math.min(w,30):0;
  // Una favorita, nunca en menos de 14 días. l: [[semanas de distancia, con signo, [[id, día 0-4 o null si no se sabe]]]]. Da a cada receta los días de esta semana que quedan demasiado cerca.
  function cercanas(l){ const o={}; for(const [n,ps] of l) if(Math.abs(n)<3) for(const [id,dia] of ps) for(let d=0;d<5;d++)
    if((dia===null?[0,1,2,3,4]:[dia]).some(x=>Math.abs(7*n+x-d)<14)) (o[raiz(id)]=o[raiz(id)]||[])[d]=true; return o; }
  // ctx.evita: [ids] de los menús de esta semana que se han descartado al rehacer o borrar. Se puede repetir alguno si no hay otra cosa que cumpla las reglas.
  const costeEvita = (r,ctx) => ctx.evita?.includes(r._r)?60:0;
  const cerca = (r,i,ctx) => !!r.favorita&&!!ctx.cercanas?.[raiz(r.id)]?.[i%5];
  // Palabras por las que se reconoce cada categoría.
  const hay=(t,l)=>l.find(w=>new RegExp('(^|[^a-z])'+w+'(s|es)?([^a-z]|$)').test(t));
  const CL={legumbres:['lenteja','garbanzo','alubia','judia blanca','judion','frijol','guisante','soja texturizada','hummus','faba','fabada','haba'],pescado:['pescado','salmon','merluza','bacalao','atun','bonito','lubina','dorada','sardina','boqueron','gamba','langostino','calamar','sepia','pulpo','mejillon','trucha','caballa','rape','almeja'],
    hidratos:['pasta','espagueti','macarron','lasana','arroz','risotto','patata','noodle','fideo','noqui','gnocchi','quinoa','cuscus','pizza','pan','tortilla de maiz','boniato','polenta'],pollo:['pollo','pavo'],carne:['ternera','cerdo','carne','lomo','costilla','albondiga','hamburguesa','salchicha','cordero','conejo','jamon','chorizo','bacon','panceta'],
    huevos:['huevo','tortilla','revuelto'],verduras:['calabacin','berenjena','pimiento','brocoli','coliflor','espinaca','acelga','repollo','col','menestra','judia verde','calabaza','zanahoria','puerro','alcachofa','esparrago','ensalada','champinon','seta','pepino','gazpacho','verdura','lechuga','tomate']};
  // Un primero o un segundo al que se le pone pollo, pavo, carne picada, filete empanado o huevo pasa a plato único. La variante no se guarda: se calcula, con id "receta~pollo".
  // Un segundo que está en el congelador sigue estándolo aunque se le añada algo.
  const CON = {pollo:['Pollo','pollo'],pavo:['Pavo','pollo'],picada:['Carne picada','carne'],filete:['Filete empanado','carne'],huevo:['Huevo','huevos'],frito:['Huevo frito','huevos']};
  // Lo empanado, el huevo frito y el arroz con huevo no aguantan en un tupper: esa variante no vale para llevar, aunque la receta sola sí.
  const NOTUP = /\bempanad[oa]s?\b|\bhuevos? fritos?\b|\barroz (y|con) huevos?\b|\bhuevos? (y|con) arroz\b/;
  // Extras que no apetecen fríos: con ellos, el plato deja de valer para los días sin calentar.
  const CALIENTE = /\bcarne picada\b|\bhuevos? fritos?\b/;
  // Lo que no está en la lista lo escribe quien edita la receta ("atún") y se guarda tal cual; su categoría sale del texto.
  const con = x => CON[x]||[x,...Object.keys(CL).filter(k=>hay(plano(x),CL[k]))];
  const limpiaCon = l => { const v=[]; for(const x of Array.isArray(l)?l:[]){ const t=String(x||'').replace(/[~<>&"]/g,'').replace(/\s+/g,' ').trim().slice(0,40), k=CON[x]?x:Object.keys(CON).find(k=>plano(CON[k][0])===plano(t))||t; if(k&&!v.some(y=>plano(y)===plano(k))) v.push(k); } return [...Object.keys(CON).filter(k=>v.includes(k)),...v.filter(x=>!CON[x])].slice(0,12); };
  const raiz = id => String(id||'').split('~')[0];
  function variante(r,x){ if(!r||!x) return undefined; const [n,...g]=con(x); return {...r,...(CON[x]?{}:{extra:n}),id:r.id+'~'+x,nombre:`${r.nombre} ${/ con /i.test(r.nombre)?'y':'con'} ${n.toLowerCase()}`,plato:'unico',unicoCon:[],tupper:r.tupper!==false&&!NOTUP.test(plano(n)),frio:esFrio(r)&&!CALIENTE.test(plano(n)),grupos:[...new Set([...r.grupos,...g])],ingredientes:r.ingredientes?.length?[...r.ingredientes,n]:[],congelable:siempre(r)&&!!r.congelable,envCon:undefined,...congCon(r,x)}; }
  // Envases de la variante: los suyos, congelados ya con el extra (envCon). Un segundo, o lo que va siempre con algo, puede usar también los de la receta sola, con el extra hecho en el día.
  const deSola = r => r.plato==='segundo'||siempre(r);
  const congCon = (r,x) => { const e=r.envCon?.[x]||[]; return deSola(r)&&(r.envases?.length||0)&&suma(e)<2?{}:{envases:e,congelado:suma(e)}; };
  const variantes = rs => rs.flatMap(r=>[r,...(r.unicoCon||[]).map(x=>variante(r,x))]);
  // Extra: la carne, el pollo, el pavo, el huevo o el pescado que acompaña a otra cosa ("pasta con carne", "judías con pollo"). Cada uno, una vez por semana.
  const EXTRA = {carne:'carne',pollo:'pollo',pavo:'pavo',huevos:'huevo',pescado:'pescado'};
  const extras = r => r.grupos.slice(1).filter(g=>g in EXTRA).map(g=>g==='pollo'&&/\bpavo\b/.test(plano(r.nombre))&&!/\bpollo\b/.test(plano(r.nombre))?'pavo':g).concat(r.extra&&!r.grupos.slice(1).some(g=>g in EXTRA)?plano(r.extra):[]).concat(/ (?:con|y) (?:atun|bonito)\b/.test(plano(r.nombre))&&!r.grupos.includes('pescado')?'pescado':[]).filter((x,i,l)=>l.indexOf(x)===i);
  function repetidos(platos){ const o={}; for(const r of platos) if(r) for(const x of r._x) (o[x]=o[x]||[]).push(r); return Object.entries(o).filter(([,l])=>l.length>1); }
  const costeExtras = (...listas) => { let c=0,v={}; for(const l of listas) for(const r of l) if(r) for(const x of r._x){ if(v[x]) c+=170; v[x]=1; } return c; };
  // De una semana a otra se intenta que no se repitan: ctx.extrasCerca, {pavo:1, pollo:.3}: 1 los de la semana anterior y menos los de la siguiente, si ya está hecha (extrasCerca). Pesa menos que las reglas; si no hay otra cosa, se repite.
  const costeOtraSemana = (m,con,ctx) => { const e=ctx.extrasCerca; if(!e) return 0; let c=0; for(const l of [m,con]) for(const r of l) if(r) for(const x of r._x) if(e[x]) c+=e[x]*(r.id.includes('~')?OTRA:OTRA2); return c; };
  // Lo que se le pone a un plato se puede cambiar por otra cosa; lo que ya es del plato (pasta con carne) pesa menos.
  const OTRA = 170, OTRA2 = 60;
  const extrasDe = (recetas,ids) => [...new Set(ids.flatMap(id=>{ const [a,x]=String(id).split('~'), r=recetas.find(y=>y.id===a), v=x?variante(r,x):r; return v?extras(v):[]; }))];
  const extrasCerca = (recetas,antes,luego=[]) => ({...Object.fromEntries(extrasDe(recetas,luego).map(x=>[x,.3])),...Object.fromEntries(extrasDe(recetas,antes).map(x=>[x,1]))});
  // Ensalada: como mucho un día por semana en las comidas, sea cual sea y también si es el primero. Las cenas no cuentan.
  const esEnsalada = r => /\bensaladas?\b/.test(plano(r.nombre));
  const ensaladas = (m,con) => [...m.slice(0,5),...con].filter(r=>r&&r._e);
  const costeEnsalada = (m,con) => { let n=0; for(let i=0;i<5;i++){ if(m[i]?._e) n++; if(con[i]?._e) n++; } return n>1?(n-1)*600:0; };
  const prepara = rs => rs.map(r=>({...r,_e:esEnsalada(r),_r:raiz(r.id),_x:extras(r),_m:mascara(r),_b:clave(r.base)}));
  // Solo en las comidas: a cada primero le corresponde un segundo, y al revés. La cena es siempre un solo plato. Las cremas pueden repetirse para dos días.
  const pareja = (r,i) => i>=5?null:r&&r.plato==='segundo'?'primero':r&&r.plato==='primero'?'segundo':null;
  function costePareja(r,i,p,con,ctx){ // p: platos principales, con: acompañamientos ya puestos
    const main=p[i], j=i<5?i+5:i-5, otros=[p[j],con[j]].filter(Boolean); let c=0;
    if(p.some(x=>x&&x._r===r._r)) c+=1300;
    const n=con.filter((x,k)=>x&&k!==i&&x.id===r.id).length; if(n) c+=n*(r.congelado>=2&&r.congelado<2*(n+1)?120:45);
    if(pegaTiempo(r,i,ctx)) c+=100;
    if(noHay(r,i,ctx)) c+=1500;
    if(sinTupper(r,i,ctx)) c+=180;
    if(noFrio(r,i,ctx)) c+=1500;
      if(pezNo(r,i,ctx)) c+=500;
    if(ctx.domingo&&i<2&&!r.aguanta) c+=congelado(r,i,ctx)?10:110;
    if(preparado(r,i,ctx)) c+=ctx.tiempo[i]==='poco'?-20:10;
    if(r._b&&r._b===main._b) c+=200; if(r.grupos[0]===main.grupos[0]) c+=90;
    if((r._m&main._m)&2) c+=40;
    for(const o of otros){ if(o._r===r._r) c+=300; else if(r._b&&r._b===o._b) c+=200; else if(r.grupos[0]===o.grupos[0]) c+=r.plato==='primero'?25:80; }
    c+=costeMemoria(ctx.recientes?.[r._r],r.favorita)*.6+costeEvita(r,ctx); if(cerca(r,i,ctx)) c+=1500;
    return c;
  }
  // El plato no encaja con el tiempo de ese día, con cocinar el domingo o con no poder calentar.
  const noEncaja = (r,i,ctx) => noFrio(r,i,ctx)||pegaTiempo(r,i,ctx)||!!ctx.domingo&&i<2&&!r.aguanta&&!congelado(r,i,ctx);
  // Al ajustar un menú ya hecho: lo que se ha pedido manda, y cada plato que cambia cuesta, para tocar los menos posibles.
  function costeAjuste(m,con,ctx){ const a=ctx.ajuste; if(!a) return 0; let c=0;
    for(let i=0;i<10;i++){ const q=i<5?con[i]:null; if((m[i]?m[i].id:null)!==a.ids[i]) c+=80; if(i<5&&(q?q.id:null)!==(a.cons[i]||null)) c+=50;
      if(a.dias.includes(i)) for(const r of [m[i],q]) if(r&&noEncaja(r,i,ctx)) c+=600; }
    return c; }
  const opciones=(R,i,p,ctx)=>{const t=pareja(p[i],i);return t?R.filter(r=>r.plato===t&&entra(r,i,ctx)&&r.id!==p[i].id):[];};
  // Platos preparados que salen del congelador esta semana (sin los «solo si hay» ni la carne y el pescado crudos). ctx.congelados: 0 o 1, como mucho esos; de 2 en adelante, los que se quieren (si los hay). ctx.tope: máximo que se admite, si es otro.
  function costeCongelados(m,con,ctx){ const q=ctx.congelados; if(q===undefined) return 0; const n=cuentaCongelados(m,con,ctx),t=ctx.tope??q; return n>t?(n-t)*400:q>1&&n<q?(q-n)*170:0; }
  function cuentaCongelados(m,con,ctx){ let n=0; for(let i=0;i<10;i++){ if(preparado(m[i],i,ctx)) n++; if(i<5&&preparado(con[i],i,ctx)) n++; } return n; }
  function total(m,con,ctx,sin){ let c=costeGastar(m,con,ctx)+costeCongelados(m,con,ctx)+costeAjuste(m,con,ctx)+coste(m,ctx)+costeReparto(m,con)+costeExtras(m,con)+costeOtraSemana(m,con,ctx)+costeEnsalada(m,con); for(let i=0;i<5;i++) if(m[i]&&pareja(m[i],i)&&!(sin&&sin[i])) c+=con[i]?costePareja(con[i],i,m,con,ctx):900; return c; }
  // Ingredientes que se quieren gastar. Compara palabra a palabra, sin tildes ni plurales, con el nombre, el ingrediente principal y la lista de ingredientes.
  const VACIAS=/^(de|del|la|las|el|los|un|una|unos|unas|con|y|o|algo|poco|medi[oa]|\d+|kg|kilos?|gr?|gramos?)$/, CORTES=/^(pechugas?|muslos?|contramuslos?|latas?|botes?|bolsas?|paquetes?|trozos?|restos?|fresc[oa]s?|congelad[oa]s?|madur[oa]s?)$/;
  const sing=w=>w.replace(/s$/,'').replace(/e$/,'').replace(/z$/,'c');
  const trocea=t=>junta(t).split(/[^a-z0-9]+/).filter(w=>w&&!VACIAS.test(w)), palabras=t=>trocea(t).map(sing);
  // Lo que se compra ya hecho no gasta el ingrediente: el tomate frito no es tomate, ni el caldo de verduras, verdura.
  const HECHO=/\btomates? (?:frito|concentrado)\b|\b(?:pipas?|caldo|salsa) de [a-z]+/g;
  const CATEG={pescado:'pescado',carn:'carne',verdura:'verduras',legumbr:'legumbres',huevo:'huevos'}, PASTAS=['macarron','espagueti','spaghetti','tallarin','espiral','fideo'].map(sing);
  // 2 si la receta va de eso, 1 si solo está entre los ingredientes, 0 si no lo lleva.
  function lleva(r,texto){ const mira=q=>{ if(!q.length) return 0; const en=t=>{const p=palabras(t);return q.every(w=>p.includes(w));};
      // Un plato que se llama «con salchichas» y lleva solo de una clase va de esa clase.
      const ls=(r.ingredientes||[]).map(junta).join('\n'), cual=/\bsalchichas?\b/.test(ls)?'':/salchicha(?:fresca|perrito)/.exec(ls)?.[0], en2=t=>en(cual?junta(t).replace(/\bsalchichas?\b/g,cual):t);
      if(en2(r.nombre)||en2(r.base)||q.length===1&&(r.grupos.includes(CATEG[q[0]])||PASTAS.includes(q[0])&&/^pasta$/.test(plano(r.base)))) return 2;
      return (r.ingredientes||[]).some(l=>en(plano(l).replace(HECHO,x=>/frito|concentrado|pipa|caldo|salsa/.test(plano(texto))?x:' ')))?1:0; };
    return mira(palabras(texto)); }
  const parteGastar = t => { const v=[]; for(const x of String(t||'').split(/[,;+\n]|\s+(?:y|e)\s+/i)){ const n=x.replace(/\s+/g,' ').trim().slice(0,40); if(trocea(n).length&&!v.some(y=>palabras(y).join()===palabras(n).join())) v.push(n); } return v.slice(0,6); };
  // Para un ingrediente, qué recetas lo gastan ({id: 1 o 2}). Si con el texto entero no hay ninguna, prueba sin palabras como "pechuga" o "lata".
  function conEso(recetas,texto){ const mira=t=>Object.fromEntries(recetas.map(r=>[r.id,lleva(r,t)]).filter(([,n])=>n)); const o=mira(texto); if(Object.keys(o).length) return o;
    const corto=trocea(texto).filter(w=>!CORTES.test(w)).join(' '); return corto&&corto!==trocea(texto).join(' ')?mira(corto):o; }
  // ctx.gastar: [{texto, ids}]; ctx.gastaEn: huecos en los que sirve (los días pasados o ya hechos, no). Tampoco cuenta un plato que no encaja en ese hueco. Lo de esta semana, la anterior o la siguiente no se repite por gastar algo.
  // Pesa menos que cualquier regla que no se puede romper y más que lo demás.
  const gasta = (g,r,i,ctx) => r&&g.ids[r.id]&&ctx.gastaEn?.[i]!==false&&ctx.recientes?.[r._r]!==1&&!pezNo(r,i,ctx)&&!sinTupper(r,i,ctx)&&!noEncaja(r,i,ctx)?g.ids[r.id]:0;
  function costeGastar(m,con,ctx){ if(!ctx.gastar?.length) return 0; let c=0; for(const g of ctx.gastar){ let n=0; for(let i=0;i<10&&n<2;i++) n=Math.max(n,gasta(g,m[i],i,ctx),i<5?gasta(g,con[i],i,ctx):0); c+=n===2?0:n?40:350; } return c; }
  // El menú con esos ingredientes. Si para gastar uno hubiera que saltarse otra regla, ese se queda fuera.
  // Devuelve también usos: [{texto, i, id}] y sobran: [textos].
  function generarGastando(recetas,ctx,textos,fijos=[],fijosCon=[],azar=Math.random){
    const G=textos.map(texto=>({texto,ids:conEso(recetas,texto)})), P=new Map(prepara(recetas).map(r=>[r.id,r]));
    const hace=l=>generar(recetas,{...ctx,gastar:l},fijos,fijosCon,azar), mal=g=>avisos(recetas,ctx,g.ids,g.cons.map((c,i)=>c||(fijosCon[i]===false?false:null))).length;
    const uso=(g,x)=>{ let b=null,n=0; for(let i=0;i<10;i++) for(const id of [g.ids[i],g.cons[i]]){ const v=id?gasta(x,P.get(id),i,ctx):0; if(v>n){n=v;b={texto:x.texto,i,id};} } return b; };
    const hay=G.filter(x=>Object.keys(x.ids).length); let g=hace(hay);
    if(hay.length&&mal(g)){ const base=hace([]), tope=mal(base); if(mal(g)>tope){ g=base; const si=[]; for(const x of hay) for(let k=0;k<2;k++){ const h=hace([...si,x]); if(mal(h)<=tope&&[...si,x].every(y=>uso(h,y))){ g=h; si.push(x); break; } } } }
    const usos=G.map(x=>uso(g,x)); return {...g,usos:usos.filter(Boolean),sobran:G.filter((x,k)=>!usos[k]).map(x=>x.texto)};
  }
  // De lo escrito, lo que no lleva ninguna receta que pueda salir esta semana.
  const sinReceta = (recetas,ctx,textos) => { const l=recetas.filter(r=>entra(r,0,ctx)||entra(r,5,ctx)); return textos.filter(t=>!Object.keys(conEso(l,t)).length); };
  const vale=(r,p,i)=>!!r&&!!p&&r.id!==p.id&&pareja(p,i)===r.plato;
  // Elige a la vez platos y acompañantes. fijos y fijosCon: id que se respeta; false en fijosCon deja ese día sin acompañar.
  // No repetir los extras de otra semana nunca es motivo para saltarse una regla: si sale algún aviso, prueba dándole menos peso y luego ninguno, y se queda con el menú que tenga menos.
  function generar(recetas,ctx,fijos=[],fijosCon=[],azar=Math.random){
    let g=genera(recetas,ctx,fijos,fijosCon,azar); if(!ctx.extrasCerca) return g;
    const mal=x=>avisos(recetas,ctx,x.ids,x.cons.map((c,i)=>c||(fijosCon[i]===false?false:null))).length, pesa=f=>Object.fromEntries(Object.entries(ctx.extrasCerca).map(([x,p])=>[x,p*f])); let n=mal(g);
    for(const f of [.4,0]) if(n){ const h=genera(recetas,{...ctx,extrasCerca:pesa(f)},fijos,fijosCon,azar), k=mal(h); if(k<n){ g=h; n=k; } } return g;
  }
  function genera(recetas,ctx,fijos,fijosCon,azar){
    const R=prepara(recetas), id=new Map(R.map(r=>[r.id,r])), nada=Array(5).fill(null);
    const pc=R.filter(r=>entra(r,0,ctx)), pn=R.filter(r=>entra(r,5,ctx)), pool=i=>i<5?pc:pn;
    const t={primero:pc.filter(r=>r.plato==='primero'),segundo:pc.filter(r=>r.plato==='segundo')};
    const de=a=>a.length?a[azar()*a.length|0]:null, libres=[...Array(10).keys()].filter(i=>comen(ctx,i)&&!(fijos[i]&&id.has(fijos[i])));
    const sin=[0,1,2,3,4].map(i=>fijosCon[i]===false), quieto=i=>sin[i]||id.has(fijosCon[i]);
    const elige=(p,i)=>{const q=p&&pareja(p,i);return q?de(t[q]):null;};
    let mejor=null,mc=Infinity;
    for(let v=0;v<5;v++){
      let m=Array.from({length:10},(_,i)=>libres.includes(i)?de(pool(i)):comen(ctx,i)?id.get(fijos[i]):null), con=nada.map((_,i)=>sin[i]?null:id.get(fijosCon[i])||elige(m[i],i)), c=total(m,con,ctx,sin);
      if(c<mc){mc=c;mejor=[m.slice(),con.slice()];}
      for(let k=0,N=7000;k<N;k++){ const T=60*(1-k/N)+.5,n=m.slice(),q=con.slice();
        if(!libres.length||azar()<.25){ const i=azar()*5|0; if(quieto(i)||!m[i]) continue; q[i]=elige(m[i],i); if(!q[i]&&!con[i]) continue; }
        else { const i=de(libres);
          if(azar()<.35){ const j=de(libres.filter(x=>(x<5)===(i<5))); if(i<5&&(quieto(i)||quieto(j))) continue; [n[i],n[j]]=[n[j],n[i]]; if(i<5)[q[i],q[j]]=[q[j],q[i]]; }
          else { n[i]=azar()<.03?null:de(pool(i)); if(i<5&&!quieto(i)&&!vale(q[i],n[i],i)) q[i]=elige(n[i],i); } }
        const d=total(n,q,ctx,sin); if(d<=c||azar()<Math.exp((c-d)/T)){m=n;con=q;c=d; if(c<mc){mc=c;mejor=[m.slice(),con.slice()];}}
      }
    }
    const [m,con]=mejor; return {ids:m.map(r=>r?r.id:null),cons:Array.from({length:10},(_,i)=>con[i]?con[i].id:null)};
  }
  function lee(recetas,ids,cons){ const R=prepara(recetas), id=new Map(R.map(r=>[r.id,r])); return {R,m:ids.map(x=>id.get(x)||null),con:[0,1,2,3,4].map(i=>id.get(cons[i])||null),sin:[0,1,2,3,4].map(i=>cons[i]===false)}; }
  // El mejor acompañante para el hueco i con el resto de la semana como está.
  function mejorCon(R,m,con,ctx,sin,i){ let b=null,bc=Infinity; for(const r of opciones(R,i,m,ctx)){ const q=con.slice(); q[i]=r; const c=total(m,q,ctx,sin); if(c<bc){bc=c;b=r;} } return b; }
  function acompana(recetas,ctx,ids,cons,i){ const x=lee(recetas,ids,cons); x.sin[i]=false; const r=mejorCon(x.R,x.m,x.con,ctx,x.sin,i); return r?r.id:null; }
  function alternativas(recetas,ctx,ids,cons,i){
    const {R,m,con,sin}=lee(recetas,ids,cons);
    return R.filter(r=>entra(r,i,ctx)&&!ids.some((x,j)=>x&&(j===i?x===r.id:raiz(x)===r._r))).map(r=>{ const n=m.slice(),q=con.slice(); n[i]=r; if(i<5&&!vale(q[i],r,i)) q[i]=pareja(r,i)?mejorCon(R,n,q,ctx,sin,i):null; return {id:r.id,c:total(n,q,ctx,sin)}; }).sort((a,b)=>a.c-b.c).map(x=>x.id);
  }
  function alternativasPareja(recetas,ctx,ids,cons,i){
    const {R,m,con,sin}=lee(recetas,ids,cons); sin[i]=false;
    return opciones(R,i,m,ctx).filter(r=>r.id!==cons[i]).map(r=>{ const q=con.slice(); q[i]=r; return {id:r.id,c:total(m,q,ctx,sin)}; }).sort((a,b)=>a.c-b.c).map(x=>x.id);
  }
  // Cambia los platos de esos días que ya no encajan. antes: el contexto anterior al cambio; quietos: huecos que no se tocan.
  // Primero prueba a cambiar solo esos platos; si así se rompe otra regla de la semana, mueve también algún otro.
  function ajusta(recetas,ctx,antes,ids,cons,dias,quietos=[],azar=Math.random){
    // Lo que ya había de más del congelador se respeta: aquí solo se arreglan esos días.
    if(ctx.congelados!==undefined){ const y=lee(recetas,ids,cons); ctx={...ctx,tope:Math.max(ctx.congelados,cuentaCongelados(y.m,y.con,antes))}; }
    const porId=new Map(recetas.map(r=>[r.id,r])), mal=(id,i)=>porId.has(id)&&noEncaja(porId.get(id),i,ctx);
    dias=dias.filter(i=>!quietos[i]&&(mal(ids[i],i)||mal(cons[i],i))); if(!dias.length) return null;
    const lunesAJueves=(a,b)=>{ const {m,con}=lee(recetas,a,b); return m[4]?faltan([0,1,2,3].flatMap(i=>[m[i],con[i]]).filter(Boolean).map(r=>r._m)):0; };
    const x={...ctx,ajuste:{ids,cons,dias}}, a=ids.slice(), b=cons.slice(), previos=new Set(avisos(recetas,antes,ids,cons));
    for(const i of dias){
      if(mal(a[i],i)){ const n=alternativas(recetas,x,a,b,i)[0]; if(n){ a[i]=n; const p=pareja(porId.get(n),i); if(!p) b[i]=null; else if(b[i]!==false&&!vale(porId.get(b[i]),porId.get(n),i)) b[i]=acompana(recetas,x,a,b,i); } }
      if(mal(b[i],i)) b[i]=alternativasPareja(recetas,x,a,b,i)[0]||b[i]; }
    if(!dias.some(i=>mal(a[i],i)||mal(b[i],i))&&avisos(recetas,ctx,a,b).every(t=>previos.has(t))&&lunesAJueves(a,b)<=lunesAJueves(ids,cons)) return {ids:a,cons:b};
    return cambiaPocos(recetas,x,ids,cons,dias,quietos,azar);
  }
  // Rehace lo que haga falta tocando los menos platos posibles.
  function cambiaPocos(recetas,ctx,ids,cons,dias,quietos,azar=Math.random){ const x={...ctx,extrasCerca:null,ajuste:{ids,cons,dias}}; // los extras de otra semana no son motivo para tocar más platos
    const g=generar(recetas,x,ids.map((id,i)=>quietos[i]?id:null),cons.map((c,i)=>quietos[i]?c===null?undefined:c:c===false&&!dias.includes(i)?false:undefined),azar);
    return {ids:g.ids,cons:g.cons.map((c,i)=>c||(cons[i]===false?false:null))};
  }
  // Qué días cuenta cada tipo de comida, sumando los dos platos.
  function reparto(recetas,ids,cons){ const {m,con}=lee(recetas,ids,cons), o=[]; for(const g of ['legumbres','hidratos','verduras','pescado']){ let d=[0,1,2,3,4].filter(i=>[m[i],con[i]].some(r=>r&&r.grupos[0]===g)); if(!d.length) d=[0,1,2,3,4].filter(i=>masCon(m,con,i)&BIT[g]); if(d.length) o.push([g,d]); } return o; }
  function avisos(recetas,ctx,ids,cons=[]){
    const id=new Map(prepara(recetas).map(r=>[r.id,r])), m=ids.map(x=>id.get(x)||null), out=[];
    const vac=m.map((r,i)=>r||!comen(ctx,i)?null:`${DIAS[i%5].toLowerCase()} (${i<5?'comida':'cena'})`).filter(Boolean);
    if(vac.length) out.push(`Sin plato: ${vac.join(', ')}. Faltan recetas que encajen ahí.`);
    const con=[0,1,2,3,4].map(i=>id.get(cons[i])||null), dias=[0,1,2,3,4].map(i=>masCon(m,con,i)), platos=[...m.slice(0,5),...con].filter(Boolean).map(r=>r._m); enCasa=[0,1,2,3,4].filter(i=>comen(ctx,i)).length; let falta=0;
    // Con menos de 4 comidas en casa no se exige el reparto entero, aunque se intenta.
    if(enCasa>=4) for(const g of ['legumbres','hidratos','verduras','pescado']) if(!dias.some(x=>x&BIT[g])){ falta++; out.push(`Falta un día de ${GRUPOS[g].toLowerCase()} en las comidas.`); }
    if(enCasa>=4&&!falta&&faltan(platos)) out.push('Las comidas no completan el reparto: un mismo plato no puede contar por dos tipos.');
    if(dias.filter(x=>x&8).length>1) out.push('Hay más de una comida con pescado.');
    dias.forEach((x,i)=>{ if(m[i]&&!(x&15)) out.push(`${DIAS[i]}: la comida no lleva legumbres, hidratos, verduras ni pescado.`); });
    m.forEach((r,i)=>{ if(!r) return; const d=DIAS[i%5], q=i<5?'comida':'cena';
      if(pegaTiempo(r,i,ctx)) out.push(`${d}, ${q}: ${r.nombre} tarda mucho y ese día tienes poco tiempo.`);
      if(ctx.domingo&&i<2&&!r.aguanta&&!congelado(r,i,ctx)) out.push(`${d}: ${r.nombre} no aguanta 2 días en la nevera, no sirve para cocinarlo el domingo.`);
      if(i>=5&&m[i-5]&&(m[i-5].grupos[0]===r.grupos[0]||(r._b&&r._b===m[i-5]._b))) out.push(`${d}: la comida y la cena se parecen.`);
      if(m.findIndex(x=>x&&x._r===r._r)<i) out.push(`${r.nombre} sale dos veces.`);
      const t=pareja(r,i), a=id.get(cons[i]);
      for(const x of [r,a]) if(x&&sinTupper(x,i,ctx)) out.push(`${d}: ${x.nombre} no vale para tupper.`);
      for(const x of [r,a]) if(x&&noFrio(x,i,ctx)) out.push(`${d}: ${x.nombre} no se toma en frío y ese día no podéis calentar.`);
      for(const x of [r,a]) if(x&&pezNo(x,i,ctx)) out.push(`${d}, ${q}: ${x.nombre} lleva pescado y ese día no queréis.`);
      for(const x of [r,a]) if(x&&cerca(x,i,ctx)) out.push(`${d}, ${q}: ${x.nombre} es de vuestros favoritos, pero lo tenéis también a menos de dos semanas.`);
      for(const x of [r,a]) if(x&&!deTemporada(x,ctx)) out.push(`${d}, ${q}: ${x.nombre} es de ${x.temporada}.`);
      if(t&&!a&&cons[i]!==false) out.push(`${d}, ${q}: ${r.nombre} necesita un ${t} y no hay ninguno que encaje.`);
      if(a){ if(pegaTiempo(a,i,ctx)) out.push(`${d}, ${q}: ${a.nombre} tarda mucho y ese día tienes poco tiempo.`);
        if(ctx.domingo&&i<2&&!a.aguanta&&!congelado(a,i,ctx)) out.push(`${d}: ${a.nombre} no aguanta 2 días en la nevera, no sirve para cocinarlo el domingo.`);
        const k=i<5?i+5:i-5; if(m[k]&&(a._r===m[k]._r||(a._b&&a._b===m[k]._b))&&i>=5) out.push(`${d}: la comida y la cena se parecen.`); }
    });
    const ens=ensaladas(m,con); if(ens.length>1) out.push(`Hay ${ens.length} ensaladas en las comidas: ${ens.map(r=>r.nombre).join(', ')}.`);
    for(const [x,l] of repetidos([...m,...con])) out.push(`Hay ${l.length} platos con ${EXTRA[x]||x} de extra: ${l.map(r=>r.nombre).join(', ')}.`);
    return out;
  }
  // Congelador: envases es la lista de raciones de cada envase, p. ej. [2,2,1].
  const suma=e=>e.reduce((a,b)=>a+b,0), reparte=n=>[...Array(Math.floor(n/2)).fill(2),...(n%2?[1]:[])];
  function saca(env,n=2){ const e=[...env].sort((a,b)=>b-a); if(suma(e)<n) return null; if(e.includes(n)) return [n];
    const chicos=[]; let t=0; for(const x of e) if(x<n&&t+x<=n){chicos.push(x);t+=x;} if(t===n) return chicos;
    const grande=e.filter(x=>x>n).pop(); if(grande) return [grande]; const o=[];t=0; for(const x of e){o.push(x);t+=x;if(t>=n)break;} return o; }
  const quita=(env,q)=>{const e=[...env];for(const x of q){const i=e.indexOf(x);if(i>=0)e.splice(i,1);}return e;};
  function envTexto(env){ const c={}; env.forEach(x=>c[x]=(c[x]||0)+1); const t=Object.keys(c).sort((a,b)=>b-a).map((k,i)=>`${c[k]} ${i?'':c[k]===1?'envase ':'envases '}de ${k}`); return t.length>1?t.slice(0,-1).join(', ')+' y '+t[t.length-1]:t[0]||''; }
  // Envases de cada extra, {pollo:[2,1]}, sin los vacíos.
  const limpiaEnvCon=o=>Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).map(([x,e])=>[limpiaCon([x])[0],(Array.isArray(e)?e:[]).map(n=>Math.round(+n)).filter(n=>n>0&&n<=20).slice(0,60).sort((a,b)=>b-a)]).filter(([x,e])=>x&&e.length));
  function normal(r){ const a=v=>(Array.isArray(v)?v:String(v||'').split('\n')).map(x=>String(x).trim()).filter(Boolean).slice(0,80);
    let g=a(r.grupos).map(plano).filter(x=>x in GRUPOS); g=[...new Set(g)]; if(!g.length) g=['otros'];
    const min=+r.minutos||0, w=String(r.url||'').trim(), u=/^[\w-]+(\.[\w-]+)+(\/|$)/.test(w)?'https://'+w:w, env=(Array.isArray(r.envases)?r.envases.map(x=>Math.round(+x)).filter(x=>x>0&&x<=20):reparte(Math.max(0,Math.round(+r.congelado)||0))).slice(0,60).sort((a,b)=>b-a); const o={nombre:String(r.nombre||'').trim().slice(0,120),grupos:g,comida:!!r.comida,cena:!!r.cena,finde:!!r.finde,favorita:!!r.favorita,soloCong:!!r.soloCong,unicoCon:limpiaCon(r.unicoCon),temporada:['verano','invierno'].includes(r.temporada)?r.temporada:'',plato:['unico','primero','segundo'].includes(r.plato)?r.plato:'unico',base:String(r.base||'').trim().slice(0,60),tarda:r.tarda==='poco'||r.tarda==='mucho'?r.tarda:min>0&&min<=25?'poco':'mucho',aguanta:!!r.aguanta,tupper:r.tupper!==false,frio:esFrio(r),congelable:!!r.congelable,raciones:Math.max(0,Math.min(20,Math.round(+r.raciones)||0)),envases:env,congelado:suma(env),ingredientes:a(r.ingredientes),pasos:a(r.pasos),notas:String(r.notas||'').trim().slice(0,1000),url:/^https?:\/\//.test(u)?u:''};
    const ec=limpiaEnvCon(r.envCon); if(Object.keys(ec).length) o.envCon=ec; return o; }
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
    // Si al adaptar queda menos de 1 kg (o 1 litro), se dice en gramos (o mililitros), de 5 en 5.
    const menos=new RegExp(`^(\\s*(?:unos |unas )?)(${N})(?:(\\s*-\\s*)(${N}))?\\s*(kgs?|kilos?|kilogramos?|l|litros?)(?:\\s+y\\s+([½¼¾]))?(?!\\p{L})\\.?`,'iu');
    const trozo=t=>{ const m=menos.exec(t); if(m){ const v=[m[2],m[4]].filter(Boolean).map(x=>(valor(x)+(m[6]?FR[m[6]]:0))*f); if(Math.max(...v)<.9975) return m[1]+v.map(x=>Math.max(5,Math.round(x*200)*5)).join(m[3]||'')+(/^k/i.test(m[5])?' g':' ml')+t.slice(m[0].length); }
      if(yaKg.test(t)) return t.replace(/^(\s*)(\d+)\s*(\S+)\s+y\s+([½¼¾])/,(_,e,a,u,b)=>e+num((+a+FR[b])*f)+' '+u);
      return t.replace(new RegExp(`^(\\s*(?:unos |unas )?)(${N})(?:(\\s*-\\s*)(${N}))?`,'i'),(_,e,a,g,b)=>e+por(a)+(b?g+por(b):'')); };
    return linea.split(/(\([^)]*\))/).map(t=>{
      if(t[0]==='(') return t.includes('+')?'('+t.slice(1,-1).split('+').map(trozo).join('+')+')':t;
      return t.split(/(\s+o\s+|\s+\+\s+)/i).map(trozo).join('');
    }).join(''); }
  return {CON,con,esFrio,limpiaCon,CL,hay,raiz,siempre,deSola,variante,variantes,lleva,parteGastar,generarGastando,sinReceta,temporada,memoria,cercanas,extrasDe,extrasCerca,escala,GRUPOS,DIAS,plano,junta,pareja,generar,ajusta,cambiaPocos,cuentaCongelados:(recetas,ids,cons,ctx)=>{const y=lee(recetas,ids,cons);return cuentaCongelados(y.m,y.con,ctx);},acompana,alternativas,alternativasPareja,reparto,avisos,NUM:N,valor,num,normal,reparte,saca,quita,envTexto,congelado,delDomingo,prepara};
})();
if(typeof module!=='undefined') module.exports=Motor;
