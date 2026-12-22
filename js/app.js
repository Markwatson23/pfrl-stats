
const $=id=>document.getElementById(id),esc=s=>String(s??'-').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>Number(x||0).toLocaleString('en-GB'),pct=(n,d)=>d?((100*n/d).toFixed(1)+'%'):'-';
let tab='overview';
const driverNames=[...new Set(DB.results.map(x=>x.driver))].sort((a,b)=>a.localeCompare(b));
const circuits=[...new Set(DB.races.map(x=>x.event))].sort((a,b)=>a.localeCompare(b));
function updateDriverOptions(){
const previous=$('driver').value,season=$('season').value;
const available=season==='all'?driverNames:[...new Set(DB.results.filter(x=>x.season==season&&x.round!==0).map(x=>x.driver))].sort((a,b)=>a.localeCompare(b));
$('driver').innerHTML='<option value="">Select a Driver</option><option value="all">All Drivers</option>'+available.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join('');
$('driver').value=previous==='all'||available.includes(previous)?previous:'';
}
updateDriverOptions();
$('circuit').innerHTML='<option value="all">All Circuits</option>'+circuits.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join('');
const selected=()=>({s:$('season').value,d:$('driver').value||'all',c:$('circuit').value});
function filt(a,{s,d,c},includePre=false){return a.filter(x=>(s==='all'||x.season==s)&&(c==='all'||x.event===c)&&(d==='all'||(x.driver??x.winner)===d)&&(includePre||x.round!==0))}
function getRaces(f){return filt(DB.races,{...f,d:'all'})}function getRows(f){return filt(DB.results,f)}
function applicablePointsAdjustments(rows){
  return (DB.championshipAdjustments||[]).filter(item=>{
    const seasonEntries=DB.results.filter(row=>row.season===item.season&&row.driver===item.driver&&row.round>0&&row.round<=item.round);
    return seasonEntries.length>0&&seasonEntries.every(entry=>rows.some(row=>row.season===entry.season&&row.round===entry.round&&row.driver===entry.driver));
  });
}
function effectivePoints(row,context){
  // Race rows always show the points scored in that race. Official standings adjustments
  // are added to season totals only (see pointsTotal and seasonAdjustmentFor).
  return Number(row.points)||0;
}
function dotdWinner(r){
  // League rule (4 Dec 2026): one Driver of the Day per race. A recorded community vote wins; otherwise the in-game award.
  return r.dotd||(!r.gameDotdExcluded&&r.gameDotd)||null;
}
function dotdCells(r,link){
  const n=dotdWinner(r);
  return [['Driver of the Day',n?(link?navLink(driverUrl(n),n):esc(n)):'Not recorded']];
}
function seasonAdjustmentFor(name,rows,teamName){
  return applicablePointsAdjustments(rows).filter(item=>teamName?normTeam(item.team)===teamName:item.driver===name).reduce((total,item)=>total+item.points,0);
}
function countback(a,b){for(let p=1;p<=30;p++){const x=((b.finishes||{})[p]||0)-((a.finishes||{})[p]||0);if(x)return x}return 0}
function pointsTotal(rows){return rows.reduce((total,row)=>total+(Number(row.points)||0),0)+applicablePointsAdjustments(rows).reduce((total,item)=>total+item.points,0);}
function pointsAdjustmentDetails(rows){
  const adjustments=applicablePointsAdjustments(rows);
  if(!adjustments.length)return '';
  return '<details class="panel"><summary>Official standings adjustments</summary><p>These adjustments reconcile the race archive with the official standings graphic. They are included in season totals but not in any single race, because the race they belong to is unconfirmed.</p>'+
  archiveTable(['Driver','Adjustment','Explanation'],adjustments.map(item=>[esc(item.driver),(item.points>0?'+':'')+item.points,esc(item.notes)]))+'</details>';
}

function awardCount(r,name){const w=dotdWinner(r);return Number(!!w&&(name==='all'||w===name))}
function metrics(rows,races,name){let r=rows.filter(x=>name==='all'||x.driver===name),rr=races.filter(x=>name==='all'||x.winner===name),poles=races.filter(x=>name==='all'||x.pole===name),dotd=races.filter(x=>name==='all'||x.dotd===name);return {starts:r.length,wins:rr.length,podiums:r.filter(x=>x.status==='Finished'&&x.position>=1&&x.position<=3).length,poles:poles.length,dotd:races.reduce((n,r)=>n+awardCount(r,name),0),points:pointsTotal(r),dnf:r.filter(x=>x.status==='DNF').length,finish:r.filter(x=>x.status==='Finished'&&Number.isFinite(x.position)),qual:r.filter(x=>Number.isFinite(x.qual))}}
const lapTime=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?Math.floor(v/60)+':'+(v%60).toFixed(3).padStart(6,'0'):'-';
const avg=(arr,key)=>arr.length?(arr.reduce((a,x)=>a+Number(x[key]),0)/arr.length).toFixed(2):'-';
const metricTypes=[['starts','Race entries'],['wins','Victories'],['podiums','Podiums'],['poles','Pole positions'],['dotd','Driver of the Day'],['points','Total points']];
const metricUrl=(driver,type,season='all')=>'#metric/'+encodeURIComponent(driver)+'/'+type+'/'+season;
function spotlightCards(m,driver,season){
return '<div class="stats">'+metricTypes.map(([key,label])=>{
const val=key==='points'?fmt(m.points):m[key];
return '<a class="stat metric-stat" href="'+metricUrl(driver,key,season)+'" aria-label="View '+esc(label)+' for '+esc(driver)+'"><small>'+label+'</small><strong>'+val+'</strong><span class="metric-more">View breakdown →</span></a>';
}).join('')+'</div>';
}
function metricPage(name,type,season){
const detailTypes=[...metricTypes,['avg-qual','Average qualifying position'],['avg-finish','Average race finish']];
const def=detailTypes.find(x=>x[0]===type);
if(!def)return '<div class="panel"><h2>Statistic not found</h2></div>';
const rows=DB.results.filter(x=>x.driver===name&&(x.round!==0||x.season===12)&&(season==='all'||String(x.season)===season));
const races=DB.races.filter(x=>x.round!==0&&(season==='all'||String(x.season)===season));
if(!rows.length)return '<div class="panel"><h2>No recorded races for this driver and season.</h2></div>';
const m=metrics(rows,races,name);
const averageKey=type==='avg-qual'?'qual':type==='avg-finish'?'position':null;
const matches=rows.filter(x=>averageKey?(averageKey==='qual'?validQual(x):validFinish(x)):type==='starts'||type==='points'||type==='wins'&&x.status==='Finished'&&x.position===1||type==='podiums'&&x.status==='Finished'&&x.position>=1&&x.position<=3||type==='poles'&&races.some(r=>r.season===x.season&&r.round===x.round&&r.pole===name)||type==='dotd'&&races.some(r=>r.season===x.season&&r.round===x.round&&awardCount(r,name)>0));
const ordered=matches.slice().sort((a,b)=>b.season-a.season||b.round-a.round);
const description={starts:'Every recorded race entry.',wins:'Every race victory.',podiums:'Every top-three race finish.',poles:'Every race where this driver was recorded as pole-sitter.',dotd:'Every recorded Driver of the Day award.',points:'Points earned in each recorded race.','avg-qual':'Average of recorded qualifying positions.','avg-finish':'Average of classified race finishes.'};
const resultRows=ordered.map(x=>{
const a=raceArticles[x.season+'-'+x.round]||{};
const links=[a.preview?'<a href="'+esc(a.preview)+'" target="_blank" rel="noopener noreferrer">Preview ↗</a>':'',a.review?'<a href="'+esc(a.review)+'" target="_blank" rel="noopener noreferrer">Review ↗</a>':''].filter(Boolean).join(' · ');
const detail=averageKey?'P'+x[averageKey]:type==='points'?fmt(x.points??0):type==='starts'?esc(x.status):type==='wins'?'P1':type==='podiums'?'P'+x.position:type==='poles'?'Pole': 'DOTD';
return [navLink(raceUrl(x),'S'+x.season+' R'+x.round+' · '+x.event),esc(x.team),x.grid??'-',x.position??'-',detail,links||'-'];
});
return (type==='points'?pointsAdjustmentDetails(rows):'')+'<div class="archive-heading"><button class="archive-back" data-back>← Driver Spotlight</button><span class="muted">'+(season==='all'?'All recorded seasons':'Season '+season)+'</span></div>'+
'<div class="archive-hero"><div class="sectionlabel">'+navLink(driverUrl(name),name)+' · Driver statistics</div><h2>'+def[1]+'</h2><p>'+description[type]+'</p><div class="metric-total">'+(averageKey?averagePosition(rows,averageKey).value:type==='points'?fmt(m.points):m[type])+'</div></div>'+
'<div class="archive-links">'+detailTypes.map(([key,label])=>'<a class="'+(key===type?'metric-current':'')+'" href="'+metricUrl(name,key,season)+'">'+label+'</a>').join('')+'</div>'+
'<div class="panel"><h2>'+ordered.length+' '+(ordered.length===1?'race':'races')+'</h2>'+archiveTable(['Grand Prix','Team','Grid','Finish','Result','Articles'],resultRows)+'</div>'+
'<p class="muted">Select any Grand Prix for the full classification. Preview and review links appear where articles are available.</p>';
}
function cards(m){return `<div class="stats">${[['Race entries',m.starts],['Victories',m.wins],['Podiums',m.podiums],['Pole positions',m.poles],['DOTD awards',m.dotd],['Total points',fmt(m.points)]].map(([k,v])=>`<div class="stat"><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>`}
function table(headers,rows){return `<div class="tablewrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map((x,i)=>`<td${i?' class="num"':''}>${x}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${headers.length}" class="muted">No recorded results for this selection.</td></tr>`}</tbody></table></div>`}
function leaderboard(rows,races){let names=[...new Set(rows.map(x=>x.driver))],items=names.map(n=>({name:n,...metrics(rows,races,n)})).sort((a,b)=>b.wins-a.wins||b.podiums-a.podiums||b.points-a.points);return table(['Driver','Starts','Wins','Podiums','Poles','DOTD','Points'],items.map(x=>[navLink(driverUrl(x.name),x.name),x.starts,x.wins,x.podiums,x.poles,x.dotd,fmt(x.points)]))}
function raceHistory(rows){return table(['Season','Round','Circuit','Driver','Team','Qual','Grid','Finish','Status','Points'],rows.slice().sort((a,b)=>b.season-a.season||b.round-a.round||Number(a.position||999)-Number(b.position||999)).map(x=>[x.season,x.round,navLink(raceUrl(x),x.event),navLink(driverUrl(x.driver),x.driver),esc(x.team),x.qual??'-',x.grid??'-',x.position??'-',esc(x.status),x.points??'-']))}

const normTeam=x=>String(x||'Unknown').replace(/^(Red Bull Racing).*$/,'Red Bull').replace(/^(Racing Bulls).*$/,'Racing Bulls').replace(/^(Alpine).*$/,'Alpine').replace(/^(Aston Martin).*$/,'Aston Martin').replace(/^(Williams).*$/,'Williams').replace(/^(McLaren).*$/,'McLaren').replace(/^(Haas).*$/,'Haas').replace(/^(Kick Sauber).*$/,'Kick Sauber');
const ordered=(items,key)=>items.slice().sort((a,b)=>b[key]-a[key]||a.name.localeCompare(b.name));
function officialStandingsReference(season){
  const snapshot=DB.officialStandings;
  if(!snapshot||!['all',String(snapshot.season)].includes(String(season)))return '';
  const penalties=snapshot.drivers.filter(driver=>driver.penaltyPoints>0);
  return '<details class="panel"><summary>Official standings graphic reference</summary><p>Season 12 totals through Miami, Round 9. The supplied graphics are headed Round 10 with 77% season progress.</p><p>Penalty points shown on the graphic: '+penalties.map(driver=>esc(driver.driver)+' '+driver.penaltyPoints).join(' · ')+'. They are already reflected in the official totals and are not deducted again.</p><p>Some graphic wins, fastest-lap and event counters differ from the race archive. The supplied counters are retained below for reference.</p>'+
  archiveTable(['Driver','Official points','Wins','2nd','3rd','Fastest laps','Poles','Events'],snapshot.drivers.map(driver=>[esc(driver.driver),driver.points,driver.wins,driver.seconds,driver.thirds,driver.fastestLaps,driver.poles,driver.events]))+
  archiveTable(['Team','Official points','Wins','2nd','3rd','Fastest laps','Poles','Events'],snapshot.teams.map(team=>[esc(team.team),team.points,team.wins,team.seconds,team.thirds,team.fastestLaps,team.poles,team.events]))+'</details>';
}

