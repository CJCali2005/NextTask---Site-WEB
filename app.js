/* NextTask — application mobile-first, local-first avec options cloud et IA */
const STORAGE_KEY = "nexttask.complete.v1";
const DAY_NAMES = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const DAY_SHORT = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const uid = () => (globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);
const isoDate = value => { const d=value instanceof Date?value:parseDate(value); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const parseDate = s => new Date(`${s}T12:00:00`);
const todayISO = () => isoDate(new Date());
const addDays = (value, amount) => { const d=parseDate(value); d.setDate(d.getDate()+amount); return isoDate(d); };
const dayKey = date => parseDate(date).getDay();
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const timeToMinutes = value => { const [h,m] = String(value || "00:00").split(":").map(Number); return h*60+m; };
const dateLabel = value => value ? parseDate(value).toLocaleDateString("fr-CH",{day:"numeric",month:"short"}) : "Sans date";
const weekStart = date => { const d=parseDate(isoDate(date)); d.setDate(d.getDate()-((d.getDay()+6)%7)); return d; };
const startOfWeekISO = date => isoDate(weekStart(date));
const weekDays = anchor => Array.from({length:7},(_,i)=>addDays(startOfWeekISO(anchor),i));
const defaultAvailability = () => Object.fromEntries([0,1,2,3,4,5,6].map(day=>[day,{enabled:day>=1&&day<=5,start:"17:00",end:"20:00"}]));
const makeMember = (id,name,role="member") => ({id,name,role,availability:defaultAvailability(),preferences:[],color:["mint","purple","blue","gold"][Math.floor(Math.random()*4)]});
const DEFAULT_ROOM_DEFS = [
  ["room-bedroom","Chambre","🛏️"], ["room-guest-bedroom","Chambre d'amis","🛌"],
  ["room-kid-bedroom","Chambre enfant","🧸"], ["room-dressing","Dressing","👚"],
  ["room-kitchen","Cuisine","🍳"], ["room-pantry","Cellier / garde-manger","🥫"],
  ["room-dining","Salle à manger","🍽️"], ["room-living","Salon","🛋️"],
  ["room-playroom","Salle de jeux","🧩"], ["room-bath","Salle de bain","🚿"],
  ["room-toilet","Toilettes","🚽"], ["room-entry","Entrée","🚪"],
  ["room-hall","Couloir","🚶"], ["room-office","Bureau","💻"],
  ["room-library","Bibliothèque","📚"], ["room-laundry","Buanderie","🧺"],
  ["room-garage","Garage","🚗"], ["room-cellar","Cave","📦"],
  ["room-attic","Grenier","🗃️"], ["room-stairs","Escalier","🪜"],
  ["room-balcony","Balcon","🪴"], ["room-terrace","Terrasse","☀️"],
  ["room-garden","Jardin","🌿"], ["room-workshop","Atelier","🛠️"],
  ["room-gym","Salle de sport","🏋️"], ["room-utility","Local technique","⚙️"]
];
const PRIMARY_WEEKLY_TASKS = [
  {key:"bath",name:"Nettoyer la salle de bain",roomId:"room-bath",description:"Nettoyer le lavabo, le miroir, la douche et les surfaces accessibles.",duration:25,day:1,time:"17:30"},
  {key:"toilet",name:"Nettoyer les toilettes",roomId:"room-toilet",description:"Nettoyer la cuvette, le lavabo et les points de contact.",duration:15,day:2,time:"18:00"},
  {key:"vacuum",name:"Aspirer les sols",roomId:"room-living",description:"Aspirer le salon, les chambres et les zones de passage.",duration:30,day:2,time:"18:30"},
  {key:"kitchen",name:"Nettoyer la cuisine",roomId:"room-kitchen",description:"Nettoyer les plans de travail, l'évier, la plaque et la table.",duration:25,day:3,time:"18:00"},
  {key:"beds",name:"Changer les draps",roomId:"room-bedroom",description:"Changer les draps et aérer les chambres.",duration:20,day:3,time:"18:30"},
  {key:"floors",name:"Laver les sols",roomId:"room-hall",description:"Laver les sols de la cuisine, de l'entrée et des pièces de passage.",duration:25,day:4,time:"18:00"},
  {key:"dust",name:"Dépoussiérer les pièces de vie",roomId:"room-dining",description:"Dépoussiérer les meubles et nettoyer la table de la salle à manger.",duration:20,day:5,time:"17:30"},
  {key:"laundry",name:"Faire le tour du linge",roomId:"room-laundry",description:"Lancer ou étendre une lessive, plier le linge sec et le ranger.",duration:30,day:6,time:"10:00"},
  {key:"waste",name:"Sortir les poubelles et le recyclage",roomId:"room-entry",description:"Vérifier les poubelles, trier et sortir les sacs nécessaires.",duration:10,day:6,time:"10:45"},
  {key:"tidy",name:"Ranger l'entrée et le couloir",roomId:"room-entry",description:"Ranger les chaussures, manteaux et objets dans les zones de passage.",duration:15,day:0,time:"17:00"}
];
const PERIODIC_ROOM_TASKS = [
  {name:"Nettoyer le réfrigérateur",roomId:"room-kitchen",description:"Vérifier les aliments et nettoyer les étagères accessibles.",duration:25},
  {name:"Nettoyer les vitres du salon",roomId:"room-living",description:"Nettoyer les vitres accessibles et les rebords.",duration:25},
  {name:"Trier une partie du dressing",roomId:"room-dressing",description:"Trier une petite zone et ranger les vêtements.",duration:25},
  {name:"Dépoussiérer le bureau",roomId:"room-office",description:"Nettoyer le bureau, les étagères et les surfaces.",duration:20},
  {name:"Ranger la chambre d'amis",roomId:"room-guest-bedroom",description:"Aérer, dépoussiérer et remettre la pièce en ordre.",duration:20},
  {name:"Ranger la chambre enfant",roomId:"room-kid-bedroom",description:"Ranger les jouets et remettre les vêtements à leur place.",duration:20},
  {name:"Ranger la salle de jeux",roomId:"room-playroom",description:"Trier les jeux et remettre les objets à leur place.",duration:20},
  {name:"Trier le cellier",roomId:"room-pantry",description:"Ranger les provisions et nettoyer une étagère.",duration:20},
  {name:"Dépoussiérer la bibliothèque",roomId:"room-library",description:"Dépoussiérer les étagères et remettre les livres en ordre.",duration:20},
  {name:"Nettoyer les appareils de buanderie",roomId:"room-laundry",description:"Nettoyer les surfaces extérieures et vérifier le bac à lessive.",duration:20},
  {name:"Balayer le garage",roomId:"room-garage",description:"Balayer une zone et remettre les objets à leur place.",duration:25},
  {name:"Ranger un espace de la cave",roomId:"room-cellar",description:"Trier une petite zone et dégager le passage.",duration:20},
  {name:"Trier une zone du grenier",roomId:"room-attic",description:"Ranger quelques objets et dépoussiérer une zone accessible.",duration:25},
  {name:"Nettoyer l'escalier",roomId:"room-stairs",description:"Aspirer les marches et nettoyer la rampe.",duration:15},
  {name:"Balayer le balcon",roomId:"room-balcony",description:"Balayer le sol et nettoyer les surfaces extérieures accessibles.",duration:15},
  {name:"Entretenir la terrasse",roomId:"room-terrace",description:"Ranger les meubles et balayer la terrasse.",duration:20},
  {name:"Entretenir le jardin",roomId:"room-garden",description:"Ramasser les petits déchets et entretenir une zone du jardin.",duration:30},
  {name:"Ranger l'atelier",roomId:"room-workshop",description:"Ranger les outils et nettoyer le plan de travail.",duration:20},
  {name:"Nettoyer le matériel de sport",roomId:"room-gym",description:"Essuyer les surfaces et ranger le matériel après usage.",duration:15},
  {name:"Vérifier le local technique",roomId:"room-utility",description:"Faire un contrôle visuel et dépoussiérer les surfaces accessibles sans toucher aux installations.",duration:10},
  {name:"Ranger le couloir",roomId:"room-hall",description:"Dégager le passage et remettre les objets à leur place.",duration:10}
];
function buildSeedTasks(rooms,members){
  const tasks=[],today=todayISO(),endDate="2027-12-31",base=parseDate(today);
  const monday=addDays(today,-((base.getDay()+6)%7));
  let week=0;
  while(addDays(monday,week*7)<=endDate){
    PRIMARY_WEEKLY_TASKS.forEach((def,index)=>{
      const date=addDays(monday,week*7+def.day);
      if(date<today||date>endDate)return;
      tasks.push({id:`seed-p-${def.key}-${date}`,seriesId:`seed-weekly-${def.key}`,recurrenceDay:parseDate(date).getDate(),name:def.name,description:def.description,roomId:def.roomId,priority:index===0||index===1?"high":"medium",duration:def.duration,date,time:def.time,assigneeId:members.length?members[(week+index)%members.length].id:null,done:false,recurrence:"weekly",suggestionTier:"primary",subtasks:[],createdAt:today});
    });
    const periodic=PERIODIC_ROOM_TASKS[week%PERIODIC_ROOM_TASKS.length];
    const extraDate=addDays(monday,week*7+(week%2?4:5));
    if(extraDate>=today&&extraDate<=endDate&&rooms.some(r=>r.id===periodic.roomId)){
      tasks.push({id:`seed-extra-${week}-${extraDate}`,name:periodic.name,description:periodic.description,roomId:periodic.roomId,priority:"low",duration:periodic.duration,date:extraDate,time:"16:00",assigneeId:members.length?members[(week+1)%members.length].id:null,done:false,recurrence:"none",suggestionTier:"secondary-scheduled",subtasks:[],createdAt:today});
    }
    week++;
  }
  return tasks;
}
const demoInitial = () => {
  const members=[makeMember("me","Giulian","admin"),makeMember("member-2","Membre 2"),makeMember("member-3","Membre 3")];
  members[1].availability[1].start="18:00";members[1].availability[2].start="18:00";members[1].availability[3].enabled=false;members[1].preferences=["room-kitchen","room-living"];
  members[2].availability[2].enabled=false;members[2].availability[4].enabled=false;members[2].availability[6].enabled=true;members[2].availability[6].start="10:00";members[2].availability[6].end="14:00";members[2].preferences=["room-bedroom","room-bath"];
  const rooms=DEFAULT_ROOM_DEFS.map(([id,name,emoji],i)=>({id,name,emoji,tagId:null,createdAt:todayISO(),lastTouchedAt:addDays(todayISO(),-((i%6)+1))}));
  const tasks=buildSeedTasks(rooms,members);
  return {profile:{id:"me",name:"Giulian"},family:{name:"Ma famille",inviteCode:"NT-"+Math.random().toString(36).slice(2,8).toUpperCase()},members,rooms,tasks,dismissedSuggestions:[],meta:{createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),demoSeedVersion:3}};
};
function mergeRoomCatalog(savedRooms,freshRooms){
  const merged=[...(savedRooms||[])];
  const key=name=>String(name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  for(const room of freshRooms){if(!merged.some(existing=>key(existing.name)===key(room.name)))merged.push(room);}
  return merged;
}
function loadState(){
  try{
    const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));
    if(saved&&Array.isArray(saved.tasks)&&Array.isArray(saved.rooms)){
      const version=Number(saved.meta?.demoSeedVersion||0);
      if(version<3){
        const fresh=demoInitial();
        fresh.profile=saved.profile||fresh.profile;fresh.family=saved.family||fresh.family;
        fresh.members=saved.members?.length?saved.members:fresh.members;
        fresh.rooms=mergeRoomCatalog(saved.rooms,fresh.rooms);
        const freshRoomNames=new Map(demoInitial().rooms.map(r=>[r.id,r.name]));
        const roomKey=name=>String(name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
        fresh.tasks=buildSeedTasks(fresh.rooms,fresh.members).map(t=>{const name=freshRoomNames.get(t.roomId);const room=fresh.rooms.find(r=>roomKey(r.name)===roomKey(name));return {...t,roomId:room?.id||t.roomId};});
        const oldDemoIds=new Set(["task-1","task-2","task-3","task-4","task-5"]);
        const oldDemoNames=new Set(["Faire les courses","Ranger les vêtements","Préparer le petit déjeuner","Nettoyer le salon","Changer les draps"]);
        const isOldGenerated=t=>String(t.seriesId||t.id||"").startsWith("weekly-")||String(t.id||"").startsWith("weekly-")||(oldDemoIds.has(String(t.id))&&oldDemoNames.has(String(t.name||"")));
        const customTasks=saved.tasks.filter(t=>!isOldGenerated(t));
        fresh.tasks.push(...customTasks);
        fresh.dismissedSuggestions=saved.dismissedSuggestions||[];
        fresh.meta={...(saved.meta||{}),createdAt:saved.meta?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString(),demoSeedVersion:3};
        return normalizeState(fresh);
      }
      return normalizeState(saved);
    }
    const legacy=JSON.parse(localStorage.getItem("nexttask.demo.v1"));
    const fresh=demoInitial();
    if(legacy){
      fresh.rooms=mergeRoomCatalog((legacy.rooms||[]).map(r=>({...r,id:r.id||uid(),tagId:null,createdAt:todayISO(),lastTouchedAt:r.lastTouchedAt||addDays(todayISO(),-3)})),fresh.rooms);
      fresh.tasks=(legacy.tasks||[]).map(t=>({...t,id:String(t.id??uid()),roomId:fresh.rooms.find(r=>r.name===(t.room||t.roomName))?.id||fresh.rooms[0]?.id,time:t.time||"18:00",date:t.date||todayISO(),assigneeId:t.assigneeId||null,createdAt:t.createdAt||todayISO(),subtasks:(t.subtasks||[]).map(st=>({...st,id:String(st.id??uid())}))}));
    }
    return fresh;
  }catch{return demoInitial();}
}
function pruneCompletedHistory(s){
  const cutoff=addDays(todayISO(),-30);
  s.tasks=(s.tasks||[]).filter(task=>{if(!task.done)return true;const completed=(task.completedAt||task.date||todayISO()).slice(0,10);return completed>=cutoff;});
  return s;
}
function normalizeState(s){
  s.profile ||= {id:"me",name:"Giulian"}; s.family ||= {name:"Ma famille",inviteCode:"NT-LOCAL"};
  s.members=Array.isArray(s.members)&&s.members.length?s.members:[makeMember("me",s.profile.name||"Moi","admin")];
  s.members=s.members.map(m=>({...makeMember(m.id||uid(),m.name||"Membre",m.role||"member"),...m,availability:m.availability||defaultAvailability(),preferences:m.preferences||[]}));
  s.rooms=(s.rooms||[]).map(r=>({...r,id:r.id||uid(),tagId:r.tagId||null,createdAt:r.createdAt||todayISO(),lastTouchedAt:r.lastTouchedAt||addDays(todayISO(),-3)}));
  s.tasks=(s.tasks||[]).map(t=>({...t,id:String(t.id??uid()),roomId:s.rooms.some(r=>r.id===t.roomId)?t.roomId:(s.rooms.find(r=>r.name===t.room)?.id||s.rooms[0]?.id),assigneeId:t.assigneeId||null,date:t.date||todayISO(),time:t.time||"18:00",createdAt:t.createdAt||todayISO(),subtasks:(t.subtasks||[]).map(st=>({...st,id:String(st.id??uid())}))}));
  s.dismissedSuggestions ||= []; s.meta ||= {createdAt:new Date().toISOString()}; s.meta.demoSeedVersion=Math.max(Number(s.meta.demoSeedVersion||0),3); return pruneCompletedHistory(s);
}
let state=loadState();
let currentFilter="todo", editingId=null, subtaskDraft=[], expandedTaskId=null;
let chatHistory=[];
let selectedDate=todayISO(), calendarAnchor=new Date(), activeRoomId=null, latestSuggestions=[];
let currentDistribution=[];
let pendingRemoveMemberId=null;
let pendingFutureCompletion=null;
let chatBusy=false;
let lastLocalFocus={memberId:null,roomId:null,taskId:null};
const $=selector=>document.querySelector(selector); const $$=selector=>[...document.querySelectorAll(selector)];
function saveLocal(){state.meta.updatedAt=new Date().toISOString();localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}
function save(){saveLocal();window.NextTaskCloud?.saveData?.(state).catch?.(error=>{console.warn("Cloud save:",error);setSync("Local",false);});}
function setSync(label,online=false){const el=$("#syncStatus");if(el){el.textContent=`● ${label}`;el.classList.toggle("online",online);}}
let toastTimer; function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2500);}
function roomById(id){return state.rooms.find(r=>r.id===id)||state.rooms[0]||{name:"Sans pièce",emoji:"📦"};}
function memberById(id){return state.members.find(m=>m.id===id)||null;}
function memberName(id){return memberById(id)?.name||"Non attribuée";}
function taskSort(a,b){return (a.date||"9999").localeCompare(b.date||"9999")||(a.time||"23:59").localeCompare(b.time||"23:59")||(a.priority==="high"?-1:1);}
function taskCard(t){
  const room=roomById(t.roomId), steps=t.subtasks||[], finished=steps.filter(s=>s.done).length, expanded=expandedTaskId===t.id;
  const progress=steps.length?Math.round(finished/steps.length*100):0;
  const checklist=expanded&&steps.length?`<div class="task-subtask-area">${steps.map(step=>`<button type="button" class="subtask-check-row ${step.done?"checked":""}" data-subtask-toggle="${esc(step.id)}" aria-pressed="${!!step.done}"><span class="subtask-check-mark">${step.done?"✓":""}</span><span>${esc(step.text)}</span></button>`).join("")}</div>`:"";
  const due=t.date<todayISO()&&!t.done?`<span class="event-overdue"> · En retard</span>`:"";
  return `<article class="task-card ${t.done?"done":""}" data-id="${esc(t.id)}"><button class="task-check" data-action="toggle" aria-label="${t.done?"Marquer à faire":"Terminer"}">${t.done?"✓":""}</button><div class="task-main"><div class="task-name">${esc(t.name)}</div><div class="task-meta">${room.emoji} ${esc(room.name)} · ${Number(t.duration)||0} min · ${dateLabel(t.date)} à ${esc(t.time||"18:00")}${t.recurrence&&t.recurrence!=="none"?" · ↻":""}${due}</div>${steps.length?`<div class="task-subtask-progress"><span>${finished}/${steps.length} étapes</span><span class="mini-progress"><span style="width:${progress}%"></span></span></div><button type="button" class="subtask-expand" data-expand-subtasks="${esc(t.id)}">${expanded?"Masquer":"Voir"} les étapes <span>${expanded?"−":"+"}</span></button>`:""}<div class="task-meta task-assignee"><i class="task-assignee-dot"></i>${esc(memberName(t.assigneeId))}</div></div><span class="priority-dot ${esc(t.priority)}" title="${esc(t.priority)}"></span><button class="task-more" data-action="edit" aria-label="Modifier la tâche">···</button>${checklist}</article>`;
}
function nextRecurrenceDate(value,frequency,anchorDay=null){const d=parseDate(value||todayISO());if(frequency==="daily")d.setDate(d.getDate()+1);else if(frequency==="weekly")d.setDate(d.getDate()+7);else if(frequency==="monthly"){const day=anchorDay||d.getDate();d.setDate(1);d.setMonth(d.getMonth()+1);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));}return isoDate(d);}
function createNextOccurrence(task){if(!task.recurrence||task.recurrence==="none")return false;const seriesId=task.seriesId||task.id;const recurrenceDay=task.recurrenceDay||parseDate(task.date||todayISO()).getDate();const date=nextRecurrenceDate(task.date,task.recurrence,recurrenceDay);if(state.tasks.some(t=>t.seriesId===seriesId&&t.date===date))return false;task.seriesId=seriesId;task.recurrenceDay=recurrenceDay;state.tasks.push({...task,id:uid(),seriesId,recurrenceDay,generatedFromId:task.id,date,done:false,completedAt:null,subtasks:(task.subtasks||[]).map(s=>({...s,id:uid(),done:false})),createdAt:todayISO()});return true;}
function removePendingOccurrence(task){state.tasks=state.tasks.filter(t=>!(t.generatedFromId===task.id&&!t.done));}
function renderDate(){const d=new Date();$("#todayLabel").textContent=d.toLocaleDateString("fr-CH",{weekday:"long",day:"numeric",month:"long"}).toUpperCase();$("#dateDay").textContent=String(d.getDate()).padStart(2,"0");$("#dateMonth").textContent=d.toLocaleDateString("fr-CH",{month:"short"}).toUpperCase().replace(".","");$("#greeting").textContent=`Bonjour ${state.profile.name||"!"} !`;$("#profileBtn").setAttribute("aria-label",`Ouvrir le profil de ${state.profile.name||"mon compte"}`);}
function renderProgress(){const todays=state.tasks.filter(t=>t.date===todayISO());const done=todays.filter(t=>t.done).length,pct=todays.length?Math.round(done/todays.length*100):0;$("#progressPercent").textContent=pct+"%";$("#progressFill").style.width=pct+"%";$("#progressCount").textContent=`${done} terminée${done>1?"s":""}`;$("#remainingCount").textContent=`${todays.length-done} restante${todays.length-done>1?"s":""}`;}
function statsForWeek(anchor=new Date()){const days=weekDays(anchor);return days.map(date=>({date,total:state.tasks.filter(t=>t.date===date).length,done:state.tasks.filter(t=>t.date===date&&t.done).length,minutes:state.tasks.filter(t=>t.date===date&&t.done).reduce((n,t)=>n+(Number(t.duration)||0),0)}));}
function renderQuickStats(){const week=statsForWeek();const done=week.reduce((n,d)=>n+d.done,0),minutes=week.reduce((n,d)=>n+d.minutes,0),pending=state.tasks.filter(t=>!t.done&&t.date<todayISO()).length;$("#quickStats").innerHTML=`<div class="quick-stat"><b>${done}</b><span>Tâches terminées / semaine</span></div><div class="quick-stat"><b>${Math.round(minutes/60*10)/10} h</b><span>Temps accompli</span></div><div class="quick-stat"><b>${pending}</b><span>En retard</span></div>`;}
function renderWeeklyMini(){const week=statsForWeek();const max=Math.max(1,...week.map(d=>d.done));$("#homeWeekly").innerHTML=week.map(d=>`<div class="weekly-mini-day"><span>${DAY_SHORT[dayKey(d.date)]}</span><div class="weekly-mini-bar"><i style="height:${Math.max(4,d.done/max*100)}%"></i></div><b>${d.done}</b></div>`).join("");}
function latestRoomTouch(room){const done=state.tasks.filter(t=>t.roomId===room.id&&t.done).map(t=>t.completedAt?new Date(t.completedAt).toISOString().slice(0,10):t.date).filter(Boolean).sort().at(-1);return done||room.lastTouchedAt||room.createdAt||todayISO();}
function generateSuggestions(){
  const monday=startOfWeekISO(new Date()),sunday=addDays(monday,6),weekKey=monday;
  const dismissed=new Set(state.dismissedSuggestions||[]);
  const allPrimary=state.tasks.filter(t=>!t.done&&t.recurrence==="weekly"&&t.date>=monday&&t.date<=sunday).sort(taskSort);
  const primary=allPrimary.filter(t=>!dismissed.has(`primary-${t.id}`));
  const suggestions=primary.slice(0,4).map(task=>({
    id:`primary-${task.id}`,title:task.name,text:`Tâche principale hebdomadaire · ${dateLabel(task.date)} · ${task.duration||20} min.`,roomId:task.roomId,duration:task.duration,priority:task.priority,sourceTask:task,tier:"primary"
  }));
  // Les tâches secondaires n'apparaissent que lorsque presque toutes les tâches hebdomadaires principales sont faites.
  if(allPrimary.length<=2){
    const today=todayISO(),lookAhead=addDays(today,45);
    const secondary=PERIODIC_ROOM_TASKS.filter(candidate=>{
      if(!state.rooms.some(room=>room.id===candidate.roomId))return false;
      const sameTask=state.tasks.some(task=>normalizeIntentText(task.name)===normalizeIntentText(candidate.name)&&task.date>=today&&task.date<=lookAhead);
      const id=`secondary-${normalizeIntentText(candidate.name).replace(/\s+/g,"-")}-${weekKey}`;
      return !sameTask&&!dismissed.has(id);
    }).slice(0,2);
    secondary.forEach(candidate=>{
      const id=`secondary-${normalizeIntentText(candidate.name).replace(/\s+/g,"-")}-${weekKey}`;
      suggestions.push({id,title:candidate.name,text:`Suggestion complémentaire facultative · ${candidate.duration} min. Elle sera ajoutée au planning uniquement si tu l'acceptes.`,roomId:candidate.roomId,duration:candidate.duration,priority:"low",sourceTask:null,tier:"secondary",description:candidate.description});
    });
  }
  return suggestions;
}
function suggestionActionHTML(s){
  const action=s.tier==="secondary"?`<button class="button button-primary button-small" data-ai-add="${esc(s.id)}">Ajouter au planning</button>`:`<button class="button button-primary button-small" data-ai-examine="${esc(s.id)}">Examiner</button>`;
  return `<article class="suggestion-item"><span class="ai-pill">✦ ${s.tier==="secondary"?"SECONDAIRE · OPTIONNELLE":"PRINCIPALE · CHAQUE SEMAINE"}</span><h3 style="margin-top:12px">${esc(s.title)}</h3><p>${esc(s.text)}</p><div class="ai-actions">${action}<button class="button button-quiet button-small" data-ai-dismiss="${esc(s.id)}">Ignorer</button></div></article>`;
}
function renderSuggestion(){
  latestSuggestions=generateSuggestions();
  const container=$("#suggestionHomeList");if(!container)return;
  if(!latestSuggestions.length){
    const hasPendingPrimary=state.tasks.some(t=>!t.done&&t.recurrence==="weekly"&&t.date>=startOfWeekISO(new Date())&&t.date<=addDays(startOfWeekISO(new Date()),6));
    container.innerHTML=hasPendingPrimary?'<div class="home-suggestion-empty"><b>Suggestions masquées.</b><p class="muted">Tu as ignoré les tâches principales encore en attente. Tu peux les retrouver dans Tâches.</p><button class="button button-secondary button-small" id="refreshSuggestionsBtn">Réafficher les suggestions</button></div>':'<div class="home-suggestion-empty"><b>Tout est sous contrôle.</b><p class="muted">Les tâches principales de la semaine sont terminées. Aucune suggestion complémentaire n’est nécessaire pour le moment.</p></div>';return;
  }
  const hasSecondary=latestSuggestions.some(s=>s.tier==="secondary");
  const heading=hasSecondary?"Les dernières tâches principales sont presque terminées. Voici quelques idées facultatives.":"Voici les tâches principales récurrentes à suivre cette semaine.";
  container.innerHTML=`<p class="home-suggestion-intro">${heading}</p>${latestSuggestions.slice(0,4).map(s=>`<div class="home-suggestion-row"><div><span class="home-suggestion-type">${s.tier==="secondary"?"SECONDAIRE":"HEBDOMADAIRE"}</span><b>${esc(s.title)}</b><small>${esc(roomById(s.roomId).name)} · ${s.tier==="secondary"?"facultative":dateLabel(s.sourceTask?.date||todayISO())} · ${s.duration||20} min</small></div>${s.tier==="secondary"?`<button class="button button-primary button-small" data-ai-add="${esc(s.id)}">Ajouter</button>`:`<button class="button button-secondary button-small" data-ai-examine="${esc(s.id)}">Voir</button>`}</div>`).join("")}`;
}
function addSecondarySuggestion(id){
  const suggestion=latestSuggestions.find(item=>item.id===id&&item.tier==="secondary");
  if(!suggestion)return;
  const duplicate=state.tasks.some(task=>normalizeIntentText(task.name)===normalizeIntentText(suggestion.title)&&!task.done&&task.date>=todayISO()&&task.date<=addDays(todayISO(),45));
  if(duplicate){toast("Cette tâche est déjà prévue dans ton planning.");renderAll();return;}
  const monday=startOfWeekISO(new Date()),sunday=addDays(monday,6);
  const dates=Array.from({length:7},(_,i)=>addDays(monday,i)).filter(date=>date>=todayISO()&&date<=sunday);
  const date=dates.sort((a,b)=>state.tasks.filter(t=>!t.done&&t.date===a).length-state.tasks.filter(t=>!t.done&&t.date===b).length)[0]||todayISO();
  state.tasks.push({id:uid(),name:suggestion.title,description:suggestion.description||suggestion.text,roomId:suggestion.roomId,priority:"low",duration:suggestion.duration||20,date,time:"18:00",assigneeId:null,done:false,completedAt:null,recurrence:"none",suggestionTier:"secondary-added",subtasks:[],createdAt:todayISO()});
  save();renderAll();toast(`« ${suggestion.title} » a été ajoutée au planning.`);
}
function renderHome(){renderProgress();renderQuickStats();renderWeeklyMini();const items=state.tasks.filter(t=>!t.done).sort(taskSort).slice(0,3);$("#homeTasks").innerHTML=items.length?items.map(taskCard).join(""):`<div class="empty-state">Aucune tâche en attente. Bien joué !</div>`;renderSuggestion();}
function renderTasks(){const items=state.tasks.filter(t=>currentFilter==="todo"?!t.done:t.done).sort(taskSort);$("#allTasks").innerHTML=items.length?items.map(taskCard).join(""):`<div class="empty-state">${currentFilter==="todo"?"Aucune tâche à faire.":"Aucune tâche terminée pour le moment."}</div>`;}
function renderCalendar(){const days=weekDays(calendarAnchor);const start=days[0],end=days[6];$("#weekLabel").textContent=`${parseDate(start).toLocaleDateString("fr-CH",{day:"numeric",month:"short"})} – ${parseDate(end).toLocaleDateString("fr-CH",{day:"numeric",month:"short",year:"numeric"})}`;$("#calendarWeek").innerHTML=`<div class="week-strip">${days.map(d=>{const dt=parseDate(d);return `<button class="day-cell ${d===selectedDate?"selected":""}" data-date="${d}"><span>${dt.toLocaleDateString("fr-CH",{weekday:"short"}).slice(0,2).toUpperCase()}</span><b>${dt.getDate()}</b>${state.tasks.some(t=>t.date===d&&!t.done)?'<i class="day-dot"></i>':'<i></i>'}</button>`}).join("")}</div><div class="calendar-divider"></div><div class="calendar-day-title">${parseDate(selectedDate).toLocaleDateString("fr-CH",{weekday:"long",day:"numeric",month:"long"})}</div>${state.tasks.filter(t=>t.date===selectedDate).sort(taskSort).length?state.tasks.filter(t=>t.date===selectedDate).sort(taskSort).map(t=>`<div class="calendar-event"><span class="event-time">${esc(t.time||"18:00")}<br>${Number(t.duration)||0}m</span><span class="event-bar"></span><div><div class="event-title ${t.done?"muted":""}">${esc(t.name)}</div><div class="event-sub">${roomById(t.roomId).emoji} ${esc(roomById(t.roomId).name)} · ${t.done?"Terminée":"À faire"}</div><div class="event-owner">${esc(memberName(t.assigneeId))}</div></div><button class="task-more" data-calendar-edit="${esc(t.id)}" aria-label="Modifier">···</button></div>`).join(""):'<div class="empty-state">Aucune tâche prévue ce jour-là.</div>'}`;}
function renderAI(){
  const suggestions=generateSuggestions();latestSuggestions=suggestions;
  $("#suggestionCount").textContent=suggestions.length;
  $("#aiSuggestions").innerHTML=suggestions.length?suggestions.map(suggestionActionHTML).join(""):'<div class="empty-state">Aucune suggestion affichée. Réaffiche les suggestions depuis l’accueil pour les retrouver.</div>';
  $("#aiStatus").textContent=window.NextTaskCloud?.isReady?"Les tâches, pièces et disponibilités sont synchronisées. NextAI s'appuie sur ces données pour répondre.":"NextAI fonctionne aussi sans clé API : elle analyse directement les tâches, les dates, les membres, les pièces et les disponibilités enregistrées.";
  $("#aiConnectionNote").textContent=window.NEXTTASK_CONFIG?.aiEnabled?"Mode hybride : réponse IA en ligne avec repli local automatique si le service est indisponible.":"Mode local gratuit : analyse des tâches, des dates, des pièces et des membres. Aucun abonnement ou clé API n'est nécessaire pour les fonctions de base.";
}
function renderRooms(){const select=$("#taskRoom");if(select){const old=select.value;select.innerHTML=state.rooms.map(r=>`<option value="${esc(r.id)}">${r.emoji} ${esc(r.name)}</option>`).join("");if(state.rooms.some(r=>r.id===old))select.value=old;}
  $("#roomsList").innerHTML=state.rooms.map(r=>`<article class="room-card"><span class="room-emoji">${r.emoji}</span><b>${esc(r.name)}</b><small class="room-nfc-state ${r.tagId?"linked":""}">${r.tagId?"Tag NFC associé":"Tag NFC non associé"}</small><div class="room-actions"><button data-room-open="${esc(r.id)}">Ouvrir</button><button class="primary-room-action" data-nfc-write="${esc(r.id)}">${r.tagId?"Réécrire":"Associer NFC"}</button><button class="room-delete" data-room-delete="${esc(r.id)}" aria-label="Supprimer ${esc(r.name)}">×</button></div></article>`).join("")||'<div class="empty-state">Ajoute une pièce pour commencer.</div>';
}
function renderMembers(){const mine=state.members.find(m=>m.id===state.profile.id)||state.members[0];const adminAddButton=$("#adminAddTaskBtn");if(adminAddButton)adminAddButton.hidden=mine?.role!=="admin";$("#familyName").textContent=state.family.name||"Ma famille";$("#familyMeta").textContent=window.NextTaskCloud?.isReady?"Groupe synchronisé · membres connectés":"Groupe local · données sur cet appareil";$("#memberList").innerHTML=state.members.map(m=>{const assigned=state.tasks.filter(t=>t.assigneeId===m.id&&!t.done&&t.date>=todayISO()&&t.date<=addDays(todayISO(),6)).reduce((n,t)=>n+(Number(t.duration)||0),0);return `<div class="member"><span class="member-avatar ${esc(m.color||"mint")}">${esc(m.name.charAt(0).toUpperCase())}</span><div class="member-info"><b>${esc(m.name)}${m.id===state.profile.id?" · Toi":""}</b><small>${m.role==="admin"?"Administrateur":"Membre"}</small></div><div class="member-balance"><b>${Math.round(assigned)} min</b>à faire</div><div class="member-actions"><button data-edit-availability="${esc(m.id)}">Horaires</button>${mine?.role==="admin"?`<button data-member-task="${esc(m.id)}">＋ Attribuer</button>`:""}${m.id!==state.profile.id&&mine?.role==="admin"?`<button class="remove-member" data-remove-member="${esc(m.id)}" aria-label="Retirer ${esc(m.name)}">×</button>`:""}</div></div>`;}).join("");
  const today=dayKey(todayISO());$("#availabilitySummary").innerHTML=state.members.map(m=>{const a=m.availability?.[today];return `<div class="availability-line"><b>${esc(m.name)}</b><span>${a?.enabled?`${esc(a.start)} – ${esc(a.end)}`:"Pas disponible aujourd'hui"}</span></div>`;}).join("");
}
function renderStats(){const week=statsForWeek();const done=state.tasks.filter(t=>t.done).length,total=state.tasks.length,minutes=state.tasks.filter(t=>t.done).reduce((n,t)=>n+(Number(t.duration)||0),0),overdue=state.tasks.filter(t=>!t.done&&t.date<todayISO()).length;$("#statsOverview").innerHTML=[[done,"Tâches terminées"],[total?Math.round(done/total*100):0,"Progression globale %"],[Math.round(minutes/60*10)/10+" h","Temps accompli"],[overdue,"Tâches en retard"]].map(([v,l])=>`<div class="stats-tile"><b>${v}</b><span>${l}</span></div>`).join("");const weeklyTotal=week.reduce((n,d)=>n+d.done,0);$("#weeklyTotal").textContent=`${weeklyTotal} terminée${weeklyTotal>1?"s":""}`;const max=Math.max(1,...week.map(d=>d.done));$("#weeklyChart").innerHTML=week.map(d=>`<div class="chart-col"><div class="chart-bar-wrap"><i class="chart-bar" style="height:${d.done/max*100}%"></i></div><b>${d.done}</b><span>${DAY_SHORT[dayKey(d.date)]}</span></div>`).join("");const memberCounts=state.members.map(m=>({...m,completed:state.tasks.filter(t=>t.assigneeId===m.id&&t.done).length,minutes:state.tasks.filter(t=>t.assigneeId===m.id&&t.done).reduce((n,t)=>n+(Number(t.duration)||0),0)}));const maxCount=Math.max(1,...memberCounts.map(m=>m.completed));$("#memberStats").innerHTML=memberCounts.map(m=>`<div class="member-stat-row"><span class="member-avatar ${esc(m.color||"mint")}">${esc(m.name.charAt(0).toUpperCase())}</span><div class="member-info"><b>${esc(m.name)}</b><small>${m.completed} tâche${m.completed>1?"s":""} · ${m.minutes} min</small><div class="stat-progress"><span style="width:${m.completed/maxCount*100}%"></span></div></div></div>`).join("");const roomCounts=state.rooms.map(r=>({...r,completed:state.tasks.filter(t=>t.roomId===r.id&&t.done).length})).sort((a,b)=>b.completed-a.completed);$("#roomStats").innerHTML=roomCounts.map(r=>`<div class="room-stat-row"><span class="room-emoji">${r.emoji}</span><div class="room-stat-info"><b>${esc(r.name)}</b><small>${r.completed} tâche${r.completed>1?"s":""} terminée${r.completed>1?"s":""}</small></div></div>`).join("");}
function renderRoomFocus(){if(!activeRoomId||$("#roomFocus").hidden)return;const tasks=state.tasks.filter(t=>t.roomId===activeRoomId&&!t.done).sort(taskSort);$("#roomFocusTasks").innerHTML=tasks.length?tasks.map(taskCard).join(""):'<div class="empty-state">Aucune tâche en attente dans cette pièce.</div>';}
function renderAll(){renderDate();renderHome();renderTasks();renderCalendar();renderAI();renderRooms();renderMembers();renderStats();renderRoomFocus();}
function navigate(page){$$('.page').forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));$$('.nav-item').forEach(b=>b.classList.toggle("active",b.dataset.page===page));window.scrollTo({top:0,behavior:"smooth"});}
function fillAssigneeOptions(selected){const select=$("#taskAssignee");select.innerHTML=`<option value="">Non attribuée</option>`+state.members.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("");select.value=selected||"";}
function renderSubtaskDraft(){$("#subtaskDraftList").innerHTML=subtaskDraft.map((s,i)=>`<div class="subtask-draft"><span>${esc(s.text)}</span><button type="button" data-remove-subtask="${i}" aria-label="Supprimer">×</button></div>`).join("")||'<span class="muted">Aucune sous-tâche pour le moment.</span>';$("#subtaskDraftCount").textContent=`${subtaskDraft.length} étape${subtaskDraft.length>1?"s":""}`;}
function openTask(task=null,prefill=null){editingId=task?.id??null;const source=task||prefill||{};subtaskDraft=(source.subtasks||[]).map(s=>({...s}));$("#taskDialogTitle").textContent=task?"Modifier la tâche":"Nouvelle tâche";$("#deleteTaskBtn").hidden=!task;$("#taskName").value=source.name||"";$("#taskDescription").value=source.description||"";renderRooms();$("#taskRoom").value=source.roomId||state.rooms[0]?.id||"";$("#taskPriority").value=source.priority||"medium";$("#taskDate").value=source.date||todayISO();$("#taskTime").value=source.time||"18:00";$("#taskDuration").value=source.duration||20;$("#taskRecurrence").value=source.recurrence||"none";fillAssigneeOptions(source.assigneeId);renderSubtaskDraft();$("#taskDialog").showModal();}
function addSubtaskDraft(){const input=$("#subtaskInput"),text=input.value.trim();if(!text)return;if(subtaskDraft.length>=12){toast("Maximum 12 étapes par tâche.");return;}subtaskDraft.push({id:uid(),text,done:false});input.value="";renderSubtaskDraft();}
function openSuggestion(id){const s=latestSuggestions.find(x=>x.id===id)||generateSuggestions().find(x=>x.id===id);if(!s)return;if(s.sourceTask){openTask(s.sourceTask);$("#taskDate").value=s.sourceTask.date<todayISO()?todayISO():s.sourceTask.date;return;}openTask(null,{name:s.title,description:s.description||s.text,roomId:s.roomId,date:addDays(todayISO(),1),time:"18:00",duration:s.duration,priority:s.priority,recurrence:"none"});}
function completionDelta(task){if(!task?.date)return 0;const delta=(parseDate(task.date)-parseDate(todayISO()))/86400000;return Math.round(delta);}
function canCompleteTask(task,subtaskId=null){
  if(task.done)return true;
  const delta=completionDelta(task);
  if(delta>2){toast("Validation bloquée : cette tâche est prévue dans plus de deux jours. Tu pourras la terminer à partir de demain ou de sa date.");return false;}
  if(delta===1||delta===2){pendingFutureCompletion={taskId:task.id,subtaskId};const label=delta===1?"demain":"après-demain";$("#futureTaskMessage").textContent=`« ${task.name} » est prévue ${label}. Est-ce que tu veux vraiment la marquer comme terminée maintenant ?`;openDialog("futureTaskDialog");return false;}
  return true;
}
function finishTask(task){task.done=true;task.completedAt=new Date().toISOString();const r=roomById(task.roomId);if(r)r.lastTouchedAt=todayISO();createNextOccurrence(task);}
function toggleTaskComplete(task,done,alreadyGuarded=false){if(done&&!alreadyGuarded&&!canCompleteTask(task))return;if(done)finishTask(task);else{task.done=false;task.completedAt=null;removePendingOccurrence(task);}save();renderAll();toast(done?"Tâche terminée !":"Tâche rouverte.");}
function confirmFutureCompletion(){const pending=pendingFutureCompletion;pendingFutureCompletion=null;$("#futureTaskDialog").close();if(!pending)return;const task=state.tasks.find(t=>t.id===pending.taskId);if(!task||task.done)return;if(completionDelta(task)>2){toast("Validation bloquée : la tâche est maintenant trop éloignée.");return;}if(pending.subtaskId){const step=(task.subtasks||[]).find(s=>s.id===pending.subtaskId);if(!step)return;step.done=true;const all=task.subtasks.length>0&&task.subtasks.every(s=>s.done);if(all)finishTask(task);save();renderAll();toast(all?"Tâche terminée !":"Étape mise à jour.");return;}toggleTaskComplete(task,true,true);}
function handleTaskAction(e){const expand=e.target.closest("[data-expand-subtasks]");if(expand){const id=expand.dataset.expandSubtasks;expandedTaskId=expandedTaskId===id?null:id;renderHome();renderTasks();return;}const sub=e.target.closest("[data-subtask-toggle]");if(sub){const card=sub.closest("[data-id]"),task=state.tasks.find(t=>String(t.id)===card?.dataset.id),step=task?.subtasks?.find(s=>String(s.id)===sub.dataset.subtaskToggle);if(!task||!step)return;const willComplete=!step.done&&!task.subtasks.some(s=>s.id!==step.id&&!s.done);if(willComplete&&!task.done&&!canCompleteTask(task,step.id))return;step.done=!step.done;const all=task.subtasks.length>0&&task.subtasks.every(s=>s.done);if(all&&!task.done)toggleTaskComplete(task,true,true);else if(!all&&task.done)toggleTaskComplete(task,false);else{save();renderAll();toast("Étape mise à jour.");}return;}const action=e.target.closest("[data-action]");if(!action)return;const card=action.closest("[data-id]"),task=state.tasks.find(t=>String(t.id)===card?.dataset.id);if(!task)return;if(action.dataset.action==="toggle")toggleTaskComplete(task,!task.done);else if(action.dataset.action==="edit")openTask(task);}
function openAvailability(memberId){const selected=memberById(memberId)||state.members[0];$("#availabilityMember").innerHTML=state.members.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("");$("#availabilityMember").value=selected.id;fillAvailabilityDays(selected);$("#availabilityDialog").showModal();}
function fillAvailabilityDays(member){const container=$("#availabilityDays");container.innerHTML=[1,2,3,4,5,6,0].map(day=>{const a=member.availability?.[day]||{enabled:false,start:"17:00",end:"20:00"};return `<div class="availability-day"><input type="checkbox" data-day-enabled="${day}" ${a.enabled?"checked":""}><b>${DAY_NAMES[day].slice(0,3)}</b><input type="time" data-day-start="${day}" value="${esc(a.start)}" ${a.enabled?"":"disabled"}><input type="time" data-day-end="${day}" value="${esc(a.end)}" ${a.enabled?"":"disabled"}></div>`;}).join("");const pref=$("#memberPreferences");pref.innerHTML=state.rooms.map(r=>`<option value="${esc(r.id)}" ${(member.preferences||[]).includes(r.id)?"selected":""}>${r.emoji} ${esc(r.name)}</option>`).join("");}
function openRoomFocus(roomId){const room=roomById(roomId);activeRoomId=room.id;$("#roomFocusEmoji").textContent=room.emoji;$("#roomFocusTitle").textContent=room.name;$("#roomFocus").hidden=false;renderRoomFocus();}
function getDistribution(){const pending=state.tasks.filter(t=>!t.done&&!t.assigneeId).sort((a,b)=>(a.priority==="high"?-1:1)-(b.priority==="high"?-1:1)||taskSort(a,b));const load=Object.fromEntries(state.members.map(m=>[m.id,state.tasks.filter(t=>t.assigneeId===m.id&&!t.done).reduce((n,t)=>n+(Number(t.duration)||0),0)]));const result=[];for(const task of pending){const day=dayKey(task.date),start=timeToMinutes(task.time||"18:00"),end=start+(Number(task.duration)||20);const candidates=state.members.map(member=>{const available=member.availability?.[day];const withinHours=!!available?.enabled&&start>=timeToMinutes(available.start)&&end<=timeToMinutes(available.end);const conflict=state.tasks.some(t=>!t.done&&t.id!==task.id&&t.assigneeId===member.id&&t.date===task.date&&start<timeToMinutes(t.time||"18:00")+(Number(t.duration)||20)&&end>timeToMinutes(t.time||"18:00"));const fits=withinHours&&!conflict;const preferred=(member.preferences||[]).includes(task.roomId);const capacity=Object.values(member.availability||{}).filter(a=>a.enabled).reduce((n,a)=>n+Math.max(0,timeToMinutes(a.end)-timeToMinutes(a.start)),0)||1;const score=(load[member.id]/capacity)*1000+(preferred?-80:0)+(!withinHours?5000:0)+(conflict?4000:0);return {member,score,fits,preferred,conflict};}).sort((a,b)=>a.score-b.score);const best=candidates[0];if(best){result.push({taskId:task.id,memberId:best.member.id,fits:best.fits,conflict:best.conflict,preferred:best.preferred});load[best.member.id]+=(Number(task.duration)||20);}}
  return result;}
