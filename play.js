const $=id=>document.getElementById(id),tau=Math.PI*2,white='#fff9dc',gold='#ffce4a',mint='#56ffdc',ink='#16122f'
let play=false,idx=0,diff=1,unlocked=0
try{unlocked=Math.min(5,+localStorage.bayCleared||0);idx=Math.min(4,unlocked)}catch{}
const names=['The missing map','Midnight circuit','Courier run','Lose the tail','The last vault']
function menu(){
 active=play=false
 for(let id of ['game','hud','hint','controls','radar'])$(id).hidden=true
 $('menu').hidden=false
 $('subtitle').textContent='0'+(idx+1)+'  /  '+names[idx]
 $('start').textContent='▶  PLAY MISSION 0'+(idx+1)
 $('nodes').replaceChildren()
 names.forEach((name,i)=>{
 let b=document.createElement('button')
 b.className=i===idx?'picked':i>unlocked?'locked':''
 b.title=name;b.ariaLabel=name
 b.textContent=i>unlocked?'◆':i<unlocked?'✓':'0'+(i+1)
 b.onclick=()=>{if(i>unlocked)return modal(name,'Finish mission 0'+i+' to unlock this one.','Got it',()=>{});idx=i;menu()}
 $('nodes').append(b)
 })
}
function modal(title,msg,label,action,back=false){
let box=$('box');box.children[0].textContent=title;box.children[1].innerHTML=msg;let wrap=box.children[2];wrap.replaceChildren()
function btn(t,f,cl){let b=document.createElement('button');b.className=cl;b.textContent=t;b.onclick=()=>{box.close();f()};wrap.append(b)}
btn(label,action,'primary');if(back)btn('Mission map',menu,'');box.showModal()}
$('box').oncancel=e=>{if(play)e.preventDefault()}
let audio,on=true
function sound(){ $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19"/>'+(on?'':'<path d="M2 2L22 22"/>')+'</svg>'}
function ping(f){try{if(!on)return;audio??=new AudioContext();let a=audio.createOscillator(),b=audio.createGain();a.frequency.value=f;a.type='triangle';b.gain.setValueAtTime(.15,audio.currentTime);b.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.22);a.connect(b).connect(audio.destination);a.start();a.stop(audio.currentTime+.23)}catch{}}
$('sound').onclick=()=>{on=!on;sound();ping(660)}
function choose(i){diff=i;[...$('choices').children].forEach((b,j)=>{b.className=i==j?'on':'';b.setAttribute('aria-pressed',i==j)})}
;[...$('choices').children].forEach((b,i)=>b.onclick=()=>{choose(i);ping(400+i*120)})