function championship(f){
const rows=getRows({...f,d:'all'}),byDriver=new Map(),byTeam=new Map();
for(const r of rows){let p=effectivePoints(r,rows),team=normTeam(r.team);
if(!byDriver.has(r.driver))byDriver.set(r.driver,{name:r.driver,points:0,starts:0,wins:0,podiums:0,finishes:{},prov:false});
let d=byDriver.get(r.driver);d.points+=p;d.starts++;if(r.status==='Finished'&&Number.isFinite(r.position))d.finishes[r.position]=(d.finishes[r.position]||0)+1;if(r.pointsProvisional&&p)d.prov=true;d.wins+=r.status==='Finished'&&r.position===1?1:0;d.podiums+=r.status==='Finished'&&r.position<=3&&r.position>=1?1:0;
if(r.constructorEligible!==false){if(!byTeam.has(team))byTeam.set(team,{name:team,points:0,starts:0,wins:0,finishes:{},prov:false});let t=byTeam.get(team);t.points+=p;t.starts++;t.wins+=r.status==='Finished'&&r.position===1?1:0;if(r.status==='Finished'&&Number.isFinite(r.position))t.finishes[r.position]=(t.finishes[r.position]||0)+1;if(r.pointsProvisional&&p)t.prov=true}}
for(const d of byDriver.values())d.points+=seasonAdjustmentFor(d.name,rows);for(const t of byTeam.values())t.points+=seasonAdjustmentFor(null,rows,t.name);
const rankPoints=(a,b)=>b.points-a.points||countback(a,b)||a.name.localeCompare(b.name);const provMark=()=>'';const drivers=[...byDriver.values()].sort(rankPoints),teams=[...byTeam.values()].sort(rankPoints),top=drivers[0]?.points||1;
return '<div class="notice">'+(f.s==='12'?'Standings after Round '+Math.max(...DB.races.filter(r=>r.season===12).map(r=>r.round))+' · '+(DB.races.filter(r=>r.season===12).sort((a,b)=>b.round-a.round)[0].provisional?'Provisional results':'Final results')+'. Ties are decided on countback: most wins, then second places, then thirds. Wins and podiums count championship rounds only (non-points Round 0 races are excluded).':f.s==='all'?'All-season points totals across recorded races. Select a season for its championship standings.':'Recorded Season '+esc(f.s)+' results.')+'</div>'+(/^\d+$/.test(f.s)&&window.pfrlChampionshipLinks?pfrlChampionshipLinks(f.s):'')+
'<div class="panel"><h2>'+(f.s==='all'?'All-season Driver Points':'Driver Standings')+'</h2>'+table(['#','Driver','Points','Gap','Starts','Wins','Podiums'],drivers.map((d,i)=>[i+1,esc(d.name),fmt(d.points)+provMark(d),i===0?'Leader':'−'+fmt(top-d.points),d.starts,d.wins,d.podiums]))+'</div>'+
'<div class="panel"><h2>'+(f.s==='all'?'All-season Team Points':'Constructor Standings')+'</h2>'+table(['#','Team','Recorded points','Entries'],teams.map((t,i)=>[i+1,(/^\d+$/.test(f.s)?'<a class="teamchip" href="#team/'+encodeURIComponent(t.name)+'/'+f.s+'">'+esc(t.name)+'</a>':'<span class="teamchip">'+esc(t.name)+'</span>'),fmt(t.points)+provMark(t),t.starts]))+'</div>'+pointsAdjustmentDetails(rows)+officialStandingsReference(f.s);
}
function driverExtras(rows,m){
const clean=rows.filter(x=>x.status==='Finished'&&Number.isFinite(x.position));
const gains=clean.filter(x=>Number.isFinite(x.grid)).map(x=>({...x,gain:x.grid-x.position}));
const best=gains.sort((a,b)=>b.gain-a.gain)[0];
const winrate=pct(m.wins,m.starts),podiumrate=pct(m.podiums,m.starts);
const circuits=[...new Set(rows.map(x=>x.event))].sort();
const form=rows.slice().sort((a,b)=>b.season-a.season||b.round-a.round).slice(0,5);
return '<div class="panel"><h2>Career Highlights</h2><div class="metricgrid">'+
[['Win rate',winrate],['Podium rate',podiumrate],['Best grid-to-finish gain',best?('+'+best.gain+' · '+esc(best.event)):'-'],['Circuits raced',circuits.length]].map(([k,v])=>'<div class="metricbox"><small class="muted">'+k+'</small><b>'+v+'</b></div>').join('')+
'</div></div><div class="panel"><h2>Last Five Recorded Races</h2>'+table(['Season','Round','Circuit','Grid','Finish','Points'],form.map(x=>[x.season,x.round,esc(x.event),x.grid??'-',x.status==='Finished'?(x.position??'-'):esc(x.status),x.points??0]))+'</div>';
}
function raceCentre(f){
const all=getRaces({...f,d:'all'}).slice().sort((a,b)=>b.season-a.season||b.round-a.round);
const latest=DB.races.filter(x=>x.round!==0).slice().sort((a,b)=>b.season-a.season||b.round-a.round)[0];
const previews=availableRaceArticles(f).filter(item=>!item.hasResults);
const opts=all.map(x=>'<option value="'+x.season+'-'+x.round+'">S'+x.season+' R'+x.round+' · '+esc(x.event)+'</option>').join('');
return latestRaceCoverage()+'<div class="panel"><h2>Race Centre</h2><p>Browse race results by season or circuit.</p><div class="archive-links"><a href="#section/circuit">By circuit →</a><a href="./season9.html">Season 9 archive →</a></div>'+
(latest?'<div class="notice"><strong>Latest race · '+navLink(raceUrl(latest),'Season '+latest.season+' · '+latest.event+(latest.provisional?' · Provisional results →':' · Final results →'))+'</strong></div>':'')+
'<div class="filters"><div><label for="archiveSeason">Browse a season</label><select id="archiveSeason"><option value="all"'+(f.s==='all'?' selected':'')+'>All Seasons</option>'+[12,11,10,9].map(n=>'<option value="'+n+'"'+(f.s===String(n)?' selected':'')+'>Season '+n+(n===9?' · Archive':'')+'</option>').join('')+'</select></div></div>'+
(previews.length?'<h3>Race previews</h3><div class="archive-links">'+previews.map(item=>'<a href="'+raceUrl(item)+'">S'+item.season+' · R'+item.round+' · '+esc(item.event)+' preview →</a>').join('')+'</div>':'')+
'<div class="archive-links">'+all.map(x=>'<a href="'+raceUrl(x)+'">S'+x.season+' · R'+x.round+' · '+esc(x.event)+'</a>').join('')+'</div>'+
(all.length?'<label for="raceChoice">Quick race classification</label><select id="raceChoice">'+opts+'</select><div id="raceDetail"></div>':'<p>No races match the selected filters.</p>')+'</div>';
}
function renderRaceDetail(){
const el=$('raceChoice');if(!el)return;
const [s,round]=el.value.split('-').map(Number),r=DB.races.find(x=>x.season===s&&x.round===round),rows=DB.results.filter(x=>x.season===s&&x.round===round);
$('raceDetail').innerHTML='<div class="sectionlabel">'+esc(r.event)+' · Season '+s+' · Round '+round+'</div>'+
'<div class="metricgrid">'+[['Winner',r.winner],['Pole sitter',r.pole],...dotdCells(r,false).map(([k,v])=>[k,v.replace(/<[^>]+>/g,'')]),['Entries',r.entries]].map(([k,v])=>'<div class="metricbox"><small class="muted">'+k+'</small><b>'+esc(String(v))+'</b></div>').join('')+'</div>'+
'<div class="panel"><h2>Race Classification</h2><p>'+navLink(raceUrl(r),'Open the full '+r.event+' Grand Prix page')+'</p>'+raceHistory(rows)+'</div>';
}



// raceArticles and articleRaceNames live in data/articles.js

function availableRaceArticles(filters={}){
  return Object.entries(raceArticles).map(([key,articles])=>{
    const [season,round]=key.split('-').map(Number);
    const race=DB.races.find(item=>item.season===season&&item.round===round);
    return {season,round,event:race?.event||articleRaceNames[key]||'Grand Prix',articles,hasResults:Boolean(race)};
  }).filter(item=>(!filters.s||filters.s==='all'||String(item.season)===String(filters.s))&&
    (!filters.c||filters.c==='all'||item.event===filters.c))
    .sort((a,b)=>b.season-a.season||b.round-a.round);
}

function latestRaceCoverage(){
  const articles=availableRaceArticles();
  const preview=articles.find(item=>item.articles.preview);
  const review=articles.find(item=>item.articles.review);
  if(!preview&&!review)return '';
  const link=(item,type)=>item?'<a href="'+esc(item.articles[type])+'" target="_blank" rel="noopener noreferrer">'+esc(item.event)+' '+type+' ↗</a>':'';
  return '<section class="panel"><h2>Latest race coverage</h2><div class="archive-links">'+link(preview,'preview')+link(review,'review')+'</div></section>';
}

