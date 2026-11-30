import { games, play } from './games.mjs?v=2';
import { stats, migrate, day, month } from './metrics.mjs';
const root=document.querySelector('main');
const key='trademind-v1';
function read(name){try{return JSON.parse(localStorage.getItem(name)||'null')}catch{return null}}
const data=read(key)??{trades:migrate(read('freedom-gym-v1')?.trades??[]),sessions:[],moods:[],logs:[]};
const save=()=>localStorage.setItem(key,JSON.stringify(data));
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const cash=value=>value==null?'N/D':new Intl.NumberFormat('es-VE',{style:'currency',currency:'USD',currencyDisplay:'code'}).format(value);
const button=(action,label,primary=false,extra='')=>`<button type="button" class="${primary?'primary':'quiet'}" data-action="${action}" ${extra}>${label}</button>`;
const link=(route,label,primary=false)=>`<a class="${primary?'primary':'quiet'}" href="#${route}">${label}</a>`;
const head=(title,note,section)=>`<header class="head"><span class="eyebrow">${section}</span><h1>${title}</h1><p>${note}</p></header>`;
const field=(name,label,type='text',value='',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const choices=(name,label,options,value='')=>`<label>${label}<select name="${name}">${options.map(([id,text])=>`<option value="${esc(id)}" ${String(value)===String(id)?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
const status='<p class="status" role="status"></p>';
const emotions=['Calma','Ansiedad','Frustración','Tensión','Confianza','Miedo','Otra'];
const sectionNames={dashboard:'Panel',journal:'Diario',analytics:'Análisis',sessions:'Sesiones',wellbeing:'Bienestar',emotions:'Emociones',profile:'Perfil'};
const moodActivities={
  Calma:['garden','Dibuja un patrón a tu ritmo para mantener la pausa.'],
  Ansiedad:['breath','Sigue un ritmo suave durante un minuto si te resulta cómodo.'],
  Frustración:['blocks','Concéntrate en encajar piezas durante una pausa sin reloj.'],
  Tensión:['garden','Aparta la vista de los gráficos y dibuja surcos a tu ritmo.'],
  Estrés:['breath','Tómate una pausa breve y acompaña el ritmo visual si te resulta cómodo.'],
  Confianza:['fusion','Haz una pausa con un reto de lógica sin límite de tiempo.'],
  Miedo:['breath','Haz una pausa y observa el ritmo visual antes de volver a la pantalla de trading.'],
  Dispersión:['memory','Busca una pareja a la vez para volver a una tarea concreta.'],
  Otra:['garden','Prueba unos minutos de dibujo libre.'],
};
const launchScreen=document.querySelector('.launch-screen');
let visibleRoute='';
let period=month(), asset='', strategy='', selectedTrade=null, editingTrade=false, editSession=null, editingSession=false, dispose=null, feedback='';
function filtered(){return data.trades.filter(t=>(!period||(t.closed||t.opened).startsWith(period))&&(!asset||t.asset===asset)&&(!strategy||t.strategy===strategy));}
function filters(){
  const values=key=>[...new Set(data.trades.map(t=>t[key]).filter(Boolean))].sort().map(v=>[v,v]);
  return `<form class="card fields" id="filters">${field('period','Mes','month',period)}${choices('asset','Activo',[['','Todos'],...values('asset')],asset)}${choices('strategy','Estrategia',[['','Todas'],...values('strategy')],strategy)}</form>`;
}
function metrics(s){
  return `<div class="metrics">${[['PnL neto',cash(s.pnl),s.pnl<0?'negative':'positive'],['Win rate',s.winRate==null?'N/D':s.winRate.toFixed(1)+'%',''],['Operaciones',String(s.total),''],['Profit factor',s.factor?.toFixed(2)??'N/D','']].map(([title,value,style])=>`<div class="card metric"><small>${title}</small><strong class="num ${style}">${value}</strong></div>`).join('')}</div>`;
}
function chart(s){
  if(!s.curve.length)return '<div class="empty">La curva aparece cuando registras PnL de una operación cerrada.</div>';
  const values=[0,...s.curve], min=Math.min(...values),range=Math.max(...values)-min||1;
  const points=values.map((v,i)=>[10+i/(values.length-1)*580,150-(v-min)/range*130]);
  return `<svg class="chart" viewBox="0 0 600 165" preserveAspectRatio="none" role="img" aria-label="Curva acumulada de ${s.curve.length} operaciones cerradas"><path d="M ${points.map(point=>point.join(' ')).join(' L ')} L 590 165 L 10 165 Z" fill="#7df49920"/><polyline points="${points.map(point=>point.join(',')).join(' ')}" fill="none" stroke="#7df499" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`;
}
const nextSession=()=>data.sessions.filter(s=>new Date(s.end)>new Date()).sort((a,b)=>a.start.localeCompare(b.start))[0];
function pauseSuggestion(){
  const recent=data.trades.filter(t=>Number.isFinite(t.pnl)).slice().sort((a,b)=>(b.closed||b.opened).localeCompare(a.closed||a.opened)).slice(0,3);
  const fingerprint=recent.map(t=>t.id+':'+t.pnl).join('|');
  if(data.pauseEnabled===false||recent.length<3||recent.some(t=>t.pnl>=0)||data.dismissedPause===fingerprint)return null;
  return fingerprint;
}
function dashboard(){
  const s=stats(filtered()), next=nextSession();
  return `<header class="dashboard-hero"><div><span class="eyebrow">Freedom System / TradeMind</span><h1>Panel de trading</h1><p>Revisa tu operativa, prepara tu próxima sesión o haz una pausa.</p><div class="actions">${link('journal/new','Registrar operación',true)}${link('wellbeing','Ir a Bienestar')}</div></div><div class="dashboard-art" aria-hidden="true"><i></i><i></i><img src="halcon.png" alt=""></div></header>`+
  `<div class="stack"><div class="title"><span class="eyebrow">${period||'Todos los meses'} · ${s.closed} operaciones con PnL</span></div>${metrics(s)}
  <div class="cols"><section class="card stack"><h2>Rendimiento acumulado</h2>${chart(s)}<div>${link('analytics','Ver análisis →')}</div></section>
  <section class="card stack"><h2>Próxima sesión</h2>${next?`<div><strong>${esc(next.title)}</strong><p>${formatDate(next.start)} · ${esc(next.response||'Por confirmar')}</p></div>`:'<p>Tu agenda está vacía.</p>'}<div>${link('sessions','Abrir agenda →')}</div></section></div>
  ${pauseSuggestion()?`<section class="card title"><div><h2>Sugerencia de pausa</h2><p>Tus últimas tres operaciones registradas con PnL terminaron en pérdida.</p></div><div class="actions">${link('wellbeing','Ver actividades')}${button('dismiss-pause','Descartar')}</div></section>`:''}
  <section class="card title"><div class="stack"><h2>¿Cómo te sientes hoy?</h2><p>Elige cómo te sientes para encontrar una pausa que encaje con tu momento.</p></div><div class="actions">${link('emotions','Abrir Emociones',true)}</div></section></div>`;
}
function journalForm(){
  const t=data.trades.find(item=>item.id===selectedTrade)??{};
  const numeric=(name,label,required=false)=>field(name,label,'number',t[name],`step="any" min="0.00000001" ${required?'required':''}`);
  return `<form class="card stack" id="trade"><h2>${t.id?'Editar operación':'Nueva operación'}</h2><div class="fields">
    ${field('asset','Activo','text',t.asset,'required maxlength="25" placeholder="XAUUSD"')}${choices('side','Dirección',[['BUY','BUY · Compra'],['SELL','SELL · Venta']],t.side||'BUY')}
    ${field('opened','Fecha y hora de entrada','datetime-local',t.opened||day()+'T09:00','required')}${numeric('entry','Precio de entrada',true)}${numeric('exit','Precio de salida')}${field('closed','Fecha y hora de salida','datetime-local',t.closed)}
    ${numeric('stop','Stop loss')}${numeric('target','Take profit')}${numeric('quantity','Cantidad o lotaje')}${numeric('risk','Riesgo (USD)')}${field('pnl','PnL neto (USD)','number',t.pnl,'step="0.01"')}${field('strategy','Estrategia','text',t.strategy,'maxlength="60"')}
    ${choices('plan','Plan cumplido',[['','Sin indicar'],['yes','Sí'],['no','No']],t.plan)}${choices('emotion','Emoción',[['','Sin indicar'],...emotions.map(e=>[e,e])],t.emotion)}${field('intensity','Intensidad (1–5)','number',t.intensity,'min="1" max="5" step="1"')}
    <label class="wide">Notas<textarea name="notes" maxlength="1000">${esc(t.notes)}</textarea></label></div>
    <div class="actions"><button class="primary">Guardar operación</button>${link('journal','Cancelar')}</div>${status}</form>`;
}
function journal(){
  const trades=filtered().slice().sort((a,b)=>b.opened.localeCompare(a.opened));
  return head('Diario de operaciones','Registro manual de entradas, cierres y aprendizajes.','TradeMind / Diario')+
  `<div class="stack">${editingTrade?journalForm():`<div class="title"><h2>Operaciones</h2>${link('journal/new','Nueva operación',true)}</div>`}${feedback?`<p class="notice" role="status">${feedback}</p>`:''}${filters()}<section class="card">${trades.length?trades.map(t=>`<div class="entry title"><div><strong>${esc(t.asset)} · ${esc(t.side||'Registro anterior')}</strong><p>${esc((t.closed||t.opened).replace('T',' · '))}${t.strategy?' · '+esc(t.strategy):''}</p>${t.notes?`<p>${esc(t.notes)}</p>`:''}</div><div class="actions"><b class="num ${t.pnl<0?'negative':'positive'}">${t.pnl==null?'Abierta':cash(t.pnl)}</b>${t.legacy?'':link('journal/edit/'+t.id,'Editar')}${button('trade-delete:'+t.id,'Eliminar')}</div></div>`).join(''):'<div class="empty">No hay operaciones para estos filtros.</div>'}</section></div>`;
}
function analytics(){
  const s=stats(filtered());
  const groups=[['Por activo',s.assets],['Por estrategia',s.strategies],['Por emoción',s.emotions],['Calendario de rentabilidad',s.days]];
  return head('Análisis','Resultados descriptivos del periodo seleccionado.','TradeMind / Análisis')+
  `<div class="stack">${filters()}<p>${period||'Todos los meses'} · ${s.closed} de ${s.total} operaciones con PnL registrado</p>${metrics(s)}
    <section class="card stack"><h2>Curva de rendimiento</h2>${chart(s)}<p>Drawdown máximo: ${cash(s.drawdown)} · Racha de ganancias: ${s.winStreak??'N/D'} · Racha de pérdidas: ${s.lossStreak??'N/D'} · R/R medio: ${s.rr?.toFixed(2)??'N/D'}</p></section>
    <div class="cols">${groups.map(([title,entries])=>`<section class="card stack"><h2>${title}</h2>${Object.entries(entries).sort(([a],[b])=>a.localeCompare(b)).map(([name,value])=>`<div class="title"><span>${esc(name)} · ${value.count}</span><b class="num ${value.pnl<0?'negative':'positive'}">${cash(value.pnl)}</b></div>`).join('')||'<p>Sin datos en el periodo.</p>'}</section>`).join('')}</div></div>`;
}
const formatDate=value=>new Date(value).toLocaleString('es-VE',{dateStyle:'medium',timeStyle:'short'});
function sessionForm(){
  const s=data.sessions.find(item=>item.id===editSession)??{};
  return `<form id="session" class="card stack"><h2>${s.id?'Editar sesión':'Nueva sesión'}</h2><div class="fields">
  ${field('title','Título','text',s.title,'required maxlength="100"')}${field('start','Inicio (hora del dispositivo)','datetime-local',s.start,'required')}${field('end','Fin (hora del dispositivo)','datetime-local',s.end,'required')}
  ${choices('type','Tipo',[['Trading en vivo','Trading en vivo'],['Mentoría','Mentoría'],['Clase','Clase'],['Reunión','Reunión']],s.type)}${field('capacity','Cupo','number',s.capacity,'min="1" step="1"')}
  <label class="wide">Descripción<textarea name="description" maxlength="500">${esc(s.description)}</textarea></label></div><div class="actions"><button class="primary">Guardar sesión</button>${link('sessions','Cancelar')}</div>${status}</form>`;
}
function sessions(){
  return head('Sesiones','Agenda de trading en vivo, mentorías y clases.','TradeMind / Comunidad')+
  `<div class="stack"><p class="notice">Agenda de prueba. Tus respuestas se guardan en este navegador.</p>${editingSession?sessionForm():`<div class="title"><h2>Agenda</h2>${link('sessions/new','Nueva sesión',true)}</div>`}
  ${data.sessions.slice().sort((a,b)=>a.start.localeCompare(b.start)).map(s=>{
    const date=new Date(s.start), past=new Date(s.end)<=new Date();
    return `<article class="card stack"><div class="title"><div class="session-head"><div class="date"><small>${date.toLocaleDateString('es',{month:'short'}).toUpperCase()}</small><b>${date.getDate()}</b></div><div><h2>${esc(s.title)}</h2><p>${formatDate(s.start)} – ${dateString(s.end)} · ${esc(s.type)}</p></div></div>${link('sessions/edit/'+s.id,'Editar')}</div>
    ${s.description?`<p>${esc(s.description)}</p>`:''}<p>${s.capacity?`Cupo: ${Number(s.capacity)} · `:''}${past?'Sesión finalizada':s.response?'Tu respuesta: '+esc(s.response):'Confirma tu disponibilidad'}</p>
    <div class="actions">${['Asistiré','Tal vez','No asistiré'].map((answer,i)=>button('rsvp:'+s.id+':'+i,answer,false,`aria-pressed="${s.response===answer}" ${past?'disabled':''}`)).join('')}</div></article>`;
  }).join('')||'<div class="card empty">Aún no hay sesiones en la agenda.</div>'}</div>`;
}
const dateString=value=>new Date(value).toLocaleTimeString('es-VE',{hour:'2-digit',minute:'2-digit'});
const coverMeta={
  breath:['Pausa guiada','1, 3 o 5 min','<i></i><i></i><i></i><b></b>'],
  fusion:['Lógica','A tu ritmo','<b>2</b><b>4</b><b>8</b><b>16</b><b>32</b><b>64</b>'],
  memory:['Memoria','8 parejas','<b>✦</b><b>◆</b><b>✦</b>'],
  blocks:['Rompecabezas','Sin reloj','<b></b><b></b><b></b>'],
  garden:['Dibujo libre','Sin reloj','<i></i><i></i><b></b><b></b>'],
};
function cover(id){
  return `<div class="game-cover cover-${id}" aria-hidden="true"><div class="cover-object">${coverMeta[id][2]}</div></div>`;
}
function wellbeing(id){
  if(Object.hasOwn(games,id))return `<div class="stack"><div>${link('wellbeing','← Todas las actividades')}</div><header class="game-heading">
    <div><span class="eyebrow">${coverMeta[id][0]} · ${coverMeta[id][1]}</span><h1>${games[id][0]}</h1><p>${games[id][1]}</p></div>${cover(id)}</header><section class="card game-card stack game-${id}" id="game"></section></div>`;
  return head('Bienestar','Elige una actividad para hacer una pausa y desconectar de los gráficos.','TradeMind / Bienestar')+
    `<div class="game-gallery">${Object.entries(games).map(([key,[name,desc]])=>`<a class="game-tile tile-${key}" href="#wellbeing/${key}">${cover(key)}
       <div class="tile-body"><span class="eyebrow">${coverMeta[key][0]} · ${coverMeta[key][1]}</span><strong>${name}</strong><small>${desc}</small><span class="launch">Abrir actividad <span aria-hidden="true">→</span></span></div></a>`).join('')}</div>`;
}
let moodDraft={emotion:'',when:'Antes de operar',intensity:3},moodSaved=false;
function recommendation(emotion){
  if(!Object.hasOwn(moodActivities,emotion))return '<p>Selecciona una emoción para ver una sugerencia.</p>';
  const [id,reason]=moodActivities[emotion];
  return `${cover(id)}<div class="mood-recommendation"><span class="eyebrow">Actividad sugerida</span><h2>${games[id][0]}</h2><p>${reason}</p><div class="actions">${link('wellbeing/'+id,'Empezar actividad',true)}${link('wellbeing','Ver otras actividades')}</div></div>`;
}
function emotionPage(){
  return head('Emociones','Elige cómo te sientes antes o después de operar y encuentra una actividad breve.','TradeMind / Emociones')+
  `<div class="stack"><div class="cols mood-layout"><form class="card stack" id="mood"><h2>¿Qué estás sintiendo?</h2><div class="mood-options">${Object.keys(moodActivities).map((e,i)=>`<label for="mood-${i}"><input id="mood-${i}" name="emotion" type="radio" value="${e}" required ${e===moodDraft.emotion?'checked':''}><span>${e}</span></label>`).join('')}</div><div class="mood-details">
  ${choices('when','Momento',[['Antes de operar','Antes de operar'],['Después de operar','Después de operar']],moodDraft.when)}${field('intensity','Intensidad (1–5)','number',moodDraft.intensity,'min="1" max="5" step="1" required')}</div><div><button class="quiet">Guardar en mi historial</button></div><p role="status">${moodSaved?'Estado guardado en este navegador.':''}</p></form>
  <section class="card mood-suggestion" id="mood-suggestion" aria-label="Actividad sugerida" aria-live="polite">${recommendation(moodDraft.emotion)}</section></div>
  <section class="card stack"><div class="title"><h2>Historial emocional</h2><small>Guardado en este navegador</small></div>${data.moods.slice().reverse().map(m=>`<div class="entry title"><div><strong>${esc(m.emotion)} · ${Number(m.intensity)}/5</strong><p>${esc(m.when)}${m.at?' · '+formatDate(m.at):''}</p></div>${button('mood-delete:'+m.id,'Eliminar')}</div>`).join('')||'<p>Aún no hay estados registrados.</p>'}</section></div>`;
}
function profile(){
  return head('Perfil y privacidad','Tus operaciones y estados emocionales se guardan en este navegador.','TradeMind / Perfil')+
  `<div class="stack"><section class="card stack"><h2>Sugerencias de pausa</h2><p>Mostrar una sugerencia después de tres operaciones consecutivas con pérdida.</p><div>${button('toggle-pause',data.pauseEnabled===false?'Activar sugerencias':'Desactivar sugerencias')}</div></section>
  <section class="card stack"><h2>Mis datos</h2><p>Descarga tus operaciones, estados y actividad en un archivo JSON.</p><div>${button('export','Exportar datos')}</div></section></div>`;
}
function render(){
  dispose?.();dispose=null;
  const [route='dashboard',part,id]=(location.hash.slice(1)||'dashboard').split('/');
  const page=Object.hasOwn(sectionNames,route)?route:'dashboard';
  editingTrade=page==='journal'&&['new','edit'].includes(part);selectedTrade=part==='edit'?id:null;
  editingSession=page==='sessions'&&['new','edit'].includes(part);editSession=part==='edit'?id:null;
  document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  const routeKey=[page,part,id].join('/');
  const changed=visibleRoute!==routeKey;
  visibleRoute=routeKey;
  root.innerHTML=`<div class="workspace-bar"><div><span>TradeMind</span><b aria-hidden="true">/</b><strong>${sectionNames[page]}</strong></div><span class="workspace-time">${new Intl.DateTimeFormat('es-VE',{timeZone:'America/Caracas',day:'numeric',month:'long'}).format(new Date())}</span></div>
    <div class="route-view${changed?' route-enter':''}">${({dashboard,journal,analytics,sessions,wellbeing,emotions:emotionPage,profile})[page](part)}</div>`;
  if(page==='wellbeing'&&Object.hasOwn(games,part))dispose=play(part,root.querySelector('#game'),()=>{data.logs.push({activity:part,completedAt:new Date().toISOString()});save();});
}
root.addEventListener('change',event=>{
  if(event.target.form?.id==='mood'){
    moodDraft={...moodDraft,[event.target.name]:event.target.value};
    moodSaved=false;event.target.form.querySelector('[role=status]').textContent='';
    if(event.target.name==='emotion')root.querySelector('#mood-suggestion').innerHTML=recommendation(moodDraft.emotion);
    return;
  }
  if(event.target.form?.id!=='filters')return;
  const values=new FormData(event.target.form);
  period=values.get('period');asset=values.get('asset');strategy=values.get('strategy');render();
  root.querySelector('[name="'+event.target.name+'"]')?.focus();
});
root.addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.target, v=Object.fromEntries(new FormData(form)), errors=form.querySelector('[role=status]');
  if(form.id==='trade'){
    if(!v.asset.trim()){errors.textContent='Escribe un activo.';return;}
    if(v.closed&&v.closed<v.opened){errors.textContent='El cierre debe ser posterior a la entrada.';return;}
    if(v.exit&&!v.closed){errors.textContent='Indica la fecha de salida.';return;}
    if(v.pnl!==''&&!v.closed){errors.textContent='Indica la fecha de cierre para registrar el PnL.';return;}
    const entry=Number(v.entry), stop=Number(v.stop), target=Number(v.target);
    if((stop&&(v.side==='BUY'?stop>=entry:stop<=entry))||(target&&(v.side==='BUY'?target<=entry:target>=entry))){
      errors.textContent='Revisa que el stop loss y el take profit correspondan a la dirección.';return;
    }
    const id=selectedTrade||crypto.randomUUID();
    data.trades=data.trades.filter(t=>t.id!==id).concat({...v,id,asset:v.asset.trim().toUpperCase(),pnl:v.pnl===''?null:Number(v.pnl)});
    period=(v.closed||v.opened).slice(0,7);asset='';strategy='';feedback='Operación guardada.';save();location.hash='journal';
  }
  if(form.id==='session'){
    if(!v.title.trim()||v.end<=v.start){errors.textContent='Escribe un título y una hora de fin posterior al inicio.';return;}
    const id=editSession||crypto.randomUUID(), old=data.sessions.find(s=>s.id===id);
    data.sessions=data.sessions.filter(s=>s.id!==id).concat({...v,id,response:old?.response||''});
    save();location.hash='sessions';
  }
  if(form.id==='mood'&&Object.hasOwn(moodActivities,v.emotion)){data.moods.push({...v,id:crypto.randomUUID(),at:new Date().toISOString()});moodDraft=v;moodSaved=true;save();render();root.querySelector('#mood button').focus();}
});
root.addEventListener('click',event=>{
  const action=event.target.closest('[data-action]')?.dataset.action;
  if(!action)return;
  const [key,id,value]=action.split(':');
  if(key==='trade-delete'&&confirm('¿Eliminar esta operación de este navegador?')){data.trades=data.trades.filter(t=>t.id!==id);feedback='Operación eliminada.';save();render();}
  if(key==='mood-delete'&&confirm('¿Eliminar este estado emocional?')){data.moods=data.moods.filter(m=>m.id!==id);save();render();}
  if(key==='dismiss-pause'){data.dismissedPause=pauseSuggestion();save();render();}
  if(key==='toggle-pause'){data.pauseEnabled=data.pauseEnabled===false;save();render();}
  if(key==='rsvp'){
    const session=data.sessions.find(s=>s.id===id);
    if(session&&new Date(session.end)>new Date()){session.response=['Asistiré','Tal vez','No asistiré'][Number(value)];save();render();root.querySelector('[data-action="'+action+'"]')?.focus();}
  }
  if(key==='export'){
    const file=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=file;a.download='trademind-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(file),1000);
  }
});
const endLaunch=()=>launchScreen?.remove();
launchScreen?.addEventListener('animationend',event=>{if(event.target===launchScreen)endLaunch();});
if(matchMedia('(prefers-reduced-motion: reduce)').matches)endLaunch();
else {
  window.addEventListener('pointerdown',endLaunch,{once:true,passive:true});
  window.addEventListener('keydown',endLaunch,{once:true});
}
window.addEventListener('hashchange',()=>{endLaunch();render();root.focus();});
render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