function renderDistribution(items){currentDistribution=items;const container=$("#distributionPreview");if(!items.length){container.innerHTML='<div class="distribution-preview-empty">Toutes les tâches ont déjà un responsable.</div>';return;}const compatible=items.filter(item=>item.fits).length,needsReview=items.length-compatible;container.innerHTML=items.map(item=>{const task=state.tasks.find(t=>t.id===item.taskId),member=memberById(item.memberId);return `<div class="distribution-row"><div class="distribution-person"><b>${esc(task?.name||"Tâche")}</b><br><small>${esc(member?.name||"Membre")} · ${dateLabel(task?.date)}</small></div><span class="distribution-pill">${item.fits?"Disponible":item.conflict?"Conflit horaire":"À confirmer"}</span></div>`;}).join("")+(compatible?`<button class="button button-primary button-small full-width" id="applyDistribution">Valider les ${compatible} attribution${compatible>1?"s":""} disponibles</button>`:'<div class="distribution-preview-empty">Aucune attribution ne respecte les horaires. Modifie les heures ou les disponibilités avant de répartir.</div>')+(needsReview?`<small class="distribution-note">${needsReview} tâche${needsReview>1?"s":""} laissée${needsReview>1?"s":""} sans responsable : horaire ou conflit à vérifier.</small>`:"");}
function applyDistribution(){const applicable=currentDistribution.filter(item=>item.fits);if(!applicable.length){toast("Aucune attribution compatible à appliquer.");return;}applicable.forEach(item=>{const task=state.tasks.find(t=>t.id===item.taskId);if(task)task.assigneeId=item.memberId;});const skipped=currentDistribution.length-applicable.length;save();renderAll();renderDistribution([]);toast(skipped?`${applicable.length} attribution(s) appliquée(s), ${skipped} à revoir.`:"Répartition appliquée.");}
function addChatMessage(text,who){const node=document.createElement("div");node.className=`chat-bubble ${who}`;node.textContent=text;$("#chatMessages").appendChild(node);$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;}
function normalizeIntentText(value){
  return String(value||"").toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’']/g," ").replace(/[^a-z0-9\s/-]/g," ").replace(/\s+/g," ").trim();
}
function editDistance(a,b){
  if(a===b)return 0;if(!a||!b)return Math.max(a.length,b.length);
  const row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){let previous=row[0];row[0]=i;for(let j=1;j<=b.length;j++){const old=row[j];row[j]=Math.min(row[j]+1,row[j-1]+1,previous+(a[i-1]===b[j-1]?0:1));previous=old;}}
  return row[b.length];
}
const AI_STOP_WORDS=new Set(["de","du","des","la","le","les","l","un","une","au","aux","et","a","dans","pour","sur","mon","ma","mes","ton","ta","tes","ce","cette","est","qui","quoi"]);
function fuzzyTokenMatch(token,candidate){return token===candidate||(token.length>=4&&candidate.length>=4&&editDistance(token,candidate)<=1);}
function findNamedEntity(query,items,getName){
  const q=normalizeIntentText(query),tokens=q.split(" ").filter(token=>token&&!AI_STOP_WORDS.has(token));
  const named=items.map(item=>({item,key:normalizeIntentText(getName(item))})).filter(x=>x.key);
  const exact=named.filter(x=>x.key.length>1&&q.includes(x.key)).sort((a,b)=>b.key.length-a.key.length)[0];if(exact)return exact.item;
  let best=null,bestScore=0;
  for(const entry of named){const words=entry.key.split(" ").filter(token=>token&&!AI_STOP_WORDS.has(token));if(!words.length)continue;const matched=words.filter(word=>tokens.some(token=>fuzzyTokenMatch(token,word))).length;const score=matched/words.length;if(score>bestScore){bestScore=score;best=entry.item;}}
  return bestScore>=0.72?best:null;
}
function requestedDateRange(q){
  const today=todayISO(),monday=startOfWeekISO(new Date());
  if(/\b(aujourd hui|aujourdhui|ce jour|pour aujourd hui)\b/.test(q))return {start:today,end:today,label:"aujourd'hui"};
  if(/\b(apres demain|apres-demain)\b/.test(q)){const d=addDays(today,2);return {start:d,end:d,label:"après-demain"};}
  if(/\b(demain|jour prochain)\b/.test(q)){const d=addDays(today,1);return {start:d,end:d,label:"demain"};}
  const inDays=q.match(/\bdans (\d{1,2}) jours?\b/);if(inDays){const d=addDays(today,Math.min(60,Number(inDays[1])));return {start:d,end:d,label:`dans ${inDays[1]} jour(s)`};}
  if(/\b(ce week end|week end|weekend)\b/.test(q)){const day=dayKey(today),sat=addDays(today,(6-day+7)%7);return {start:sat,end:addDays(sat,1),label:"ce week-end"};}
  if(/\b(semaine prochaine|la semaine prochaine)\b/.test(q)){const d=addDays(monday,7);return {start:d,end:addDays(d,6),label:"la semaine prochaine"};}
  if(/\b(cette semaine|de la semaine|pour la semaine|cette semaine ci)\b/.test(q))return {start:today,end:addDays(monday,6),label:"cette semaine"};
  if(/\b(ce mois|ce mois ci)\b/.test(q)){const d=parseDate(today),first=isoDate(new Date(d.getFullYear(),d.getMonth(),1)),last=isoDate(new Date(d.getFullYear(),d.getMonth()+1,0));return {start:today,end:last,label:"d'ici la fin du mois"};}
  if(/\b(mois prochain|le mois prochain)\b/.test(q)){const d=parseDate(today),first=isoDate(new Date(d.getFullYear(),d.getMonth()+1,1)),last=isoDate(new Date(d.getFullYear(),d.getMonth()+2,0));return {start:first,end:last,label:"le mois prochain"};}
  const monthNames={janvier:1,janv:1,fevrier:2,fevr:2,mars:3,avril:4,avr:4,mai:5,juin:6,juillet:7,juil:7,aout:8,septembre:9,sept:9,octobre:10,oct:10,novembre:11,nov:11,decembre:12,dec:12};
  const writtenDate=q.match(/\b(?:le )?(\d{1,2})\s+(janvier|janv|fevrier|fevr|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|octobre|oct|novembre|nov|decembre|dec)(?:\s+(\d{4}))?\b/);
  if(writtenDate){const day=Number(writtenDate[1]),month=monthNames[writtenDate[2]],now=parseDate(today);let year=writtenDate[3]?Number(writtenDate[3]):now.getFullYear();let date=new Date(year,month-1,day);if(date.getDate()!==day||date.getMonth()!==month-1)return null;if(!writtenDate[3]&&date<now)date=new Date(year+1,month-1,day);const d=isoDate(date);return {start:d,end:d,label:`le ${dateLabel(d)}`};}
  const namedMonth=q.match(/\b(?:en|pour|au mois de)\s+(janvier|janv|fevrier|fevr|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|octobre|oct|novembre|nov|decembre|dec)\b/);
  if(namedMonth){const month=monthNames[namedMonth[1]],now=parseDate(today);let year=now.getFullYear();if(month<now.getMonth()+1)year++;const first=isoDate(new Date(year,month-1,1)),last=isoDate(new Date(year,month,0));return {start:first,end:last,label:`en ${namedMonth[1]}`};}
  const explicit=q.match(/\b(?:le )?(\d{1,2})[/.\-](\d{1,2})(?:[/.\-](\d{2,4}))?\b/);
  if(explicit){let year=explicit[3]?Number(explicit[3]):parseDate(today).getFullYear();if(year<100)year+=2000;const d=isoDate(new Date(year,Number(explicit[2])-1,Number(explicit[1])));return {start:d,end:d,label:`le ${dateLabel(d)}`};}
  const weekdays=[[/\b(dimanche|dim)\b/,0],[/\b(lundi|lun)\b/,1],[/\b(mardi|mar)\b/,2],[/\b(mercredi|mer)\b/,3],[/\b(jeudi|jeu)\b/,4],[/\b(vendredi|ven)\b/,5],[/\b(samedi|sam)\b/,6]];
  for(const [pattern,day] of weekdays){if(pattern.test(q)){const delta=(day-dayKey(today)+7)%7,target=addDays(today,delta===0&&/prochain|prochaine/.test(q)?7:delta);return {start:target,end:target,label:dateLabel(target)};}}
  return null;
}
function localAIReply(text){
  let q=normalizeIntentText(text);
  q=q.replace(/\b(sdb)\b/g,"salle de bain").replace(/\b(wc)\b/g,"toilettes").replace(/\b(stp|svp|sil te plait|s il te plait|please|merci d avance)\b/g," ")
    .replace(/\b(menage|corvees?|boulot|taf)\b/g," nettoyage ").replace(/\b(lessive)\b/g,"linge").replace(/\b(poubelles?)\b/g,"dechets")
    .replace(/\b(y a t il|y a|ya|est ce qu il y a|est ce que j ai|j ai)\b/g," existe ")
    .replace(/\b(qui s occupe de|qui est charge de|c est a qui de)\b/g," responsable ").replace(/\s+/g," ").trim();
  const today=todayISO(),range=requestedDateRange(q);
  const pending=state.tasks.filter(t=>!t.done),done=state.tasks.filter(t=>t.done);
  const overdue=pending.filter(t=>t.date<today).sort(taskSort);
  const matchedMember=findNamedEntity(q,state.members,m=>m.name);
  const matchedRoom=findNamedEntity(q,state.rooms,r=>r.name);
  const matchedTaskCandidates=state.tasks.filter(t=>normalizeIntentText(t.name).length>4&&q.includes(normalizeIntentText(t.name))).sort((a,b)=>b.name.length-a.name.length);
  const matchedTask=matchedTaskCandidates.find(task=>!range||(task.date>=range.start&&task.date<=range.end))||(matchedTaskCandidates.length&&!range?matchedTaskCandidates.sort((a,b)=>taskSort(a,b))[0]:null);
  const followUp=/^(et\b|sinon\b|dans ce cas\b|et pour\b|et demain\b|et apres\b)/.test(q)||/^(lui|elle|moi|et lui|et elle)$/.test(q);
  const isDoneQuery=/\b(terminee?s?|fait(?:e|es|s)?|accompli(?:e|es|s)?|effectue(?:e|es|s)?|deja fait|on a fait|nettoye(?:e|es|s)?|range(?:e|es|s)?|lave(?:e|es|s)?|aspire(?:e|es|s)?|sorti(?:e|es|s)?)\b/.test(q)&&!/\b(pas fait|pas terminee?|reste a faire)\b/.test(q);
  const asksAvailability=/(disponib|libre|horaire|emploi du temps|peut faire|peuvent faire)/.test(q);
  const asksOwner=/(qui fait|responsable|attribue|a qui|qui s occupe|qui doit faire)/.test(q);
  const refersToMe=/\b(je|moi|mon|ma|mes)\b/.test(q);
  let focusMember=matchedMember||(!matchedRoom&&refersToMe?memberById(state.profile.id):null),focusRoom=matchedRoom;
  if(followUp&&!focusMember&&!focusRoom&&!matchedTask){focusMember=memberById(lastLocalFocus.memberId);focusRoom=lastLocalFocus.roomId?roomById(lastLocalFocus.roomId):null;}
  if(matchedMember||matchedRoom)lastLocalFocus={memberId:matchedMember?.id||(refersToMe?state.profile.id:null),roomId:matchedRoom?.id||null,taskId:null};
  else if(matchedTask)lastLocalFocus={memberId:null,roomId:matchedTask.roomId,taskId:matchedTask.id};
  else if(!followUp)lastLocalFocus={memberId:null,roomId:null,taskId:null};
  const relevant=list=>range?list.filter(t=>t.date>=range.start&&t.date<=range.end):list.filter(t=>t.date>=today&&t.date<=addDays(today,6));
  const fmtTask=t=>`• ${t.name} — ${dateLabel(t.date)} à ${t.time||"18:00"} (${Number(t.duration)||20} min, ${roomById(t.roomId).name}, ${memberName(t.assigneeId)})`;
  const isGreeting=/^(salut|bonjour|bonsoir|hello|hey|coucou|yo)(\s|$)/.test(q);
  if(isGreeting)return `Salut ${state.profile.name||""} ! Je suis prête. Tu peux me demander ce qu'il reste à faire, qui est responsable, quelles pièces demandent de l'attention ou comment organiser la semaine.`;
  if(/\b(merci|super merci|parfait merci)\b/.test(q))return "Avec plaisir ! Je garde les informations du planning en tête pour la suite de cette conversation.";
  if(/\b(que peux tu faire|tu sais faire quoi|comment utiliser|a quoi tu sers|tes capacites)\b/.test(q))return "Je peux analyser les tâches en attente ou terminées, filtrer par personne, pièce et date, repérer les retards, comparer la charge de chacun et lire les horaires de disponibilité. Tu peux écrire avec tes mots, même de façon courte : « Alex demain ? », « il reste quoi dans la cuisine ? », « qui est le plus chargé ? »";
  if(/\b(quelles pieces|liste des pieces|pieces de la maison|dans quelles pieces)\b/.test(q)){return `La maison contient ${state.rooms.length} pièce(s) :\n${state.rooms.map(r=>`• ${r.emoji} ${r.name} — ${pending.filter(t=>t.roomId===r.id).length} tâche(s) à faire`).join("\n")}`;}
  if(/\b(quels membres|qui est dans la famille|liste des membres)\b/.test(q))return `Le groupe contient ${state.members.length} membre(s) : ${state.members.map(m=>m.name).join(", ")}.`;
  if(matchedTask){const owner=memberName(matchedTask.assigneeId),room=roomById(matchedTask.roomId);if(/frequence|souvent|combien de fois|chaque combien/.test(q))return `« ${matchedTask.name} »${matchedTask.recurrence==="weekly"?" revient chaque semaine":matchedTask.recurrence==="daily"?" revient chaque jour":matchedTask.recurrence==="monthly"?" revient chaque mois":" n'a pas de répétition enregistrée"}. La prochaine occurrence visible est prévue le ${dateLabel(matchedTask.date)}.`;return `« ${matchedTask.name} » est ${matchedTask.done?"terminée":"encore à faire"}. Elle est prévue le ${dateLabel(matchedTask.date)} à ${matchedTask.time||"18:00"}, dans ${room.name}, pour ${Number(matchedTask.duration)||20} minutes. Responsable : ${owner}.${matchedTask.description?` Détail : ${matchedTask.description}`:""}`;}
  if(/\b(non attribue|sans responsable|pas attribue|tache sans personne|taches sans personne)\b/.test(q)){const list=pending.filter(t=>!t.assigneeId).sort(taskSort);return list.length?`${list.length} tâche(s) n'ont pas encore de responsable :\n${list.slice(0,10).map(fmtTask).join("\n")}\nTu peux les attribuer depuis Famille ou utiliser la répartition proposée.`:"Toutes les tâches en attente ont déjà un responsable.";}
  if(/\b(qui a le plus|plus de taches|plus occupe|plus de travail|charge de chacun|repartition|repartir|distribuer|equilibrer|equitable|moins de taches)\b/.test(q)){
    const workloadTasks=relevant(pending);const loads=state.members.map(m=>({name:m.name,count:workloadTasks.filter(t=>t.assigneeId===m.id).length,minutes:workloadTasks.filter(t=>t.assigneeId===m.id).reduce((n,t)=>n+(Number(t.duration)||0),0)})).sort((a,b)=>b.minutes-a.minutes);
    if(!loads.length)return "Aucun membre n'est encore enregistré dans le groupe.";
    return `Voici la charge des tâches en attente sur les 7 prochains jours :\n${loads.map(x=>`• ${x.name} : ${x.count} tâche(s), environ ${x.minutes} min`).join("\n")}\n${workloadTasks.filter(t=>!t.assigneeId).length} tâche(s) sans responsable. La charge est calculée à partir des durées enregistrées.`;
  }
  if(asksOwner&&!focusMember){
    const ownerTasks=relevant(pending).filter(t=>!focusRoom||t.roomId===focusRoom.id).sort(taskSort);
    if(!ownerTasks.length)return `Aucune tâche en attente${focusRoom?` dans ${focusRoom.name}`:""}${range?` ${range.label}`:" dans les 7 prochains jours"}.`;
    const groups=state.members.map(m=>({name:m.name,tasks:ownerTasks.filter(t=>t.assigneeId===m.id)})).filter(group=>group.tasks.length);
    const unassigned=ownerTasks.filter(t=>!t.assigneeId);
    return `${focusRoom?`Dans ${focusRoom.name}, `:""}voici qui est responsable des tâches${range?` ${range.label}`:" à venir"} :\n${groups.map(group=>`• ${group.name} : ${group.tasks.length} tâche(s) — ${group.tasks.slice(0,3).map(t=>t.name).join(", ")}`).join("\n")}${unassigned.length?`\n• Sans responsable : ${unassigned.length} tâche(s)`:""}`;
  }
  if(/\b(priorite|urgent|important|par quoi commencer|quoi faire en premier)\b/.test(q)&&!asksAvailability){const list=relevant(pending).sort((a,b)=>(a.priority==="high"?-1:0)-(b.priority==="high"?-1:0)||taskSort(a,b));return list.length?`Je commencerais par « ${list[0].name} » (${list[0].priority==="high"?"priorité élevée":"prochaine tâche prévue"}), le ${dateLabel(list[0].date)} à ${list[0].time||"18:00"}.\n${list.slice(0,4).map(fmtTask).join("\n")}`:"Aucune tâche en attente n'est enregistrée.";}
  if(asksAvailability){
    const dates=range?Array.from({length:Math.min(7,Math.max(1,Math.round((parseDate(range.end)-parseDate(range.start))/86400000)+1))},(_,i)=>addDays(range.start,i)):[today];
    const dayLabel=d=>parseDate(d).toLocaleDateString("fr-CH",{weekday:"long",day:"numeric",month:"short"});
    if(focusMember){const lines=dates.map(d=>{const a=focusMember.availability?.[dayKey(d)];return a?.enabled?`• ${dayLabel(d)} : ${a.start}–${a.end}`:`• ${dayLabel(d)} : aucun horaire indiqué`;});return `${focusMember.name}, voici les disponibilités enregistrées ${range?range.label:"aujourd'hui"} :\n${lines.join("\n")}\nCe sont les horaires déclarés, pas une présence confirmée.`;}
    const lines=dates.map(d=>{const available=state.members.filter(m=>m.availability?.[dayKey(d)]?.enabled).map(m=>`${m.name} (${m.availability[dayKey(d)].start}–${m.availability[dayKey(d)].end})`);return `${dayLabel(d)} : ${available.length?available.join(", "):"personne n'a renseigné de disponibilité"}`;});
    return `Disponibilités enregistrées ${range?range.label:"aujourd'hui"} :\n${lines.join("\n")}\nCes horaires sont des disponibilités déclarées, pas une présence en temps réel.`;
  }
  if(focusMember&&(/(tache|faire|charge|attribu|respons|occupe|planning|semaine|prevu|temps|quoi|reste|combien)/.test(q)||followUp)){
    const base=state.tasks.filter(t=>t.assigneeId===focusMember.id&&(!focusRoom||t.roomId===focusRoom.id)&&(isDoneQuery?t.done:!t.done));
    const list=relevant(base).sort(taskSort),minutes=list.reduce((n,t)=>n+(Number(t.duration)||0),0),label=range?` ${range.label}`:" dans les 7 prochains jours";
    if(asksOwner)return list.length?`${focusMember.name} est responsable de ${list.length} tâche(s)${label} :\n${list.slice(0,10).map(fmtTask).join("\n")}`:`Aucune tâche ${isDoneQuery?"terminée":"en attente"} n'est attribuée à ${focusMember.name}${label}.`;
    return list.length?`${focusMember.name}${label}, voici ${list.length} tâche(s) ${isDoneQuery?"terminée(s)":"à faire"}, pour environ ${minutes} minutes :\n${list.slice(0,10).map(fmtTask).join("\n")}${list.length>10?"\n… et d'autres tâches.":""}`:`${focusMember.name} n'a ${isDoneQuery?"aucune tâche terminée":"aucune tâche à faire"}${label}.`;
  }
  if(focusRoom&&(/(tache|faire|nettoy|ranger|piece|reste|quoi|combien|nombre|entretien|menage|prevu|planning|agenda|programme|existe|liste|responsable|attribue)/.test(q)||followUp)){
    const base=state.tasks.filter(t=>t.roomId===focusRoom.id&&(isDoneQuery?t.done:!t.done)),list=relevant(base).sort(taskSort),minutes=list.reduce((n,t)=>n+(Number(t.duration)||0),0),label=range?` ${range.label}`:" dans les 7 prochains jours";
    return list.length?`Dans ${focusRoom.name}${label}, il y a ${list.length} tâche(s) ${isDoneQuery?"terminée(s)":"à faire"}, pour environ ${minutes} minutes :\n${list.slice(0,10).map(fmtTask).join("\n")}`:`Aucune tâche ${isDoneQuery?"terminée":"à faire"} n'est enregistrée dans ${focusRoom.name}${label}.`;
  }
  if(/\b(en retard|retard|oublie|depassee|depassees)\b/.test(q))return overdue.length?`J'ai trouvé ${overdue.length} tâche(s) en retard :\n${overdue.slice(0,10).map(fmtTask).join("\n")}\nTu peux les replanifier depuis Tâches.`:"Aucune tâche en retard pour le moment.";
  if(range){const list=relevant(isDoneQuery?done:pending).sort(taskSort);return list.length?`Pour ${range.label}, j'ai trouvé ${list.length} tâche(s) ${isDoneQuery?"terminée(s)":"à faire"} :\n${list.slice(0,12).map(fmtTask).join("\n")}${list.length>12?"\n… et d'autres tâches.":""}`:`Aucune tâche ${isDoneQuery?"terminée":"en attente"} n'est prévue ${range.label}.`;}
  if(/\b(semaine|planning|organiser|cette semaine|par ou commencer)\b/.test(q)){
    const monday=startOfWeekISO(new Date()),sunday=addDays(monday,6),thisWeek=pending.filter(t=>t.date>=today&&t.date<=sunday).sort(taskSort),high=thisWeek.filter(t=>t.priority==="high");
    return `Pour cette semaine, il reste ${thisWeek.length} tâche(s) à faire.\n${high.length?`Priorités élevées :\n${high.slice(0,5).map(fmtTask).join("\n")}\n`:"Aucune priorité élevée n'est signalée.\n"}${thisWeek.length?`Le reste du planning :\n${thisWeek.slice(0,8).map(fmtTask).join("\n")}`:"Ton planning est libre pour le moment."}`;
  }
  if(/\b(aujourd hui|aujourdhui|ce jour|aujourd)\b/.test(q)){const list=pending.filter(t=>t.date===today).sort(taskSort);return list.length?`Il te reste ${list.length} tâche(s) aujourd'hui :\n${list.map(fmtTask).join("\n")}`:"Tu n'as aucune tâche en attente aujourd'hui.";}
  if(/\b(combien|nombre|reste|restant|a faire|tache|chose|maison|nettoyage)\b/.test(q)){const weekEnd=addDays(startOfWeekISO(new Date()),6),weekCount=pending.filter(t=>t.date>=today&&t.date<=weekEnd).length,todayCount=pending.filter(t=>t.date===today).length;return `Dans la maison, il reste ${pending.length} tâche(s) en attente : ${overdue.length} en retard, ${todayCount} aujourd'hui et ${weekCount} d'ici la fin de la semaine. Tu peux me demander le détail par personne, pièce ou date.`;}
  if(/\b(ajouter|creer|nouvelle tache|comment faire une tache|attribuer une tache)\b/.test(q))return "Pour créer une tâche, ouvre Tâches → Nouvelle tâche. Depuis Famille, l'administrateur peut aussi choisir « Attribuer une tâche » ou le bouton « Attribuer » sous un membre : le formulaire s'ouvre avec la personne déjà sélectionnée.";
  if(/\b(comment|conseil|conseille|aide moi|je commence|je sais pas quoi faire)\b/.test(q)){const list=pending.filter(t=>t.date<=addDays(today,7)).sort((a,b)=>(a.priority==="high"?-1:0)-(b.priority==="high"?-1:0)||taskSort(a,b)),next=list[0];return next?`Je te conseille de commencer par « ${next.name} »${next.date===today?" aujourd'hui":` le ${dateLabel(next.date)}`}. C'est ${next.priority==="high"?"une priorité élevée":"la prochaine tâche"}, dans ${roomById(next.roomId).name}, pour environ ${next.duration||20} minutes.\n${list.slice(0,4).map(fmtTask).join("\n")}`:"Ton planning ne contient pas de tâche urgente dans les prochains jours. Tu peux accepter une suggestion secondaire si tu souhaites avancer sur une tâche de fond.";}
  const hint=matchedMember?`J'ai reconnu ${matchedMember.name}.`:(matchedRoom?`J'ai reconnu la pièce ${matchedRoom.name}.`:"");
  return `${hint?hint+" ":""}Je n'ai pas identifié avec assez de certitude ce que tu veux consulter. Tu peux me parler normalement, par exemple : « Qu'est-ce qu'il me reste demain ? », « Alex a quoi à faire cette semaine ? », « Qui est disponible samedi ? », « Il reste quoi dans le dressing ? » ou « Qui a le plus de tâches ? ».`;
}
async function sendChat(text){
  if(chatBusy)return;
  chatBusy=true;addChatMessage(text,"user");chatHistory.push({role:"user",content:text});if(chatHistory.length>16)chatHistory=chatHistory.slice(-16);
  const input=$("#chatInput"),send=$("#chatForm button[type=submit]");input.value="";input.disabled=true;send.disabled=true;
  const typing=document.createElement("div");typing.className="chat-bubble assistant typing";typing.textContent="J'analyse le planning et les informations de la maison…";$("#chatMessages").appendChild(typing);$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;
  let reply="";
  // La réponse locale est calculée immédiatement : une panne distante ne bloque jamais la conversation.
  let localFallback="";try{localFallback=localAIReply(text);}catch(error){console.error("NextAI local fallback:",error);localFallback="Je peux encore consulter les tâches depuis les onglets Tâches, Agenda et Famille. Recharge la page si les données ne s'affichent pas correctement.";}
  try{
    if(window.NEXTTASK_CONFIG?.aiEnabled){
      const payload={message:text,history:chatHistory.slice(-8),context:{today:todayISO(),timezone:"Europe/Zurich",profile:state.profile.name,family:state.family.name,tasks:[...state.tasks].sort((a,b)=>(a.done===b.done?String(a.date).localeCompare(String(b.date)):a.done?1:-1)).slice(0,180).map(t=>({name:t.name,date:t.date,time:t.time,duration:t.duration,priority:t.priority,done:t.done,room:roomById(t.roomId).name,assignee:memberName(t.assigneeId),description:t.description||"",subtasks:(t.subtasks||[]).map(s=>({text:s.text,done:!!s.done}))})),rooms:state.rooms.map(r=>({name:r.name,lastTouched:latestRoomTouch(r)})),members:state.members.map(m=>({name:m.name,availability:m.availability,preferences:(m.preferences||[]).map(id=>roomById(id).name)}))}};
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),22000);
      try{
        const res=await fetch(window.NEXTTASK_CONFIG.aiEndpoint||"/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:controller.signal});
        const data=await res.json().catch(()=>({}));
        if(!res.ok)throw new Error(data.error||`Service IA indisponible (${res.status}).`);
        const remoteReply=String(data.reply||"").trim();if(!remoteReply)throw new Error("Réponse vide du service IA.");reply=remoteReply;
      }finally{clearTimeout(timeout);}
    }else reply=localFallback;
  }catch(error){
    console.warn("NextAI distante indisponible, repli local activé :",error);
    const reason=error.name==="AbortError"?"Le service en ligne a mis trop de temps à répondre.":"Le service en ligne est momentanément indisponible.";
    reply=`${reason} Je continue avec l'analyse locale de NextTask :\n\n${localFallback}`;
  }finally{
    typing.remove();if(!reply)reply=localFallback||"Je n'ai pas pu préparer de réponse, mais tu peux continuer à utiliser les tâches et le planning.";
    addChatMessage(reply,"assistant");chatHistory.push({role:"assistant",content:reply});if(chatHistory.length>16)chatHistory=chatHistory.slice(-16);
    input.disabled=false;send.disabled=false;input.focus();chatBusy=false;
  }
}

