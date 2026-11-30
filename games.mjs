export const games=Object.freeze({
  breath:['Respiración guiada','Pausas guiadas de 1, 3 o 5 minutos. Respira con comodidad o sigue el ritmo visual.','◎'],
  fusion:['Fusión 2048','Combina números en un tablero con una casilla bloqueada. Juega sin reloj.','2048'],
  memory:['Memory Game','Encuentra las ocho parejas de cartas. Juega a tu ritmo.','◇◇'],
  blocks:['Block Puzzle','Coloca piezas y libera filas o columnas completas.','▦'],
  garden:['Zen Garden','Dibuja surcos sobre la arena y crea patrones libres.','≋'],
});
export function play(id,root,log){
  return ({breath,fusion,memory,blocks,garden})[id](root,log);
}
const button=(name,label,extra='')=>`<button type="button" class="quiet" data-game="${name}" ${extra}>${label}</button>`;
const finish=(root,fn)=>root.querySelector('[data-game=finish]')?.addEventListener('click',fn);
function breath(root,log){
  root.innerHTML=`<div class="actions" aria-label="Duración">${[1,3,5].map(n=>button('duration',n+' min',`data-value="${n}" aria-pressed="${n===1}"`)).join('')}</div>
  <div class="breath-stage"><div class="ring" aria-hidden="true"></div><div><strong>Respira a tu ritmo</strong><span class="time">01:00</span></div></div><div class="actions">${button('timer','Empezar')}${button('reset','Reiniciar')}</div><p role="status"></p>`;
  const label=root.querySelector('strong'), time=root.querySelector('.time'), ring=root.querySelector('.ring'), timer=root.querySelector('[data-game=timer]');
  let total=60, remaining=60, interval, end, done=false;
  const stop=()=>{clearInterval(interval);interval=undefined;};
  function paint(){
    const elapsed=total-remaining, phase=elapsed%10, seconds=Math.ceil(remaining);
    time.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
    label.textContent=done?'Pausa completada':interval?(phase<4?'Inhala suave':'Exhala suave'):'Respira a tu ritmo';
    timer.textContent=interval?'Pausar':remaining===total?'Empezar':'Continuar';
    timer.disabled=done;
    ring.style.setProperty('--pulse',1+.25*(phase<4?phase/4:(10-phase)/6));
  }
  function tick(){
    remaining=Math.max(0,(end-performance.now())/1000);
    if(remaining===0){stop();done=true;log();root.querySelector('[role=status]').textContent='Pausa guardada.';}
    paint();
  }
  function reset(){
    stop();remaining=total;done=false;root.querySelector('[role=status]').textContent='';paint();
  }
  function pause(){if(interval){remaining=Math.max(0,(end-performance.now())/1000);stop();paint();}}
  const visibility=()=>{if(document.hidden)pause();};
  document.addEventListener('visibilitychange',visibility);
  root.onclick=e=>{
    const control=e.target.closest('[data-game]');
    if(control?.dataset.game==='timer'){
      if(interval)pause();
      else{end=performance.now()+remaining*1000;interval=setInterval(tick,120);paint();}
    }
    if(control?.dataset.game==='reset')reset();
    if(control?.dataset.game==='duration'){
      total=Number(control.dataset.value)*60;
      root.querySelectorAll('[data-game=duration]').forEach(b=>b.setAttribute('aria-pressed',String(b===control)));
      reset();
    }
  };
  return ()=>{stop();document.removeEventListener('visibilitychange',visibility);};
}
const random=list=>list[Math.floor(Math.random()*list.length)];
export function merge(line){
  const values=line.filter(Boolean), result=[];let points=0;
  for(let i=0;i<values.length;i++){
    if(values[i]===values[i+1]){result.push(values[i]*2);points+=values[i]*2;i++;}
    else result.push(values[i]);
  }
  return {values:result.concat(Array(line.length-result.length).fill(0)),points};
}
export function shift(board,dir){
  const next=board.slice(), origins={};let points=0;
  for(let lane=0;lane<4;lane++){
    const vertical=dir==='up'||dir==='down';
    const indices=Array.from({length:4},(_,i)=>vertical?i*4+lane:lane*4+i);
    if(dir==='right'||dir==='down')indices.reverse();
    let segment=[];
    function commit(){
      const result=merge(segment.map(i=>board[i]));points+=result.points;
      const occupied=segment.filter(i=>board[i]);let offset=0;
      for(let slot=0;slot<result.values.length&&result.values[slot];slot++){
        const source=occupied[offset];
        origins[segment[slot]]=source;
        offset+=result.values[slot]===board[source]?1:2;
      }
      segment.forEach((i,k)=>next[i]=result.values[k]);segment=[];
    }
    for(const i of indices){if(board[i]===-1)commit();else segment.push(i);}
    commit();
  }
  return {board:next,points,origins,changed:next.some((value,i)=>value!==board[i])};
}
function fusion(root,log){
  const dirs=['up','left','down','right'];
  let board,score,done,origin,spawned=null,moves={};
  function spawn(){
    const slots=board.flatMap((value,i)=>value===0?[i]:[]);
    if(slots.length){spawned=random(slots);board[spawned]=Math.random()<.9?2:4;}
  }
  function reset(){board=Array(16).fill(0);board[5]=-1;spawn();spawn();moves={};score=0;done=false;paint();}
  function paint(){
    const focused=root.querySelector(':focus')?.dataset.game;
    root.innerHTML=`<div class="title"><strong class="num">${score} puntos</strong>${button('new','Nueva partida')}</div><div class="board four" tabindex="0" aria-label="Tablero de fusión. Usa las flechas para mover las fichas.">${board.map((value,i)=>{
      const source=moves[i]??i;
      const dx=(source%4-i%4)*100,dy=(Math.floor(source/4)-Math.floor(i/4))*100;
      return `<span class="cell ${i===spawned?'new-cell':source!==i?'shifting':''}" data-value="${value}" style="--level:${Math.max(0,Math.log2(Math.max(1,value)))};--from-x:${dx}%;--from-y:${dy}%">${value>0?value:value===-1?'×':''}</span>`;
    }).join('')}</div>
    <div class="dpad" aria-label="Mover las fichas">${dirs.map((dir,i)=>button(dir,['↑','←','↓','→'][i],`aria-label="${['Arriba','Izquierda','Abajo','Derecha'][i]}"`)).join('')}</div>
    <p role="status">${done?'Partida guardada.':'Usa las flechas, los botones o desliza sobre el tablero.'}</p><div>${button('finish','Guardar y terminar',done?'disabled':'')}</div>`;
    if(focused)root.querySelector('[data-game="'+focused+'"]:not(:disabled)')?.focus();
  }
  function end(){if(!done){done=true;log();paint();}}
  function move(dir){
    if(done)return;
    const result=shift(board,dir);
    if(!result.changed)return;
    board=result.board;score+=result.points;moves=result.origins;spawned=null;spawn();
    if(board.includes(2048)||!dirs.some(d=>shift(board,d).changed))end();
    else paint();
  }
  root.onclick=e=>{const name=e.target.closest('[data-game]')?.dataset.game;if(name==='new')reset();else if(name==='finish')end();else if(dirs.includes(name))move(name);};
  root.onkeydown=e=>{const dir=e.key.slice(5).toLowerCase();if(e.key.startsWith('Arrow')&&dirs.includes(dir)){e.preventDefault();const focus=e.target.classList.contains('board');move(dir);if(focus)root.querySelector('.board')?.focus();}};
  root.onpointerdown=e=>{if(e.target.closest('.board')){origin=[e.clientX,e.clientY];root.setPointerCapture(e.pointerId);}};
  root.onpointercancel=()=>{origin=null;};
  root.onpointerup=e=>{if(!origin)return;const x=e.clientX-origin[0],y=e.clientY-origin[1];origin=null;if(Math.max(Math.abs(x),Math.abs(y))>18)move(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up');};
  reset();
}
function shuffled(list){
  const result=list.slice();
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
function memory(root,log){
  const faces=['●','▲','■','◆','✚','✿','☾','☼'];
  const names=['Círculo','Triángulo','Cuadrado','Rombo','Cruz','Flor','Luna','Sol'];
  let cards, open, matched, attempts, hide, focus, turned=[];
  function reset(){clearTimeout(hide);cards=shuffled([...faces.keys(),...faces.keys()]);open=[];matched=new Set();attempts=0;turned=[];paint();}
  function paint(){
    root.innerHTML=`<div class="title"><strong class="num">${matched.size/2} de 8 parejas · ${attempts} intentos</strong>${button('new','Nueva partida')}</div><div class="board four">${cards.map((face,i)=>{
      const visible=open.includes(i)||matched.has(i);
      return `<button class="cell ${matched.has(i)?'matched':visible?'revealed':''} ${turned.includes(i)?'flipping':''}" data-game="${i}" aria-label="Carta ${i+1}${visible?' · '+names[face]:''}" ${matched.has(i)?'disabled':''}>${visible?faces[face]:'?'}</button>`;
    }).join('')}</div><p role="status">${matched.size===16?'Encontraste todas las parejas.':'Voltea dos cartas para buscar una pareja.'}</p>`;
    if(focus!==undefined)(root.querySelector('[data-game="'+focus+'"]:not(:disabled)')??root.querySelector('.cell:not(:disabled)')??root.querySelector('[data-game=new]')).focus();
  }
  root.onclick=e=>{
    const key=e.target.closest('[data-game]')?.dataset.game;
    if(key===undefined)return;
    focus=e.detail===0?key:undefined;
    if(key==='new'){reset();return;}
    const i=Number(key);
    if(open.length===2||open.includes(i)||matched.has(i))return;
    open.push(i);turned=[i];
    if(open.length===2){
      attempts++;
      if(cards[open[0]]===cards[open[1]]){
        turned=open.slice();open.forEach(index=>matched.add(index));open=[];
        if(matched.size===16)log();
      }else hide=setTimeout(()=>{turned=open.slice();open=[];paint();},780);
    }
    paint();
  };
  reset();return ()=>clearTimeout(hide);
}
const shapes=[[[0,0]],[[0,0],[1,0]],[[0,0],[0,1],[0,2]],[[0,0],[0,1],[1,0],[1,1]],[[0,0],[0,1],[1,0]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[0,2],[0,3]]];
const shapeNames=['Una casilla','Vertical de dos','Horizontal de tres','Cuadrado','Pieza en L','Vertical de tres','Horizontal de cuatro'];
export function targets(shape,index,board){
  const row=Math.floor(index/8), col=index%8;
  const coordinates=shape.map(([y,x])=>[row+y,col+x]);
  if(coordinates.some(([y,x])=>y>=8||x>=8||board[y*8+x]))return null;
  return coordinates.map(([y,x])=>y*8+x);
}
function blocks(root,log){
  let board,pieces,selected,count,done,notice,landed=[],cleared=[];
  const draw=()=>Array.from({length:3},()=>Math.floor(Math.random()*shapes.length));
  function reset(){board=Array(64).fill(false);pieces=draw();selected=0;count=0;done=false;notice='';landed=[];cleared=[];paint();}
  function paint(){
    const focused=root.querySelector(':focus')?.dataset.game;
    root.innerHTML=`<div class="title"><strong class="num">${count} líneas</strong>${button('new','Nueva partida')}</div><div class="actions layout-pieces">${pieces.map((shape,i)=>button('piece:'+i,shapeNames[shape],`aria-pressed="${i===selected}" ${done?'disabled':''}`)).join('')}</div>
    <div class="board eight" aria-label="Tablero de ocho filas y ocho columnas">${board.map((filled,i)=>`<button class="cell ${filled?'filled':''} ${cleared.includes(i)?'cleared':landed.includes(i)?'landed':''}" data-game="cell:${i}" aria-label="Fila ${Math.floor(i/8)+1}, columna ${i%8+1}${filled?', ocupada':''}" ${filled||done?'disabled':''}></button>`).join('')}</div><p role="status">${notice||'Elige una pieza y toca la casilla donde comienza.'}</p><div>${button('finish','Guardar y terminar',done?'disabled':'')}</div>`;
    if(focused)(root.querySelector('[data-game="'+focused+'"]:not(:disabled)')??root.querySelector('.cell:not(:disabled)'))?.focus();
  }
  function end(message){if(!done){done=true;notice=message;log();paint();}}
  root.onclick=e=>{
    const [action,value]=e.target.closest('[data-game]')?.dataset.game.split(':')??[];
    if(action==='new'){reset();return;}
    if(done)return;
    if(action==='finish'){end('Partida guardada.');return;}
    if(action==='piece'){selected=Number(value);notice='';landed=[];cleared=[];paint();return;}
    if(action!=='cell')return;
    const cells=targets(shapes[pieces[selected]],Number(value),board);
    if(!cells){root.querySelector('[role=status]').textContent='La pieza no cabe en esa posición.';return;}
    cells.forEach(i=>board[i]=true);
    const lines=[];
    for(let i=0;i<8;i++){
      const row=Array.from({length:8},(_,j)=>i*8+j),col=Array.from({length:8},(_,j)=>j*8+i);
      if(row.every(j=>board[j]))lines.push(row);
      if(col.every(j=>board[j]))lines.push(col);
    }
    count+=lines.length;landed=cells;cleared=lines.flat();cleared.forEach(i=>board[i]=false);
    pieces.splice(selected,1);if(!pieces.length)pieces=draw();selected=0;notice=lines.length?'Líneas liberadas: '+lines.length+'.':'';
    if(!pieces.some(shape=>board.some((_,i)=>targets(shapes[shape],i,board))))end('El tablero está lleno para estas piezas. Partida guardada.');
    else paint();
  };
  reset();
}
function garden(root,log){
  root.innerHTML=`<div class="garden-stage"><canvas class="garden-pad" width="900" height="540" tabindex="0" aria-label="Arena interactiva. Dibuja con el puntero o usa las flechas."></canvas></div>
  <div class="actions">${button('clear','Alisar arena')}${button('finish','Guardar pausa')}</div><p role="status">Arrastra para dibujar surcos. Con teclado, usa las flechas.</p>`;
  const canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d');
  let pointer=null, previous=null, keyboard=[450,270], dirty=false, saved=false;
  function base(){
    const grad=ctx.createLinearGradient(0,0,900,540);grad.addColorStop(0,'#ddc99a');grad.addColorStop(1,'#a48a5d');
    ctx.fillStyle=grad;ctx.fillRect(0,0,900,540);
    for(let i=0;i<2800;i++){ctx.fillStyle=i%2?'#6e58301b':'#fff0c62a';ctx.fillRect(i*137.53%900,i*173.27%540,2,1);}
    for(const [x,y,r] of [[120,106,29],[170,92,17],[760,415,42]]){
      ctx.beginPath();ctx.ellipse(x,y,r,r*.66,-.28,0,Math.PI*2);ctx.fillStyle='#615b49';ctx.fill();
      ctx.beginPath();ctx.ellipse(x-3,y-4,r*.85,r*.5,-.28,0,Math.PI*2);ctx.fillStyle='#7b7865';ctx.fill();
    }
  }
  function rake(a,b){
    dirty=true;saved=false;ctx.lineCap='round';ctx.lineWidth=1.8;
    for(let i=-2;i<=2;i++){
      for(const offset of [0,2]){
        ctx.beginPath();ctx.moveTo(a[0],a[1]+i*6+offset);ctx.lineTo(b[0],b[1]+i*6+offset);
        ctx.strokeStyle=offset?'#f7e2ad88':'#6e522d80';ctx.stroke();
      }
    }
  }
  const coords=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*900/b.width,(e.clientY-b.top)*540/b.height];};
  canvas.onpointerdown=e=>{pointer=e.pointerId;previous=coords(e);canvas.setPointerCapture(pointer);};
  canvas.onpointermove=e=>{if(e.pointerId!==pointer)return;const next=coords(e);rake(previous,next);previous=next;};
  canvas.onpointerup=canvas.onpointercancel=()=>{pointer=null;previous=null;};
  canvas.onkeydown=e=>{
    const offset={ArrowUp:[0,-18],ArrowDown:[0,18],ArrowLeft:[-18,0],ArrowRight:[18,0]}[e.key];if(!offset)return;
    e.preventDefault();const next=keyboard.map((v,i)=>Math.min(i?530:890,Math.max(10,v+offset[i])));rake(keyboard,next);keyboard=next;
  };
  root.querySelector('[data-game=clear]').onclick=()=>{base();dirty=false;};
  finish(root,()=>{if(dirty&&!saved){saved=true;log();root.querySelector('[role=status]').textContent='Pausa guardada.';}});
  base();
}
