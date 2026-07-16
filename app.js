import { firebaseConfig } from './firebase-config.js';

const profiles = {
  richard: { name:'Richard', kicker:'DISCIPLINE BUILDS FREEDOM', title:'Show up for yourself today.', text:'Small wins count. Check off what matters and keep moving.' },
  alexis: { name:'Alexis', kicker:'GROW GENTLY, SHINE BRIGHTLY', title:'You are capable of beautiful progress.', text:'Celebrate every step. Consistency can be soft, joyful, and powerful.' }
};

const state = { profile:'richard', data:{ richard:{goals:[],notes:''}, alexis:{goals:[],notes:''} }, cloud:false, db:null, unsub:null };
const $ = (id)=>document.getElementById(id);
const els = { goalList:$('goalList'), empty:$('emptyGoals'), notes:$('notes'), form:$('goalForm'), input:$('goalInput'), category:$('goalCategory'), sync:$('syncStatus') };
const storageKey = 'together-accountability-v1';
const settingsKey = 'together-settings-v1';

function loadLocal(){ try{ const saved=JSON.parse(localStorage.getItem(storageKey)); if(saved) state.data={...state.data,...saved}; }catch{} }
function saveLocal(){ localStorage.setItem(storageKey,JSON.stringify(state.data)); }
function settings(){ try{return JSON.parse(localStorage.getItem(settingsKey))||{}}catch{return{}} }
function id(){ return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2); }

async function initCloud(){
  if(!firebaseConfig.apiKey || !firebaseConfig.projectId){ els.sync.textContent='Local mode'; return; }
  try{
    const [{initializeApp},{getFirestore,doc,onSnapshot,setDoc}] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
    ]);
    const app=initializeApp(firebaseConfig); state.db=getFirestore(app); state.cloud={doc,onSnapshot,setDoc};
    subscribeRoom();
  }catch(err){ console.error(err); els.sync.textContent='Local mode'; }
}
function subscribeRoom(){
  if(!state.cloud) return; if(state.unsub) state.unsub();
  const room=(settings().roomCode||'richard-alexis').replace(/[^a-zA-Z0-9_-]/g,'-');
  const ref=state.cloud.doc(state.db,'accountabilityRooms',room);
  state.unsub=state.cloud.onSnapshot(ref,(snap)=>{
    if(snap.exists()){ const d=snap.data(); if(d.profiles) state.data={...state.data,...d.profiles}; render(); }
    else sync();
    els.sync.textContent='Live sync on';
  },()=>{els.sync.textContent='Sync error';});
}
async function sync(){
  saveLocal();
  if(state.cloud){
    const room=(settings().roomCode||'richard-alexis').replace(/[^a-zA-Z0-9_-]/g,'-');
    await state.cloud.setDoc(state.cloud.doc(state.db,'accountabilityRooms',room),{profiles:state.data,updatedAt:new Date().toISOString()},{merge:true});
  }
}
function render(){
  const p=profiles[state.profile], d=state.data[state.profile]; document.body.dataset.profile=state.profile;
  document.querySelectorAll('.profile-tab').forEach(b=>b.classList.toggle('active',b.dataset.profile===state.profile));
  $('heroKicker').textContent=p.kicker; $('heroTitle').textContent=p.title; $('heroText').textContent=p.text; els.notes.value=d.notes||'';
  els.goalList.innerHTML='';
  d.goals.forEach(g=>{
    const row=document.createElement('div'); row.className='goal-item'+(g.completed?' completed':'');
    row.innerHTML=`<input class="goal-check" type="checkbox" ${g.completed?'checked':''} aria-label="Complete goal"><div><div class="goal-title"></div><div class="goal-meta"></div></div><button class="delete-btn" aria-label="Delete goal">✕</button>`;
    row.querySelector('.goal-title').textContent=g.title; row.querySelector('.goal-meta').textContent=`${g.category} • ${g.completed?'Completed':'In progress'}`;
    row.querySelector('.goal-check').addEventListener('change',async e=>{g.completed=e.target.checked;g.completedAt=g.completed?new Date().toISOString():null;await sync();render();});
    row.querySelector('.delete-btn').addEventListener('click',async()=>{d.goals=d.goals.filter(x=>x.id!==g.id);await sync();render();});
    els.goalList.appendChild(row);
  });
  els.empty.classList.toggle('hidden',d.goals.length>0);
  const done=d.goals.filter(g=>g.completed).length,total=d.goals.length,pct=total?Math.round(done/total*100):0;
  $('totalGoals').textContent=total;$('completedGoals').textContent=done;$('openGoals').textContent=total-done;$('progressPercent').textContent=pct+'%';$('progressRing').style.setProperty('--progress',pct);
  $('supportCopy').textContent=state.profile==='alexis'?'Let Richard know when you complete a goal or need encouragement.':'Let Alexis know when you complete a goal or need encouragement.';
}

document.querySelectorAll('.profile-tab').forEach(b=>b.addEventListener('click',()=>{state.profile=b.dataset.profile;render();}));
$('addGoalBtn').addEventListener('click',()=>{els.form.classList.remove('hidden');els.input.focus();});
$('cancelGoalBtn').addEventListener('click',()=>els.form.classList.add('hidden'));
els.form.addEventListener('submit',async e=>{e.preventDefault();const title=els.input.value.trim();if(!title)return;state.data[state.profile].goals.unshift({id:id(),title,category:els.category.value,completed:false,createdAt:new Date().toISOString()});els.input.value='';els.form.classList.add('hidden');await sync();render();});
let noteTimer; els.notes.addEventListener('input',()=>{state.data[state.profile].notes=els.notes.value;clearTimeout(noteTimer);noteTimer=setTimeout(async()=>{await sync();$('noteSaved').classList.add('show');setTimeout(()=>$('noteSaved').classList.remove('show'),1200)},450)});
$('textPartnerBtn').addEventListener('click',()=>{const s=settings();const partner=state.profile==='richard'?'alexis':'richard';const number=(s[partner+'Phone']||'').replace(/\D/g,'');const d=state.data[state.profile],done=d.goals.filter(g=>g.completed);const latest=done[0];const msg=latest?`Hey ${profiles[partner].name}! I completed “${latest.title}” in our accountability app ✅`:`Hey ${profiles[partner].name}! Checking in from our accountability app. I’m working on my goals today 💪`;if(!number){$('settingsDialog').showModal();return;}window.location.href=`sms:${number}?&body=${encodeURIComponent(msg)}`;});
$('settingsBtn').addEventListener('click',()=>{const s=settings();$('richardPhone').value=s.richardPhone||'';$('alexisPhone').value=s.alexisPhone||'';$('roomCode').value=s.roomCode||'richard-alexis';$('settingsDialog').showModal();});
$('saveSettingsBtn').addEventListener('click',()=>{localStorage.setItem(settingsKey,JSON.stringify({richardPhone:$('richardPhone').value,alexisPhone:$('alexisPhone').value,roomCode:$('roomCode').value.trim()||'richard-alexis'}));setTimeout(subscribeRoom,0)});

loadLocal();render();initCloud();
