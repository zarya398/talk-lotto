'use strict';
const $=id=>document.getElementById(id);
const definitions={A1:['Beginner','Everyday basics'],A2:['Elementary','Simple conversation'],B1:['Intermediate','Independent speaking'],B2:['Upper-intermediate','Express your opinions'],C1:['Advanced','Complex discussion'],C2:['Proficient','Nuanced debate']};
const spanishDefinitions={A1:['Principiante','Lo básico'],A2:['Elemental','Conversación sencilla'],B1:['Intermedio','Conversación independiente'],B2:['Intermedio alto','Expresa opiniones'],C1:['Avanzado','Debates complejos'],C2:['Dominio','Debates con matices']};
const englishTopics=Object.fromEntries(Object.keys(topicData).map(key=>[key,[...topicData[key],...additionalEnglishTopics[key]]]));
const banks={en:englishTopics,es:spanishTopics};
const translations={
en:{drawn:'drawn this session',game:'THE CONVERSATION GAME',tagline:'Draw a ball. Get a question. Start talking.',level:'Choose your level',machine:'THE QUESTION MACHINE',lucky:'Feeling lucky?',left:'questions left',luckyQuestion:'LUCKY QUESTION',keep:'Keep the conversation going',againDraw:'Draw another ball',timer:'Speaking timer',custom:'Custom minutes',shortcutTimer:'Start / pause',shortcutDraw:'Draw a ball',yourQuestion:'YOUR QUESTION',idle:'What will you get?',idleHint:'Draw a ball to reveal your English conversation topic.',newDraw:'A different question with every draw.',hatched:'Your ball has hatched!',refill:'Next draw loads another batch.',empty:'Round complete! Draw again to reshuffle.',mix:'MIXING THE BALLS',incoming:'Here comes your question…',watch:'Watch the machine!',mixing:'Mixing…',spinning:'The drum is spinning.',showFollow:'Show follow-up questions',hideFollow:'Hide follow-up questions',minutes:'minutes',ready:'Ready to speak',running:'Keep talking',paused:'Paused',done:'Time is up!',start:'Start',pause:'Pause',resume:'Resume',again:'Again',soundOn:'Turn sound on',soundOff:'Turn sound off',reset:'Reset timer',customDuration:'Custom duration in minutes',remaining:'Time remaining',footer:'480 questions · English & Spanish · A1–C2 · No repeats in each 40-question deck'},
es:{drawn:'sacadas esta sesión',game:'EL JUEGO DE CONVERSACIÓN',tagline:'Saca una bola, descubre una pregunta y empieza a hablar.',level:'Elige tu nivel',machine:'LA MÁQUINA DE PREGUNTAS',lucky:'¿Tienes suerte?',left:'preguntas restantes',luckyQuestion:'PREGUNTA SORPRESA',keep:'Sigue con la conversación',againDraw:'Sacar otra bola',timer:'Temporizador',custom:'Minutos personalizados',shortcutTimer:'Inicio / pausa',shortcutDraw:'Sacar una bola',yourQuestion:'TU PREGUNTA',idle:'¿Qué pregunta saldrá?',idleHint:'Saca una bola para descubrir tu tema de conversación en español.',newDraw:'Una pregunta diferente en cada turno.',hatched:'¡Se ha abierto tu bola!',refill:'La próxima vez se cargará otro lote.',empty:'¡Ronda completa! Saca otra bola para reiniciar.',mix:'MEZCLANDO LAS BOLAS',incoming:'Ya viene tu pregunta…',watch:'¡Mira la máquina!',mixing:'Mezclando…',spinning:'El tambor está girando.',showFollow:'Mostrar preguntas adicionales',hideFollow:'Ocultar preguntas adicionales',minutes:'minutos',ready:'Listo para hablar',running:'Sigue hablando',paused:'En pausa',done:'¡Se acabó el tiempo!',start:'Empezar',pause:'Pausa',resume:'Continuar',again:'Otra vez',soundOn:'Activar sonido',soundOff:'Desactivar sonido',reset:'Reiniciar temporizador',customDuration:'Duración personalizada en minutos',remaining:'Tiempo restante',footer:'480 preguntas · Inglés y español · A1–C2 · Sin repetir hasta completar cada nivel'}
};
let preferences={};try{preferences=JSON.parse(localStorage.getItem('speaking-room-settings')||'{}')}catch{}
let language=preferences.language==='es'?'es':'en';
const t=k=>translations[language][k];
const deckKey=()=>language+':'+level;
const deck=()=>decks[deckKey()]||[];
const labels=()=>language==='es'?spanishDefinitions:definitions;
let level=Object.hasOwn(definitions,preferences.level)?preferences.level:'B1';
let duration=Number.isFinite(preferences.duration)&&preferences.duration>=30&&preferences.duration<=3600?preferences.duration:120;
let remaining=duration*1000,deadline=0,interval=null,state='ready',current=null,shown=0,soundEnabled=preferences.sound===true,audioContext=null;
const decks={},last={};
const ringLength=2*Math.PI*108;
const preset=[60,120,180,300,600];
function save(){try{localStorage.setItem('speaking-room-settings',JSON.stringify({language,level,duration,sound:soundEnabled}))}catch{}}
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const ns='http://www.w3.org/2000/svg';
const colors=['#ffd249','#ff7f77','#aee66b','#bf99f6','#7dcff3'];
const ballSlots=[[143,225],[177,231],[211,226],[246,216],[112,198],[146,196],[181,197],[216,192],[252,181],[86,161],[120,159],[154,161],[188,160],[222,155],[256,148],[285,137],[123,125],[158,126],[193,125],[228,119]];
let drawing=false;
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function ensureDeck(){
 const key=deckKey();
 if(!decks[key]?.length){
  decks[key]=shuffle(banks[language][level].map((_,i)=>i));
  if(decks[key].length>1&&decks[key].at(-1)===last[key]) [decks[key][0],decks[key][decks[key].length-1]]=[decks[key].at(-1),decks[key][0]];
 }
}
function svgEl(name,attrs){const el=document.createElementNS(ns,name);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,v);return el}
function renderBalls(afterDraw=false){
 const remaining=deck().length;
 const count=remaining===0?0:afterDraw&&remaining%ballSlots.length===0?0:((remaining-1)%ballSlots.length)+1;
 const ids=(count?deck().slice(-count):[]).sort((a,b)=>a-b);
 $('ballsLeft').textContent=remaining;
 const items=ids.map((index,pos)=>{
  const [x,y]=ballSlots[pos];
  const g=svgEl('g',{transform:'translate('+x+' '+y+')','data-number':index+1});
  const ball=svgEl('g',{class:'ball-core'});
  const sign=pos%2?1:-1;
  ball.style.setProperty('--dx',(sign*(18+(pos%4)*8))+'px');
  ball.style.setProperty('--dy',(-33-(pos%5)*12)+'px');
  ball.style.setProperty('--delay',(-pos*.09)+'s');
  ball.append(svgEl('circle',{r:'17.3',fill:'url(#ball'+(index%5)+')',stroke:'#67466d','stroke-width':'1.1'}));
  ball.append(svgEl('circle',{r:'10.3',fill:'#fff',opacity:'.74'}));
  const n=svgEl('text',{x:'0',y:'.8'});n.textContent=String(index+1).padStart(2,'0');ball.append(n);g.append(ball);return g;
 });
 $('machineBalls').replaceChildren(...items);
}
function idleQuestion(){
 current=null;resetTimer();$('promptCard').dataset.phase='idle';$('promptCard').setAttribute('aria-busy','false');
 $('category').textContent=t('yourQuestion');$('levelChip').textContent=level;$('question').textContent=t('idle');$('idleHint').textContent=t('idleHint');$('idleHint').hidden=false;$('idleBadge').hidden=false;$('resultBadge').hidden=true;$('followToggle').hidden=true;$('next').hidden=true;setFollow(false);
 $('drawLabel').textContent=t('shortcutDraw');$('drawStatus').textContent=t('newDraw');
}
function setDrawing(value){
 drawing=value;$('draw').disabled=value;$('next').disabled=value;document.querySelectorAll('.language-switch button').forEach(b=>b.disabled=value);$('levels').querySelectorAll('button').forEach(b=>b.disabled=value);$('promptCard').setAttribute('aria-busy',String(value));renderTimer();
}
function revealQuestion(index){
 last[deckKey()]=index;current=banks[language][level][index];$('category').textContent=current[0].toUpperCase();$('levelChip').textContent=level;$('question').textContent=current[1];
 $('winningNumber').textContent=String(index+1).padStart(2,'0');$('resultBadge').style.setProperty('--win',colors[index%5]);$('resultBadge').hidden=false;$('idleBadge').hidden=true;$('idleHint').hidden=true;
 $('followList').replaceChildren(...current.slice(2).map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
 setFollow(false);$('followToggle').hidden=false;$('next').hidden=false;shown++;$('sessionCount').textContent=String(shown).padStart(2,'0');$('promptCard').dataset.phase='revealed';$('drawLabel').textContent=t('againDraw');$('drawStatus').textContent=deck().length===0?t('empty'):deck().length%ballSlots.length===0?t('refill'):t('hatched');resetTimer();
}
async function showQuestion(){
 if(drawing)return;
 const less=reduceMotion();
 const machine=$('machineArt'),card=$('promptCard'),fly=$('flightBall');
 const outside=machine.getBoundingClientRect().bottom<0||machine.getBoundingClientRect().top>innerHeight;
 setDrawing(true);resetTimer();
 if(outside){$('machineArt').scrollIntoView({block:'center',behavior:less?'instant':'smooth'});if(!less)await sleep(330)}
 ensureDeck();renderBalls();
 const index=deck().at(-1);
 card.dataset.phase='drawing';$('category').textContent=t('mix');$('levelChip').textContent=level;$('question').textContent=t('incoming');$('idleBadge').hidden=false;$('idleHint').hidden=false;$('idleHint').textContent=t('watch');$('resultBadge').hidden=true;$('followToggle').hidden=true;$('next').hidden=true;setFollow(false);
 $('drawLabel').textContent=t('mixing');$('drawStatus').textContent=t('spinning');
 try{
  machine.classList.add('mixing');
  if(!less)await sleep(920);
  machine.classList.remove('mixing');
  deck().pop();renderBalls(true);
  if(!less){
   const outlet=$('outlet').getBoundingClientRect();
   const anchor=$('revealAnchor').getBoundingClientRect();
   const x0=outlet.left+outlet.width/2-29,y0=outlet.top+outlet.height/2-29;
   const x1=anchor.left-29,y1=Math.min(anchor.top,innerHeight-65)-29;
   fly.style.setProperty('--win',colors[index%5]);$('flightNumber').textContent=String(index+1).padStart(2,'0');
   fly.hidden=false;fly.classList.remove('hatching');
   const transform=(x,y,r,k)=>'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+k+')';
   const flight=fly.animate([
    {transform:transform(x0,y0,-20,.46),offset:0},
    {transform:transform(x0+(x1-x0)*.35,y0+(y1-y0)*.35-90,150,1),offset:.40},
    {transform:transform(x1,y1,360,1.3),offset:1}
   ],{duration:570,easing:'cubic-bezier(.16,.76,.35,1)',fill:'forwards'});
   await flight.finished.catch(()=>{});fly.classList.add('hatching');await sleep(290);
   revealQuestion(index);await sleep(140);fly.hidden=true;flight.cancel();fly.classList.remove('hatching');
  }else revealQuestion(index);
 } finally {
  machine.classList.remove('mixing');fly.hidden=true;setDrawing(false);
  if(card.getBoundingClientRect().top>innerHeight-155)card.scrollIntoView({block:'start',behavior:less?'instant':'smooth'});
 }
}
function renderLevels(){
 $('levels').replaceChildren(...Object.entries(labels()).map(([key,[name,description]])=>{
 const b=document.createElement('button');b.className='level-btn';b.type='button';b.setAttribute('aria-pressed',String(level===key));b.title=key+' · '+description;b.setAttribute('aria-label',key+' '+name);
 const title=document.createElement('b');title.textContent=key;const small=document.createElement('small');small.textContent=key==='B2'?(language==='es'?'Interm. alto':'Upper-int.'):name;b.append(title,small);
 b.addEventListener('click',()=>{if(level!==key&&!drawing){level=key;save();renderLevels();ensureDeck();renderBalls();idleQuestion()}});return b;
 }));$('levelDescription').textContent=labels()[level][0];
}
function setFollow(open){$('followups').hidden=!open;$('followToggle').setAttribute('aria-expanded',String(open));$('followToggle').querySelector('span').textContent=open?t('hideFollow'):t('showFollow');$('followToggle').querySelector('path').setAttribute('d',open?'M4 10h12':'M4 10h12M10 4v12')}
function renderDurations(){
 $('durations').replaceChildren(...preset.map(sec=>{const b=document.createElement('button');b.className='duration';b.textContent=sec/60+'m';b.setAttribute('aria-label',sec/60+' '+(sec===60?(language==='es'?'minuto':'minute'):t('minutes')));b.setAttribute('aria-pressed',String(duration===sec));b.addEventListener('click',()=>setDuration(sec));return b}));
 $('customMinutes').value=duration/60;
}
function setDuration(sec){duration=sec;save();renderDurations();resetTimer()}
function clearTick(){if(interval!==null)clearInterval(interval);interval=null}
function resetTimer(){clearTick();remaining=duration*1000;state='ready';renderTimer()}
function playBeep(){if(!soundEnabled||!audioContext)return;try{const osc=audioContext.createOscillator(),gain=audioContext.createGain(),now=audioContext.currentTime;osc.type='sine';osc.frequency.value=740;gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.13,now+.03);gain.gain.exponentialRampToValueAtTime(.0001,now+.45);osc.connect(gain);gain.connect(audioContext.destination);osc.start(now);osc.stop(now+.46)}catch{}}
function initAudio(){if(!soundEnabled)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audioContext??=new AC();audioContext.resume().catch(()=>{})}}catch{}}
function tick(){if(state!=='running')return;remaining=Math.max(0,deadline-Date.now());if(remaining===0){clearTick();state='done';playBeep()}renderTimer()}
function toggleTimer(){
 if(drawing||!current)return;
 if(state==='running'){remaining=Math.max(0,deadline-Date.now());clearTick();if(remaining===0){state='done';playBeep()}else state='paused';renderTimer();return}
 if(state==='done')remaining=duration*1000;initAudio();deadline=Date.now()+remaining;state='running';clearTick();interval=setInterval(tick,100);renderTimer();
}
function renderTimer(){
 const s=Math.ceil(remaining/1000);$('time').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 $('progress').style.strokeDasharray=ringLength;$('progress').style.strokeDashoffset=ringLength*(1-remaining/(duration*1000));
 const display=$('timerStatus');const status=t(state);if(display.textContent!==status)display.textContent=status;
 display.parentElement.classList.toggle('finished',state==='done');const start=$('start');start.disabled=drawing||!current;start.querySelector('span').textContent=t({ready:'start',running:'pause',paused:'resume',done:'again'}[state]);
 $('playIcon').innerHTML=state==='running'?'<path d="M7 5h4v14H7zM14 5h4v14h-4z"/>':'<path d="M8 5v14l11-7z"/>';
}
function renderSound(){$('sound').setAttribute('aria-pressed',String(soundEnabled));$('sound').setAttribute('aria-label',soundEnabled?t('soundOff'):t('soundOn'));$('soundIcon').innerHTML=soundEnabled?'<path d="M4 9h4l5-4v14l-5-4H4zM16 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>':'<path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6m0-6-4 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'}
function localize(){
 document.documentElement.lang=language;
 $('language-switch')?.setAttribute('aria-label',language==='es'?'Idioma de conversación':'Conversation language');
 $('machineSvg').setAttribute('aria-label',language==='es'?'Bolas de colores en un tambor de lotería':'Colourful lottery balls inside a glass lottery drum');
 document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n)});
 $('footerCount').textContent=t('footer');
 $('reset').setAttribute('aria-label',t('reset'));$('reset').title=t('reset');$('customMinutes').setAttribute('aria-label',t('customDuration'));$('time').setAttribute('aria-label',t('remaining'));
 document.querySelectorAll('.language-switch button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===language)));
 renderLevels();renderDurations();renderSound();ensureDeck();renderBalls();idleQuestion();
}
document.querySelectorAll('.language-switch button').forEach(b=>b.addEventListener('click',()=>{if(!drawing&&language!==b.dataset.language){language=b.dataset.language;save();localize()}}));
$('followToggle').addEventListener('click',()=>setFollow($('followups').hidden));
$('draw').addEventListener('click',showQuestion);$('next').addEventListener('click',showQuestion);$('start').addEventListener('click',toggleTimer);$('reset').addEventListener('click',resetTimer);
$('customMinutes').addEventListener('change',()=>{const v=$('customMinutes').valueAsNumber;if(Number.isFinite(v)&&v>=.5&&v<=60&&$('customMinutes').checkValidity()){setDuration(Math.round(v*60))}else{$('customMinutes').value=duration/60}});
$('sound').addEventListener('click',()=>{soundEnabled=!soundEnabled;initAudio();renderSound();save()});
window.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||document.activeElement.isContentEditable)return;if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();toggleTimer()}else if(e.key.toLowerCase()==='n'){e.preventDefault();showQuestion()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
localize();
