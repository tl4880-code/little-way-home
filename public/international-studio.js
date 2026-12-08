'use strict';
const $ = selector => document.querySelector(selector);
const state = {token:'', applications:[], volunteers:[], tab:'applications', saving:false};
const statusNames = {new:'New', reviewing:'Reviewing', contacted:'Contacted', matched:'Matched', preparing:'Preparing', completed:'Completed', closed:'Closed'};
const countryNames = new Intl.DisplayNames(['en'], {type:'region'});
const country = code => { try { return countryNames.of(code) || code; } catch { return code || 'Not specified'; } };
const label = value => ({'first-time':'First pet','previous':'Has cared for pets','current':'Currently lives with pets','flexible':'Flexible','1-3-months':'1–3 months','3-6-months':'3–6 months','6-plus-months':'6+ months',planning:'Planning a flight',booked:'Flight booked'}[value] || value || 'Not specified');
function el(tag, className, value) { const n=document.createElement(tag); if(className)n.className=className; if(value!==undefined)n.textContent=value; return n; }
function setNotice(message,error=false) { $('#notice').textContent=message; $('#notice').classList.toggle('error',error); }
async function api(url,options={}) {
  const response=await fetch(url,{...options,headers:{'x-studio-token':state.token,...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error || 'This change could not be saved.');
  return result;
}
function addFact(list,key,value) { list.append(el('dt','',key),el('dd','',value||'Not provided')); }
function select(values,current,ariaLabel) {
  const node=el('select'); node.setAttribute('aria-label',ariaLabel);
  for(const [value,name] of values){ const option=el('option','',name);option.value=value;node.append(option); }
  node.value=current;return node;
}
function labeled(title,control,help) { const l=el('label','',title);l.append(control);if(help)l.append(el('span','field-help',help));return l; }
function route(record,volunteer=false) {
  const destination=[record.destinationCity,record.destinationAirport,country(record.destinationCountry)].filter(Boolean).join(' · ');
  return `${volunteer ? [record.departureCity,record.departureAirport,'China'].filter(Boolean).join(' · ') : 'China'} → ${destination}`;
}
function renderCard(record,type) {
  const volunteer=type==='volunteers';
  const card=el('article','record-card');
  const heading=el('div','record-head');heading.append(el('h2','',record.fullName),el('span','badge',statusNames[record.status]||record.status));
  const contact=el('p','record-email');const mail=el('a','',record.email);mail.href=`mailto:${encodeURIComponent(record.email)}`;contact.append(mail);
  const facts=el('dl','record-meta');
  if(volunteer) {
    addFact(facts,'Departure',record.departureDate);
    addFact(facts,'Flight status',label(record.travelStatus));
    addFact(facts,'Airline / flight',[record.airline,record.flightNumber].filter(Boolean).join(' / '));
    addFact(facts,'Connections',record.transitNotes);
    addFact(facts,'Experience',record.experience);
  } else {
    addFact(facts,'Interested in',record.animalName || 'Open to a suitable dog');
    addFact(facts,'Timeframe',label(record.timeframe));
    addFact(facts,'Experience',label(record.experience));
    if(record.isDemo)addFact(facts,'Profile','Illustrated demo; not a live listing');
  }
  addFact(facts,'Received',new Date(record.createdAt).toLocaleDateString('en',{year:'numeric',month:'short',day:'numeric'}));
  card.append(heading,el('p','record-route',route(record,volunteer)),contact,facts);
  if(record.message)card.append(el('p','record-subheading','Their message'),el('p','record-message',record.message));
  if(volunteer) {
    const linked=state.applications.filter(a=>a.volunteerId===record.id);
    card.append(el('p','linked-records',linked.length ? `Linked interest: ${linked.map(a=>`${a.fullName} (${a.destinationCity})`).join('; ')}` : 'No adoption interest linked yet.'));
  }
  const form=el('form','record-form');
  const statuses=Object.entries(statusNames).filter(([key])=>!volunteer||key!=='preparing');
  const status=select(statuses,record.status,`Status for ${record.fullName}`);
  form.append(labeled('Review status',status));
  let match;
  if(!volunteer) {
    const candidates=state.volunteers.filter(v=>v.destinationCountry===record.destinationCountry&&(!['closed','completed'].includes(v.status)||v.id===record.volunteerId));
    const options=[['','No volunteer linked'],...candidates.map(v=>[v.id,`${v.fullName} · ${v.departureDate} · ${v.departureCity} to ${v.destinationCity}${v.destinationAirport?` (${v.destinationAirport})`:''}`])];
    match=select(options,record.volunteerId||'',`Flight volunteer for ${record.fullName}`);
    form.append(labeled('Possible flight volunteer',match,'Same destination country only. Check dates, airport, airline, and transfer arrangements with both people. Linking a record does not book travel.'));
  }
  const notes=el('textarea');notes.rows=3;notes.maxLength=2000;notes.value=record.notes||'';notes.placeholder='Route review, agreed cost, next action…';
  form.append(labeled('Private follow-up notes',notes));
  const save=el('button','button primary','Save review');save.type='submit';
  const feedback=el('p','record-feedback');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
  form.append(save,feedback);card.append(form,el('p','record-ref',`Reference: ${record.id}`));
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(state.saving)return;
    if(!volunteer&&status.value==='matched'&&!match.value){feedback.textContent='Choose a flight volunteer before marking this record as matched.';feedback.classList.add('error');match.focus();return;}
    const body={status:status.value,notes:notes.value.trim(),...(!volunteer?{volunteerId:match.value}:{})};
    state.saving=true;for(const c of form.elements)c.disabled=true;$('#refresh-records').disabled=true;save.textContent='Saving…';feedback.textContent='';feedback.classList.remove('error');
    try {
      await api(`/api/admin/international/${type}/${encodeURIComponent(record.id)}`,{method:'PATCH',body:JSON.stringify(body)});
      Object.assign(record,body);heading.querySelector('.badge').textContent=statusNames[record.status];
      feedback.textContent='Review saved. No travel is booked and no email is sent.';
      setNotice('Saved locally. Refresh to update linked records and active filters.');
    }catch(error){feedback.textContent=error.message;feedback.classList.add('error');}
    finally{state.saving=false;for(const c of form.elements)c.disabled=false;$('#refresh-records').disabled=false;save.textContent='Save review';}
  });
  return card;
}
function render() {
  const query=$('#record-search').value.trim().toLocaleLowerCase();const status=$('#record-status').value;
  for(const type of ['applications','volunteers']) {
    const records=state[type].filter(r=>(!status||r.status===status)&&(!query||[r.fullName,r.email,r.destinationCity,r.destinationAirport,r.departureCity,r.departureAirport,r.animalName,country(r.destinationCountry)].filter(Boolean).join(' ').toLocaleLowerCase().includes(query)));
    $(`#${type}-count`).textContent=state[type].length;
    $(`#${type}-list`).replaceChildren(...records.map(r=>renderCard(r,type)));
    $(`#${type}-empty`).hidden=records.length>0;
  }
}
function showTab(name) {
  if(state.saving)return;
  state.tab=name;
  for(const type of ['applications','volunteers']) {
    const active=type===name;const tab=$(`#${type}-tab`);
    tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;$(`#${type}-panel`).hidden=!active;
  }
}
async function load() {
  $('#refresh-records').disabled=true;
  try {
    if(!state.token)state.token=(await api('/api/admin/session')).token;
    const data=await api('/api/admin/international');state.applications=data.applications;state.volunteers=data.volunteers;render();setNotice(`${state.applications.length} adoption interest forms · ${state.volunteers.length} flight volunteer registrations`);
  } catch(error){setNotice(`Records could not be loaded. ${error.message} Use Refresh to try again.`,true);state.token='';}
  finally{$('#refresh-records').disabled=false;}
}
for(const name of ['applications','volunteers']){
  const tab=$(`#${name}-tab`);tab.addEventListener('click',()=>showTab(name));
  tab.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?'applications':event.key==='End'?'volunteers':name==='applications'?'volunteers':'applications';showTab(next);$(`#${next}-tab`).focus();});
}
$('#record-search').addEventListener('input',()=>{if(!state.saving)render();});
$('#record-status').addEventListener('change',()=>{if(!state.saving)render();});
$('#refresh-records').addEventListener('click',()=>{if(!state.saving)load();});
load();