function renderAvailabilityForAll(){$("#availabilitySummary").innerHTML=state.members.map(m=>{const today=memberById(m.id)?.availability?.[dayKey(todayISO())];return `<div class="availability-line"><b>${esc(m.name)}</b><span>${today?.enabled?`${esc(today.start)} – ${esc(today.end)}`:"Pas disponible aujourd'hui"}</span></div>`;}).join("");}
async function writeNfcTag(roomId){const room=roomById(roomId);if(!("NDEFReader" in window)){toast("NFC Web non disponible ici. Essaie Android + Chrome en HTTPS.");return;}try{if(!window.isSecureContext){toast("Le NFC exige une connexion HTTPS ou localhost.");return;}const ndef=new NDEFReader();const url=new URL(location.href);url.searchParams.set("room",room.id);await ndef.write({records:[{recordType:"url",data:url.href},{recordType:"text",data:`nexttask-room:${room.id}`}]});room.tagId=`nfc-${room.id}`;save();renderRooms();toast(`Tag NFC associé à ${room.name}.`);}catch(error){console.error(error);toast(error.name==="NotAllowedError"?"Autorise le NFC dans le navigateur.":"Écriture NFC impossible. Vérifie le tag et réessaie.");}}
async function scanNfc(){if(!window.isSecureContext){toast("Le NFC exige une connexion HTTPS ou localhost.");return;}if(!( "NDEFReader" in window)){toast("NFC Web non disponible. Utilise le bouton Ouvrir sur une pièce.");return;}try{const ndef=new NDEFReader();await ndef.scan();toast("Approche le téléphone du tag NFC.");ndef.onreading=event=>{for(const record of event.message.records){let value="";try{value=record.data instanceof DataView||record.data instanceof ArrayBuffer?new TextDecoder().decode(record.data):String(record.data??"");}catch{}const match=state.rooms.find(r=>r.id===value||r.name.toLowerCase()===String(value).toLowerCase()||String(value).includes(`room=${r.id}`)||String(value).includes(`nexttask-room:${r.id}`));if(match){openRoomFocus(match.id);toast(`Pièce détectée : ${match.name}`);return;}}toast("Tag lu, mais aucune pièce NextTask reconnue.");};}catch(error){console.error(error);toast("Lecture NFC impossible. Utilise la sélection manuelle.");}}
function openDialog(id){const dlg=$("#"+id);if(dlg&&!dlg.open)dlg.showModal();}
function handleInvitationAdd(){const value=prompt("Nom du membre à ajouter :");if(!value?.trim())return;const member=makeMember(uid(),value.trim());state.members.push(member);save();renderAll();toast(`${member.name} ajouté au groupe local.`);}
function exportState(){const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`nexttask-backup-${todayISO()}.json`;a.click();URL.revokeObjectURL(url);toast("Export JSON créé.");}
function bindEvents(){
  $("#futureTaskDialog").addEventListener("cancel",()=>{pendingFutureCompletion=null;});
  document.addEventListener("click",e=>{
    const nav=e.target.closest("[data-page]");if(nav)navigate(nav.dataset.page);const link=e.target.closest("[data-page-link]");if(link){e.preventDefault();navigate(link.dataset.pageLink);}
    if(e.target.closest("#quickAdd")||e.target.closest("#addTaskBtn"))openTask();if(e.target.closest("#profileBtn")){$("#profileName").value=state.profile.name||"";$("#accountStatus").textContent=window.NextTaskCloud?.isReady?"Compte connecté · synchronisation active":"Mode local : les données restent sur cet appareil.";$("#signOutBtn").hidden=!window.NextTaskCloud?.user;openDialog("profileDialog");}
    if(e.target.closest("#addRoomBtn")){$("#roomName").value="";openDialog("roomDialog");}
    if(e.target.closest("#inviteBtn")){$("#memberName").value="";openDialog("memberDialog");}if(e.target.closest("#adminAddTaskBtn")){const mine=memberById(state.profile.id);if(mine?.role!=="admin"){toast("Seul l'administrateur peut attribuer une tâche.");}else openTask(null,{date:todayISO(),time:"18:00",duration:20,assigneeId:""});}
    if(e.target.closest("#availabilityBtn"))openAvailability(state.profile.id);if(e.target.closest("#familySettingsBtn")){$("#familyNameInput").value=state.family.name||"";$("#inviteCodeDisplay").textContent=state.family.inviteCode||"LOCAL";$("#joinCodeInput").value="";openDialog("familyDialog");}
    const aiOpen=e.target.closest("[data-ai-examine]");if(aiOpen)openSuggestion(aiOpen.dataset.aiExamine);const aiAdd=e.target.closest("[data-ai-add]");if(aiAdd)addSecondarySuggestion(aiAdd.dataset.aiAdd);const dismiss=e.target.closest("[data-ai-dismiss]");if(dismiss){state.dismissedSuggestions.push(dismiss.dataset.aiDismiss);save();renderAll();}if(e.target.closest("#refreshSuggestionsBtn")){state.dismissedSuggestions=[];save();renderAll();}
    const roomOpen=e.target.closest("[data-room-open]");if(roomOpen)openRoomFocus(roomOpen.dataset.roomOpen);const write=e.target.closest("[data-nfc-write]");if(write)writeNfcTag(write.dataset.nfcWrite);const roomDelete=e.target.closest("[data-room-delete]");if(roomDelete){const room=roomById(roomDelete.dataset.roomDelete),remaining=state.rooms.filter(r=>r.id!==room.id),fallback=remaining[0],linked=state.tasks.filter(t=>t.roomId===room.id);if(!fallback){toast("Garde au moins une pièce dans ta maison.");}else if(confirm(linked.length?`Supprimer « ${room.name} » ? Ses ${linked.length} tâche(s) seront déplacées vers « ${fallback.name} ».`:`Supprimer la pièce « ${room.name} » ?`)){linked.forEach(t=>t.roomId=fallback.id);state.rooms=remaining;if(lastLocalFocus.roomId===room.id)lastLocalFocus={memberId:null,roomId:null,taskId:null};state.members.forEach(m=>{m.preferences=(m.preferences||[]).filter(id=>id!==room.id);});save();renderAll();toast("Pièce supprimée.");}}
    if(e.target.closest("#scanNfcBtn"))scanNfc();if(e.target.closest("#closeRoomFocus"))$("#roomFocus").hidden=true;if(e.target.closest("#roomFocusAdd")){const room=roomById(activeRoomId);$("#roomFocus").hidden=true;openTask(null,{roomId:room.id,date:todayISO(),time:"18:00",duration:20});}
    const availabilityEdit=e.target.closest("[data-edit-availability]");if(availabilityEdit)openAvailability(availabilityEdit.dataset.editAvailability);const memberTask=e.target.closest("[data-member-task]");if(memberTask){if(memberById(state.profile.id)?.role==="admin")openTask(null,{assigneeId:memberTask.dataset.memberTask,date:todayISO(),time:"18:00",duration:20});else toast("Seul l'administrateur peut attribuer une tâche.");}const remove=e.target.closest("[data-remove-member]");if(remove){const member=memberById(remove.dataset.removeMember);if(member&&member.id!==state.profile.id){pendingRemoveMemberId=member.id;$("#removeMemberMessage").textContent=`${member.name} sera retiré(e) du groupe NextTask. Son compte personnel ne sera pas supprimé et ses tâches en attente redeviendront non attribuées.`;openDialog("removeMemberDialog");}}
    const calEdit=e.target.closest("[data-calendar-edit]");if(calEdit){const task=state.tasks.find(t=>t.id===calEdit.dataset.calendarEdit);if(task)openTask(task);}
    if(e.target.closest("#distributeBtn")){renderDistribution(getDistribution());toast("Voici une proposition, rien n'a encore été modifié.");}if(e.target.closest("#applyDistribution"))applyDistribution();if(e.target.closest("#accountBtn")){openDialog("authDialog");$("#authSetupNote").textContent=window.NextTaskCloud?.configured?"Connecte-toi pour synchroniser la famille entre les appareils.":"Configure Supabase (fichier config.js et SQL fourni) pour activer les comptes.";$("#authMessage").textContent=window.NextTaskCloud?.configured?"Email/mot de passe, Google et Apple sont disponibles si activés dans Supabase.":"Les fonctions locales restent utilisables sans compte.";}
    if(e.target.closest("#exportDataBtn"))exportState();if(e.target.closest("#copyInviteCode")){if(!navigator.clipboard?.writeText){toast("Copie non disponible dans ce navigateur.");}else navigator.clipboard.writeText($("#inviteCodeDisplay").textContent).then(()=>toast("Code copié."),()=>toast("Copie non disponible."));}
    if(e.target.closest("#weekPrev")){calendarAnchor=addDays(isoDate(calendarAnchor),-7);selectedDate=addDays(selectedDate,-7);renderCalendar();}if(e.target.closest("#weekNext")){calendarAnchor=addDays(isoDate(calendarAnchor),7);selectedDate=addDays(selectedDate,7);renderCalendar();}
    if(e.target.closest("#confirmFutureCompletionBtn"))confirmFutureCompletion();if(e.target.closest("#cancelFutureCompletionBtn")){pendingFutureCompletion=null;$("#futureTaskDialog").close();}const close=e.target.closest("[data-close]");if(close){if(close.dataset.close==="futureTaskDialog")pendingFutureCompletion=null;$("#"+close.dataset.close).close();}
  });
  $("#homeTasks").addEventListener("click",handleTaskAction);$("#allTasks").addEventListener("click",handleTaskAction);$("#roomFocusTasks").addEventListener("click",handleTaskAction);
  $("#taskFilters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;currentFilter=b.dataset.filter;$$('#taskFilters [data-filter]').forEach(x=>x.classList.toggle("selected",x===b));renderTasks();});
  $("#calendarWeek").addEventListener("click",e=>{const b=e.target.closest("[data-date]");if(b){selectedDate=b.dataset.date;renderCalendar();}});
  $("#taskForm").addEventListener("submit",e=>{if(e.submitter?.dataset.close)return;e.preventDefault();const name=$("#taskName").value.trim();if(!name)return;const previous=editingId?state.tasks.find(t=>t.id===editingId):null;const id=editingId||uid();const recurrence=$("#taskRecurrence").value;const item={id,name,description:$("#taskDescription").value.trim(),roomId:$("#taskRoom").value,priority:$("#taskPriority").value,date:$("#taskDate").value||todayISO(),time:$("#taskTime").value||"18:00",duration:Number($("#taskDuration").value)||20,assigneeId:$("#taskAssignee").value||null,done:previous?!!previous.done:false,completedAt:previous?.completedAt||null,recurrence,seriesId:recurrence!=="none"?(previous?.seriesId??id):undefined,recurrenceDay:recurrence==="monthly"?(previous?.recurrence==="monthly"?(previous.recurrenceDay||parseDate(previous.date).getDate()):parseDate($("#taskDate").value||todayISO()).getDate()):undefined,generatedFromId:previous?.generatedFromId,subtasks:subtaskDraft,createdAt:previous?.createdAt||todayISO()};if(editingId){state.tasks=state.tasks.filter(t=>!(t.generatedFromId===id&&!t.done));state.tasks=state.tasks.map(t=>t.id===editingId?item:t);if(item.done)createNextOccurrence(item);}else state.tasks.push(item);save();$("#taskDialog").close();renderAll();toast(editingId?"Tâche modifiée.":"Tâche ajoutée.");});
  $("#deleteTaskBtn").addEventListener("click",()=>{if(!editingId)return;if(!confirm("Supprimer cette tâche et sa prochaine occurrence éventuelle ?"))return;state.tasks=state.tasks.filter(t=>t.id!==editingId&&t.generatedFromId!==editingId);save();$("#taskDialog").close();renderAll();toast("Tâche supprimée.");});
  $("#taskDialog").addEventListener("click",e=>{if(e.target.classList.contains("modal"))$("#taskDialog").close();});$("#addSubtaskBtn").addEventListener("click",addSubtaskDraft);$("#subtaskInput").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();addSubtaskDraft();}});$("#subtaskDraftList").addEventListener("click",e=>{const b=e.target.closest("[data-remove-subtask]");if(b){subtaskDraft.splice(Number(b.dataset.removeSubtask),1);renderSubtaskDraft();}});
  $("#roomForm").addEventListener("submit",e=>{if(e.submitter?.dataset.close)return;e.preventDefault();const name=$("#roomName").value.trim();if(!name)return;if(state.rooms.some(r=>r.name.toLowerCase()===name.toLowerCase())){toast("Cette pièce existe déjà.");return;}state.rooms.push({id:uid(),name,emoji:$("#roomEmoji").value,tagId:null,createdAt:todayISO(),lastTouchedAt:todayISO()});save();$("#roomDialog").close();renderAll();toast("Pièce ajoutée.");});
  $("#memberForm").addEventListener("submit",e=>{if(e.submitter?.dataset.close)return;e.preventDefault();const name=$("#memberName").value.trim();if(!name)return;state.members.push(makeMember(uid(),name));save();$("#memberDialog").close();renderAll();toast("Membre ajouté sur cet appareil.");});
  $("#availabilityMember").addEventListener("change",e=>fillAvailabilityDays(memberById(e.target.value)||state.members[0]));$("#availabilityDays").addEventListener("change",e=>{const check=e.target.closest("[data-day-enabled]");if(check){const day=check.dataset.dayEnabled;$("[data-day-start='"+day+"']").disabled=!check.checked;$("[data-day-end='"+day+"']").disabled=!check.checked;}});
  $("#availabilityForm").addEventListener("submit",e=>{if(e.submitter?.dataset.close)return;e.preventDefault();const m=memberById($("#availabilityMember").value);if(!m)return;m.availability={};[0,1,2,3,4,5,6].forEach(day=>{m.availability[day]={enabled:$(`[data-day-enabled="${day}"]`).checked,start:$(`[data-day-start="${day}"]`).value||"17:00",end:$(`[data-day-end="${day}"]`).value||"20:00"};});m.preferences=[...$("#memberPreferences").selectedOptions].map(o=>o.value);save();$("#availabilityDialog").close();renderAll();toast("Disponibilités enregistrées.");});
  $("#familyForm").addEventListener("submit",e=>{if(e.submitter?.dataset.close)return;e.preventDefault();state.family.name=$("#familyNameInput").value.trim()||"Ma famille";save();$("#familyDialog").close();renderAll();toast("Groupe mis à jour.");});$("#joinFamilyBtn").addEventListener("click",async()=>{const code=$("#joinCodeInput").value.trim();if(!code){toast("Entre un code d'invitation.");return;}if(!window.NextTaskCloud?.isReady){toast("La connexion cloud doit être configurée pour rejoindre un groupe sur un autre appareil.");return;}try{await window.NextTaskCloud.joinFamily(code,state.profile.name);toast("Groupe rejoint.");}catch(err){toast(err.message||"Code invalide ou invitation indisponible.");}});
  $("#profileForm").addEventListener("submit",e=>{if(e.submitter?.dataset.close)return;e.preventDefault();state.profile.name=$("#profileName").value.trim()||"Moi";const me=memberById(state.profile.id);if(me)me.name=state.profile.name;save();window.NextTaskCloud?.updateMyName?.(state.profile.name).catch?.(error=>console.warn(error));$("#profileDialog").close();renderAll();toast("Profil enregistré.");});
  $("#confirmRemoveMemberBtn").addEventListener("click",async()=>{const id=pendingRemoveMemberId;if(!id)return;const member=memberById(id);if(!member||id===state.profile.id){$("#removeMemberDialog").close();return;}const button=$("#confirmRemoveMemberBtn");button.disabled=true;button.textContent="Suppression…";try{if(window.NextTaskCloud?.isReady)await window.NextTaskCloud.removeMember(id);state.members=state.members.filter(m=>m.id!==id);state.tasks.forEach(t=>{if(t.assigneeId===id)t.assigneeId=null;});pendingRemoveMemberId=null;save();$("#removeMemberDialog").close();renderAll();toast(`${member.name} a été retiré(e) du groupe.`);}catch(error){console.error("Remove family member:",error);toast(error.message||"Impossible de retirer ce membre pour le moment.");}finally{button.disabled=false;button.textContent="Retirer";}});
  $("#chatForm").addEventListener("submit",e=>{e.preventDefault();const value=$("#chatInput").value.trim();if(value)sendChat(value);});
  $(".chat-prompts").addEventListener("click",e=>{const prompt=e.target.closest("[data-chat-prompt]");if(prompt)sendChat(prompt.dataset.chatPrompt);});
  $("#roomFocus").addEventListener("click",e=>{if(e.target.id==="roomFocus")$("#roomFocus").hidden=true;});
  $("#loginBtn").addEventListener("click",()=>authAction("login"));$("#signupBtn").addEventListener("click",()=>authAction("signup"));$("#googleBtn").addEventListener("click",()=>authAction("google"));$("#appleBtn").addEventListener("click",()=>authAction("apple"));$("#signOutBtn").addEventListener("click",async()=>{await window.NextTaskCloud?.signOut?.();$("#profileDialog").close();toast("Déconnecté.");});
}
async function authAction(action){const email=$("#authEmail").value.trim(),password=$("#authPassword").value;const message=$("#authMessage");if(!window.NextTaskCloud?.configured){message.textContent="Supabase n'est pas configuré. Consulte le fichier CONFIGURATION.md.";return;}try{message.textContent="Connexion…";if(action==="login")await window.NextTaskCloud.signIn(email,password);else if(action==="signup")await window.NextTaskCloud.signUp(email,password,state.profile.name);else await window.NextTaskCloud.signInOAuth(action);$("#authDialog").close();$("#profileDialog").close();toast("Compte connecté.");}catch(error){message.textContent=error.message||"Connexion impossible.";}}

