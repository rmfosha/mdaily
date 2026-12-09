// Change CANONICAL_TIME_ZONE in config.js to choose the calendar used for "Today".
const TIME_ZONE = window.DISCOVERY_CONFIG?.CANONICAL_TIME_ZONE || 'America/Los_Angeles';
const entryNode = document.querySelector('#entry');
const picker = document.querySelector('#date-picker');
const favoritesButton = document.querySelector('#favorites-button');
const favoritesKey = '365-discovery-favorites-v1';
let entries = [];
let currentEntry = null;
let favoritesOnly = false;

function zonedDate(now = new Date(), timeZone = TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-US', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(now);
  const value = Object.fromEntries(parts.filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
  return `${value.year}-${value.month}-${value.day}`;
}
function keyForDate(isoDate) { return isoDate.slice(5); }
function favorites() { try { return JSON.parse(localStorage.getItem(favoritesKey) || '[]').filter(x => typeof x === 'string'); } catch { return []; } }
function updateFavoriteCount() { document.querySelector('#favorite-count').textContent = favorites().length; }
function safeLink(source) { const a=document.createElement('a'); a.href=source.url; a.textContent=source.title; a.target='_blank'; a.rel='noopener noreferrer'; return a; }
function render(entry, dateLabel, emptyMessage) {
  entryNode.replaceChildren(); entryNode.setAttribute('aria-busy','false'); currentEntry=entry;
  if (!entry) {
    const box=document.createElement('div'); box.className='empty'; const h=document.createElement('h2');h.textContent='A page still waiting to be filled.'; const p=document.createElement('p');p.textContent=emptyMessage || 'There isn’t a discovery for this date yet. Try another day, or let the random button surprise you.'; const b=document.createElement('button');b.className='text-button';b.textContent='Return to today';b.addEventListener('click',showToday);box.append(h,p,b);entryNode.append(box);return;
  }
  const meta=document.createElement('div');meta.className='entry-meta';const date=document.createElement('span');date.textContent=dateLabel;const dot=document.createElement('span');dot.className='dot';dot.textContent='·';const category=document.createElement('span');category.className='category';category.textContent=entry.category;meta.append(date,dot,category);
  const h=document.createElement('h2');h.textContent=entry.title;entryNode.append(meta,h);
  if(entry.dek){const d=document.createElement('p');d.className='dek';d.textContent=entry.dek;entryNode.append(d)}
  for(const paragraph of entry.body){const p=document.createElement('p');p.className='body-copy';p.textContent=paragraph;entryNode.append(p)}
  if(entry.question){const q=document.createElement('section');q.className='question';const prompt=document.createElement('p');prompt.textContent=entry.question.prompt;const reveal=document.createElement('button');reveal.className='answer-button';reveal.textContent='Reveal the answer';reveal.setAttribute('aria-expanded','false');const answer=document.createElement('p');answer.className='answer';answer.hidden=true;answer.textContent=`${entry.question.answer} ${entry.question.explanation}`;reveal.addEventListener('click',()=>{answer.hidden=!answer.hidden;reveal.textContent=answer.hidden?'Reveal the answer':'Hide the answer';reveal.setAttribute('aria-expanded',String(!answer.hidden))});q.append(prompt,reveal,answer);entryNode.append(q)}
  const bottom=document.createElement('div');bottom.className='entry-bottom';const sources=document.createElement('div');sources.className='sources';const label=document.createElement('span');label.className='source-label';label.textContent='FOLLOW THE THREAD';sources.append(label);for(const s of entry.sources)sources.append(safeLink(s));
  const save=document.createElement('button');save.className='save-button';const isSaved=favorites().includes(entry.id);save.setAttribute('aria-pressed',String(isSaved));save.textContent=isSaved?'♥ Saved':'♡ Save';save.addEventListener('click',()=>{let list=favorites();list=list.includes(entry.id)?list.filter(x=>x!==entry.id):[...list,entry.id];localStorage.setItem(favoritesKey,JSON.stringify(list));updateFavoriteCount();render(entry,dateLabel)});bottom.append(sources,save);entryNode.append(bottom);
}
function showDate(isoDate){picker.value=isoDate;const key=keyForDate(isoDate);const entry=entries.find(e=>e.date_key===key);render(entry,new Date(`${isoDate}T12:00:00`).toLocaleDateString(undefined,{month:'long',day:'numeric'}),`There isn’t a reviewed discovery for ${new Date(`${isoDate}T12:00:00`).toLocaleDateString(undefined,{month:'long',day:'numeric'})} yet.`)}
function showToday(){favoritesOnly=false;favoritesButton.setAttribute('aria-pressed','false');showDate(zonedDate())}
function showFavorites(){
  favoritesOnly=true;favoritesButton.setAttribute('aria-pressed','true');entryNode.replaceChildren();entryNode.setAttribute('aria-busy','false');currentEntry=null;
  const saved=entries.filter(e=>favorites().includes(e.id));
  if(!saved.length){render(null,'Favorites','You haven’t saved any discoveries yet. Open one and tap Save to keep it here.');return}
  const heading=document.createElement('div');heading.className='entry-meta';heading.textContent=`YOUR FAVORITES · ${saved.length}`;entryNode.append(heading);
  const title=document.createElement('h2');title.textContent='Saved for another day';entryNode.append(title);
  for(const item of saved){const row=document.createElement('div');row.className='favorite-row';const info=document.createElement('div');const name=document.createElement('strong');name.textContent=item.title;const detail=document.createElement('span');detail.textContent=`${item.category} · ${item.date_key}`;info.append(name,detail);const open=document.createElement('button');open.className='text-button';open.textContent='Open →';open.setAttribute('aria-label',`Open favorite: ${item.title}`);open.addEventListener('click',()=>render(item,`Favorite · ${item.date_key}`));row.append(info,open);entryNode.append(row)}
}
document.querySelector('#today-button').addEventListener('click',showToday);
picker.addEventListener('change',()=>{favoritesOnly=false;favoritesButton.setAttribute('aria-pressed','false');showDate(picker.value)});
document.querySelector('#random-button').addEventListener('click',()=>{favoritesOnly=false;favoritesButton.setAttribute('aria-pressed','false');const pool=entries.filter(e=>e.editorial.status==='reviewed');if(!pool.length)return render(null,'','No reviewed discoveries are available yet.');const item=pool[Math.floor(Math.random()*pool.length)];render(item,`A RANDOM DISCOVERY · ${item.date_key}`)});
favoritesButton.addEventListener('click',()=>favoritesOnly?showToday():showFavorites());
fetch('./content/entries.json').then(r=>{if(!r.ok)throw new Error('Content could not be loaded');return r.json()}).then(data=>{entries=data.filter(e=>e.editorial?.status==='reviewed');updateFavoriteCount();showToday()}).catch(()=>render(null,'','The discovery collection could not be loaded. Try refreshing the page.'));