const raceKey=r=>r.season+'-'+r.round;
const raceUrl=r=>'#race/'+r.season+'/'+r.round;
const driverUrl=d=>'#driver/'+encodeURIComponent(d);
const circuitUrl=c=>'#circuit/'+encodeURIComponent(c);
const navLink=(url,label)=>'<a class="archive-link" href="'+url+'">'+esc(label)+'</a>';
function archiveTable(headers,rows){return '<div class="tablewrap"><table><thead><tr>'+headers.map((h,i)=>'<th'+(i?' class="num"':'')+'>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>'<td data-label="'+esc(headers[i])+'"'+(i?' class="num"':'')+'>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function racePage(season,round){
const r=DB.races.find(x=>x.season===season&&x.round===round);
if(!r){const upcoming=raceArticles[season+'-'+round];if(upcoming)return '<div class="archive-heading"><button class="archive-back" data-back>← Race Centre</button></div><div class="archive-hero"><h2>'+esc(articleRaceNames[season+'-'+round]||({6:'Japanese',8:'Barcelona',9:'Miami'})[round]||'Upcoming')+' Grand Prix'+'</h2><div class="archive-links">'+Object.entries(upcoming).map(([k,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(k==='preview'?'Race preview':k==='review'?'Race review':'Race replay')+' ↗</a>').join('')+'</div></div><div class="panel"><div class="sectionlabel">Race information</div><p>Season '+esc(season)+' · Round '+esc(round)+'</p><p>Qualifying and race results will be added when available.</p></div>';return '<div class="panel"><h2>Race not found</h2></div>'};
const rows=DB.results.filter(x=>x.season===season&&x.round===round),articles=raceArticles[raceKey(r)]||{};
const podium=[1,2,3].map(p=>rows.find(x=>x.status==='Finished'&&x.position===p));
const fastest=rows.filter(x=>typeof x.bestlap==='number'&&Number.isFinite(x.bestlap)&&x.bestlap>0).sort((a,b)=>a.bestlap-b.bestlap)[0];
const links=Object.entries(articles).map(([k,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(k==='preview'?'Race preview':k==='review'?'Race review':'Race replay')+' ↗</a>').join('');
return '<div class="archive-heading"><button class="archive-back" data-back>← Race Centre</button><span class="muted">Season '+season+' / Round '+round+'</span></div>'+
'<div class="archive-hero"><div class="sectionlabel">Grand Prix archive'+(r.provisional?' · PROVISIONAL':r.final||r.season===12&&r.round===6?' · FINAL':'')+'</div><h2>'+esc(r.event)+' Grand Prix'+(r.provisional?' (Provisional)':r.final||r.season===12&&r.round===6?' (Final)':'')+'</h2><p>Season '+season+' · Round '+round+' · '+r.entries+' race entries'+''+'</p><div class="archive-links">'+(links||'<span class="muted">Previews and reviews will appear here when their links are added.</span>')+'</div></div>'+
'<div class="panel"><h2>Previous races at '+esc(r.event)+'</h2><div class="archive-links">'+DB.races.filter(x=>x.event===r.event&&raceId(x)!==raceId(r)&&x.round!==0).map(x=>'<a href="'+raceUrl(x)+'">Season '+x.season+' · Round '+x.round+' · '+esc(x.winner)+'</a>').join('')+'</div></div><div class="archive-cards">'+[['Winner',navLink(driverUrl(r.winner),r.winner)],['Pole position',navLink(driverUrl(r.pole),r.pole)],['Fastest recorded lap',fastest?navLink(driverUrl(fastest.driver),fastest.driver)+' · '+lapTime(fastest.bestlap):'Not recorded'],...dotdCells(r,true),['Confirmed finishers',r.finished],['DNFs',r.dnf]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'+
(season===12&&round===8?'<section class="panel"><h2>Barcelona result notes</h2><p>Barcelona race and qualifying classification are final. All 16 times are recorded on soft tyres.</p><p>DerQuotenPole set the fastest lap: 1:15.199. AngryGuns finished +12.622s; Frobby +16.760s. Available race lap times, gaps, stops and penalties are recorded below. AngryGuns’ race best lap, the top two pit-stop counts, completed laps and lower-order gaps covered by penalty indicators remain unrecorded.</p><p>FreshOJ is Driver of the Day, reported most overtakes and the biggest classified gain: P12 to P6 (+6). No overtake count was supplied.</p><p>Phwew is labelled DNF. Schumi is classified P15 without a DNF label and receives 1 PFRL point. Thorsten #67 is identified as thorrie2000, recorded under the existing Thorrie profile for McLaren.</p></section>':'')+
(season===12&&(round===8||round===10)?'<details class="panel"><summary>'+esc(r.event)+' race timing and penalties</summary>'+archiveTable(['Driver','Gap / status','Pit stops','Penalty'],rows.slice().sort((a,b)=>a.position-b.position).map(x=>[navLink(driverUrl(x.driver),x.driver),x.status==='DNF'?'DNF':typeof x.gap==='number'?'+'+x.gap.toFixed(3)+'s':esc(x.gap||'Not recorded'),x.pitStops??'Not recorded',x.penaltySeconds===undefined?'Not recorded':x.penaltySeconds?x.penaltySeconds+'s':'None shown']))+'</details>':'')+
(season===12&&round===9?'<section class="panel"><h2>Miami classification notes</h2><p>Final official result. Schumi is disqualified; Watson and Thorrie are DNF. AngryGuns is Driver of the Day and Links set the fastest lap, 1:33.836.</p><p>Grid positions are reconstructed from the graphic where possible. Schumi’s grid position, full qualifying results, qualifying times, gaps, stops and completed laps remain unrecorded.</p></section>':'')+
grandPrixHighlights(r,rows)+'<div class="panel"><h2>Podium</h2><div class="podium-grid">'+podium.map((x,i)=>'<div class="podium-place"><span class="rank">P'+(i+1)+'</span><strong>'+(x?navLink(driverUrl(x.driver),x.driver):'Not recorded')+'</strong><small>'+esc(x?.team||'')+'</small></div>').join('')+'</div></div>'+
'<div class="panel"><h2>Race classification</h2>'+archiveTable(['Finish','Driver','Team','Grid','Qualifying position','Qualifying lap','Status','Points','Best lap'],rows.slice().sort((a,b)=>(a.position??999)-(b.position??999)).map(x=>[x.position??'-',navLink(driverUrl(x.driver),x.driver),esc(x.team),x.grid??'-',x.qual??'-',lapTime(x.qlap),esc(x.status),x.points??'-',lapTime(x.bestlap)]))+'</div>'+
raceReportPanel(r,rows)+(season===12&&round===6?"<details class=\"panel\"><summary>Japan timing, penalties and post-race standings</summary><p>Cleanest driver: Links. Qualifying times were set on intermediates.</p><p>Penalty details are shown where available. Adjusted gaps were not calculated.</p><div class=\"tablewrap\"><table><thead><tr><th>Driver</th><th>Gap / status</th></tr></thead><tbody><tr><td>DerQuotenPole</td><td>41:49.984</td></tr><tr><td>AngryGuns</td><td>+7.596</td></tr><tr><td>Frobby</td><td>+23.347</td></tr><tr><td>Insejnikk</td><td>+ penalty 3s</td></tr><tr><td>Schumi</td><td>+29.790</td></tr><tr><td>Links</td><td>+31.537</td></tr><tr><td>Watson</td><td>+31.552</td></tr><tr><td>FreshOJ</td><td>+31.909</td></tr><tr><td>Imadd</td><td>+52.393</td></tr><tr><td>Ash</td><td>+ penalty 10s</td></tr><tr><td>Lukasz</td><td>+55.616</td></tr><tr><td>WildCat</td><td>+ penalty 3s</td></tr><tr><td>MagicNinja</td><td>+ penalty 12s</td></tr><tr><td>CJ-drama</td><td>+3 laps</td></tr><tr><td>Big Wootz</td><td>+ penalty 10s</td></tr><tr><td>Thorrie</td><td>DNF</td></tr></tbody></table></div><p>Drivers: DerQuotenPole 130 · Links 120 · AngryGuns 89 · Frobby 85.</p><p>Constructors: Cadillac 182 · Mercedes 173 · Racing Bulls 146 · Alpine 104. The earlier 3-point Austin adjustment was removed following reconciliation with the official standings.</p></details>":'')+
'<p>'+navLink(circuitUrl(r.event),'View '+r.event+' circuit history')+'</p>';
}

const validGrid=x=>Number.isInteger(x.grid)&&x.grid>0;
const validQual=x=>Number.isInteger(x.qual)&&x.qual>0;
const validFinish=x=>x.status==='Finished'&&Number.isInteger(x.position)&&x.position>0;
const raceId=x=>x.season+'-'+x.round;
const orderedResults=a=>a.slice().sort((x,y)=>y.season-x.season||y.round-x.round);
const averagePosition=(a,key)=>{const v=a.filter(x=>key==='qual'?validQual(x):validFinish(x));return {value:v.length?(v.reduce((sum,x)=>sum+x[key],0)/v.length).toFixed(2):'-',count:v.length}};
const resultLink=x=>navLink(raceUrl(x),'S'+x.season+' R'+x.round+' · '+x.event);
const badgeStat=(label,value,detail='')=>'<div class="metricbox"><small class="muted">'+esc(label)+'</small><b>'+esc(String(value))+'</b>'+(detail?'<small class="muted">'+esc(detail)+'</small>':'')+'</div>';
function performanceChart(rows){
const data=rows.slice().sort((a,b)=>a.season-b.season||a.round-b.round).filter(x=>validQual(x)||validFinish(x));
if(!data.length)return '<p class="muted">No qualifying or classified finish data available.</p>';
const w=Math.max(720,data.length*38),h=262,left=45,right=20,top=20,bottom=62,plotW=w-left-right,plotH=h-top-bottom;
const maxPos=Math.max(12,...data.flatMap(x=>[validQual(x)?x.qual:0,validFinish(x)?x.position:0]));
const xx=i=>left+(data.length===1?plotW/2:i*plotW/(data.length-1));
const yy=v=>top+(v-1)*plotH/(maxPos-1);
const series=(key,valid,color)=>{let lines=[],segment=[];data.forEach((x,i)=>{if(valid(x)){segment.push(xx(i).toFixed(1)+','+yy(x[key]).toFixed(1));}else if(segment.length){if(segment.length>1)lines.push('<polyline points="'+segment.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.5"/>');segment=[];}});if(segment.length>1)lines.push('<polyline points="'+segment.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.5"/>');return lines.join('')+data.map((x,i)=>valid(x)?'<a href="'+raceUrl(x)+'"><circle cx="'+xx(i)+'" cy="'+yy(x[key])+'" r="5" fill="'+color+'"><title>S'+x.season+' R'+x.round+' '+esc(x.event)+' · P'+x[key]+'</title></circle></a>':'').join('');};
const grid=[1,5,10,maxPos].filter((v,i,a)=>a.indexOf(v)===i).map(v=>'<line x1="'+left+'" x2="'+(w-right)+'" y1="'+yy(v)+'" y2="'+yy(v)+'" stroke="#355041" stroke-dasharray="4 5"/><text x="'+(left-10)+'" y="'+(yy(v)+4)+'" fill="#b4c6b9" font-size="11" text-anchor="end">P'+v+'</text>').join('');
const labels=data.map((x,i)=>'<text x="'+xx(i)+'" y="'+(h-19)+'" fill="#b4c6b9" font-size="10" text-anchor="middle">R'+x.round+'</text>').join('');
// season markers (Mark, 11 Dec 2026): a line and the season name where each season starts
const seasonMarks=data.map((x,i)=>i===0||x.season!==data[i-1].season?'<line x1="'+(i?(xx(i)+xx(i-1))/2:left-8).toFixed(1)+'" x2="'+(i?(xx(i)+xx(i-1))/2:left-8).toFixed(1)+'" y1="'+(top-6)+'" y2="'+(h-bottom+4)+'" stroke="#5a5a64" stroke-dasharray="2 4"/><text x="'+((i?(xx(i)+xx(i-1))/2:left-8)+6).toFixed(1)+'" y="'+(h-4)+'" fill="#F2EEE6" font-size="10.5" font-weight="700">Season '+x.season+'</text>':'').join('');
return '<div class="chart-scroll"><svg role="img" aria-label="Qualifying and race finishing positions over time, lower positions are better" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg">'+grid+seasonMarks+series('qual',validQual,'#39FF00')+series('position',validFinish,'#FF5F00')+labels+'</svg></div><div class="chart-legend"><span style="color:#39FF00">● Qualifying</span><span style="color:#FF5F00">● Race finish</span><small>Higher on chart = better position. Select a dot to open its Grand Prix.</small></div>';
}
const medalTiers=[{name:'Bronze',className:'bronze'},{name:'Silver',className:'silver'},{name:'Gold',className:'gold'},{name:'Platinum',className:'platinum'},{name:'Diamond',className:'diamond'}];
// Medals (Mark, 15 Dec 2026): "people want to collect medals… you want to get all of them". The collection is judged against each
// driver's own results, so every driver can complete it, front-runner or back of the grid. Wins, poles, podiums and the other
// grid-based feats are Legends: shown with pride, but not part of the set.
const achievementTracks=[
{title:'Race Veteran',description:'Classified race finishes',thresholds:[1,10,25,50,100],icon:'🏁',kind:'finishes'},
{title:'Fan Favourite',description:'Driver of the Day awards',thresholds:[1,3,5,10,20],icon:'⭐',kind:'dotd'},
{title:'Points Hunter',description:'Career championship points recorded',thresholds:[1,50,100,250,500],icon:'⚡',kind:'points'},
{title:'Race Winner',description:'Grand Prix victories',thresholds:[1,3,5,10,25],icon:'🏆',kind:'wins',legend:true},
{title:'Podium Collector',description:'Top-three race finishes',thresholds:[1,5,10,25,50],icon:'🥇',kind:'podiums',legend:true},
{title:'Qualifying Master',description:'Pole positions',thresholds:[1,3,5,10,20],icon:'⏱',kind:'poles',legend:true}
];
function achievementData(rows,races,name){
const ordered=rows.slice().sort((a,b)=>a.season-b.season||a.round-b.round),raceSet=new Set(ordered.map(raceId));
const relevantRaces=races.filter(x=>raceSet.has(raceId(x)));
return {entries:ordered.length,finishes:ordered.filter(validFinish).length,wins:ordered.filter(x=>validFinish(x)&&x.position===1).length,podiums:ordered.filter(x=>validFinish(x)&&x.position<=3).length,dotd:relevantRaces.reduce((n,r)=>n+awardCount(r,name),0),poles:relevantRaces.filter(x=>x.pole===name).length,points:pointsTotal(ordered)};
}
const specialAchievementDefs=[
{id:'comeback',name:'Comeback',icon:'🚀',desc:'Finish 3 places higher than you started, or win from anywhere but pole'},
{id:'personal',name:'Personal Best',icon:'📈',desc:'From your 5th finish on, match or beat your best ever finish'},
{id:'pbqual',name:'Personal Best Qualifying',icon:'⏱️',desc:'From your 5th qualifying on, match or beat your best ever grid slot'},
{id:'above',name:'Above Your Average',icon:'🎯',desc:'Finish 3 places better than your last 5 races\' average (if that average is inside the top 4, a win counts)'},
{id:'qualifier',name:'Qualifying Upset',icon:'⚡',desc:'Qualify 3 places better than your last 5 qualifying average (if that average is inside the top 4, pole counts)'},
{id:'hold',name:'Hold Your Ground',icon:'🛡️',desc:'Finish where you started or higher, 5 races in a row'},
{id:'mate',name:'Beat Your Team-mate',icon:'🤝',desc:'Finish ahead of your team-mate 3 races in a row'},
{id:'mateq',name:'Out-qualify Your Team-mate',icon:'🔀',desc:'Qualify ahead of your team-mate 3 races in a row'},
{id:'rain',name:'Rain Master',icon:'🌧️',desc:'Finish a wet race higher than your average finish that season'},
{id:'season',name:'Best Season Yet',icon:'📅',desc:'Beat your best points total from an earlier season'},
{id:'improver',name:'The Improver',icon:'🌱',desc:'Your last 5 finishes average better than the 5 before them (by 3 places, or less if you\'re already near the front)'},
{id:'recovery',name:'Recovery Drive',icon:'🔧',desc:'Score points in the race straight after a retirement'},
{id:'point',name:'Points Breakthrough',icon:'✨',desc:'Score your first championship point'},
{id:'consistent',name:'Points Run',icon:'🔁',desc:'Score points in 5 races in a row'},
{id:'survivor',name:'Race Survivor',icon:'🏁',desc:'Finish 5 races in a row'},
{id:'iron',name:'Iron Man',icon:'🔩',desc:'Finish 10 races in a row'},
{id:'untouchable',name:'Lights to Flag',icon:'👑',desc:'Take pole and win the same race',legend:true},
{id:'triple',name:'Triple Crown',icon:'💎',desc:'Pole, win and fastest race lap at one race',legend:true},
{id:'hat',name:'Hat-Trick',icon:'🔥',desc:'Win 3 races in a row',legend:true},
{id:'podstreak',name:'Podium Streak',icon:'🥂',desc:'On the podium 3 races in a row',legend:true},
{id:'circuit',name:'Circuit Specialist',icon:'🗺️',desc:'Win 3 races at the same circuit',legend:true},
{id:'underdog',name:'The Underdog',icon:'🐺',desc:'Win a race starting outside the top 10',legend:true},
{id:'comebackking',name:'Comeback King',icon:'🚀',desc:'Gain 10 places from grid to finish',legend:true},
{id:'backmarker',name:'Back of the Grid Hero',icon:'⚔️',desc:'Start 15th or lower and finish in the top 10',legend:true},
{id:'topten',name:'Top Ten Regular',icon:'🔟',desc:'10 top-ten finishes',legend:true},
{id:'qualgain',name:'Saturday Specialist',icon:'⏱',desc:'Qualify in the top 10 five times',legend:true}
];
function specialAchievements(rows,races,name){
const a=rows.filter(x=>x.round>=1&&x.round<90).sort((x,y)=>x.season-y.season||x.round-y.round),byRace=new Map(races.map(x=>[raceId(x),x]));
const winsByCircuit=new Map(),unlocked=new Map();
const unlock=(id,x)=>{if(x&&!unlocked.has(id))unlocked.set(id,x)};
const run=(predicate,n)=>{let count=0;for(const x of a){count=predicate(x)?count+1:0;if(count>=n)return x}return null};
const mean=v=>v.reduce((n,y)=>n+y,0)/v.length;
unlock('consistent',run(x=>validFinish(x)&&Number(x.points)>0,5));
unlock('survivor',run(validFinish,5));
unlock('iron',run(validFinish,10));
unlock('hat',run(x=>validFinish(x)&&x.position===1,3));
unlock('podstreak',run(x=>validFinish(x)&&x.position<=3,3));
// team-mates: the other drivers in the same team in that race (reserves who drove are counted as team-mates for that race)
const mates=x=>DB.results.filter(y=>y.season===x.season&&y.round===x.round&&y.driver!==x.driver&&y.team&&y.team===x.team);
let hold=0,mate=0,mateq=0,prev=null;
const finished=[],qualifying=[],seasonPts=new Map();let gains=0,topten=0,topqual=0;
for(const x of a){
const r=byRace.get(raceId(x))||{},wet=r.wet==='race'||r.wet==='both';
const pts=Number(x.points)||0,before=Math.max(-Infinity,...[...seasonPts].filter(([y])=>y<x.season).map(([,v])=>v));
seasonPts.set(x.season,(seasonPts.get(x.season)||0)+pts);
if(Number.isFinite(before)&&seasonPts.get(x.season)>before)unlock('season',x);
const ms=mates(x);
if(ms.length){const ahead=validFinish(x)&&ms.every(m=>!validFinish(m)||x.position<m.position);mate=ahead?mate+1:0;if(mate>=3)unlock('mate',x);
const mq=ms.filter(validQual);if(validQual(x)&&mq.length){mateq=mq.every(m=>x.qual<m.qual)?mateq+1:0;if(mateq>=3)unlock('mateq',x);}}
if(validFinish(x)){
if(x.position<=10&&++topten===10)unlock('topten',x);
if(pts>0)unlock('point',x);
if(finished.length>=4&&x.position<=Math.min(...finished.map(y=>y.position)))unlock('personal',x);
if(validGrid(x)){
const gain=x.grid-x.position;
if(gain>=3||(x.position===1&&x.grid>1))unlock('comeback',x);
if(gain>=10)unlock('comebackking',x);
if(x.grid>=15&&x.position<=10)unlock('backmarker',x);
if(x.grid>10&&x.position===1)unlock('underdog',x);
hold=x.position<=x.grid?hold+1:0;if(hold>=5)unlock('hold',x);
}
if(prev&&!validFinish(prev)&&pts>0)unlock('recovery',x);
if(finished.length>=5){const avg=mean(finished.slice(-5).map(y=>y.position));if(x.position<=avg-3||(avg<=4&&x.position===1&&x.position<avg))unlock('above',x);}
if(wet){const others=a.filter(y=>y!==x&&y.season===x.season&&validFinish(y));if(others.length>=2&&x.position<mean(others.map(y=>y.position)))unlock('rain',x);}
finished.push(x);
if(finished.length>=10){const last=mean(finished.slice(-5).map(y=>y.position)),prior=mean(finished.slice(-10,-5).map(y=>y.position));if(last<prior&&prior-last>=Math.min(3,prior-1))unlock('improver',x);}
if(x.position===1){const n=(winsByCircuit.get(x.event)||0)+1;winsByCircuit.set(x.event,n);if(n>=3)unlock('circuit',x);}
}else hold=0;
if(validQual(x)){
if(x.qual<=10&&++topqual===5)unlock('qualgain',x);
if(qualifying.length>=4&&x.qual<=Math.min(...qualifying.map(y=>y.qual)))unlock('pbqual',x);
if(qualifying.length>=5){const avg=mean(qualifying.slice(-5).map(y=>y.qual));if(x.qual<=avg-3||(avg<=4&&x.qual===1&&x.qual<avg))unlock('qualifier',x);}
qualifying.push(x);
}
if(r.pole===name&&validFinish(x)&&x.position===1){
unlock('untouchable',x);
const fastest=DB.results.filter(y=>y.season===x.season&&y.round===x.round&&Number.isFinite(y.bestlap)&&y.bestlap>0).sort((u,v)=>u.bestlap-v.bestlap)[0];
if(fastest&&fastest.driver===name)unlock('triple',x);
}
prev=x;
}
return unlocked;
}
function achievementUnlockRace(rows,races,name,kind,threshold){
const a=rows.slice().sort((x,y)=>x.season-y.season||x.round-y.round),lookup=new Map(races.map(x=>[raceId(x),x]));let total=0;
for(const x of a){const r=lookup.get(raceId(x));if(kind==='finishes'&&validFinish(x)||kind==='wins'&&validFinish(x)&&x.position===1||kind==='podiums'&&validFinish(x)&&x.position<=3||kind==='poles'&&r&&r.pole===name )total++;if(kind==='dotd'&&r)total+=awardCount(r,name);if(kind==='points')total+=effectivePoints(x,rows);if(total>=threshold)return x}return null;
}
function earnedAchievementCabinet(rows,races,name){
const stats=achievementData(rows,races,name),special=specialAchievements(rows,races,name),first=rows.slice().sort((a,b)=>a.season-b.season||a.round-b.round)[0];
const medals=achievementTracks.flatMap(track=>track.thresholds.map((threshold,i)=>({track,threshold,tier:medalTiers[i]})).filter(x=>stats[x.track.kind]>=x.threshold));
const standard=medals.map(x=>{const race=achievementUnlockRace(rows,races,name,x.track.kind,x.threshold);return '<a class="achievement-medal earned-achievement-link '+x.tier.className+' earned" href="'+(race?raceUrl(race):'#achievements/'+encodeURIComponent(name))+'"><span class="medal-art"><span>'+x.track.icon+'</span></span><strong>'+x.tier.name+'</strong><small>'+esc(x.track.title)+' · '+x.threshold+'</small><span class="medal-status">View unlocking race →</span></a>';}).join('');
const specials=specialAchievementDefs.filter(d=>special.has(d.id)).map(d=>'<a class="special-medal earned earned-achievement-link" href="'+raceUrl(special.get(d.id))+'"><span class="special-medal-art">'+d.icon+'</span><strong>'+esc(d.name)+'</strong><small>'+esc(d.desc)+'</small><span class="special-medal-status">View unlocking race →</span></a>').join('');
return '<div class="achievement-intro"><strong>'+(medals.length+special.size+(first?1:0))+' achievements unlocked</strong><span>Only medals earned so far are shown below</span></div>'+
(first?'<a class="achievement-first earned-achievement-link" href="'+raceUrl(first)+'"><span class="achievement-first-icon">🏎</span><div><strong>Rookie Debut · First Race</strong><p>View debut Grand Prix →</p></div></a>':'')+
(standard?'<h3>Career medals</h3><div class="achievement-medals earned-medal-grid">'+standard+'</div>':'')+
(specials?'<h3>Special achievements</h3><div class="special-medal-grid">'+specials+'</div>':'')+
(!first&&!standard&&!specials?'<p class="muted">No achievements unlocked yet.</p>':'')+
'<p class="achievement-explore"><a class="archive-link" href="#achievements/'+encodeURIComponent(name)+'">View all achievements, locked medals and progress →</a></p>';
}
function achievementsPage(name){
const rows=DB.results.filter(x=>x.driver===name&&(x.round!==0||x.season===12));
if(!rows.length)return '<div class="panel"><h2>Driver not found</h2></div>';
const races=DB.races.filter(x=>x.round!==0||x.season===12);
return '<div class="archive-heading"><button class="archive-back" data-back>← Driver profile</button></div><div class="archive-hero"><div class="sectionlabel">PFRL Achievement Collection</div><h2>'+esc(name)+' · All Achievements</h2><p>Earned and locked medals, requirements and progress towards the next tier.</p><p>'+navLink(driverUrl(name),'Back to '+name+'\'s Driver HQ →')+'</p></div><div class="panel">'+trophyCabinet(rows,races,name)+'</div>';
}
function trophyCabinet(rows,races,name){
const stats=achievementData(rows,races,name),first=rows.slice().sort((a,b)=>a.season-b.season||a.round-b.round)[0];
const tracks=achievementTracks.map(track=>{
const current=stats[track.kind],highest=track.thresholds.reduce((n,t,i)=>current>=t?i:n,-1),next=track.thresholds.find(t=>t>current);
const cards=track.thresholds.map((threshold,i)=>{const tier=medalTiers[i],earned=current>=threshold;
return '<div class="achievement-medal '+tier.className+(earned?' earned':' pending')+'" title="'+esc(track.title)+' · '+tier.name+' · '+threshold+' '+esc(track.description)+'"><span class="medal-art"><span>'+track.icon+'</span></span><strong>'+tier.name+'</strong><small>'+threshold+' '+(track.kind==='points'?'pts':'')+'</small>'+(earned?'<span class="medal-status">UNLOCKED</span>':'<span class="medal-status">LOCKED</span>')+'</div>';}).join('');
return '<section class="achievement-track"><div class="achievement-track-head"><div><h3>'+track.icon+' '+esc(track.title)+'</h3><p>'+esc(track.description)+'</p></div><strong>'+fmt(current)+'</strong></div><div class="achievement-medals">'+cards+'</div>'+(next?'<div class="achievement-progress"><div style="width:'+Math.min(100,current/next*100).toFixed(1)+'%"></div></div><small class="muted">'+fmt(next-current)+' to next medal ('+fmt(next)+')</small>':'<small class="muted">All five medals unlocked</small>')+'</section>';
}).join('');
const specials=specialAchievements(rows,races,name);
const specialHtml='<section class="achievement-special"><h3>Special Achievement Medals</h3><p class="muted">Racecraft, consistency and improvement - not just wins and podiums.</p><div class="special-medal-grid">'+specialAchievementDefs.map(d=>{const x=specials.get(d.id);return '<div class="special-medal '+(x?'earned':'pending')+'"><span class="special-medal-art">'+d.icon+'</span><strong>'+esc(d.name)+'</strong><small>'+esc(d.desc)+'</small><span class="special-medal-status">'+(x?resultLink(x):'LOCKED')+'</span></div>';}).join('')+'</div></section>';
const firstRace='<div class="achievement-first"><span class="achievement-first-icon">🏎</span><div><strong>First Race · Rookie Debut</strong><p>'+(first?'Unlocked · '+resultLink(first):'Not yet unlocked')+'</p></div></div>';
const earnedCount=achievementTracks.reduce((n,t)=>n+t.thresholds.filter(v=>stats[t.kind]>=v).length,first?1:0);
return '<div class="achievement-intro"><strong>'+(earnedCount+specials.size)+' / '+(achievementTracks.length*5+1+specialAchievementDefs.length)+' medals earned</strong><span>Career achievements across all recorded seasons</span></div>'+firstRace+tracks;
}
function downloadDriverCard(name){
const a=DB.results.filter(x=>x.driver===name&&(x.round!==0||x.season===12)),races=DB.races.filter(x=>x.round!==0||x.season===12),m=metrics(a,races,name),q=averagePosition(a,'qual'),fin=averagePosition(a,'position'),stats=achievementData(a,races,name),special=specialAchievements(a,races,name);
const team=a.slice().sort((x,y)=>y.season-x.season||y.round-x.round)[0]?.team||'Team not recorded';
const medals=achievementTracks.map(t=>{const i=t.thresholds.reduce((n,v,j)=>stats[t.kind]>=v?j:n,-1);return i<0?null:t.title+' · '+medalTiers[i].name}).filter(Boolean).concat(specialAchievementDefs.filter(d=>special.has(d.id)).map(d=>d.name));
const clean=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const cells=[['RACES',m.starts],['WINS',m.wins],['PODIUMS',m.podiums],['POLES',m.poles],['DOTD',m.dotd],['POINTS',Math.round(m.points*100)/100],['AVG QUAL',q.value],['AVG FINISH',fin.value]];
const medalLines=medals.slice(0,12).map((x,i)=>'<text x="'+(72+(i%2)*490)+'" y="'+(675+Math.floor(i/2)*43)+'" fill="#bff7d2" font-size="23" font-weight="600">★ '+clean(x)+'</text>').join('');
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#174d34"/><stop offset=".65" stop-color="#101b17"/><stop offset="1" stop-color="#4a2e15"/></linearGradient></defs><rect width="1080" height="1080" fill="#0b0e13"/><rect x="28" y="28" width="1024" height="1024" rx="32" fill="url(#bg)" stroke="#39FF00" stroke-width="7"/><text x="70" y="104" fill="#39FF00" font-size="29" font-family="Arial,sans-serif" font-weight="800" letter-spacing="4">PFRL PADDOCK / DRIVER CARD</text><text x="70" y="220" fill="white" font-size="72" font-family="Arial,sans-serif" font-weight="900">'+clean(window.displayName?displayName(name):name)+'</text><text x="72" y="267" fill="#e8ad68" font-size="28" font-family="Arial,sans-serif">'+clean(team)+'</text>'+cells.map(([label,v],i)=>'<g transform="translate('+(70+(i%4)*245)+' '+(340+Math.floor(i/4)*128)+')"><text fill="#a8c7b4" font-size="19" font-family="Arial,sans-serif">'+label+'</text><text y="61" fill="#ff9b45" font-size="49" font-family="Arial,sans-serif" font-weight="800">'+clean(v)+'</text></g>').join('')+'<text x="70" y="625" fill="#ffffff" font-size="29" font-family="Arial,sans-serif" font-weight="800">CAREER MEDALS · '+medals.length+' HIGHLIGHTS</text><g font-family="Arial,sans-serif">'+medalLines+'</g><text x="70" y="1012" fill="#9db7a6" font-size="19" font-family="Arial,sans-serif">Recorded seasons only · PFRL Race Control</text></svg>';
const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='PFRL-'+name.replace(/[^a-z0-9_-]/gi,'-')+'-Driver-Card.svg';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function driverOverview(name,rows){
const a=orderedResults(rows),q=averagePosition(a,'qual'),fin=averagePosition(a,'position'),recent=a.slice(0,5);
const finished=a.filter(validFinish),gains=finished.filter(validGrid).map(x=>({...x,gain:x.grid-x.position}));
const biggest=gains.slice().sort((x,y)=>y.gain-x.gain)[0],points=pointsTotal(a);
const races=DB.races.filter(x=>a.some(y=>raceId(y)===raceId(x)));
const m=metrics(a,races,name),team=a[0]?.team||'Not recorded';
const careerMedals=achievementData(a,races,name);const earnedMedals=achievementTracks.map(t=>{const tier=t.thresholds.reduce((v,n,i)=>careerMedals[t.kind]>=n?i:v,-1);return tier>=0?'<span class="career-medal '+medalTiers[tier].className+'" title="'+esc(t.title)+' · '+medalTiers[tier].name+'">'+t.icon+' '+esc(t.title)+' · '+medalTiers[tier].name+'</span>':'';}).filter(Boolean).join('');
const earnedSpecials=specialAchievementDefs.filter(d=>specialAchievements(a,races,name).has(d.id)).map(d=>'<span class="career-medal special" title="'+esc(d.desc)+'">'+d.icon+' '+esc(d.name)+'</span>').join('');
const form=recent.map(x=>'<a href="'+raceUrl(x)+'" class="form-tile"><small>S'+x.season+' R'+x.round+'</small><strong>'+(validFinish(x)?'P'+x.position:esc(x.status))+'</strong><small>'+esc(x.event)+'</small></a>').join('');
const finishPositions=finished.map(x=>x.position);
const best=finished.slice().sort((x,y)=>x.position-y.position)[0];
const poleCount=m.poles;
const milestones=[['First victory',a.filter(x=>validFinish(x)&&x.position===1).slice().reverse()[0]],['First podium',a.filter(x=>validFinish(x)&&x.position<=3).slice().reverse()[0]],['First pole',a.filter(x=>races.some(r=>raceId(r)===raceId(x)&&r.pole===name)).slice().reverse()[0]],['100th cumulative point',(()=>{let total=0;return a.slice().reverse().find(x=>(total+=effectivePoints(x,a))>=100)})()]];
const milestoneHtml=milestones.map(([label,x])=>'<div class="milestone"><span>'+esc(label)+'</span><strong>'+(x?resultLink(x):'Not yet recorded')+'</strong></div>').join('');
const consecutive=(predicate)=>{let best=0,now=0;for(const x of a.slice().reverse()){now=predicate(x)?now+1:0;best=Math.max(best,now)}return best};
const circuits=[...new Set(a.map(x=>x.event))].map(c=>{const z=a.filter(x=>x.event===c),f=z.filter(validFinish),q=z.filter(validQual),laps=z.filter(x=>Number.isFinite(x.bestlap)&&x.bestlap>0),qlaps=z.filter(x=>Number.isFinite(x.qlap)&&x.qlap>0);return {c,z,f,q,laps,qlaps,best:f.length?Math.min(...f.map(x=>x.position)):999,pts:pointsTotal(z)};}).sort((x,y)=>y.pts-x.pts||x.c.localeCompare(y.c));
const circuitTable=archiveTable(['Circuit','Entries','Best finish','Avg qualifying','Avg finish','Best qualifying lap','Best race lap','Points'],circuits.map(x=>[navLink(circuitUrl(x.c),x.c),x.z.length,x.best===999?'-':'P'+x.best,averagePosition(x.z,'qual').value,averagePosition(x.z,'position').value,x.qlaps.length?lapTime(Math.min(...x.qlaps.map(z=>z.qlap))):'-',x.laps.length?lapTime(Math.min(...x.laps.map(z=>z.bestlap))):'-',fmt(x.pts)]));
return '<div class="panel"><div class="overview-head"><h2>Driver HQ</h2><span class="muted">'+esc(team)+'</span></div><div class="metricgrid">'+
badgeStat('Average qualifying position',q.value,q.count+' recorded qualifying results')+
badgeStat('Average race finish',fin.value,fin.count+' classified finishes')+
badgeStat('Positions gained (classified)',gains.reduce((n,x)=>n+x.gain,0),gains.length+' races with valid grids')+
badgeStat('Average positions gained',gains.length?(gains.reduce((n,x)=>n+x.gain,0)/gains.length).toFixed(2):'-',gains.length+' valid races')+
badgeStat('Best finish',best?'P'+best.position+' · '+best.event:'-')+
badgeStat('Biggest comeback',biggest?(biggest.gain>0?'+':'')+biggest.gain+' · '+biggest.event:'-')+
badgeStat('Longest podium streak',consecutive(x=>validFinish(x)&&x.position<=3))+
badgeStat('Longest points streak',consecutive(x=>validFinish(x)&&Number(x.points)>0))+
'</div><h3>Last five races</h3><div class="form-strip">'+form+'</div></div>'+
'<div class="panel"><h2>Qualifying & race performance</h2><p>Position by Grand Prix across recorded seasons.</p>'+performanceChart(a)+'</div>'+ '<div class="panel"><h2>My Achievements</h2>'+earnedAchievementCabinet(a,races,name)+'</div>'+
'<div class="panel"><h2>Personal circuit records</h2>'+circuitTable+'</div>'+
'<div class="panel"><h2>Shareable career card</h2><div class="career-card"><small>PFRL PADDOCK · DRIVER CAREER</small><h2>'+esc(name)+'</h2><p>'+esc(team)+'</p><div class="career-numbers">'+[['ENTRIES',m.starts],['WINS',m.wins],['PODIUMS',m.podiums],['POLES',poleCount],['POINTS',fmt(points)],['AVG QUAL',q.value],['AVG FINISH',fin.value]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div><div class="career-medals">'+(earnedMedals+earnedSpecials||'<span class="muted">No medals unlocked yet</span>')+'</div></div><p class="muted"><button type="button" class="download-card" data-download-driver="'+encodeURIComponent(name)+'">Download collectible driver card ↓</button><span class="muted"> SVG graphic · recorded seasons only</span></p></div>';
}
function overtakingPage(season){
const rows=DB.results.filter(x=>x.round!==0&&(season==='all'||String(x.season)===season)&&validGrid(x)&&validFinish(x));
const by=new Map();for(const x of rows){if(!by.has(x.driver))by.set(x.driver,{driver:x.driver,count:0,gain:0,best:null});const d=by.get(x.driver),g=x.grid-x.position;d.count++;d.gain+=g;if(!d.best||g>d.best.g)d.best={g,x};}
const data=[...by.values()].sort((a,b)=>b.gain-a.gain||b.gain/b.count-a.gain/a.count);
return '<div class="archive-heading"><button class="archive-back" data-back>← Records</button></div><div class="archive-hero"><h2>Positions Gained Championship</h2><p>Classified finishes with a valid starting grid · '+(season==='all'?'All recorded seasons':'Season '+esc(season))+'</p></div><div class="panel">'+archiveTable(['Driver','Races','Total gained','Average per race','Biggest gain'],data.map(x=>[navLink(driverUrl(x.driver),x.driver),x.count,(x.gain>0?'+':'')+x.gain,(x.gain/x.count).toFixed(2),x.best?navLink(raceUrl(x.best.x),(x.best.g>0?'+':'')+x.best.g+' · '+x.best.x.event):'-']))+'</div><p class="muted">Calculated as starting grid minus finishing position. DNFs, DNSs, DSQs and missing or zero grids are excluded; this is not a count of on-track overtakes.</p>';
}
function rivalryPage(a,b,season){
const rows=DB.results.filter(x=>x.round!==0&&(season==='all'||String(x.season)===season));
const aa=rows.filter(x=>x.driver===a),bb=rows.filter(x=>x.driver===b),byB=new Map(bb.map(x=>[raceId(x),x]));
const pairs=aa.map(x=>[x,byB.get(raceId(x))]).filter(x=>x[1]).sort((x,y)=>y[0].season-x[0].season||y[0].round-x[0].round);
let aq=0,bq=0,ar=0,br=0,qt=0,rt=0;
for(const [x,y] of pairs){if(validQual(x)&&validQual(y)){qt++;if(x.qual<y.qual)aq++;if(y.qual<x.qual)bq++;}if(validFinish(x)&&validFinish(y)){rt++;if(x.position<y.position)ar++;if(y.position<x.position)br++;}}
const points=pointsTotal;
const head=archiveTable(['Metric',a,b],[['Shared race entries',pairs.length,pairs.length],['Qualifying H2H wins',aq,bq],['Race H2H wins (both classified)',ar,br],['Average qualifying',averagePosition(pairs.map(x=>x[0]),'qual').value,averagePosition(pairs.map(x=>x[1]),'qual').value],['Average race finish',averagePosition(pairs.map(x=>x[0]),'position').value,averagePosition(pairs.map(x=>x[1]),'position').value],['Points in shared races',fmt(points(pairs.map(x=>x[0]))),fmt(points(pairs.map(x=>x[1])))]]);
return '<div class="archive-heading"><button class="archive-back" data-back>← Head to Head</button></div><div class="archive-hero"><div class="sectionlabel">Rivalry Centre</div><h2>'+esc(a)+' vs '+esc(b)+'</h2><p>'+pairs.length+' shared race entries · '+qt+' qualifying comparisons · '+rt+' classified race comparisons</p></div><div class="panel"><h2>Head-to-head scoreboard</h2>'+head+'</div><div class="panel"><h2>Every shared Grand Prix</h2>'+archiveTable(['Grand Prix',a+' qualifying',b+' qualifying',a+' result',b+' result',a+' points',b+' points'],pairs.map(([x,y])=>[resultLink(x),validQual(x)?'P'+x.qual:'-',validQual(y)?'P'+y.qual:'-',validFinish(x)?'P'+x.position:esc(x.status),validFinish(y)?'P'+y.position:esc(y.status),x.points??0,y.points??0]))+'</div>';
}
function teammatePage(name,season){
const all=DB.results.filter(x=>x.round!==0&&(season==='all'||String(x.season)===season));
const mine=all.filter(x=>x.driver===name);
const byId=new Map(mine.map(x=>[raceId(x),x]));
const mates=all.filter(x=>x.driver!==name&&byId.has(raceId(x))&&normTeam(x.team)===normTeam(byId.get(raceId(x)).team));
const names=[...new Set(mates.map(x=>x.driver))];
return '<div class="archive-heading"><button class="archive-back" data-back>← Driver HQ</button></div><div class="archive-hero"><h2>'+esc(name)+' · Teammate Battles</h2><p>Teammates are matched by team and Grand Prix, not assumed from the current roster.</p></div>'+
(names.length?names.map(n=>{const entries=mates.filter(x=>x.driver===n),shared=entries.map(x=>[byId.get(raceId(x)),x]);let qa=0,qb=0,ra=0,rb=0;for(const [x,y] of shared){if(validQual(x)&&validQual(y)){qa+=x.qual<y.qual?1:0;qb+=y.qual<x.qual?1:0;}if(validFinish(x)&&validFinish(y)){ra+=x.position<y.position?1:0;rb+=y.position<x.position?1:0;}}return '<div class="panel"><h2>'+esc(name)+' vs '+navLink(driverUrl(n),n)+'</h2>'+archiveTable(['Comparison',name,n],[['Shared races',shared.length,shared.length],['Qualifying H2H',qa,qb],['Race H2H (both classified)',ra,rb],['Points',pointsTotal(shared.map(pair=>pair[0])),pointsTotal(shared.map(pair=>pair[1]))],['Average qualifying',averagePosition(shared.map(p=>p[0]),'qual').value,averagePosition(shared.map(p=>p[1]),'qual').value],['Average finish',averagePosition(shared.map(p=>p[0]),'position').value,averagePosition(shared.map(p=>p[1]),'position').value]])+'<p>'+navLink('#rivalry/'+encodeURIComponent(name)+'/'+encodeURIComponent(n)+'/'+season,'Full rivalry and race-by-race breakdown →')+'</p></div>';}).join(''):'<div class="panel"><p>No same-team shared race entries recorded for this selection.</p></div>');
}
function compactRaceHistory(rows){
const sorted=rows.slice().sort((a,b)=>b.season-a.season||b.round-a.round);
const seasons=[...new Set(sorted.map(x=>x.season))];
return '<div class="mobile-race-history">'+seasons.map((season,i)=>{
const races=sorted.filter(x=>x.season===season),finished=races.filter(validFinish),points=pointsTotal(races);
return '<details class="race-season" '+(i===0?'open':'')+'><summary><span><strong>Season '+season+'</strong><small>'+races.length+' races · '+finished.length+' finishes · '+fmt(points)+' pts</small></span><span class="season-chevron">⌄</span></summary><div class="race-season-rows">'+races.map(x=>{
const finish=validFinish(x)?'P'+x.position:esc(x.status||'-'),grid=validGrid(x)?'P'+x.grid:'-',gain=validGrid(x)&&validFinish(x)?x.grid-x.position:null;
return '<a class="race-history-row" href="'+raceUrl(x)+'"><div class="race-history-main"><span class="race-history-round">R'+x.round+'</span><span class="race-history-event">'+esc(x.event)+'<small>'+esc(x.team||'Team not recorded')+'</small></span><span class="race-history-finish '+(validFinish(x)&&x.position<=3?'race-history-podium':'')+'">'+finish+'</span></div><div class="race-history-sub"><span>Grid '+grid+'</span><span>'+(gain===null?'':(gain>0?'▲ +'+gain:gain<0?'▼ '+gain:'= 0')+' places')+'</span><span>'+fmt(Number(x.points)||0)+' pts</span></div></a>';
}).join('')+'</div></details>';
}).join('')+'</div>';
}
function driverFinder(names, races){
const latest=races.slice().sort((a,b)=>b.season-a.season||b.round-a.round)[0];
const latestDrivers=new Set(latest?DB.results.filter(x=>raceId(x)===raceId(latest)&&x.status!=='DNS').map(x=>x.driver):[]);
const visible=names.filter(name=>latestDrivers.has(name));
return '<label for="driverSearch">Find your driver</label><input id="driverSearch" class="driver-search" type="search" placeholder="Search driver names…" autocomplete="off"><p class="mini" id="driverSearchCount" aria-live="polite">'+visible.length+' drivers</p><p class="mini">'+(latest?'Showing drivers from '+esc(latest.event)+'. Search to find other drivers.':'Search to find a driver.')+'</p><div class="driver-chip-grid" id="driverSearchResults">'+names.map(name=>'<a data-driver-name="'+esc(name.toLowerCase())+'"'+(latestDrivers.has(name)?' data-latest-driver':' hidden')+' href="'+driverUrl(name)+'">'+esc(name)+' →</a>').join('')+'</div><p id="driverSearchEmpty" class="muted" hidden>No drivers found. Try another name.</p>';
}
function driverSnapshot(name){
const season=Math.max(...DB.races.filter(x=>x.round>0).map(x=>x.season)),data=powerRankingsData(String(season)),d=data.data.find(x=>x.name===name);
const latest=orderedResults(DB.results.filter(x=>x.driver===name&&x.round>0))[0];
return '<div class="panel driver-snapshot"><div class="sectionlabel">Season '+season+' at a glance</div><div class="profile-key-stats">'+
'<a href="#section/championship"><small>Championship points rank</small><strong>'+(d?'P'+d.championship:'-')+'</strong><span>'+(d?fmt(d.points)+' points':'No appearances this season')+'</span></a>'+
'<a href="#rankings/'+season+'"><small>Power rating</small><strong class="profile-rating">'+(d?Math.round(d.rating):'-')+'</strong><span>'+(d?(d.entries<3?'Provisional':'Season average'):'Not rated')+'</span></a>'+
'<a href="'+raceUrl(latest)+'"><small>Latest result</small><strong>'+(validFinish(latest)?'P'+latest.position:esc(latest.status))+'</strong><span>'+esc(latest.event)+' · S'+latest.season+'</span></a></div></div>'+
'<div class="profile-shortcuts"><button type="button" data-profile-target="history">Race history</button><button type="button" data-profile-target="achievements">Achievements</button><button type="button" data-profile-target="rivalries">Rivalries</button></div>';
}
function enhanceDriverJourney(section){
const search=section.querySelector('#driverSearch');
if(search)search.addEventListener('input',()=>{const term=search.value.trim().toLowerCase();let count=0;section.querySelectorAll('[data-driver-name]').forEach(a=>{a.hidden=term?!a.dataset.driverName.includes(term):!a.hasAttribute('data-latest-driver');if(!a.hidden)count++;});section.querySelector('#driverSearchCount').textContent=count+' driver'+(count===1?'':'s');section.querySelector('#driverSearchEmpty').hidden=count!==0;});
if(!location.hash.startsWith('#driver/'))return;
const profileLinks=section.querySelector('.archive-hero .archive-links');
if(profileLinks&&window.matchMedia('(max-width:680px)').matches){
const drawer=document.createElement('details'),summary=document.createElement('summary');
drawer.className='profile-comparisons';summary.textContent='Compare & rivalries';drawer.append(summary);profileLinks.before(drawer);drawer.append(profileLinks);
}
const panels=[...section.querySelectorAll(':scope > .panel')].filter(p=>!p.classList.contains('driver-snapshot'));
for(const panel of panels){
const heading=panel.querySelector('h2');if(!heading)continue;
const title=heading.textContent;
if(title==='Complete race history')panel.dataset.profileSection='history';
if(title==='My Achievements')panel.dataset.profileSection='achievements';
if(window.matchMedia('(max-width:680px)').matches){
const details=document.createElement('details'),summary=document.createElement('summary');
details.className='profile-detail';summary.textContent=title;heading.remove();
while(panel.firstChild)details.appendChild(panel.firstChild);
details.prepend(summary);panel.appendChild(details);
if(title==='Complete race history')details.open=true;
}
}
section.querySelectorAll('[data-profile-target]').forEach(button=>button.addEventListener('click',()=>{
const target=button.dataset.profileTarget;
const el=target==='rivalries'?section.querySelector('.archive-hero .archive-links'):section.querySelector('[data-profile-section="'+target+'"]');
if(!el)return;const parentDetails=el.closest('details');if(parentDetails)parentDetails.open=true;const details=el.querySelector('details');if(details)details.open=true;
el.scrollIntoView({behavior:'smooth',block:'start'});
}));
}

function driverPageNotes(name,rows){
  const notes=[];
  if(rows.some(x=>x.round===0))notes.push('Career totals include non-points Round 0 races; championship standings count Rounds 1 onwards only.');
  const adj=applicablePointsAdjustments(rows).filter(item=>item.driver===name);
  for(const a of adj)notes.push('Season '+a.season+' total includes an official standings adjustment of '+(a.points>0?'+':'')+a.points+' point'+(Math.abs(a.points)===1?'':'s')+'. It is not shown against any single race.');
  if(rows.some(x=>x.pointsProvisional))notes.push('Includes points from a provisional result that may still change.');
  return notes.length?'<div class="panel driver-notes">'+notes.map(n=>'<p class="muted">'+esc(n)+'</p>').join('')+'</div>':'';
}
function driverPage(name){
const all=DB.results.filter(x=>x.driver===name&&(x.round!==0||x.season===12));
if(!all.length)return '<div class="panel"><h2>Driver not found</h2></div>';
const races=DB.races.filter(x=>x.round!==0),m=metrics(all,races,name);
const byCircuit=[...new Set(all.map(x=>x.event))].sort((a,b)=>a.localeCompare(b));
const bySeason=[...new Set(all.map(x=>x.season))].sort((a,b)=>b-a);
const myRaces=new Map(all.filter(x=>x.round!==0).map(x=>[raceId(x),x]));
const rivalCandidates=new Map();
for(const other of DB.results){
if(other.round===0||other.driver===name)continue;
const mine=myRaces.get(raceId(other));if(!mine)continue;
const stats=rivalCandidates.get(other.driver)||{shared:0,close:0,duels:0,score:0};
stats.shared++;
if(validFinish(mine)&&validFinish(other)){
stats.duels++;
const gap=Math.abs(mine.position-other.position);
if(gap<=3){stats.close++;stats.score+=4-gap}
}
if(validQual(mine)&&validQual(other)&&Math.abs(mine.qual-other.qual)<=2)stats.score+=1;
rivalCandidates.set(other.driver,stats);
}
const mainRival=[...rivalCandidates].filter(([_,v])=>v.shared>=2&&v.duels>=2&&v.close>=2).sort((a,b)=>b[1].score-a[1].score||b[1].close-a[1].close||b[1].duels-a[1].duels||a[0].localeCompare(b[0]))[0]?.[0];
return '<div class="archive-heading"><button class="archive-back" data-back>← Driver profiles</button><span class="muted">Career archive · Seasons '+bySeason.slice().reverse().join(', ')+'</span></div>'+
'<div class="archive-hero"><div class="sectionlabel">Driver profile</div><h2>'+esc(name)+'</h2><p>All recorded race appearances across available seasons.</p><div class="archive-links"><a href="#section/compare">Head to Head · Compare drivers →</a><a href="#teammate/'+encodeURIComponent(name)+'/all">Teammate battles →</a>'+(mainRival?'<a href="#rivalry/'+encodeURIComponent(name)+'/'+encodeURIComponent(mainRival)+'/all">Rivalry Centre · '+esc(mainRival)+' →</a>':'')+'</div></div>'+driverSnapshot(name)+cards(m)+driverPageNotes(name,all)+driverOverview(name,all)+
'<div class="panel"><h2>Season-by-season record</h2>'+archiveTable(['Season','Entries','Wins','Podiums','Points','Teams'],bySeason.map(season=>{const a=all.filter(x=>x.season===season),mm=metrics(a,races.filter(x=>x.season===season),name);return ['Season '+season,mm.starts,mm.wins,mm.podiums,fmt(mm.points),esc([...new Set(a.map(x=>x.team))].join(', '))]}))+'</div>'+
'<div class="panel"><h2>Complete race history</h2><p class="muted">Tap a race to open its full results.</p><div class="desktop-race-history">'+archiveTable(['Race','Team','Grid','Finish','Status','Points'],all.slice().sort((a,b)=>b.season-a.season||b.round-a.round).map(x=>[navLink(raceUrl(x),'S'+x.season+' R'+x.round+' · '+x.event),esc(x.team),x.grid??'-',x.position??'-',esc(x.status),x.points??0]))+'</div>'+compactRaceHistory(all)+'</div>';
}
function circuitPage(name){
const races=DB.races.filter(x=>x.event===name&&x.round!==0).sort((a,b)=>b.season-a.season||b.round-a.round);
if(!races.length)return '<div class="panel"><h2>Circuit not found</h2></div>';
const results=DB.results.filter(x=>x.event===name&&x.round!==0);
return '<div class="archive-heading"><button class="archive-back" data-back>← Circuit history</button><span class="muted">'+races.length+' recorded races</span></div>'+
'<div class="archive-hero"><div class="sectionlabel">Circuit archive</div><h2>'+esc(name)+'</h2><p>Results, winners and driver records across every available season.</p></div>'+
'<div class="panel"><h2>Grand Prix history</h2>'+archiveTable(['Race','Winner','Pole','DOTD','Entries'],races.map(x=>[navLink(raceUrl(x),'Season '+x.season+' · Round '+x.round),navLink(driverUrl(x.winner),x.winner),navLink(driverUrl(x.pole),x.pole),x.dotd?navLink(driverUrl(x.dotd),x.dotd):'-',x.entries]))+'</div>'+
'<div class="panel"><h2>Driver records at '+esc(name)+'</h2>'+leaderboard(results,races)+'</div>'+ '<div class="panel"><h2>Fastest recorded laps</h2>'+archiveTable(['Driver','Best qualifying lap','Race','Best race lap','Race'],[...new Set(results.map(x=>x.driver))].map(d=>{const z=results.filter(x=>x.driver===d),q=z.filter(x=>Number.isFinite(x.qlap)&&x.qlap>0).sort((a,b)=>a.qlap-b.qlap)[0],l=z.filter(x=>Number.isFinite(x.bestlap)&&x.bestlap>0).sort((a,b)=>a.bestlap-b.bestlap)[0];return [navLink(driverUrl(d),d),q?lapTime(q.qlap):'-',q?resultLink(q):'-',l?lapTime(l.bestlap):'-',l?resultLink(l):'-']}).sort((a,b)=>a[0].localeCompare(b[0])))+'</div>';
}
function careerLeaderboard(){
const drivers=[...new Set(DB.results.filter(x=>x.round!==0).map(x=>x.driver))];
const races=DB.races.filter(x=>x.round!==0||x.season===12);
const scores=drivers.map(name=>{const rows=DB.results.filter(x=>x.driver===name&&(x.round!==0||x.season===12)),m=achievementData(rows,races,name),special=specialAchievements(rows,races,name);
const standard=achievementTracks.reduce((n,t)=>n+t.thresholds.filter(v=>m[t.kind]>=v).length,0);
const next=achievementTracks.map(t=>{const v=t.thresholds.find(n=>n>m[t.kind]);return v?{name:t.title,left:v-m[t.kind],target:v,progress:m[t.kind]/v}:null}).filter(Boolean).sort((a,b)=>b.progress-a.progress)[0];
return {name,total:standard+special.size+(rows.length?1:0),special:special.size,next};}).sort((a,b)=>b.total-a.total||b.special-a.special);
return '<div class="archive-heading"><button class="archive-back" data-back>← Race Control</button></div><div class="archive-hero"><h2>Achievement Leaderboard</h2><p>Career medal collection across recorded seasons. All 51 medals count equally.</p></div><div class="panel"><div class="rank-list">'+scores.map((d,i)=>'<a class="rank-row" href="#achievements/'+encodeURIComponent(d.name)+'"><span class="rank-pos">'+(i+1)+'</span><span class="rank-person"><strong>'+esc(d.name)+'</strong><small>'+(d.next?'Next: '+esc(d.next.name)+' · '+d.next.left+' remaining':'All standard tiers completed')+'</small></span><span class="rank-score">'+d.total+' <small>/ 51</small></span></a>').join('')+'</div></div>';
}
function powerRankingsData(season,through=Infinity){
const races=DB.races.filter(x=>x.round!==0&&(season==='all'||String(x.season)===season)).sort((a,b)=>a.season-b.season||a.round-b.round);
const available=races.slice(0,through),keys=new Set(available.map(raceId)),groups=new Map();
const clamp=(v)=>Math.max(0,Math.min(1,v)),mean=a=>{const recorded=a.filter(Number.isFinite);return recorded.length?recorded.reduce((n,x)=>n+x,0)/recorded.length:null;};
for(const x of DB.results.filter(x=>keys.has(raceId(x)))){
const field=DB.results.filter(y=>raceId(y)===raceId(x)),n=field.length;
const race=validFinish(x)?35*clamp((n-x.position)/Math.max(1,n-1)):0;
const qualifying=validQual(x)?20*clamp((n-x.qual)/Math.max(1,n-1)):null;
const execution=validGrid(x)?(validFinish(x)?25*clamp(.5+(x.grid-x.position)/Math.max(1,n-1)):0):null;
const completion=validFinish(x)?20:0;
const possible=55+(qualifying===null?0:20)+(execution===null?0:25);
const score=x.status==='Unconfirmed'?null:100*(race+(qualifying||0)+(execution||0)+completion)/possible;
if(!groups.has(x.driver))groups.set(x.driver,[]);
groups.get(x.driver).push({...x,score,components:{race,qualifying,execution,completion},partial:possible<100});
}
const activeKeys=new Set(available.slice(-3).map(raceId));
const data=[...groups].map(([name,rows])=>{
const recent=mean(rows.slice(-3).map(x=>x.score)),prior=mean(rows.slice(-6,-3).map(x=>x.score));
return {name,rows,entries:rows.length,points:pointsTotal(rows),rating:mean(rows.map(x=>x.score)),recent,trend:prior===null?null:recent-prior,active:rows.some(x=>activeKeys.has(raceId(x)))};
});
const championship=data.slice().sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
championship.forEach((d,i)=>d.championship=i+1);
const sort=(a,b)=>b.rating-a.rating||b.entries-a.entries||a.name.localeCompare(b.name);
const eligible=data.filter(x=>x.entries>=3&&x.active).sort(sort);
eligible.forEach((d,i)=>d.rank=i+1);
return {data,eligible,newcomers:data.filter(x=>x.entries<3&&x.active).sort(sort),inactive:data.filter(x=>!x.active).sort(sort),races:available};
}
function performanceRankings(season){
const current=powerRankingsData(season);
const ratingList=(items,ranked)=>'<div class="rank-list">'+items.map((d,i)=>'<a class="rank-row" href="'+driverUrl(d.name)+'"><span class="rank-pos">'+(ranked?i+1:'-')+'</span><span class="rank-person"><strong>'+esc(d.name)+'</strong><small>'+d.entries+' appearance'+(d.entries===1?'':'s')+(ranked?'':' · Provisional')+'</small></span><span class="rank-score">'+Math.round(d.rating)+'</span></a>').join('')+'</div>';
return '<div class="archive-heading"><button class="archive-back" data-back>← Records</button></div><div class="archive-hero"><h2>Driver Power Rankings</h2><p>'+(season==='all'?'All seasons':'Season '+esc(season))+' · Through '+esc(current.races[current.races.length-1]?.event||'available results')+'</p><div class="archive-links"><a href="#rankings/all">All seasons</a><a href="#rankings/12">Season 12</a><a href="#rankings/11">Season 11</a><a href="#rankings/10">Season 10</a></div></div>'+
'<div class="panel"><h2>Power Rankings</h2>'+ratingList(current.eligible,true)+'</div>'+
(current.newcomers.length?'<div class="panel"><h2>New drivers</h2><p class="muted">Provisional until three appearances.</p>'+ratingList(current.newcomers,false)+'</div>':'')+
(current.inactive.length?'<div class="panel"><h2>Inactive drivers</h2>'+ratingList(current.inactive,false)+'</div>':'');
}
// Brad's race report extras (PFRL Commentator, from Season 13; Mark 22 Dec 2026): awards, laps led, race pace, consistency, tyre strategy
const TYRE_COLOUR={Soft:'#FF3B3B',Medium:'#FFD400',Hard:'#F2F2F2',Intermediate:'#3DDC84',Wet:'#2F8CFF'};
function raceReportPanel(r,rows){
const has=rows.filter(x=>x.paceMedian!=null||x.lapsLed!=null||Array.isArray(x.stints));if(!has.length)return '';
const rep=r.report||{},laps=Math.max(1,...rows.map(x=>x.laps||0),...has.flatMap(x=>(x.stints||[]).map(y=>y.to||0)));
const aw=[['Most laps led',rep.mostLapsLed,x=>x.lapsLed+' laps'],['Best race pace',rep.bestPace,x=>lapTime(x.paceMedian)],['Most consistent',rep.mostConsistent,x=>x.consistency+'/100'],['Longest stint',rep.longestStint,x=>x.longestStint+' laps on '+x.longestOn],['Report Driver of the Day',rep.dotd,()=>'by award score']]
.filter(([,d])=>d).map(([k,d,f])=>{const x=rows.find(y=>y.driver===d);return '<div class="metricbox"><small class="muted">'+k+'</small><b>'+navLink(driverUrl(d),d)+'</b>'+(x?'<small class="muted">'+esc(f(x))+'</small>':'')+'</div>';}).join('');
const bar=x=>'<span class="rr-tyres" aria-label="'+esc((x.stints||[]).map(y=>y.compound+' laps '+y.from+' to '+y.to).join(', '))+'">'+(x.stints||[]).map(y=>'<i title="'+esc(y.compound+' L'+y.from+'–'+y.to)+'" style="left:'+((y.from-1)/laps*100).toFixed(2)+'%;width:'+((y.to-y.from+1)/laps*100).toFixed(2)+'%;background:'+(TYRE_COLOUR[y.compound]||'#888')+'"></i>').join('')+'</span>';
const order=rows.slice().sort((a,b)=>(a.position??999)-(b.position??999));
return '<div class="panel"><h2>Race report</h2><p class="muted">From the PFRL Commentator race report. Race pace leaves out the start, pit laps, safety cars, contacts and off-track moments.</p>'+(aw?'<div class="metricgrid">'+aw+'</div>':'')+
archiveTable(['Driver','Laps led','Race pace','Consistency','Longest stint','Tyres'],order.map(x=>[navLink(driverUrl(x.driver),x.driver),x.lapsLed?x.lapsLed+(x.ledLaps?' <small class="muted">('+esc(x.ledLaps)+')</small>':''):'-',x.paceMedian!=null?lapTime(x.paceMedian):'-',x.consistency!=null?x.consistency+'/100':'-',x.longestStint?x.longestStint+' on '+esc(x.longestOn||''):'-',Array.isArray(x.stints)?bar(x):'-']))+
'<p class="rr-key">'+Object.entries(TYRE_COLOUR).map(([k,c])=>'<span><i style="background:'+c+'"></i>'+k+'</span>').join('')+'</p></div>';
}
function grandPrixHighlights(r,rows){
const gains=rows.filter(x=>validGrid(x)&&validFinish(x)).map(x=>({...x,gain:x.grid-x.position})).sort((a,b)=>b.gain-a.gain);
const medals=rows.map(x=>{const before=DB.results.filter(y=>y.driver===x.driver&&(y.round!==0||y.season===12)&&(y.season<x.season||(y.season===x.season&&y.round<x.round))),after=before.concat(x);
const previous=specialAchievements(before,DB.races.filter(z=>z.season<x.season||(z.season===x.season&&z.round<x.round)),x.driver);
const now=specialAchievements(after,DB.races.filter(z=>z.season<x.season||(z.season===x.season&&z.round<=x.round)),x.driver);
return {name:x.driver,unlocked:specialAchievementDefs.filter(d=>now.has(d.id)&&!previous.has(d.id))};}).filter(x=>x.unlocked.length);
return '<div class="panel"><h2>Weekend Highlights</h2><div class="metricgrid">'+[['Biggest position gain',gains[0]?gains[0].driver+' · +'+gains[0].gain:'Not recorded'],['Race entries',rows.length],['Classified finishers',rows.filter(validFinish).length],['Retirements',rows.filter(x=>x.status==='DNF').length]].map(([k,v])=>'<div class="metricbox"><small class="muted">'+esc(k)+'</small><b>'+esc(String(v))+'</b></div>').join('')+'</div>'+(medals.length?'<h3>Special medals unlocked this weekend</h3><div class="archive-links">'+medals.flatMap(x=>x.unlocked.map(d=>'<a href="#achievements/'+encodeURIComponent(x.name)+'">'+d.icon+' '+esc(x.name)+' · '+esc(d.name)+'</a>')).join('')+'</div>':'<p class="muted">No newly unlocked special medals identified in this round.</p>')+'</div>';
}
function paddockLaunchHub(){
const races=DB.races.filter(x=>x.season===12&&x.round!==0).sort((a,b)=>b.round-a.round),latest=races[0],roster=[...new Set(DB.results.filter(x=>x.season===12&&x.round!==0).map(x=>x.driver))].sort((a,b)=>a.localeCompare(b));
const podium=latest?DB.results.filter(x=>raceId(x)===raceId(latest)&&validFinish(x)&&x.position<=3).sort((a,b)=>a.position-b.position):[];
return '<div class="archive-heading"><button class="archive-back" data-back>← Race Control</button></div><div class="launch-hero"><small>PFRL PADDOCK · SEASON 12</small><h2>THE PADDOCK IS OPEN.</h2><p>Your results. Your rivalries. Your medals. Your legacy.</p><div class="archive-links"><a href="#mypaddock">MY PADDOCK →</a><a href="https://wirehaired-titanium-b19.notion.site/S12-R10-Melbourne-Grand-Prix-Preview-4287259fb4218101ad02caa2d37cccea" target="_blank" rel="noopener noreferrer">MELBOURNE PREVIEW ↗</a><a href="https://wirehaired-titanium-b19.notion.site/S12-R10-Melbourne-Grand-Prix-Race-Review-42b7259fb421819f9149c7c6f170ab32" target="_blank" rel="noopener noreferrer">MELBOURNE REVIEW ↗</a><a href="https://wirehaired-titanium-b19.notion.site/S12-R09-Miami-Grand-Prix-Race-Review-4237259fb4218153ae34f0e57dff67c0" target="_blank" rel="noopener noreferrer">MIAMI REVIEW ↗</a><a href="#race/12/7">SINGAPORE GRAND PRIX RESULTS →</a><a href="#race/12/6">JAPAN GRAND PRIX · FINAL →</a><a href="https://wirehaired-titanium-b19.notion.site/S12-R06-Japanese-Grand-Prix-Race-Review-40e7259fb42181758776d76ed91ea610" target="_blank" rel="noopener noreferrer">JAPAN RACE REVIEW ↗</a><a href="#leaderboard">MEDAL LEADERBOARD →</a></div></div><div class="panel"><h2>Find your driver</h2><p>Open your career, achievements, rivalries and downloadable card.</p>'+driverFinder(driverNames,races)+'</div><div class="panel"><h2>Practice tools <span class="beta-badge">BETA</span></h2><p>These features are in testing and may change as we improve them.</p><div class="archive-links"><a href="./race-prep.html">Race Preparation Centre · BETA →</a><a href="./garage.html">Setup Garage · BETA →</a></div></div><div class="launch-tiles"><a href="#rankings/12">Power & Performance Rankings →</a><a href="#leaderboard">Achievement Leaderboard →</a><a href="#overtaking/12">Positions Gained Championship →</a><a href="#race/12/10">Latest Race Hub →</a></div>'+(latest?'<div class="panel"><h2>Last race · '+esc(latest.event)+'</h2><div class="podium-grid">'+podium.map(x=>'<div class="podium-place"><span class="rank">P'+x.position+'</span><strong>'+navLink(driverUrl(x.driver),x.driver)+'</strong><small>'+esc(x.team)+'</small></div>').join('')+'</div><p>'+navLink(raceUrl(latest),'Full Grand Prix results →')+'</p></div>':'');
}
const myDriverKey = 'pfrl.my-driver';
// upcomingRaces lives in data/schedule.js

const careerTeams = {
  // Approved PFRL team colours (Mark, 7 Dec 2026). Same codes in js/features.js and PFRL/TEAM-COLOURS.md.
  'Cadillac':['CAD','#e6e9ee'], 'Mercedes':['MER','#27f4d2'], 'Racing Bulls':['VCARB','#6692ff'],
  'Ferrari':['FER','#cf0d2d'], 'Williams':['WIL','#1f95ff'], 'Red Bull':['RB','#3256e8'],
  'Alpine':['ALP','#28d0ff'], 'Aston Martin':['AM','#1c8a55'], 'Audi':['AUD','#ff2d00'],
  'McLaren':['MCL','#ffb81c'], 'Haas':['HAA','#b2a8a0'], 'Kick Sauber':['SAU','#c6f53c'], 'Sauber':['SAU','#c6f53c'],
  'Reserve':['RES','#b2a8a0']
};

const careerLogoSlugs = {
  "Alpine": "alpine",
  "Aston Martin": "astonmartin",
  "Audi": "audi",
  "Cadillac": "cadillac",
  "Ferrari": "ferrari",
  "Haas": "haasf1team",
  "McLaren": "mclaren",
  "Mercedes": "mercedes",
  "Racing Bulls": "racingbulls",
  "Red Bull": "redbullracing",
  "Williams": "williams"
};

function paddockCareerCard(name, rows, rank, season){
  const team = rows[0].team || 'Team not recorded';
  const [badge, accent] = careerTeams[normTeam(team)] || ['PFRL','#39FF00'];
  const stats = achievementData(rows, DB.races, name);
  const medals = achievementTracks.flatMap(track=>{
    const tier = track.thresholds.findLastIndex(threshold=>stats[track.kind]>=threshold);
    return tier<0?[]:[{label:track.title+' · '+medalTiers[tier].name, icon:track.icon, tier, description:track.description+' required: '+track.thresholds[tier]+'.',
      race:achievementUnlockRace(rows,DB.races,name,track.kind,track.thresholds[tier])}];
  });
  const special = specialAchievements(rows,DB.races,name);
  for(const award of specialAchievementDefs){
    if(special.has(award.id))medals.push({label:award.name,icon:award.icon,tier:-1,description:award.desc,race:special.get(award.id)});
  }
  const newest = (a,b)=>(b.race?.season||0)-(a.race?.season||0)||(b.race?.round||0)-(a.race?.round||0);
  medals.sort((a,b)=>b.tier-a.tier||newest(a,b));
  const highlights = medals.length?[medals[0],...medals.slice(1).sort(newest).slice(0,2)]:[];
  let photo = '';
  try { photo = localStorage.getItem('pfrl.photo.'+name)||(name==='Thorrie'?localStorage.getItem('pfrl.photo.Thorsten'):'')||''; } catch {}
  const slug=careerLogoSlugs[normTeam(team)];
  const logoUrl=slug?'https://media.formula1.com/image/upload/c_lfill,w_128/q_auto/v1740000001/common/f1/2026/'+slug+'/2026'+slug+'logowhite.webp':'';
  const initials='<span aria-hidden="true">'+esc(name.slice(0,2).toUpperCase())+'</span>';
  const logo=logoUrl?'<img class="career-team-logo" alt="" src="'+logoUrl+'"><span hidden aria-hidden="true">'+esc(badge)+'</span>':initials;
  const portrait = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo)
    ? '<img alt="Driver portrait" src="'+esc(photo)+'">'
    : '';
  const numbers = [['Starts',fmt(stats.entries),'starts'],['Wins',fmt(stats.wins),'wins'],['Podiums',fmt(stats.podiums),'podiums'],['Poles',fmt(stats.poles),'poles'],['Points',fmt(stats.points),'points']];
  const moreNumbers = [['Avg. qualifying',averagePosition(rows,'qual').value,'avg-qual'],['Avg. finish',averagePosition(rows,'position').value,'avg-finish'],['Driver of the Day',fmt(stats.dotd),'dotd']];
  const tile=(label,value,url)=>'<a class="career-stat-link" href="'+esc(url)+'"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></a>';
  const statRow=(items,extra='')=>'<div class="paddock-career-stats '+extra+'">'+items.map(([label,value,key])=>tile(label,value,metricUrl(name,key,'all'))).join('')+'</div>';
  return '<section class="paddock-career" style="--team-accent:'+accent+'" data-career-driver="'+esc(name)+'">'
    +'<div class="paddock-career-hero">'+(portrait?'<div class="paddock-career-portrait">'+portrait+'</div>':'')+'<div class="paddock-career-identity">'
    +'<p class="career-team-label">'+logo+esc(team)+'</p><h2>'+esc(name)+'</h2></div></div>'
    +'<div class="paddock-career-weekly">'+tile(rows[0].event+' finish',validFinish(rows[0])?'P'+rows[0].position:rows[0].status,raceUrl(rows[0]))
    +tile('Championship position',rank<0?'-':'P'+(rank+1),'#section/championship/'+season)+'</div>'
    +statRow(numbers)+statRow(moreNumbers,'paddock-career-averages')
    +(highlights.length?'<ul class="paddock-career-medals">'+highlights.map(award=>'<li><details><summary><span aria-hidden="true">'+award.icon+'</span> '+esc(award.label)+'</summary><p>'+esc(award.description)+'</p>'+(award.race?'<a href="'+raceUrl(award.race)+'">Earned at '+esc(award.race.event)+' →</a>':'')+'</details></li>').join('')+'</ul>':'')
    +'<div class="paddock-career-actions"><label class="archive-back"> '+(photo?'Change photo':'Add photo')+'<input type="file" accept="image/*" data-career-photo></label>'
    +(photo?'<button type="button" class="archive-back" data-remove-career-photo>Remove photo</button>':'')
    +'<a href="#achievements/'+encodeURIComponent(name)+'">All achievements →</a><button class="archive-back" type="button" data-download-driver="'+encodeURIComponent(name)+'">Download card</button></div><p class="mini" data-career-photo-status aria-live="polite">'+(photo?'Photo saved on this device.':'')+'</p></section>';
}

function bindCareerPhoto(section){
  const card=section.querySelector('[data-career-driver]');
  if(!card)return;
  const logo=card.querySelector('.career-team-logo');
  const showLogoFallback=()=>{logo.hidden=true;logo.nextElementSibling.hidden=false;};
  if(logo){
    logo.addEventListener('error',showLogoFallback);
    if(logo.complete&&!logo.naturalWidth)showLogoFallback();
  }
  const key='pfrl.photo.'+card.dataset.careerDriver;
  const status=card.querySelector('[data-career-photo-status]');
  card.querySelector('[data-career-photo]').addEventListener('change',async event=>{
    const file=event.target.files[0];
    if(!file)return;
    let url;
    try{
      if(file.size>20000000)throw Error('File too large');
      url=URL.createObjectURL(file);
      const photo=new Image();
      photo.src=url;
      await photo.decode();
      const size=Math.min(photo.naturalWidth,photo.naturalHeight);
      if(!size)throw Error('Empty image');
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=480;
      canvas.getContext('2d').drawImage(photo,(photo.naturalWidth-size)/2,(photo.naturalHeight-size)/2,size,size,0,0,480,480);
      localStorage.setItem(key,canvas.toDataURL('image/jpeg',0.85));
      if(card.isConnected)render();
    }catch{status.textContent='Could not save this photo. Try a smaller JPG or PNG.';}
    finally{if(url)URL.revokeObjectURL(url);}
  });
  card.querySelector('[data-remove-career-photo]')?.addEventListener('click',()=>{
    try{localStorage.removeItem(key);if(card.dataset.careerDriver==='Thorrie')localStorage.removeItem('pfrl.photo.Thorsten');render();}
    catch{status.textContent='This browser could not remove the saved photo.';}
  });
}

function practiceLanding(){
  const next = upcomingRaces.find(race=>Date.parse(race.start)>Date.now()&&!DB.races.some(result=>raceId(result)===raceId(race)));
  const lapPage='./race-prep.html'+(next?'?track='+encodeURIComponent(next.track):'');
  return '<section class="panel"><h2>Practice Tools <span class="beta-badge">BETA</span></h2><div class="paddock-destinations">'
    +'<a href="'+lapPage+'">Log practice laps →</a><a href="./garage.html">Browse and share setups →</a></div></section>';
}

function explorePaddock(name,season){
  const groups=[
    ['Your racing',[
      [name?driverUrl(name):'#section/driver',name?'My driver profile':'Find a driver'],
      [name?'#achievements/'+encodeURIComponent(name):'#leaderboard',name?'My achievements':'Achievement leaderboard'],
      ...(name?[['#section/driver','Driver directory']]:[]),['#section/compare','Compare drivers']
    ]],
    ['League results',[
      ['#section/championship','Championship standings'],['#stakes/'+season,'What\'s at stake'],['#progress/'+season,'Points progression'],['#section/race','Race Centre'],
      ['#rankings/'+season,'Power Rankings'],['#section/circuit','Circuit History']
    ]],
    ['Records',[ // practice tools are demo only, not on the live site (Mark, 10 Dec); link removed 21 Dec 2026
      ['#overtaking/'+season,'Positions Gained'],['#section/records','League Records'],
      ...(name?[['#leaderboard','Achievement leaderboard']]:[])
    ]]
  ];
  return '<section class="panel paddock-explore"><h2>Explore Paddock</h2>'+groups.map(([title,links])=>
    '<div><h3>'+title+'</h3><div class="paddock-destinations">'+links.map(([url,label])=>
      '<a href="'+esc(url)+'">'+esc(label)+'</a>').join('')+'</div></div>').join('')+'</section>';
}

function myPaddock(){
  const results = orderedResults(DB.results.filter(row=>row.round>0));
  const names = [...new Set(results.map(row=>row.driver))].sort((a,b)=>a.localeCompare(b));
  let name = '';
  try { name = localStorage.getItem(myDriverKey) || ''; } catch {}
  if(name==='Thorsten')name='Thorrie';
  if(!names.includes(name)) name = '';
  const latestRace = orderedResults(DB.races.filter(race=>race.round>0))[0];
  const next = upcomingRaces.find(race=>!DB.races.some(record=>raceId(record)===raceId(race)) && Date.parse(race.start)>Date.now());
  const practice = './race-prep.html'+(next?'?track='+encodeURIComponent(next.track):'');
  const select = '<form id="myDriverForm"><label for="myDriver">Your driver</label><select id="myDriver" required><option value="">Choose your driver</option>'+names.map(driver=>'<option'+(driver===name?' selected':'')+'>'+esc(driver)+'</option>').join('')+'</select><button type="submit" class="archive-back">'+(name?'Update driver':'Save my driver')+'</button><p id="myDriverStatus" class="mini" aria-live="polite">'+(name?'Remembered on this device.':'Choose once to open your stats here each week.')+'</p></form>';
  let progress = '', career = '';
  if(name){
    const personal = results.filter(row=>row.driver===name);
    const latest = personal[0];

    const season = latestRace.season;
    const seasonResults = personal.filter(row=>row.season===season);
    const best = seasonResults.filter(validFinish).reduce((position,row)=>Math.min(position,row.position),Infinity);
    const orderedStandings = before=>{
      const points = new Map();
      const selectedRows=results.filter(row=>row.season===season && (!before || row.round<latestRace.round));
      for(const row of selectedRows){
        points.set(row.driver,(points.get(row.driver)||0)+effectivePoints(row,selectedRows));
      }
      for(const name of points.keys())points.set(name,points.get(name)+seasonAdjustmentFor(name,selectedRows));
      return [...points].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    };
    const standing = orderedStandings(false);
    const rank = standing.findIndex(([driver])=>driver===name);
    career = paddockCareerCard(name,personal,rank,season);
    const before = orderedStandings(true).findIndex(([driver])=>driver===name);
    const lift = rank>=0&&before>=0?before-rank:0;
    const rankDetail = rank<0?'No starts this season':standing[rank][1]+' points'+(lift?' · '+(lift>0?'↑':'↓')+Math.abs(lift):'');
    const gap = rank>0?'<p>'+esc(String(standing[rank-1][1]-standing[rank][1]))+' points to '+navLink(driverUrl(standing[rank-1][0]),standing[rank-1][0])+'</p>':'';
    const finish = validFinish(latest)?'P'+latest.position:esc(latest.status);
    const grid = validGrid(latest)&&validFinish(latest)?'P'+latest.grid+' → ':'';
    const highlight = latest.season===season&&validFinish(latest)&&latest.position===best?'<p class="paddock-highlight">Matches your best finish this season.</p>':'';
    progress = '<section class="panel"><h2 id="paddockLatest" tabindex="-1">'+esc(name)+' · '+esc(latest.event)+'</h2><div class="metricgrid">'+badgeStat('Race result',grid+finish,fmt(latest.points)+' points')+badgeStat('Season '+season+' points rank',rank<0?'-':'P'+(rank+1),rankDetail)+'</div>'+highlight+gap+'<div class="archive-links"><a href="'+driverUrl(name)+'">Your driver profile →</a><a href="'+raceUrl(latest)+'">Full race results →</a></div></section>';
  }
  const date = next?new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(next.start)):'';
  const nextPanel = '<section class="panel"><h2>'+(next?'Next race · '+esc(DRIVERS?.events?.[next.event]?.grandPrix||next.event):'Race preparation')+'</h2><p>'+(next?esc(date)+' UK · Round '+next.round+' · '+esc(next.format):'The next start time will appear here when scheduled.')+'</p><div class="archive-links">'+(next?'<a href="#stakes/'+next.season+'">What\'s at stake →</a>':'')+'<a class="paddock-practice" href="'+practice+'">Start practice →</a><a href="./garage.html">Setup Garage →</a></div></section>';
  const driverPicker = name
    ? '<details class="panel paddock-driver-picker"><summary>Change driver</summary>'+select+'</details>'
    : '<section class="panel paddock-driver-picker"><h2>Find your driver</h2>'+select+'</section>';
  const explore = explorePaddock(name,latestRace.season);
  return name?career+nextPanel+latestRaceCoverage()+progress+driverPicker+explore:driverPicker+nextPanel+latestRaceCoverage()+explore;
}

function archiveRoute(){
const parts=decodeURIComponent(location.hash.slice(1)).split('/').map(part=>part==='Thorsten'?'Thorrie':part),type=parts[0];
if(type==='section'&&parts[1]==='overview')return explorePaddock('',Math.max(...DB.races.map(r=>r.season)));
if(type==='section'&&parts[1]==='driver'&&$('driver').value&&$('driver').value!=='all')return driverPage($('driver').value);
if(type==='section'&&parts.length===2&&['overview','driver','championship','race','records','compare','circuit'].includes(parts[1])){tab=parts[1];return null;}
if(type==='mypaddock'&&parts.length===1)return myPaddock();
if(type==='explore'&&parts.length===1){
  let driver='';
  try { driver=localStorage.getItem(myDriverKey)||''; } catch {}
  return explorePaddock(driverNames.includes(driver)?driver:'',Math.max(...DB.races.map(r=>r.season)));
}
if((type==='paddock'||type==='explore')&&parts.length===1)return explorePaddock('',Math.max(...DB.races.map(r=>r.season)));
if(type==='practice'&&parts.length===1)return practiceLanding();
if(type==='leaderboard'&&parts.length===1)return careerLeaderboard();
if(type==='rankings'&&parts.length===2)return performanceRankings(parts[1]);
if(type==='achievements'&&parts.length===2)return achievementsPage(parts[1]);
if(type==='overtaking'&&parts.length===2)return overtakingPage(parts[1]);
if(type==='rivalry'&&parts.length===4)return rivalryPage(parts[1],parts[2],parts[3]);
if(type==='teammate'&&parts.length===3)return teammatePage(parts[1],parts[2]);
if(type==='metric'&&parts.length===4)return metricPage(parts[1],parts[2],parts[3]);
if(type==='race'&&parts.length===3)return racePage(Number(parts[1]),Number(parts[2]));
if(type==='driver'&&parts.length===2)return driverPage(parts[1]);
if(type==='circuit'&&parts.length===2)return circuitPage(parts[1]);
return null;
}

function overview(f){
const rows=getRows({...f,d:'all'}),raceList=getRaces({...f,d:'all'}).slice().sort((a,b)=>b.season-a.season||b.round-a.round);
const byDriver=new Map(),byTeam=new Map();
for(const r of rows){const p=effectivePoints(r,rows),t=normTeam(r.team);
byDriver.set(r.driver,(byDriver.get(r.driver)||0)+p);
if(r.constructorEligible!==false)byTeam.set(t,(byTeam.get(t)||0)+p)}
for(const n of byDriver.keys())byDriver.set(n,byDriver.get(n)+seasonAdjustmentFor(n,rows));for(const t of byTeam.keys())byTeam.set(t,byTeam.get(t)+seasonAdjustmentFor(null,rows,t));
const driverRanks=[...byDriver].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
const teamRanks=[...byTeam].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
const rankTable=(items,title)=>'<div class="panel"><div class="overview-head"><h2>'+title+'</h2><button class="overview-action" data-open-tab="championship">Full standings →</button></div>'+table(['#','Name','Points','Gap'],items.slice(0,5).map(([name,p],i)=>[i+1,title.includes('Drivers')?navLink(driverUrl(name),name):esc(name),fmt(p),i===0?'Leader':'−'+fmt(items[0][1]-p)]))+'</div>';
const latest=raceList[0],latestRows=latest?DB.results.filter(x=>x.season===latest.season&&x.round===latest.round):[];
const classified=latestRows.filter(x=>x.status==='Finished'&&x.position>=1&&x.position<=3).sort((a,b)=>a.position-b.position);
const fastest=latestRows.filter(x=>Number.isFinite(x.bestlap)&&x.bestlap>0).sort((a,b)=>a.bestlap-b.bestlap)[0];
const podium=latest?'<div class="panel"><div class="overview-head"><h2>Latest Race · '+esc(latest.event)+'</h2><button class="overview-action" data-open-tab="race">Race Centre →</button></div><p>Season '+latest.season+' · Round '+latest.round+'</p><div class="podium-grid">'+[1,2,3].map(pos=>{const x=classified.find(x=>x.position===pos);return '<div class="podium-place"><span class="rank">P'+pos+'</span><strong>'+esc(x?.driver||'Not recorded')+'</strong><small>'+esc(x?.team||'')+'</small></div>'}).join('')+'</div>'+
'<div class="metricgrid" style="margin-top:14px">'+[['Pole position',latest.pole||'Not recorded'],['Fastest recorded race lap',fastest?fastest.driver+' · '+lapTime(fastest.bestlap):'Not recorded'],['Driver of the Day',latest.dotd||'Not recorded'],['Race entries',latest.entries]].map(([k,v])=>'<div class="metricbox"><small class="muted">'+esc(k)+'</small><b>'+esc(String(v))+'</b></div>').join('')+'</div></div>':'<div class="panel"><h2>Latest Race</h2><p>No completed races in this selection.</p></div>';
const selectedDriver=f.d!=='all'?f.d:null,dm=metrics(rows,raceList,selectedDriver||'__none__');
const spotlight='<div class="overview-head" style="margin:22px 0 10px"><h2 style="margin:0">Driver Spotlight'+(selectedDriver?' · '+esc(selectedDriver):'')+'</h2><button class="overview-action" data-open-tab="driver">Full driver profile →</button></div>'+
(selectedDriver?'':'<p class="muted" style="margin:0 0 12px">Select a driver above to see their statistics.</p>')+(selectedDriver?spotlightCards(dm,selectedDriver,f.s)+'<div class="metricgrid" style="margin-top:12px">'+badgeStat('Average qualifying position',averagePosition(getRows(f),'qual').value,averagePosition(getRows(f),'qual').count+' recorded qualifying results')+badgeStat('Average race finish',averagePosition(getRows(f),'position').value,averagePosition(getRows(f),'position').count+' classified finishes')+'</div><p>'+navLink(driverUrl(selectedDriver),'Open Driver HQ, form guide, circuit records and career card →')+' · '+navLink('#teammate/'+encodeURIComponent(selectedDriver)+'/'+f.s,'Teammate battles →')+'</p>':cards(dm));
return spotlight+
'<div class="panel"><h2>Explore PFRL</h2><div class="archive-links"><a href="#leaderboard">Achievement leaderboard →</a><a href="#rankings/12">Season 12 Power Rankings →</a><a href="https://wirehaired-titanium-b19.notion.site/S12-R10-Melbourne-Grand-Prix-Preview-4287259fb4218101ad02caa2d37cccea" target="_blank" rel="noopener noreferrer">MELBOURNE PREVIEW ↗</a><a href="https://wirehaired-titanium-b19.notion.site/S12-R10-Melbourne-Grand-Prix-Race-Review-42b7259fb421819f9149c7c6f170ab32" target="_blank" rel="noopener noreferrer">MELBOURNE REVIEW ↗</a><a href="https://wirehaired-titanium-b19.notion.site/S12-R09-Miami-Grand-Prix-Race-Review-4237259fb4218153ae34f0e57dff67c0" target="_blank" rel="noopener noreferrer">MIAMI REVIEW ↗</a><a href="#race/12/7">Singapore Grand Prix results →</a><a href="#race/12/6">Japan Grand Prix results →</a><a href="https://wirehaired-titanium-b19.notion.site/S12-R06-Japanese-Grand-Prix-Race-Review-40e7259fb42181758776d76ed91ea610" target="_blank" rel="noopener noreferrer">Japan race review ↗</a></div></div>'+ 
'<div class="sectionlabel">Championship Snapshot</div><div class="notice">Season 12 standings include final Barcelona and Miami results, reconciled with the official graphics. All Seasons shows cumulative historical points.</div><div class="overview-grid" style="margin-top:16px">'+rankTable(driverRanks,'Top 5 Drivers')+rankTable(teamRanks,'Top 5 Constructors')+'</div>'+
'<div class="sectionlabel">Latest Grand Prix</div>'+podium+(latest?'<p>'+navLink(raceUrl(latest),'View full '+latest.event+' Grand Prix page')+'</p>':'')+
'<div class="panel"><h2>Race Winners</h2>'+table(['Season','Round','Circuit','Winner','Pole','DOTD'],raceList.map(x=>[x.season,x.round,navLink(raceUrl(x),x.event),navLink(driverUrl(x.winner),x.winner),esc(x.pole),esc(x.dotd||'Not recorded')]))+'</div>';
}

function provisionalResultsNotice(){
const races=DB.races.filter(race=>race.provisional);
return races.length?'<div class="notice provisional-notice" role="note"><strong>Provisional results · '+races.map(race=>esc(race.event)+' R'+race.round).join(', ')+'</strong><p>Season and career totals include these provisional results pending confirmation.</p></div>':'';
}

function render(){const f=selected(),races=getRaces(f),rows=getRows(f),m=metrics(rows,races,f.d),section=$('content');
const championshipSeason=location.hash.match(/^#section\/championship\/(\d+)$/)?.[1];
if(championshipSeason&&f.s!==championshipSeason&&[...$('season').options].some(option=>option.value===championshipSeason)){
  $('season').value=championshipSeason;
  updateDriverOptions();
  history.replaceState(null,'',location.pathname+location.search+'#section/championship');
  return render();
}
if(championshipSeason){history.replaceState(null,'',location.pathname+location.search+'#section/championship');}
const archive=archiveRoute();
const onMyPaddock=['#mypaddock','#explore','#practice'].includes(location.hash);
document.querySelector('.paddock-heading').textContent=location.hash==='#explore'?'Explore Paddock':location.hash==='#practice'?'Practice':'My Paddock';
document.querySelector('main').classList.toggle('my-paddock-screen',onMyPaddock);

$('mainFilters').style.display=archive===null?'':'none';
$('bottomTrack').style.display=archive===null?'':'none';
const route=location.hash.slice(1).split('/');
const key=route[0]==='section'?route[1]:(route[0]||tab);
const destination=['race','circuit'].includes(key)?'race':key==='championship'?'championship':key==='practice'?'practice':key==='mypaddock'?'home':'explore';
document.querySelectorAll('#destinationNav a').forEach(link=>{
  if(link.dataset.destination===destination)link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
});
if(archive!==null){
const pageKind=location.hash.slice(1).split('/')[0];
const activeSection=onMyPaddock?null:pageKind==='paddock'?'overview':['driver','achievements','teammate','rivalry','metric'].includes(pageKind)?'driver':['race','circuit'].includes(pageKind)?'race':'records';
document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===activeSection);if(b.dataset.tab===activeSection)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
section.innerHTML=provisionalResultsNotice()+archive;
if(location.hash==='#practice'||location.hash==='#explore')section.querySelector('h2')?.setAttribute('tabindex','-1');
bindCareerPhoto(section);
const myDriverForm=section.querySelector('#myDriverForm');
myDriverForm?.addEventListener('submit',event=>{
  event.preventDefault();
  try { localStorage.setItem(myDriverKey,myDriverForm.querySelector('select').value); }
  catch { myDriverForm.querySelector('#myDriverStatus').textContent='This browser could not remember your driver.'; return; }
  render();
  const card = section.querySelector('[data-career-driver]');
  if(card){ card.tabIndex=-1; card.focus(); }
});
enhanceDriverJourney(section);
section.querySelector('[data-download-driver]')?.addEventListener('click',e=>downloadDriverCard(decodeURIComponent(e.currentTarget.dataset.downloadDriver)));
section.classList.toggle('driver-mobile-layout',location.hash.startsWith('#driver/'));
section.querySelector('[data-back]')?.addEventListener('click',()=>{
const kind=location.hash.slice(1).split('/')[0];
tab=kind==='paddock'?'overview':kind==='leaderboard'||kind==='rankings'?'records':kind==='achievements'?'driver':kind==='metric'?'overview':kind==='overtaking'?'records':kind==='rivalry'?'compare':kind==='teammate'?'driver':kind==='race'?'race':kind==='driver'?'driver':'circuit';
history.pushState(null,'',location.pathname+location.search);
render();
$('content').scrollIntoView({block:'start'});
});
return;
}section.classList.remove('driver-mobile-layout');document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===(tab==='compare'?'driver':tab==='circuit'?'race':tab)));let out='';
if(tab==='overview'){out=explorePaddock('',Math.max(...DB.races.map(r=>r.season)))}
if(tab==='championship'){out=championship(f)}
if(tab==='driver'){out='<div class="panel"><h2>Driver Profiles</h2><p>Find your driver, then open their results, achievements and rivalries.</p><div class="archive-links"><a href="#section/compare">Head to Head · Compare drivers →</a></div>'+driverFinder([...new Set(getRows({...f,d:'all'}).map(x=>x.driver))].sort((a,b)=>a.localeCompare(b)),races)+'</div>'}
if(tab==='circuit'){if(f.c==='all'){out=`<div class="panel"><h2>Circuit History</h2><p>Select a circuit above to see its previous winners, poles and classifications.</p>${table(['Circuit','Races','Most recent season'],circuits.map(c=>{let rr=getRaces({...f,c});return [navLink(circuitUrl(c),c),rr.length,rr.length?Math.max(...rr.map(x=>x.season)):'-']}))}</div>`}else{out=`<div class="panel"><h2>${esc(f.c)} - Previous Races</h2>${table(['Season','Round','Winner','Pole','DOTD','Entries'],races.map(x=>[x.season,x.round,esc(x.winner),esc(x.pole),esc(x.dotd||'Not recorded'),x.entries]))}</div><div class="panel"><h2>Driver Records at ${esc(f.c)}</h2>${leaderboard(getRows({...f,d:'all'}),races)}</div><div class="panel"><h2>Full Results</h2>${raceHistory(getRows({...f,d:'all'}))}</div>`}}
if(tab==='compare'){const names=[...new Set(getRows({...f,d:'all'}).map(x=>x.driver))].sort();const first=f.d!=='all'?f.d:names[0],second=names.find(x=>x!==first);out=`<div class="panel"><h2>Compare drivers</h2><p>Choose two drivers to see their results, or open a full rivalry or teammate comparison.</p><div class="archive-links" id="compareTeamLinks"></div><div class="filters" style="grid-template-columns:1fr 1fr"><div><label>Driver A</label><select id="compA">${names.map(x=>`<option ${x===first?'selected':''}>${esc(x)}</option>`).join('')}</select></div><div><label>Driver B</label><select id="compB">${names.map(x=>`<option ${x===second?'selected':''}>${esc(x)}</option>`).join('')}</select></div></div><div id="comparison"></div><p><a id="fullRivalry" class="archive-link" href="#">View full rivalry, every shared Grand Prix →</a></p></div>`}
if(tab==='race'){out=raceCentre(f)}
if(tab==='records'){out=`<div class="panel"><h2>Explore the PFRL rankings</h2><div class="archive-links"><a href="#leaderboard">Achievement leaderboard →</a><a href="#rankings/${f.s}">Performance & Power Rankings →</a></div></div><div class="panel"><h2>Positions Gained Championship</h2><p>Rank drivers by places gained from grid to classified finish.</p><p><a class="archive-link" href="#overtaking/${f.s}">View positions gained rankings →</a></p></div><div class="panel"><h2>All Driver Records</h2><p>Rankings based on the selected season and circuit.</p>${leaderboard(getRows({...f,d:'all'}),races)}</div><div class="panel"><h2>Race Results Archive</h2>${raceHistory(getRows({...f,d:'all'}))}</div>`}
section.innerHTML=provisionalResultsNotice()+out;
enhanceDriverJourney(section);
section.querySelector('[data-back]')?.addEventListener('click',()=>{const kind=location.hash.slice(1).split('/')[0];history.pushState(null,'',location.pathname+location.search);tab=kind==='race'?'race':kind==='driver'?'driver':'circuit';render()});
section.querySelectorAll('[data-open-tab]').forEach(b=>b.addEventListener('click',()=>{history.replaceState(null,'',location.pathname+location.search);tab=b.dataset.openTab;render()}));if(tab==='race'){$('archiveSeason')?.addEventListener('change',e=>{if(e.target.value==='9'){location.href='./season9.html';return;}$('season').value=e.target.value;updateDriverOptions();render();});$('raceChoice')?.addEventListener('change',renderRaceDetail);renderRaceDetail()}if(tab==='compare'){function compare(){let a=$('compA').value,b=$('compB').value;if($('compareTeamLinks'))$('compareTeamLinks').innerHTML=a?'<a href="#teammate/'+encodeURIComponent(a)+'/'+f.s+'">Teammate battles →</a>':'';if($('fullRivalry'))$('fullRivalry').href='#rivalry/'+encodeURIComponent(a)+'/'+encodeURIComponent(b)+'/'+f.s;let ra=getRows({...f,d:'all'});let ma=metrics(ra,races,a),mb=metrics(ra,races,b);let shared=new Set(ra.filter(x=>x.driver===a).map(x=>x.season+'-'+x.round));let pair=ra.filter(x=>x.driver===b&&shared.has(x.season+'-'+x.round));let starts=new Set(pair.map(x=>x.season+'-'+x.round));let h2hA=ra.filter(x=>x.driver===a&&starts.has(x.season+'-'+x.round));let aQ=0,bQ=0,aF=0,bF=0;for(const x of h2hA){let y=pair.find(z=>z.season===x.season&&z.round===x.round);if(!y)continue;if(Number.isFinite(x.qual)&&Number.isFinite(y.qual)){if(x.qual<y.qual)aQ++;if(y.qual<x.qual)bQ++}if(Number.isFinite(x.position)&&Number.isFinite(y.position)&&x.status==='Finished'&&y.status==='Finished'){if(x.position<y.position)aF++;if(y.position<x.position)bF++}}$('comparison').innerHTML=table(['Metric',esc(a),esc(b)],[['Starts',ma.starts,mb.starts],['Wins',ma.wins,mb.wins],['Podiums',ma.podiums,mb.podiums],['Poles',ma.poles,mb.poles],['DOTD',ma.dotd,mb.dotd],['Points',fmt(ma.points),fmt(mb.points)],['Qualifying H2H (shared races)',aQ,bQ],['Finish H2H (both classified)',aF,bF],['Average qualifying position',averagePosition(ra.filter(x=>x.driver===a),'qual').value,averagePosition(ra.filter(x=>x.driver===b),'qual').value],['Average race finish',averagePosition(ra.filter(x=>x.driver===a),'position').value,averagePosition(ra.filter(x=>x.driver===b),'position').value]])} $('compA').addEventListener('change',compare);$('compB').addEventListener('change',compare);compare()}}
$('season').addEventListener('change',()=>{updateDriverOptions();render()});['driver','circuit'].forEach(id=>$(id).addEventListener('change',render));window.addEventListener('hashchange',()=>{render();$('content').scrollIntoView({block:'start'})});if(!location.hash)history.replaceState(null,'',location.pathname+location.search+'#mypaddock');render();if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