bindEvents();
renderAll();
if(location.protocol.startsWith("http")&&"serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
if(new URLSearchParams(location.search).has("room")){const room=state.rooms.find(r=>r.id===new URLSearchParams(location.search).get("room"));if(room)openRoomFocus(room.id);}
window.NextTaskApp={getState:()=>structuredClone(state),applyRemoteState(remote){state=normalizeState(remote);saveLocal();renderAll();setSync("Synchronisé",true);},setSync,applyDistribution,setCloudProfile(user,displayName){const oldId=state.profile.id;const newId=user.id;if(oldId!==newId){const mine=state.members.find(m=>m.id===oldId)||makeMember(newId,displayName,"admin");mine.id=newId;mine.name=displayName||mine.name;state.members=state.members.filter(m=>m.id!==oldId);if(!state.members.some(m=>m.id===newId))state.members.unshift(mine);state.tasks.forEach(t=>{if(t.assigneeId===oldId)t.assigneeId=newId;});}state.profile.id=newId;state.profile.name=displayName||state.profile.name;saveLocal();renderAll();}};
window.addEventListener("load",async()=>{try{const health=await fetch("/api/health");if(health.ok){const info=await health.json();if(window.NEXTTASK_CONFIG)window.NEXTTASK_CONFIG.aiEnabled=!!info.aiConfigured;}}catch{}renderAI();if(window.NextTaskCloud){try{await window.NextTaskCloud.init({onState:remote=>window.NextTaskApp.applyRemoteState(remote),onStatus:(label,online)=>setSync(label,online),getState:()=>state,applyProfile:(user,displayName)=>{window.NextTaskCloud.user=user;window.NextTaskApp.setCloudProfile(user,displayName);}});}catch(error){console.warn("Cloud not available:",error);setSync("Local",false);}}});
