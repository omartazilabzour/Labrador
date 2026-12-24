// Labrador v0.6.0 navigation, tabs, nested Markdown lists, shortcuts and session restore.
const LAB_VERSION="0.13.1", LAB_TABS_KEY="labrador-open-tabs", LAB_LAST_KEY="labrador-last-note";
let labTabs=[],labHistory=[],labHistoryIndex=-1,labSuppressHistory=false,labForceGraph=false,labRestoredTabs=false;
const labSafe=(fn)=>{try{return fn()}catch{return null}};
// The guard (guard.js) cancels anything that would leave this file; tell the user when it does.
addEventListener("labrador-blocked",e=>{const d=e.detail||{};let h=d.target||"";try{h=new URL(h).host||h}catch{}ec("Blocked by Labrador: "+d.what+(h?" to "+h:""))});
// Second window (Literature "Split-screen view"): the same file opened with #labrador-open=<note path>.
// It shares the chosen folder with the first window, but must not overwrite the first window's saved tabs.
const labOpenParam=/[#&]labrador-open=([^&]*)/.exec(location.hash),labSecondary=!!labOpenParam;
let labPendingOpen=null;
if(labSecondary){labSafe(()=>{labPendingOpen=decodeURIComponent(labOpenParam[1])});
 const rawSet=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){if(k===LAB_TABS_KEY||k===LAB_LAST_KEY)return;return rawSet.call(this,k,v)}}
function labSaveTabs(){labSafe(()=>localStorage.setItem(LAB_TABS_KEY,JSON.stringify(labTabs)));}
function labRenderTabs(){
 const strip=at("#lab-tabs");if(!strip)return;strip.replaceChildren();
 for(const path of labTabs){const tab=document.createElement("div");tab.className="lab-tab"+(path===fi?" active":"");tab.draggable=true;tab.setAttribute("role","tab");tab.setAttribute("aria-selected",path===fi?"true":"false");tab.dataset.path=path;tab.title=path;
  const label=document.createElement("span");label.className="lab-tab-label";label.textContent=Ni(path).replace(/\.[^.]+$/,'');tab.append(label);
  const close=document.createElement("button");close.className="lab-tab-close";close.type="button";close.textContent="×";close.title="Close tab";close.setAttribute("aria-label","Close "+label.textContent);close.addEventListener("click",e=>{e.stopPropagation();labCloseTab(path)});tab.append(close);
  tab.addEventListener("click",()=>{if(path!==fi)vr(path)});
  tab.addEventListener("dragstart",e=>{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",path);tab.classList.add("dragging")});
  tab.addEventListener("dragend",()=>{tab.classList.remove("dragging");strip.querySelectorAll(".drag-over").forEach(x=>x.classList.remove("drag-over"))});
  tab.addEventListener("dragover",e=>{e.preventDefault();e.dataTransfer.dropEffect="move";tab.classList.add("drag-over")});
  tab.addEventListener("dragleave",()=>tab.classList.remove("drag-over"));
  tab.addEventListener("drop",e=>{e.preventDefault();tab.classList.remove("drag-over");const from=e.dataTransfer.getData("text/plain"),to=path;if(!from||from===to)return;const a=labTabs.indexOf(from),b=labTabs.indexOf(to);if(a<0||b<0)return;labTabs.splice(a,1);labTabs.splice(labTabs.indexOf(to),0,from);labSaveTabs();labRenderTabs()});
  strip.append(tab);
 }
 at("#labrador-topbar").hidden=!ro||labTabs.length===0;
 at("#lab-previous").disabled=labHistoryIndex<=0;at("#lab-next").disabled=labHistoryIndex<0||labHistoryIndex>=labHistory.length-1;
}
function labAddTab(path){if(!path)return;if(!labTabs.includes(path))labTabs.push(path);labSaveTabs();labRenderTabs();}
async function labCloseTab(path){const idx=labTabs.indexOf(path);if(idx<0)return;labTabs.splice(idx,1);labSaveTabs();if(path===fi){const next=labTabs[Math.min(idx,labTabs.length-1)];if(next)await vr(next);else{labSafe(()=>localStorage.removeItem(LAB_LAST_KEY));labHistory=[];labHistoryIndex=-1;at("#note-heading").hidden=true;at("#labrador-topbar").hidden=true;labForceGraph=true;await HI()}}else labRenderTabs();}
function labShowHeading(path){const h=at("#note-heading");if(!h)return;const isNote=!!path&&Ot.get(path)?.kind==="md";h.hidden=!isNote;h.textContent=isNote?Ni(path).replace(/\.[^.]+$/,''):"";}
const labOriginalVr=vr;
vr=async function(path,page){const previous=fi;await labOriginalVr(path,page);if(fi){labAddTab(fi);labShowHeading(fi);labSafe(()=>localStorage.setItem(LAB_LAST_KEY,fi));if(!labSuppressHistory){if(labHistoryIndex<0||labHistory[labHistoryIndex]!==fi){labHistory=labHistory.slice(0,labHistoryIndex+1);labHistory.push(fi);if(labHistory.length>100)labHistory.shift();labHistoryIndex=labHistory.length-1}}}labRenderTabs();};
async function labMoveHistory(delta){const n=labHistoryIndex+delta;if(n<0||n>=labHistory.length)return;const path=labHistory[n];if(!Ot.has(path))return;labHistoryIndex=n;labSuppressHistory=true;try{await vr(path)}finally{labSuppressHistory=false;labRenderTabs()}}
at("#lab-previous").onclick=()=>labMoveHistory(-1);at("#lab-next").onclick=()=>labMoveHistory(1);
// Preserve the last viewed note rather than showing the graph on startup.
const labOriginalHI=HI;
HI=async function(){if(!labForceGraph&&ro){const last=labSafe(()=>localStorage.getItem(LAB_LAST_KEY));if(last&&Ot.has(last)){labRestoredTabs=true;const saved=labSafe(()=>JSON.parse(localStorage.getItem(LAB_TABS_KEY)||"[]"));if(Array.isArray(saved))labTabs=[...new Set(saved.filter(x=>typeof x==="string"&&Ot.has(x)))];if(!labTabs.includes(last))labTabs.push(last);if(labHistoryIndex<0){labHistory=[last];labHistoryIndex=0}labForceGraph=false;await vr(last);labRenderTabs();return}}labForceGraph=false;labShowHeading(null);at("#labrador-topbar").hidden=true;await labOriginalHI()};
at("#graphbtn").onclick=()=>{labForceGraph=true;HI()};
// Markdown bullet lists: Tab/Shift+Tab creates and removes nested list levels;
// Enter continues the current marker and Enter on an empty marker exits the list.
at("#editor").addEventListener("keydown",e=>{
 if(!Jt||!(e.target.closest?.(".cm-content")))return;const sel=Jt.state.selection.main;
 if(e.key==="Tab"){
  const from=Jt.state.doc.lineAt(sel.from),to=Jt.state.doc.lineAt(sel.to);let changes=[];
  for(let n=to.number;n>=from.number;n--){const line=Jt.state.doc.line(n);if(!/^\s*(?:[-*])\s+/.test(line.text))continue;const indent=(line.text.match(/^\s*/)||[""])[0].length;
   if(e.shiftKey){const remove=Math.min(2,indent);if(remove)changes.push({from:line.from,to:line.from+remove,insert:""})}else changes.push({from:line.from,to:line.from,insert:"  "});
  }
  if(changes.length){e.preventDefault();Jt.dispatch({changes})}
 }else if(e.key==="Enter"&&!e.shiftKey&&!sel.empty){return}else if(e.key==="Enter"&&!e.shiftKey){
  const line=Jt.state.doc.lineAt(sel.head),before=line.text.slice(0,sel.head-line.from),after=line.text.slice(sel.head-line.from),m=/^(\s*)([-*])\s+(.*)$/.exec(before);
  if(m){e.preventDefault();if(!after.trim()&&!m[3].trim()){Jt.dispatch({changes:{from:line.from,to:line.to,insert:m[1]},selection:{anchor:line.from+m[1].length}})}else{const insert="\n"+m[1]+m[2]+" ";Jt.dispatch({changes:{from:sel.head,to:sel.head,insert},selection:{anchor:sel.head+insert.length}})}}
 }
},true);
// Keyboard shortcut reference: update this list whenever a shortcut is added or changed.
const labShortcuts=[
 ["Open note switcher","Ctrl/⌘ + O"],["Create a new note","Alt + N"],["Open the Literature page","Alt + L"],["Add a task (opens Tasks)","Alt + A"],["Find in the open PDF","Ctrl/⌘ + F"],["Save current note","Ctrl/⌘ + S"],
 ["Focus note search","Ctrl/⌘ + Shift + F"],["Insert a Markdown table","Alt + T"],
 ["Previous viewed note","Alt + ←"],["Next viewed note","Alt + →"],["Indent bullet / nested bullet","Tab"],["Outdent bullet","Shift + Tab"]
];
function labRenderShortcuts(){const body=at("#lab-shortcuts-body");body.replaceChildren();for(const [action,keys] of labShortcuts){const tr=document.createElement("tr"),a=document.createElement("td"),k=document.createElement("td"),kbd=document.createElement("kbd");a.textContent=action;kbd.textContent=keys;k.append(kbd);tr.append(a,k);body.append(tr)}}
function labShowShortcuts(){labRenderShortcuts();at("#lab-shortcuts-dialog").showModal()}
addEventListener("keydown",e=>{if(e.altKey&&!e.ctrlKey&&!e.metaKey&&e.key==="ArrowLeft"){e.preventDefault();labMoveHistory(-1)}else if(e.altKey&&!e.ctrlKey&&!e.metaKey&&e.key==="ArrowRight"){e.preventDefault();labMoveHistory(1)}});
// Keep title and active tab in sync when a note is renamed or the editor changes.
const labOldRename=tV;
tV=async function(){await labOldRename();if(fi){labTabs=labTabs.map(x=>x===fi?fi:x);labSaveTabs();labShowHeading(fi);labRenderTabs()}};
// Version and brand metadata.
at("#version").textContent="Labrador · Version "+LAB_VERSION;

// ===== Labrador 0.8.0: move by drag and drop, split view, right resizer, image zoom/resize, color palettes =====
const LAB_DND="application/x-labrador-path";
// ---------- color palettes ----------
const LAB_PAL=/^```palette[ \t]*$/i;
function labFindPalettes(doc){const out=[];let fence=null;
 for(let i=1;i<=doc.lines;i++){const l=doc.line(i);
  if(fence){if(/^ {0,3}(```|~~~)[ \t]*$/.test(l.text)){if(fence.pal)out.push({from:fence.from,to:l.to,body:fence.body.join("\n")});fence=null}else fence.body.push(l.text)}
  else if(/^ {0,3}(```|~~~)/.test(l.text))fence={pal:LAB_PAL.test(l.text),from:l.from,body:[]};}
 return out}
class LabPalW extends dr{constructor(b){super();this.b=b}eq(o){return o.b==this.b}
 toDOM(view){const w=document.createElement("div");w.className="lab-palette";
  for(const c of this.b.match(/#?\b(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)||[]){const hex="#"+c.replace("#","").toUpperCase();
   const s=document.createElement("button");s.type="button";s.className="lab-swatch";s.style.background=hex;s.dataset.hex=hex;s.setAttribute("aria-label","Copy "+hex);
   s.onclick=async()=>{try{await navigator.clipboard.writeText(hex)}catch{const t=document.createElement("textarea");t.value=hex;document.body.append(t);t.select();document.execCommand("copy");t.remove()}ec("Copied "+hex)};w.append(s)}
  if(!w.children.length)w.append(lr("span","empty","Empty palette: add hex codes like #4C6FD0"));
  const e=lr("button","lab-pal-edit","Edit");e.type="button";
  e.onclick=()=>{const p=view.posAtDOM(w),f=labFindPalettes(view.state.doc).find(x=>x.from<=p&&p<=x.to);if(f){view.focus();view.dispatch({selection:{anchor:Math.min(f.to,view.state.doc.lineAt(f.from).to+1)}})}};
  w.append(e);return w}
 ignoreEvent(){return true}}
function labPalDeco(state){const out=[];
 for(const p of labFindPalettes(state.doc))if(!state.selection.ranges.some(r=>r.from<=p.to&&r.to>=p.from)||state.readOnly)out.push(_e.replace({widget:new LabPalW(p.body),block:true}).range(p.from,p.to));
 return _e.set(out,true)}
function labInsertPalette(){if(!Jt)return;const s=Jt.state,l=s.doc.lineAt(s.selection.main.head),empty=!l.text.trim();
 const from=empty?l.from:l.to,pre=empty?"":"\n\n",head=pre+"```palette\n",body="#4C6FD0 #347872 #EADDB8";
 Jt.dispatch({changes:{from,to:l.to,insert:head+body+"\n```\n"},selection:{anchor:from+head.length,head:from+head.length+body.length},scrollIntoView:true});Jt.focus()}
// ---------- image width: ![[image.png|400]] ----------
const LAB_IMG=/^(?:!\[\[([^\]\n]+)\]\]|!\[([^\]\n]*)\]\(([^)\n]+)\))/;
function labImgAt(view,img){const p=view.posAtDOM(img),l=view.state.doc.lineAt(p),m=LAB_IMG.exec(l.text.slice(p-l.from));return m?{from:p,m}:null}
function labImgWidths(view){for(const img of view.contentDOM.querySelectorAll("img.embed")){if(img.closest(".callout-wrap,.mdtable")||img.dataset.labResizing)continue;
 const h=labImgAt(view,img),w=h&&/\|(\d+)$/.exec(h.m[1]??h.m[2]);const v=w?w[1]+"px":"";if(img.style.width!=v)img.style.width=v}}
function labExt(){return[labDecoField,Xi.define({create:labPalDeco,update:(v,tr)=>tr.docChanged||tr.selection?labPalDeco(tr.state):v,provide:f=>Le.decorations.from(f)}),
 Ki.fromClass(class{constructor(v){this.go(v)}update(u){this.go(u.view)}go(v){v.requestMeasure({key:"labimg",read(){},write(){labImgWidths(v)}})}})]}
// ---------- image lightbox + resize handle ----------
function labLightbox(src){
 const d=document.createElement("dialog");d.id="lab-lightbox";
 const img=document.createElement("img");img.src=src;img.draggable=false;
 const bar=lr("div","lab-lb-bar");let k=1,x=0,y=0,drag=null;
 const pct=lr("span"),draw=()=>{img.style.transform=`translate(${x}px,${y}px) scale(${k})`;pct.textContent=Math.round(k*100)+"%"};
 const zoom=f=>{const n=Math.min(12,Math.max(.2,k*f));x*=n/k;y*=n/k;k=n;draw()};
 for(const [t,fn] of [["−",()=>zoom(1/1.25)],["+",()=>zoom(1.25)],["Reset",()=>{k=1;x=y=0;draw()}],["Close",()=>d.close()]]){const b=lr("button",null,t);b.type="button";b.onclick=fn;bar.append(b)}
 bar.prepend(pct);d.append(img,bar);
 d.addEventListener("wheel",e=>{e.preventDefault();const r=d.getBoundingClientRect(),cx=e.clientX-r.left-r.width/2,cy=e.clientY-r.top-r.height/2,n=Math.min(12,Math.max(.2,k*Math.exp(-e.deltaY*.0015)));x=cx-(cx-x)*n/k;y=cy-(cy-y)*n/k;k=n;draw()},{passive:false});
 img.onpointerdown=e=>{img.setPointerCapture(e.pointerId);drag=[e.clientX-x,e.clientY-y]};
 img.onpointermove=e=>{if(drag){x=e.clientX-drag[0];y=e.clientY-drag[1];draw()}};
 img.onpointerup=img.onpointercancel=()=>drag=null;
 d.onclick=e=>{if(e.target==d)d.close()};d.onclose=()=>d.remove();
 document.body.append(d);d.showModal();draw()}
addEventListener("mousedown",e=>{if(e.button==0&&e.target.matches?.("#editor img.embed,.lab-pane img.embed")&&e.target.src){e.preventDefault();e.stopPropagation()}},true);
addEventListener("click",e=>{if(e.target.matches?.("#editor img.embed,.lab-pane img.embed")&&e.target.src){e.preventDefault();e.stopPropagation();labLightbox(e.target.src)}},true);
{const g=lr("div");g.id="lab-img-grip";g.title="Drag to resize. Double-click for original size.";g.hidden=true;document.body.append(g);
 let img=null,d=null;
 const place=()=>{const r=img.getBoundingClientRect();g.style.left=r.right-13+"px";g.style.top=r.bottom-13+"px"};
 const set=w=>{if(!Jt||!img.isConnected)return;const h=labImgAt(Jt,img);if(!h)return;
  const wiki=h.m[1]!=null,old=wiki?h.m[1]:h.m[2],clean=old.replace(/\|\d+$/,""),a=h.from+(wiki?3:2);
  Jt.dispatch({changes:{from:a,to:a+old.length,insert:clean+(w?"|"+w:"")}});img.style.width=w?w+"px":"";Jt.requestMeasure()};
 addEventListener("mouseover",e=>{if(d)return;const t=e.target;
  if(t.matches?.("#editor .cm-content img.embed")&&!t.closest(".callout-wrap,.mdtable")&&t.src){img=t;g.hidden=false;place()}else if(t!=g)g.hidden=true});
 addEventListener("scroll",()=>{if(!d)g.hidden=true},true);
 g.onpointerdown=e=>{e.preventDefault();g.setPointerCapture(e.pointerId);img.dataset.labResizing="1";d={x:e.clientX,w:img.getBoundingClientRect().width,moved:false}};
 g.onpointermove=e=>{if(!d)return;d.moved=true;img.style.width=Math.max(60,d.w+e.clientX-d.x)+"px";place()};
 g.onpointerup=()=>{if(!d)return;const m=d.moved;d=null;if(m)set(Math.round(img.getBoundingClientRect().width));delete img.dataset.labResizing;place()};
 g.onpointercancel=()=>{d=null;if(img)delete img.dataset.labResizing};
 g.ondblclick=()=>{set(null);g.hidden=true};}
// ---------- right sidebar resizer ----------
{const grip=lr("div");grip.id="right-resizer";grip.setAttribute("role","separator");grip.setAttribute("aria-orientation","vertical");grip.setAttribute("aria-label","Resize right sidebar");grip.tabIndex=0;document.body.append(grip);
 let cur=290,drag=false;
 const set=v=>{cur=Math.round(Math.max(200,Math.min(600,v)));document.documentElement.style.setProperty("--right-width",cur+"px");labSafe(()=>localStorage.setItem("research-notes-right-width",String(cur)));Jt?.requestMeasure()};
 const s=+labSafe(()=>localStorage.getItem("research-notes-right-width"));if(s>=200&&s<=600)set(s);
 grip.onpointerdown=e=>{drag=true;grip.classList.add("dragging");document.body.classList.add("resizing");grip.setPointerCapture(e.pointerId);e.preventDefault()};
 grip.onpointermove=e=>{if(drag)set(innerWidth-e.clientX)};
 grip.onpointerup=grip.onpointercancel=()=>{drag=false;grip.classList.remove("dragging");document.body.classList.remove("resizing")};
 grip.onkeydown=e=>{if(e.key=="ArrowLeft"||e.key=="ArrowRight"){e.preventDefault();set(cur+(e.key=="ArrowLeft"?12:-12))}};}
// ---------- move a file to another folder ----------
let labMoving=false;
async function labMoveFile(from,dir){
 const to=(dir?dir+"/":"")+Ni(from);
 if(labMoving||to==from||!Ot.has(from)||is.busy)return;
 labMoving=true;let moved=false,wasOpen=false;
 try{
  await vA();if(On)return;await Xs();
  const f=Ot.get(from);if(!f)return;
  if([...Ot.keys()].some(p=>Ui(p)==Ui(to))||await jh(to)||await Sx(to)){alert(`"${Ni(from)}" already exists in ${dir?'"'+dir+'"':"the main folder"}. Rename one of them first.`);return}
  if(f.kind=="pdf"&&await jh(".pdf-originals/"+from)&&await jh(".pdf-originals/"+to)){alert("A PDF backup with that name already exists in that folder. Rename the PDF first.");return}
  const todo=[...Ot].filter(([,x])=>x.kind=="md").map(([p,x])=>[p,UI(x.text||"").filter(l=>l.target.split("#")[0].trim()&&El(l.target)==from)]).filter(x=>x[1].length);
  wasOpen=fi==from;if(wasOpen)aV();
  await TR(from,to);moved=true;
  if(f.kind=="pdf"&&await jh(".pdf-originals/"+from))await TR(".pdf-originals/"+from,".pdf-originals/"+to);
  Ot.delete(from);Ot.set(to,{kind:f.kind,handle:await(await io(to,false)).getFileHandle(Ni(to))});
  const map=p=>p==from?to:p;
  labTabs=labTabs.map(map);labSaveTabs();labHistory=labHistory.map(map);TI=TI.map(map);labSplitMap(map);
  if(labSafe(()=>localStorage.getItem(LAB_LAST_KEY))==from)labSafe(()=>localStorage.setItem(LAB_LAST_KEY,to));
  const failed=[];
  for(let [p,hits] of todo){p=map(p);
   try{let t=await(await(await(await io(p,false)).getFileHandle(Ni(p))).getFile()).text();const before=t;
    for(const l of hits.reverse()){
     const hash=l.target.indexOf("#"),name=hash<0?l.target:l.target.slice(0,hash);
     const wiki=t.startsWith("[[",l.index);
     if(wiki&&!name.includes("/")&&El(name)==to)continue;
     let r=wiki?(f.kind=="md"&&!/\.md$/i.test(name)?to.replace(/\.md$/i,""):to):to.split("/").map(x=>encodeURIComponent(x).replace(/\(/g,"%28").replace(/\)/g,"%29")).join("/");
     t=t.slice(0,l.index+2)+r+t.slice(l.index+2+name.length);}
    if(t!=before)await Kh(p,t);
   }catch{failed.push(p)}}
  if(dir){dir.split("/").reduce((a,s)=>{const q=a?a+"/"+s:s;wA.add(q);return q},"");PR()}
  await Xs();
  if(wasOpen)await vr(to);else{labRenderTabs();labSplitRender()}
  if(failed.length)alert("Moved, but links could not be updated in:\n"+failed.join("\n"));else ec("Moved to "+(dir||"main folder"));
 }catch(e){alert("Could not move the file: "+e.message);await Xs();const p=moved?to:from;if(wasOpen&&Ot.has(p))await vr(p)}
 finally{labMoving=false}
}
{const files=at("#files"),mark=()=>files.querySelectorAll(".file").forEach(x=>x.draggable=true);
 new MutationObserver(mark).observe(files,{childList:true});mark();
 const zone=at("#scroll");let lit=null,timer=null;
 const clear=()=>{lit?.classList.remove("lab-drop");lit=null;clearTimeout(timer)};
 const targetOf=e=>{const fo=e.target.closest?.(".folder");if(fo)return[fo,fo.title];const fl=e.target.closest?.("#files .file");if(fl)return[files,fl.title.includes("/")?fl.title.slice(0,fl.title.lastIndexOf("/")):""];return[files,""]};
 files.addEventListener("dragstart",e=>{const r=e.target.closest?.(".file");if(!r)return;e.dataTransfer.effectAllowed="copyMove";e.dataTransfer.setData(LAB_DND,r.title);document.body.classList.add("lab-dragging")});
 zone.addEventListener("dragover",e=>{if(!e.dataTransfer.types.includes(LAB_DND))return;e.preventDefault();const [n,dir]=targetOf(e);
  if(n!=lit){clear();lit=n;n.classList.add("lab-drop");if(n.classList.contains("folder")&&!wA.has(dir))timer=setTimeout(()=>{wA.add(dir);PR();lit=null;SA()},800)}});
 zone.addEventListener("dragleave",e=>{if(!zone.contains(e.relatedTarget))clear()});
 zone.addEventListener("drop",e=>{const p=e.dataTransfer.getData(LAB_DND);if(!p)return;e.preventDefault();const [,dir]=targetOf(e);clear();labMoveFile(p,dir)});
 addEventListener("dragend",()=>{clear();document.body.classList.remove("lab-dragging");labHideZone()},true);
 addEventListener("drop",()=>document.body.classList.remove("lab-dragging"));
}
// ---------- move a folder: drag it onto another folder, or onto empty space for the main folder ----------
const LAB_DIR="application/x-labrador-folder";
async function labMoveFolder(from,dir){
 const to=(dir?dir+"/":"")+Ni(from),pre=from+"/";
 if(labMoving||is.busy||!from||to==from)return;
 if(dir==from||dir.startsWith(pre)){alert("A folder can't be moved into itself.");return}
 if(from==LIT||from.startsWith(LIT+"/")){alert("The Literature folder is managed by the Literature page and can't be moved from the tree.");return}
 if(dir==LIT||dir.startsWith(LIT+"/")){alert("Add resources to the Literature folder from the Literature page.");return}
 labMoving=true;let wasOpen=false,moved=false;const openNow=fi;
 try{
  await vA();if(On)return;await Xs();
  if(!await Sx(from))return;
  const name=Ni(from);
  for await(const [n] of (await PI(dir)).entries())if(Ui(n)==Ui(name)){alert(`"${n}" already exists in ${dir?'"'+dir+'"':"the main folder"}. Rename one of them first.`);return}
  const bk=".pdf-originals/"+from,bkTo=".pdf-originals/"+to,hasBk=await Sx(bk);
  if(hasBk&&await Sx(bkTo)){alert("A PDF backup folder with that name already exists in the destination. Rename the folder first.");return}
  const map=new Map([...Ot.keys()].filter(p=>p.startsWith(pre)).map(p=>[p,to+"/"+p.slice(pre.length)])),mp=p=>map.get(p)||p;
  const todo=[];
  for(const [p,x] of Ot)if(x.kind=="md"){const hits=UI(x.text||"").filter(l=>l.target.split("#")[0].trim()).map(l=>({l,dest:map.get(El(l.target))})).filter(h=>h.dest);if(hits.length)todo.push([p,hits])}
  wasOpen=!!openNow&&openNow.startsWith(pre);if(wasOpen)aV();
  await LI(from,to);moved=true;
  if(hasBk)await LI(bk,bkTo);
  for(const q of [...wA])if(q==from||q.startsWith(pre)){wA.delete(q);wA.add(to+q.slice(from.length))}
  labTabs=labTabs.map(mp);labSaveTabs();labHistory=labHistory.map(mp);TI=TI.map(mp);labSplitMap(mp);
  if(map.has(labSafe(()=>localStorage.getItem(LAB_LAST_KEY))))labSafe(()=>localStorage.setItem(LAB_LAST_KEY,mp(localStorage.getItem(LAB_LAST_KEY))));
  await Xs();
  const failed=[];
  for(let [p,hits] of todo){p=mp(p);
   try{let t=await litRead(p);const before=t;
    for(const {l,dest} of hits.slice().reverse()){
     const hash=l.target.indexOf("#"),nm=hash<0?l.target:l.target.slice(0,hash),wiki=t.startsWith("[[",l.index);
     if(wiki&&!nm.includes("/")&&El(nm)==dest)continue;
     const r=wiki?(Ot.get(dest)?.kind=="md"&&!/\.md$/i.test(nm)?dest.replace(/\.md$/i,""):dest):dest.split("/").map(x=>encodeURIComponent(x).replace(/\(/g,"%28").replace(/\)/g,"%29")).join("/");
     t=t.slice(0,l.index+2)+r+t.slice(l.index+2+nm.length);}
    if(t!=before)await Kh(p,t);
   }catch{failed.push(p)}}
  if(dir){dir.split("/").reduce((a,s)=>{const q=a?a+"/"+s:s;wA.add(q);return q},"");PR()}
  await Xs();
  if(wasOpen)await vr(mp(openNow));else{labRenderTabs();labSplitRender()}
  if(failed.length)alert("Moved, but links could not be updated in:\n"+failed.join("\n"));else ec("Folder moved to "+(dir||"main folder"));
 }catch(e){alert("Could not move the folder: "+e.message);await Xs();const p=openNow&&(moved?(openNow.startsWith(pre)?to+"/"+openNow.slice(pre.length):openNow):openNow);if(wasOpen&&p&&Ot.has(p))await vr(p)}
 finally{labMoving=false}
}
{const files=at("#files"),zone=at("#scroll");let dragged=null,lit=null,timer=null;
 const mark=()=>files.querySelectorAll(".folder").forEach(x=>x.draggable=true);
 new MutationObserver(mark).observe(files,{childList:true});mark();
 const clear=()=>{lit?.classList.remove("lab-drop");lit=null;clearTimeout(timer)};
 const targetOf=e=>{const fo=e.target.closest?.(".folder");if(fo)return[fo,fo.title];const fl=e.target.closest?.("#files .file");if(fl)return[files,fl.title.includes("/")?fl.title.slice(0,fl.title.lastIndexOf("/")):""];return[files,""]};
 const parentOf=p=>p.includes("/")?p.slice(0,p.lastIndexOf("/")):"";
 const allowed=(src,dir)=>!!src&&dir!=src&&!dir.startsWith(src+"/")&&parentOf(src)!=dir;
 files.addEventListener("dragstart",e=>{const r=e.target.closest?.(".folder");if(!r||!r.title||e.target.closest?.(".file"))return;dragged=r.title;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData(LAB_DIR,r.title)});
 zone.addEventListener("dragover",e=>{if(!e.dataTransfer.types.includes(LAB_DIR))return;const [n,dir]=targetOf(e);
  if(!allowed(dragged,dir)){clear();return}
  e.preventDefault();e.dataTransfer.dropEffect="move";
  if(n!=lit){clear();lit=n;n.classList.add("lab-drop");if(n.classList.contains("folder")&&!wA.has(dir))timer=setTimeout(()=>{wA.add(dir);PR();lit=null;SA()},800)}});
 zone.addEventListener("dragleave",e=>{if(!zone.contains(e.relatedTarget))clear()});
 zone.addEventListener("drop",e=>{const p=e.dataTransfer.getData(LAB_DIR);if(!p)return;e.preventDefault();const [,dir]=targetOf(e);clear();dragged=null;if(allowed(p,dir))labMoveFolder(p,dir)});
 addEventListener("dragend",()=>{clear();dragged=null},true);
}
at("#lab-tabs").addEventListener("dragstart",e=>{const t=e.target.closest?.(".lab-tab");if(t)e.dataTransfer.setData(LAB_DND,t.dataset.path)},true);
// ---------- PDF viewer: page jump, and no "Create literature note" (the Literature page replaces it) ----------
function labPdfBar(v){
 const bar=v.root?.querySelector?.(".pdfbar");if(!bar||bar.dataset.lab)return;bar.dataset.lab="1";
 for(const b of [...bar.querySelectorAll("button")])if(b.textContent=="Create literature note")b.remove();
 labPdfFindInstall(v,bar);
 const n=v.doc?.numPages||0,wrap=lr("span","lab-pagejump"),inp=document.createElement("input");
 inp.type="text";inp.inputMode="numeric";inp.className="lab-pageinput";inp.setAttribute("aria-label","Go to page");inp.title="Type a page number and press Enter";
 wrap.append(lr("span",null,"Page"),inp,lr("span",null,"/ "+n));
 bar.insertBefore(wrap,[...bar.querySelectorAll("button")].find(b=>b.textContent=="Add page note")||null);
 const cur=()=>{const r=v.pages.getBoundingClientRect(),p=[...v.pages.children].find(c=>c.getBoundingClientRect().bottom>r.top+40);return p?+p.dataset.n:1};
 let raf=0;const sync=()=>{if(document.activeElement!==inp)inp.value=cur()};
 v.pages.addEventListener("scroll",()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(sync)},{passive:true});
 inp.onfocus=()=>inp.select();inp.onblur=()=>{inp.value=cur()};
 inp.onkeydown=e=>{if(e.key=="Enter"){e.preventDefault();const k=parseInt(inp.value,10);if(!k){inp.value=cur();return}const p=Math.max(1,Math.min(n,k));inp.value=p;v.goto(p);inp.blur()}else if(e.key=="Escape"){inp.value=cur();inp.blur()}};
 sync()}
const labPdfOpen=yx.prototype.open;
yx.prototype.open=async function(...a){const r=await labPdfOpen.apply(this,a);labSafe(()=>labPdfBar(this));return r};
// ---------- split view (up to 4 panes; only the focused pane is editable) ----------
let labCols=null,labAct=null,labPanes=[];
const labMain=at("main"),labGrid=lr("div");labGrid.id="lab-split";labGrid.hidden=true;labMain.append(labGrid);
const labZone=lr("div");labZone.id="lab-zone";labZone.hidden=true;document.body.append(labZone);
function labHideZone(){labZone.hidden=true}
function labSplitMap(fn){if(!labCols)return;for(const c of labCols)for(const s of c)s.path=fn(s.path)}
function labAll(){return labCols?labCols.flat():[]}
function labPark(){for(const id of ["editor","pdf"])labMain.insertBefore(at("#"+id),at("#graph-controls"))}
function labClearPanes(){for(const p of labPanes)p();labPanes=[]}
function labExitSplit(){labPark();labClearPanes();labGrid.replaceChildren();labGrid.hidden=true;labCols=labAct=null;document.body.classList.remove("lab-splitting");Jt?.requestMeasure()}
function labSplitRender(){
 if(!labCols)return;
 labCols=labCols.map(c=>c.filter(s=>Ot.has(s.path))).filter(c=>c.length);
 if(!labAll().includes(labAct))labAct=labAll().find(s=>s.path==fi)||null;
 if(!fi||!labAct||labAll().length<2)return labExitSplit();
 labAct.path=fi;
 labPark();labClearPanes();labGrid.replaceChildren();labGrid.hidden=false;document.body.classList.add("lab-splitting");
 labGrid.style.gridTemplateColumns=labCols.map(()=>"minmax(0,1fr)").join(" ");
 labCols.forEach((col,ci)=>{const colEl=lr("div","lab-col");colEl.style.gridColumn=ci+1;labGrid.append(colEl);col.forEach((slot,ri)=>{
  const pane=lr("section","lab-pane"+(slot==labAct?" active":""));pane.dataset.path=slot.path;
  const head=lr("div","lab-pane-head"),name=lr("span",null,ts(slot.path)),x=lr("button",null,"×");
  x.title="Close this pane";x.setAttribute("aria-label","Close this pane");
  x.onclick=e=>{e.stopPropagation();labClosePane(slot)};
  head.append(name,x);head.draggable=true;head.ondragstart=e=>e.dataTransfer.setData(LAB_DND,slot.path);
  const body=lr("div","lab-pane-body");pane.append(head,body);colEl.append(pane);
  if(slot==labAct){body.append(at(Ot.get(fi).kind=="pdf"?"#pdf":"#editor"));return}
  pane.addEventListener("pointerdown",e=>{if(e.target.closest("button,.lab-pane-head,img.embed"))return;labActivate(slot)});
  head.onclick=()=>labActivate(slot);
  const f=Ot.get(slot.path);
  if(f.kind=="md"){let v=null,dead=false;
   f.handle.getFile().then(x=>x.text()).then(t=>{if(dead)return;v=new Le({state:eCe(t),parent:body});
    v.contentDOM.contentEditable="false"}).catch(()=>body.append(lr("p","empty","Could not read this note")));
   labPanes.push(()=>{dead=true;v?.destroy()});
  }else{const host=lr("div","lab-pdf");body.append(host);const pv=new yx(host,{backup(){},toast(){},litNote(){},annotations(){}});
   pv.open(slot.path,f.handle).catch(()=>host.append(lr("p","empty","Could not open this PDF")));labPanes.push(()=>pv.close())}
 });labRowGutter(colEl,col,ci)});
 labGutter();
 Jt?.requestMeasure();
}
let labRatio=(()=>{const v=+labSafe(()=>localStorage.getItem("labrador-split-ratio"));return v>=.15&&v<=.85?v:.5})();
function labGutter(){
 if(!labCols||labCols.length<2)return;
 const g=lr("div","lab-gutter");g.setAttribute("role","separator");g.setAttribute("aria-orientation","vertical");g.setAttribute("aria-label","Resize panes");g.tabIndex=0;g.title="Drag to resize. Double-click to reset.";
 const place=()=>{g.style.left=labRatio*100+"%";labGrid.style.gridTemplateColumns=`minmax(0,${labRatio}fr) minmax(0,${1-labRatio}fr)`};
 const set=v=>{labRatio=Math.min(.85,Math.max(.15,v));place();labSafe(()=>localStorage.setItem("labrador-split-ratio",String(labRatio)));Jt?.requestMeasure()};
 let drag=false;
 g.onpointerdown=e=>{drag=true;g.classList.add("dragging");document.body.classList.add("resizing");g.setPointerCapture(e.pointerId);e.preventDefault()};
 g.onpointermove=e=>{if(!drag)return;const r=labGrid.getBoundingClientRect();set((e.clientX-r.left)/r.width)};
 g.onpointerup=g.onpointercancel=()=>{drag=false;g.classList.remove("dragging");document.body.classList.remove("resizing")};
 g.ondblclick=()=>set(.5);
 g.onkeydown=e=>{if(e.key=="ArrowLeft"||e.key=="ArrowRight"){e.preventDefault();set(labRatio+(e.key=="ArrowLeft"?-.03:.03))}};
 place();labGrid.append(g)}
let labRows=(()=>{const v=labSafe(()=>JSON.parse(localStorage.getItem("labrador-split-rows")));return Array.isArray(v)&&v.length==2&&v.every(x=>x>=.15&&x<=.85)?v:[.5,.5]})();
function labRowGutter(colEl,col,ci){
 if(col.length<2)return;
 const g=lr("div","lab-hgutter");g.setAttribute("role","separator");g.setAttribute("aria-orientation","horizontal");g.setAttribute("aria-label","Resize stacked panes");g.tabIndex=0;g.title="Drag to resize. Double-click to reset.";
 const place=()=>{g.style.top=labRows[ci]*100+"%";colEl.style.gridTemplateRows=`minmax(0,${labRows[ci]}fr) minmax(0,${1-labRows[ci]}fr)`};
 const set=v=>{labRows[ci]=Math.min(.85,Math.max(.15,v));place();labSafe(()=>localStorage.setItem("labrador-split-rows",JSON.stringify(labRows)));Jt?.requestMeasure()};
 let drag=false;
 g.onpointerdown=e=>{drag=true;g.classList.add("dragging");document.body.classList.add("resizing-row");g.setPointerCapture(e.pointerId);e.preventDefault()};
 g.onpointermove=e=>{if(!drag)return;const r=colEl.getBoundingClientRect();set((e.clientY-r.top)/r.height)};
 g.onpointerup=g.onpointercancel=()=>{drag=false;g.classList.remove("dragging");document.body.classList.remove("resizing-row")};
 g.ondblclick=()=>set(.5);
 g.onkeydown=e=>{if(e.key=="ArrowUp"||e.key=="ArrowDown"){e.preventDefault();set(labRows[ci]+(e.key=="ArrowUp"?-.03:.03))}};
 place();colEl.append(g)}
async function labActivate(slot){
 if(slot==labAct||is.busy)return;await vA();if(On)return;
 labAct=slot;await vr(slot.path);
}
async function labClosePane(slot){
 if(is.busy)return;await vA();if(On)return;
 for(const c of labCols){const i=c.indexOf(slot);if(i>=0)c.splice(i,1)}
 labCols=labCols.filter(c=>c.length);
 const rest=labAll();
 if(slot==labAct){const n=rest[0];labAct=n;if(rest.length<2)labExitSplit();await vr(n.path)}
 else if(rest.length<2)labExitSplit();else labSplitRender();
}
async function labSplitDrop(path,z){
 if(!Ot.has(path)||Ot.get(path).kind=="img"||!fi||is.busy)return;
 await vA();if(On)return;
 if(!labCols){if(path==fi)return;labAct={path:fi};labCols=[[labAct]]}
 let slot=labAll().find(s=>s.path==path);
 if(slot){ // already visible: take it out first, then place it at the new spot
  if(labAll().length<2)return;
  for(const c of labCols){const i=c.indexOf(slot);if(i>=0)c.splice(i,1)}
  labCols=labCols.filter(c=>c.length);
 }else slot={path};
 const i=z.side=="left"?0:1;
 if(labCols.length<2){if(i)labCols.push([slot]);else labCols.unshift([slot])}
 else{const c=labCols[i];
  if(!z.v)labCols[i]=[slot];
  else if(c.length==1){if(z.v=="top")c.unshift(slot);else c.push(slot)}
  else c[z.v=="top"?0:1]=slot}
 labAct=slot;
 await vr(path);
}
function labZoneAt(e){
 const top=at(labGrid.hidden?(at("#pdf").hidden?"#editor":"#pdf"):"#lab-split"),r=top.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return null;
 const fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;
 if(fx>.3&&fx<.7)return null;
 const side=fx<.5?"left":"right";let v=fy<.3?"top":fy>.7?"bottom":null;
 const n=labCols?labCols.length:1;if(n<2)v=null;
 return{side,v,x:r.left+(side=="left"?0:r.width/2),y:r.top+(v=="bottom"?r.height/2:0),w:r.width/2,h:v?r.height/2:r.height}}
addEventListener("dragover",e=>{
 if(!e.dataTransfer.types.includes(LAB_DND)||!labMain.contains(e.target))return;
 if(e.target.closest("#labrador-topbar,header"))return labHideZone();
 e.preventDefault();e.stopPropagation();
 const z=fi?labZoneAt(e):null;labZone.hidden=!z;
 if(z)Object.assign(labZone.style,{left:z.x+"px",top:z.y+"px",width:z.w+"px",height:z.h+"px"})},true);
addEventListener("drop",e=>{
 if(!e.dataTransfer.types.includes(LAB_DND)||!labMain.contains(e.target)||e.target.closest("#labrador-topbar,header"))return;
 e.preventDefault();e.stopPropagation();labHideZone();document.body.classList.remove("lab-dragging");
 const z=fi?labZoneAt(e):null;if(z)labSplitDrop(e.dataTransfer.getData(LAB_DND),z)},true);
const labVrBeforeSplit=vr;
vr=async function(path,page){
 if(labCols){const s=labAll().find(x=>x.path==path);if(s)labAct=s;labPark()}
 await labVrBeforeSplit(path,page);labSplitRender()};
const labHIBeforeSplit=HI;
HI=async function(){if(labCols){await vA();if(On)return;labExitSplit()}await labHIBeforeSplit()};
at("#graphbtn").onclick=()=>{labForceGraph=true;HI()};
// ---------- buttons ----------
{const b=lr("button",null,"Insert palette");b.id="lab-palettebtn";b.onclick=labInsertPalette;at("#tablebtn").after(b);
 const t=at("#tablebtn"),sync=()=>b.hidden=t.hidden;new MutationObserver(sync).observe(t,{attributes:true,attributeFilter:["hidden"]});sync()}
// ===== Labrador 0.9.0: literature manager =====
const LIT="Literature",LIT_MARK="% Generated by Labrador from Literature/*/ref.bib";
const LIT_REL={extends:"#3b82f6",supports:"#22a06b",contradicts:"#e5484d",uses:"#d98a00",compares:"#8b5cf6",related:"#7a8794"};
const LIT_STATUS=["to read","reading","read"];
function litParse(src){
 const out={entries:[],strings:[],bad:0},re=/@\s*([a-zA-Z]+)\s*([{(])/g;let m;
 while(m=re.exec(src)){
  const type=m[1].toLowerCase(),open=m[2],close=open=="{"?"}":")";let i=re.lastIndex,depth=0,q=false,end=-1;
  for(;i<src.length;i++){const c=src[i];if(c=="\\"){i++;continue}
   if(c=="{")depth++;else if(c=="}"&&depth>0)depth--;else if(c=='"'&&depth==0)q=!q;else if(c==close&&depth==0&&!q){end=i;break}}
  if(end<0){out.bad++;break}
  const raw=src.slice(m.index,end+1),body=src.slice(re.lastIndex,end);re.lastIndex=end+1;
  if(type=="comment")continue;
  if(type=="string"||type=="preamble"){out.strings.push(raw);continue}
  const c=body.indexOf(","),key=(c<0?body:body.slice(0,c)).trim();
  if(!key||/[\s{}=]/.test(key)){out.bad++;continue}
  const fields={},rest=c<0?"":body.slice(c+1),fr=/([\w-]+)\s*=\s*/g;let f;
  while(f=fr.exec(rest)){let j=fr.lastIndex,d=0,qq=false,s=j;
   for(;j<rest.length;j++){const ch=rest[j];if(ch=="\\"){j++;continue}if(ch=="{")d++;else if(ch=="}")d--;else if(ch=='"'&&d==0)qq=!qq;else if(ch==","&&d==0&&!qq)break}
   let v=rest.slice(s,j).trim();if(/^".*"$/s.test(v)||/^\{.*\}$/s.test(v))v=v.slice(1,-1);
   fields[f[1].toLowerCase()]=v;fr.lastIndex=j+1}
  out.entries.push({type,key,raw,fields});}
 return out}
const litClean=s=>(s||"").replace(/\\[a-zA-Z]+\s*/g,"").replace(/\\(.)/g,"$1").replace(/[{}]/g,"").replace(/\s+/g," ").trim();
const litBadKey=k=>!k||/^(_inbox|synthesis)$/i.test(k)||k.startsWith(".")||/[\\/:*?"<>|#\[\]]/.test(k)||/[. ]$/.test(k)||/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(k);
const litRead=async p=>await(await(await(await io(p,false)).getFileHandle(Ni(p))).getFile()).text();
const litPath=(k,ext)=>`${LIT}/${k}/${k}.${ext}`;
function litField(t,k){return(new RegExp(`^${k}::[ \\t]*(.*)$`,"mi").exec(t)||[])[1]?.trim()||""}
function litSetField(t,k,v){const re=new RegExp(`^${k}::.*$`,"mi"),l=`${k}:: ${v}`;return re.test(t)?t.replace(re,()=>l):l+"\n"+t}
function litRels(t){return[...(t||"").matchAll(new RegExp(`^(${Object.keys(LIT_REL).join("|")})::[ \\t]*\\[\\[([^\\]|#\\n]+)`,"gmi"))].map(m=>({rel:m[1].toLowerCase(),target:m[2].trim()}))}
function litTemplate(k,e){const f=e.fields,who=litClean(f.author);
 return `status:: to read\nrelevance:: \ntopics:: \n\n# ${litClean(f.title)||k}\n\n${[who,litClean(f.year||f.date).slice(0,4)].filter(Boolean).join(", ")}\n\nPDF: [[${k}.pdf]]\n\n## Research question\n\n## Method\n\n## Key findings\n\n## Limitations\n\n## Relevance to my work\n\n## Connections\n\n## Highlights\n`}
let litItems=[],litBusy=false;
async function litScan(){
 litItems=[];litInbox=[];await Xs();if(!await Sx(LIT))return;
 litInbox=[...Ot.keys()].filter(p=>p.startsWith(LIT_IN+"/")&&Ot.get(p).kind=="pdf").map(Ni).sort();
 const dir=await PI(LIT);
 for await(const [k,h] of dir.entries()){if(h.kind!="directory"||k.startsWith("."))continue;
  let raw=null;try{raw=await(await(await h.getFileHandle("ref.bib")).getFile()).text()}catch{continue}
  const p=litParse(raw),e=p.entries[0]||{fields:{},type:"?"},note=litPath(k,"md"),t=Ot.get(note)?.text||"";
  litItems.push({key:k,raw,entry:e,valid:!!p.entries.length&&!p.bad,note,pdf:litPath(k,"pdf"),text:t,hasNote:Ot.has(note),hasPdf:Ot.has(litPath(k,"pdf")),
   title:litClean(e.fields.title)||k,author:litClean(e.fields.author),year:litClean(e.fields.year||e.fields.date).slice(0,4),
   status:litField(t,"status"),relevance:litField(t,"relevance"),topics:litField(t,"topics"),rels:litRels(t)});}
}
async function litWriteBib(){
 if(!await Sx(LIT))return;
 const dir=await PI(LIT),strings=new Set,entries=[],raws=[];
 for await(const [k,h] of dir.entries()){if(h.kind!="directory"||k.startsWith("."))continue;
  try{raws.push([k,await(await(await h.getFileHandle("ref.bib")).getFile()).text()])}catch{}}
 raws.sort((a,b)=>a[0].localeCompare(b[0]));
 for(const [,r] of raws){const p=litParse(r);p.strings.forEach(s=>strings.add(s));p.entries.forEach(e=>entries.push(e.raw))}
 const path=LIT+"/references.bib";
 if(await jh(path)){const old=await litRead(path);if(old.trim()&&!old.startsWith(LIT_MARK))await Kh(".trash/references "+Date.now()+".bib",old)}
 await Kh(path,[LIT_MARK+"\n% Do not edit by hand: it is rewritten when your resources change.",...strings,...entries].join("\n\n")+"\n");
}
async function litCreate(entry,strings,pdfFile){
 const k=entry.key;
 if(litBadKey(k))throw new Error(`The citation key "${k}" can't be used as a folder name. Change it in the BibTeX.`);
 const dir=await PI(LIT,true);
 for await(const [n] of dir.entries())if(Ui(n)==Ui(k))throw new Error(`"${n}" is already in your literature.`);
 const doi=litClean(entry.fields.doi).toLowerCase(),twin=doi&&litItems.find(x=>litClean(x.entry.fields.doi).toLowerCase()==doi);
 if(twin)throw new Error(`Same DOI as "${twin.key}", which is already in your literature.`);
 const d=await dir.getDirectoryHandle(k,{create:true});
 try{
  if(pdfFile)await Kh(litPath(k,"pdf"),await pdfFile.arrayBuffer());
  await Kh(litPath(k,"md"),litTemplate(k,entry));
  await Kh(`${LIT}/${k}/ref.bib`,[...strings,entry.raw].join("\n\n")+"\n");
 }catch(err){try{await dir.removeEntry(k,{recursive:true})}catch{}throw err}
 litItems.push({key:k,entry});
}
function litPick(accept,multiple){return new Promise(r=>{const i=document.createElement("input");i.type="file";i.accept=accept;i.multiple=multiple;i.onchange=()=>r([...i.files]);i.oncancel=()=>r([]);i.click()})}
function litDialog(title,build,okText,onOk){
 const d=lr("dialog","lit-dialog"),h=lr("h3",null,title),body=lr("div"),err=lr("p","lit-error"),row=lr("div","lit-actions");
 const no=lr("button",null,"Cancel"),yes=lr("button","lit-primary",okText);no.onclick=()=>d.close();
 yes.onclick=async()=>{if(litBusy)return;litBusy=true;err.textContent="";try{await onOk();d.close();await litRender()}catch(e){err.textContent=e.message}finally{litBusy=false}};
 build(body);row.append(no,yes);d.append(h,body,err,row);d.onclose=()=>d.remove();document.body.append(d);d.showModal()}
function litLabel(text,el){const l=lr("label",null,text);l.append(el);return l}
function litAdd(){let ta,fi_;litDialog("Add a resource",b=>{
  ta=lr("textarea");ta.placeholder="@article{vaswani2017attention,\n  title = {Attention is all you need},\n  author = {Vaswani, Ashish and others},\n  year = {2017}\n}";ta.id="lit-bib";
  fi_=document.createElement("input");fi_.type="file";fi_.accept=".pdf";fi_.id="lit-pdf";
  b.append(litLabel("BibTeX entry",ta),litLabel("PDF (optional, you can attach it later)",fi_))},"Add",async()=>{
  const p=litParse(ta.value);if(p.entries.length!=1||p.bad)throw new Error("Paste exactly one complete BibTeX entry. For several at once, use Import .bib.");
  await litScan();await litCreate(p.entries[0],p.strings,fi_.files[0]||null);await litWriteBib();ec("Resource added")})}
const LIT_IN=LIT+"/_inbox";
let litInbox=[];
async function litImport(){
 const files=await litPick(".pdf",true);if(!files.length)return;
 let n=0;const failed=[];
 for(const f of files){try{
   let name=f.name,i=1;while(await jh(LIT_IN+"/"+name))name=f.name.replace(/(\.pdf)?$/i,` (${++i}).pdf`);
   await Kh(LIT_IN+"/"+name,await f.arrayBuffer());n++}catch(e){failed.push(f.name+": "+e.message)}}
 await litRender();
 if(failed.length)alert("Could not import:\n"+failed.join("\n"));else ec(n+" PDF(s) waiting in To file")}
function litFile(name){let ta;litDialog("File "+name,b=>{
  ta=lr("textarea");ta.id="lit-bib";ta.placeholder="Paste the BibTeX entry for this PDF";
  b.append(lr("p","lit-hint","The PDF will be moved into its own folder, named after the citation key, with a note ready to fill in."),litLabel("BibTeX entry",ta))},"File it",async()=>{
  const p=litParse(ta.value);if(p.entries.length!=1||p.bad)throw new Error("Paste exactly one complete BibTeX entry.");
  const path=LIT_IN+"/"+name,f=await(await(await io(path,false)).getFileHandle(name)).getFile();
  await litScan();await litCreate(p.entries[0],p.strings,f);
  await(await io(path,false)).removeEntry(name);
  labTabs=labTabs.filter(x=>x!=path);labSaveTabs();
  await litWriteBib();ec("Resource added")})}
function litDrawInbox(){
 const box=at("#lit-inbox");box.replaceChildren();box.hidden=!litInbox.length;if(!litInbox.length)return;
 box.append(lr("h4",null,`To file (${litInbox.length})`));
 for(const name of litInbox){const r=lr("div","lit-in");r.dataset.name=name;
  const o=lr("button",null,"Open PDF"),a=lr("button","lit-primary","Add BibTeX");
  o.onclick=()=>{litHide();labExitSplit();vr(LIT_IN+"/"+name)};a.onclick=()=>litFile(name);
  r.append(lr("span",null,name),o,a);box.append(r)}}
function litEditBib(it){let ta;litDialog("BibTeX for "+it.key,b=>{ta=lr("textarea");ta.value=it.raw;ta.id="lit-bib";b.append(litLabel("BibTeX",ta))},"Save",async()=>{
  const p=litParse(ta.value);if(p.entries.length!=1||p.bad)throw new Error("This needs to be one complete BibTeX entry.");
  if(p.entries[0].key!=it.key)throw new Error(`Keep the citation key "${it.key}": the folder and links depend on it.`);
  await Kh(`${LIT}/${it.key}/ref.bib`,ta.value);await litWriteBib();ec("BibTeX saved")})}
function litConnect(it){let rel,to;litDialog("Connect "+it.key,b=>{
  rel=document.createElement("select");rel.id="lit-rel";for(const r of Object.keys(LIT_REL))rel.add(new Option(r));
  to=document.createElement("select");to.id="lit-target";for(const o of litItems)if(o.key!=it.key)to.add(new Option(o.key+" · "+o.title.slice(0,60),o.key));
  b.append(litLabel("This resource",rel),litLabel("Other resource",to))},"Connect",async()=>{
  if(!to.value)throw new Error("Add a second resource first.");
  let t=await litRead(it.note);const line=`${rel.value}:: [[${to.value}]]`;
  if(t.split("\n").includes(line))return;
  t=/^## Connections[ \t]*$/m.test(t)?t.replace(/^## Connections[ \t]*$/m,x=>x+"\n\n"+line):t.trimEnd()+"\n\n## Connections\n\n"+line+"\n";
  await Kh(it.note,t);ec("Connected")})}
async function litAttach(it){
 const [f]=await litPick(".pdf",false);if(!f)return;
 if(await jh(it.pdf)){alert("This resource already has a PDF.");return}
 await Kh(it.pdf,await f.arrayBuffer());ec("PDF attached");await litRender()}
async function litHighlights(it){
 let got=null;const pv=new yx(document.createElement("div"),{backup(){},toast(){},litNote(){},annotations(a){got=a}});
 try{await pv.open(it.pdf,Ot.get(it.pdf).handle)}catch(e){alert("Could not read the PDF: "+e.message);return}finally{pv.close()}
 if(!got?.length){ec("This PDF has no highlights yet");return}
 let t=await litRead(it.note);
 const blocks=got.map(a=>`> [!${a.quote?"quote":"note"}] [[${it.key}.pdf#page=${a.page}|Page ${a.page}]]\n`+[a.quote,a.text&&(a.quote?"**Comment:** ":"")+a.text].filter(Boolean).join("\n\n").split(/\r?\n/).map(l=>("> "+l).trimEnd()).join("\n")).filter(x=>!t.includes(x));
 if(!blocks.length){ec("Highlights are already up to date");return}
 const add=blocks.join("\n\n");
 t=/^## Highlights[ \t]*$/m.test(t)?t.replace(/^## Highlights[ \t]*$/m,x=>x+"\n\n"+add):t.trimEnd()+"\n\n## Highlights\n\n"+add+"\n";
 await Kh(it.note,t);ec(blocks.length+" highlight(s) added to the note")}
// The only place Labrador opens a window: this same file, with the note to show. Nothing else may be opened.
function labOpenSecondWindow(path){
 const url=location.href.split("#")[0]+"#labrador-open="+encodeURIComponent(path),w=Math.floor((screen.availWidth||1200)/2),h=screen.availHeight||800;
 window.open(url,"_blank",`noopener,popup,width=${w},height=${h},left=${(screen.availLeft||0)+w},top=${screen.availTop||0}`)}
async function litSplitWindow(it){
 if(!it.hasNote)return;
 labOpenSecondWindow(it.note);
 litHide();labExitSplit();await vr(it.hasPdf?it.pdf:it.note);
 ec("Note opened in a second window. Place the two windows side by side.")}
async function litDelete(it){
 if(!confirm(`Remove "${it.key}" from your literature?\n\nIts folder (PDF, note and BibTeX) will be moved to the hidden .trash folder.`))return;
 try{let to=".trash/"+it.key;if(await Sx(to))to+=" "+Date.now();
  await LI(`${LIT}/${it.key}`,to);labTabs=labTabs.filter(p=>!p.startsWith(`${LIT}/${it.key}/`));labSaveTabs();
  await litWriteBib();await litRender();ec("Moved to .trash")}catch(e){alert("Could not remove it: "+e.message)}}
async function litSet(it,k,v){try{await Kh(it.note,litSetField(await litRead(it.note),k,v));await litRender()}catch(e){alert("Could not save: "+e.message)}}
async function litSynthesis(keys){
 const theme=prompt("Theme of this synthesis note:")?.trim();if(!theme)return;
 if(litBadKey(theme)){alert("That name contains characters that are not allowed.");return}
 const path=`${LIT}/Synthesis/${theme}.md`;
 if(await jh(path)){alert("A synthesis note with that name already exists.");return}
 const its=litItems.filter(x=>keys.has(x.key));
 await Kh(path,`# ${theme}\n\n| Resource | Method | Key findings | Limitations |\n| --- | --- | --- | --- |\n${its.map(x=>`| [[${x.key}]] |  |  |  |`).join("\n")}\n\n## Where they agree\n\n## Where they disagree\n\n## Gaps\n\n## Draft\n\n`);
 litSel.clear();await Xs();litHide();labExitSplit();await vr(path)}
// ---------- page ----------
const litPage=lr("div");litPage.id="lab-lit";litPage.hidden=true;
litPage.innerHTML='<div class="lit-top"><h2>Literature</h2><span id="lit-count"></span><button id="lit-add" class="lit-primary">+ Add resource</button><button id="lit-import">Import PDFs</button><button id="lit-export">Download references.bib</button></div><div class="lit-filters"><input id="lit-search" placeholder="Search title, author, key, topic…"><select id="lit-status"><option value="">All statuses</option></select><button id="lit-synth" disabled>Create synthesis note</button></div><div class="lit-scroll"><div id="lit-inbox" hidden></div><table><thead></thead><tbody></tbody></table><p class="empty" id="lit-empty"></p></div>';
labMain.append(litPage);
let litSort=["year",-1];const litSel=new Set;
for(const s of LIT_STATUS)at("#lit-status").add(new Option(s));
function litDraw(){
 litDrawInbox();
 const q=Ui(at("#lit-search").value.trim()),st=at("#lit-status").value;
 let rows=litItems.filter(x=>(!st||x.status==st)&&(!q||q.split(/\s+/).every(w=>Ui([x.key,x.title,x.author,x.year,x.topics].join(" ")).includes(w))));
 const [c,dir]=litSort;rows.sort((a,b)=>dir*String(a[c]||"").localeCompare(String(b[c]||""),undefined,{numeric:true}));
 const head=litPage.querySelector("thead"),hr=lr("tr");head.replaceChildren(hr);hr.append(lr("th"));
 for(const [k,n] of [["title","References"],["year","Year"],["status","Status"],["relevance","Relevance"],["topics","Topics"],["","Connections"],["",""]]){
  const th=lr("th",k?"sortable":null,n+(k&&k==c?(dir>0?" ↑":" ↓"):""));if(k)th.onclick=()=>{litSort=[k,k==c?-dir:1];litDraw()};hr.append(th)}
 const body=litPage.querySelector("tbody");body.replaceChildren();
 for(const it of rows){const tr=lr("tr");tr.dataset.key=it.key;
  const td=(...x)=>{const d=lr("td");d.append(...x);tr.append(d);return d};
  const cb=document.createElement("input");cb.type="checkbox";cb.checked=litSel.has(it.key);cb.setAttribute("aria-label","Select "+it.key);
  cb.onchange=()=>{cb.checked?litSel.add(it.key):litSel.delete(it.key);at("#lit-synth").disabled=litSel.size<2};td(cb);
  const t=lr("button","lit-title",it.title);t.title=it.hasPdf?"Open the PDF":"Open the note (no PDF yet)";t.onclick=()=>{litHide();labExitSplit();vr(it.hasPdf?it.pdf:it.note)};
  const d=td(t,lr("small",null,[it.author,it.key].filter(Boolean).join(" · ")));
  if(!it.hasPdf)d.append(lr("span","lit-warn","No PDF"));if(!it.valid)d.append(lr("span","lit-warn","Check BibTeX"));if(!it.hasNote)d.append(lr("span","lit-warn","No note"));
  td(it.year);
  const s=document.createElement("select");s.className="lit-st";s.dataset.v=it.status;s.setAttribute("aria-label","Status of "+it.key);for(const v of ["",...LIT_STATUS])s.add(new Option(v||"—",v,false,v==it.status));s.disabled=!it.hasNote;s.onchange=()=>litSet(it,"status",s.value);td(s);
  const r=lr("div","lit-dots");r.setAttribute("role","group");r.setAttribute("aria-label","Relevance of "+it.key);for(let n=1;n<=5;n++){const d=lr("button","lit-dot"+(n<=+it.relevance?" on":""));d.type="button";d.disabled=!it.hasNote;d.title=+it.relevance==n?"Clear relevance":"Relevance "+n+" of 5";d.setAttribute("aria-label","Relevance "+n);d.onclick=()=>litSet(it,"relevance",+it.relevance==n?"":String(n));r.append(d)}td(r);
  const tp=document.createElement("input");tp.className="lit-tp";tp.value=it.topics;tp.placeholder="add topics";tp.disabled=!it.hasNote;tp.onchange=()=>litSet(it,"topics",tp.value.trim());td(tp);
  const cn=td();for(const x of it.rels){const chip=lr("span","lit-rel",x.rel+" "+x.target);chip.style.setProperty("--c",LIT_REL[x.rel]);cn.append(chip)}
  const acts=lr("div","lit-rowacts"),sp=lr("button","lit-split");sp.type="button";sp.title=it.hasNote?"Split-screen view":"Split-screen view (no note for this resource)";sp.setAttribute("aria-label","Split-screen view");sp.disabled=!it.hasNote;sp.innerHTML=labIcon("split");sp.onclick=()=>litSplitWindow(it);const cite=lr("button",null,"Cite");cite.title="Copy citation";cite.title="Copy \\cite{"+it.key+"}";
  cite.onclick=async()=>{const s=`\\cite{${it.key}}`;try{await navigator.clipboard.writeText(s)}catch{prompt("Copy this:",s);return}ec("Copied "+s)};
  const more=lr("button",null,"⋯");more.title="Actions";more.onclick=()=>_me(more,[
   ...(it.hasNote?[["Open note",()=>{litHide();labExitSplit();vr(it.note)}],["Connect to another resource",()=>litConnect(it)]]:[]),
   ...(it.hasPdf?[["Open PDF",()=>{litHide();labExitSplit();vr(it.pdf)}]]:[["Attach PDF",()=>litAttach(it)]]),
   ...(it.hasPdf&&it.hasNote?[["Pull highlights into note",()=>litHighlights(it).then(litRender)]]:[]),
   ["Edit BibTeX",()=>litEditBib(it)],["Remove",()=>litDelete(it)]]);
  acts.append(sp,cite,more);td(acts);body.append(tr);}
 at("#lit-count").textContent=litItems.length?`${litItems.length} resources · ${litItems.filter(x=>x.status=="read").length} read`:"";
 at("#lit-empty").textContent=!litItems.length?"No resources yet. Add one with its BibTeX, or import a batch of PDFs and file them later.":!rows.length?"No resource matches these filters.":"";
 at("#lit-synth").disabled=litSel.size<2;}
async function litRender(){await litScan();for(const k of [...litSel])if(!litItems.some(x=>x.key==k))litSel.delete(k);litDraw()}
function litHide(){litPage.hidden=true;document.body.classList.remove("lab-lit-open")}
async function litShow(){
 if(!ro||is.busy)return;await vA();if(On)return;
 labExitSplit();wx?.();wx=null;aV();
 for(const n of ["welcome","editor","pdf","graph"])at("#"+n).hidden=true;
 at("#graph-controls").hidden=true;at("#note-heading").hidden=true;at("#annotbox").hidden=true;
 at("#title").textContent="Literature";at("#status").textContent="";
 SA();Ox();labRenderTabs();litPage.hidden=false;document.body.classList.add("lab-lit-open");
 await litRender();litWriteBib().catch(e=>console.error(e))}
at("#lit-add").onclick=litAdd;at("#lit-import").onclick=litImport;
at("#lit-search").oninput=litDraw;at("#lit-status").onchange=litDraw;
at("#lit-synth").onclick=()=>litSynthesis(litSel);
at("#lit-export").onclick=async()=>{try{await litWriteBib();
 if(!await Sx(LIT)){ec("Add a resource first");return}
 const u=URL.createObjectURL(new Blob([await litRead(LIT+"/references.bib")],{type:"text/plain"})),a=document.createElement("a");a.href=u;a.download="references.bib";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){alert("Could not export: "+e.message)}};
at("#litbtn").onclick=litShow;
const litVr=vr;vr=async function(p,g){litHide();await litVr(p,g)};
// ---------- colored connections in the graph ----------
let litEdges=new Map;
function labEdgeColor(a,b){return litEdges.get(a<b?a+"\n"+b:b+"\n"+a)}
const litHI=HI;HI=async function(){litHide();litEdges=new Map;
 for(const [p,f] of Ot)if(f.kind=="md")for(const x of litRels(f.text)){const q=El(x.target);if(q&&q!=p)litEdges.set(p<q?p+"\n"+q:q+"\n"+p,LIT_REL[x.rel])}
 await litHI()};
at("#graphbtn").onclick=()=>{labForceGraph=true;HI()};

// ===== Labrador 0.11.2: icon rail, tools, bullets, LaTeX helpers, PDF outline =====
// ---------- icons (original, minimal) ----------
const LAB_ICON={
 book:'<path d="M2.5 4.8c2.6-.8 5.1-.5 7.5 1.2 2.4-1.7 4.9-2 7.5-1.2v10.9c-2.6-.8-5.1-.5-7.5 1.2-2.4-1.7-4.9-2-7.5-1.2z"/><path d="M10 6v10.9"/>',
 graph:'<circle cx="4.5" cy="14.5" r="2"/><circle cx="10.5" cy="4.8" r="2"/><circle cx="16" cy="13" r="2"/><path d="M5.6 12.8l3.8-6.3M12.2 5.9l2.6 5.2M6.5 14.2l7.4-1"/>',
 tools:'<path d="M13.2 2.8a4 4 0 0 0-3.7 5.4l-6 6a1.7 1.7 0 0 0 2.4 2.4l6-6a4 4 0 0 0 5.4-3.7l-2.4 2.4-2.1-.5-.5-2.1 2.4-2.4a4 4 0 0 0-1.5-1.5z"/>',
 table:'<rect x="2.5" y="3.5" width="15" height="13" rx="1.8"/><path d="M2.5 8h15M2.5 12.2h15M8 8v8.5M13 8v8.5"/>',
 palette:'<path d="M10 2.5a7.5 7.5 0 1 0 0 15c1 0 1.7-.8 1.7-1.6 0-.5-.3-.9-.5-1.3-.3-.5-.1-1.1.6-1.1h1.7a3.5 3.5 0 0 0 3.5-3.5C17 5.6 14 2.5 10 2.5z"/><circle cx="6.3" cy="9.6" r=".9" fill="currentColor" stroke="none"/><circle cx="8.4" cy="6" r=".9" fill="currentColor" stroke="none"/><circle cx="12.4" cy="6" r=".9" fill="currentColor" stroke="none"/>',
 sigma:'<path d="M15.2 4.5H5.5l4.6 5.5-4.6 5.5h9.7"/>',
 split:'<rect x="2.5" y="3.5" width="15" height="13" rx="2"/><path d="M10 3.5v13"/>',
 tasks:'<rect x="3" y="3" width="4.5" height="4.5" rx="1"/><path d="m4.2 5.3.9.9 1.7-1.9M10 5.3h7M10 10.2h7M10 15h7"/><rect x="3" y="8" width="4.5" height="4.5" rx="1"/><rect x="3" y="13" width="4.5" height="4.5" rx="1"/>',
 keys:'<rect x="2" y="5" width="16" height="10" rx="2"/><path d="M5 8.3h1M8.5 8.3h1M12 8.3h1M15 8.3h.01M5 11.8h10"/>',
 gear:'<circle cx="10" cy="10" r="2.6"/><path d="M10 2.4v2M10 15.6v2M2.4 10h2M15.6 10h2M4.6 4.6l1.4 1.4M14 14l1.4 1.4M15.4 4.6 14 6M6 14l-1.4 1.4"/>',
 sliders:'<path d="M3 5.5h8M15 5.5h2M3 10h2M9 10h8M3 14.5h9M16 14.5h1"/><circle cx="13" cy="5.5" r="1.6"/><circle cx="7" cy="10" r="1.6"/><circle cx="14" cy="14.5" r="1.6"/>',
 search:'<circle cx="8.8" cy="8.8" r="5.3"/><path d="m13 13 4 4"/>'
};
function labIcon(k){return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+LAB_ICON[k]+'</svg>'}
at("#litbtn").innerHTML=labIcon("book");at("#graphbtn").innerHTML=labIcon("graph");at("#toolsbtn").innerHTML=labIcon("tools");at("#settingsbtn").innerHTML=labIcon("gear");
// the rail shows which view is open
{const sync=()=>{at("#litbtn").classList.toggle("active",document.body.classList.contains("lab-lit-open"));at("#graphbtn").classList.toggle("active",!at("#graph").hidden&&!document.body.classList.contains("lab-lit-open"))};
 new MutationObserver(sync).observe(at("#graph"),{attributes:true,attributeFilter:["hidden"]});new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class"]});sync()}
// ---------- Tools pop-up ----------
const LAB_MACRO_TEMPLATE=`# LaTeX macros

Write one definition per line. They apply to every note ($...$ and $$...$$). Reopen a note after changing this file to see the change.

Supported forms (optional arguments in square brackets are not supported):

\\newcommand{\\R}{\\mathbb{R}}
\\newcommand{\\norm}[1]{\\left\\lVert #1 \\right\\rVert}
\\newcommand{\\inner}[2]{\\langle #1, #2 \\rangle}
\\DeclareMathOperator{\\argmin}{arg\\,min}
`;
async function labOpenMacros(){
 if(!ro||is.busy)return;let p=[...Ot.keys()].find(k=>Ui(k)=="macros.md");
 if(!p){p="Macros.md";await Kh(p,LAB_MACRO_TEMPLATE);await Xs()}
 litHide();labExitSplit();await vr(p)}
const labToolList=[["table","Insert table","Alt + T",()=>at("#tablebtn").click(),true],["palette","Insert palette","",()=>labInsertPalette(),true],["sigma","LaTeX macros","",()=>labOpenMacros(),false],["keys","Keyboard shortcuts","",()=>labShowShortcuts(),false]];
{const pop=at("#lab-tools"),btn=at("#toolsbtn");
 for(const [ic,name,hint,fn] of labToolList){const b=lr("button");b.type="button";b.setAttribute("role","menuitem");b.dataset.tool=name;b.innerHTML=labIcon(ic)+"<span>"+name+"</span>"+(hint?"<kbd>"+hint+"</kbd>":"");b.onclick=()=>{close();fn()};pop.append(b)}
 function close(){pop.hidden=true;btn.setAttribute("aria-expanded","false");btn.classList.remove("open")}
 function open(){const md=!!ro&&!!Jt&&Ot.get(fi)?.kind=="md";[...pop.children].forEach((b,i)=>b.disabled=labToolList[i][4]&&!md);
  const r=btn.getBoundingClientRect();pop.style.top=Math.max(8,r.top)+"px";pop.hidden=false;btn.setAttribute("aria-expanded","true");btn.classList.add("open")}
 btn.onclick=e=>{e.stopPropagation();pop.hidden?open():close()};
 addEventListener("pointerdown",e=>{if(!pop.hidden&&!pop.contains(e.target)&&!btn.contains(e.target))close()},true);
 addEventListener("keydown",e=>{if(e.key=="Escape"&&!pop.hidden){close();btn.focus()}});
}
// ---------- list bullets, math source style and live preview ----------
let labMacros={},labMacrosVer=0;
function labKatex(tex,display){try{return dB.renderToString(tex,{displayMode:!!display,throwOnError:false,trust:false,macros:{...labMacros}})}catch{return'<span class="lab-mathbad">?</span>'}}
Xo.renderer.rules.math=(t,e)=>labKatex(t[e].meta.tex,!!t[e].meta.block);
class LabMathPrev extends dr{constructor(t,d){super();this.t=t;this.d=d;this.v=labMacrosVer}
 eq(o){return o.t==this.t&&o.d==this.d&&o.v==this.v}
 toDOM(){const w=document.createElement("div");w.className="lab-mathprev"+(this.d?" display":"");w.innerHTML=labKatex(this.t,this.d);return w}
 ignoreEvent(){return true}}
const LAB_FENCE_RE=/^ {0,3}(```|~~~)/,LAB_BUL_RE=/^(\s*)([-*+])(?=\s)(?!\s+\[[ xX]\](\s|$))/,LAB_HR_RE=/^\s*([-*_])(\s*\1){2,}\s*$/;
const LAB_MATH_RE=/(?<![\\$])\$\$([\s\S]+?)\$\$|(?<![\\$])\$(?!\$)([^$\n]+?)(?<!\\)\$(?!\$)/g;
function labDeco(state){
 const doc=state.doc,out=[],head=state.selection.main.head,fenced=[];let fence=false,fs=0;
 for(let i=1;i<=doc.lines;i++){const l=doc.line(i);
  if(LAB_FENCE_RE.test(l.text)){if(!fence){fence=true;fs=l.from}else{fence=false;fenced.push([fs,l.to])}continue}
  if(fence)continue;
  const m=LAB_BUL_RE.exec(l.text);
  if(m&&!LAB_HR_RE.test(l.text)){const a=l.from+m[1].length;out.push(_e.mark({class:"lab-bullet"}).range(a,a+1))}}
 if(fence)fenced.push([fs,doc.length]);
 const text=doc.toString();LAB_MATH_RE.lastIndex=0;
 for(let m;m=LAB_MATH_RE.exec(text);){
  const from=m.index,to=from+m[0].length;
  if(fenced.some(r=>from>=r[0]&&from<=r[1]))continue;
  const ls=text.lastIndexOf("\n",from-1)+1,ticks=(text.slice(ls,from).match(/`/g)||[]).length;if(ticks%2)continue;
  const display=m[1]!=null,tex=(display?m[1]:m[2]).trim();
  out.push(_e.mark({class:"lab-mathsrc"+(display?" disp":"")}).range(from,to));
  if(tex&&head>from&&head<to)out.push(_e.widget({widget:new LabMathPrev(tex,display),block:true,side:1}).range(doc.lineAt(to).to));
 }
 return _e.set(out,true)}
const labDecoField=Xi.define({create:labDeco,update:(v,tr)=>tr.docChanged||tr.selection?labDeco(tr.state):v,provide:f=>Le.decorations.from(f)});
// ---------- "$" closes itself ----------
at("#editor").addEventListener("keydown",e=>{
 if(!Jt||e.isComposing||e.metaKey||(e.ctrlKey&&!e.altKey)||!e.target.closest?.(".cm-content")||Jt.state.readOnly)return;
 const st=Jt.state,sel=st.selection.main,doc=st.doc,p=sel.head,at1=(i)=>i<0||i>doc.length?"":doc.sliceString(i,i+1);
 if(e.key=="$"){
  if(!sel.empty){e.preventDefault();Jt.dispatch({changes:[{from:sel.from,insert:"$"},{from:sel.to,insert:"$"}],selection:{anchor:sel.from+1,head:sel.to+1}});return}
  const prev=at1(p-1),next=at1(p);if(prev=="\\")return;
  e.preventDefault();
  if(next=="$"){
   if(prev=="$"&&at1(p-2)!="$"&&at1(p+1)!="$")Jt.dispatch({changes:{from:p,insert:"$$"},selection:{anchor:p+1}});
   else Jt.dispatch({selection:{anchor:p+1}});
  }else Jt.dispatch({changes:{from:p,insert:"$$"},selection:{anchor:p+1}});
 }else if(e.key=="Backspace"&&sel.empty&&at1(p-1)=="$"&&at1(p)=="$"&&at1(p-2)!="\\"){
  e.preventDefault();Jt.dispatch({changes:{from:p-1,to:p+1},selection:{anchor:p-1}});
 }},true);
// ---------- \newcommand macros from Macros.md ----------
function labParseMacros(src){
 const out={},re=/\\(newcommand|renewcommand|providecommand|DeclareMathOperator\*?|def)(?![a-zA-Z])/g;
 const grp=(s,i)=>{while(/\s/.test(s[i]||""))i++;if(s[i]!="{")return null;let d=0,j=i;for(;j<s.length;j++){const c=s[j];if(c=="\\"){j++;continue}if(c=="{")d++;else if(c=="}"){d--;if(!d)break}}return d?null:[s.slice(i+1,j),j+1]};
 const nameAt=(s,i)=>{const g=grp(s,i);if(g){const n=g[0].trim();return/^\\([a-zA-Z]+|.)$/.test(n)?[n,g[1]]:null}const m=/^\s*(\\[a-zA-Z]+|\\.)/.exec(s.slice(i));return m?[m[1],i+m[0].length]:null};
 for(let m;m=re.exec(src);){
  const kind=m[1];let i=re.lastIndex;
  if(kind=="def"){const n=nameAt(src,i);if(!n)continue;i=n[1];i+=/^(#\d)*/.exec(src.slice(i))[0].length;const b=grp(src,i);if(!b)continue;out[n[0]]=b[0];re.lastIndex=b[1];continue}
  const n=nameAt(src,i);if(!n)continue;i=n[1];
  if(kind.startsWith("DeclareMathOperator")){const b=grp(src,i);if(!b)continue;out[n[0]]=(kind.endsWith("*")?"\\operatorname*{":"\\operatorname{")+b[0]+"}";re.lastIndex=b[1];continue}
  const k=/^\s*\[\d\]/.exec(src.slice(i));if(k)i+=k[0].length;
  const b=grp(src,i);if(!b)continue;out[n[0]]=b[0];re.lastIndex=b[1]}
 return out}
async function labLoadMacros(){
 try{const p=[...Ot.keys()].find(k=>Ui(k)=="macros.md");const next=p?labParseMacros(await litRead(p)):{};
  if(JSON.stringify(next)!=JSON.stringify(labMacros)){labMacros=next;labMacrosVer++}}catch{}}
{const rawVr=vr;vr=async function(p,g){await labLoadMacros();return rawVr(p,g)}}
{const rawXs=Xs;Xs=async function(){const r=await rawXs.apply(this,arguments);await labLoadMacros();return r};
 const rawVA=vA;vA=function(){const was=fi,r=rawVA.apply(this,arguments);return Promise.resolve(r).then(x=>{if(was&&Ui(was)=="macros.md")labLoadMacros();return x})}}
// ---------- PDF outline in the right sidebar ----------
let labMainPdf=null,labOutTok=0,labOutKey=null,labOutClosed=new Set();
async function labDestPage(v,dest){try{let d=dest;if(typeof d=="string")d=await v.doc.getDestination(d);if(!Array.isArray(d))return null;const r=d[0];return typeof r=="object"?(await v.doc.getPageIndex(r))+1:r+1}catch{return null}}
async function labPdfOutline(v){
 const box=at("#outlinebox"),list=at("#outline");if(!v||!v.doc||Ot.get(fi)?.kind!="pdf"||v.path!=fi)return;
 const tok=++labOutTok;box.hidden=false;
 let items=null;try{items=await v.doc.getOutline()}catch{}
 if(tok!=labOutTok||fi!=v.path)return;
 list.replaceChildren();
 if(!items||!items.length){list.append(lr("p","empty","This PDF has no outline"));return}
 const key=v.path;if(labOutKey!=key){labOutKey=key;labOutClosed=new Set()}
 const rows=[];const bar=lr("div","outline-bar");const all=lr("button","outline-all","Collapse all");bar.append(all);list.append(bar);
 const setAll=close=>{for(const r of rows){if(r.hasKids){if(close)labOutClosed.add(r.id);else labOutClosed.delete(r.id)}}sync()};
 const sync=()=>{let any=false;for(const r of rows){r.row.hidden=r.anc.some(a=>labOutClosed.has(a));if(r.hasKids){const c=labOutClosed.has(r.id);r.tg.textContent=c?"\u25B8":"\u25BE";r.tg.setAttribute("aria-expanded",String(!c));if(!c)any=true}}all.textContent=any?"Collapse all":"Expand all";all.hidden=!rows.some(r=>r.hasKids)};
 all.onclick=()=>setAll(all.textContent=="Collapse all");
 const add=(arr,depth,anc,pre)=>{arr.forEach((it,ix)=>{const id=pre+"/"+ix+":"+(it.title||"");const kids=!!it.items?.length;const row=lr("div","outline-row");row.style.paddingLeft=2+Math.min(depth,6)*12+"px";
  const tg=lr("button","outline-tg",kids?"\u25BE":"");if(!kids)tg.disabled=true;
  const b=lr("button","outline",(it.title||"").trim()||"(untitled)");b.onclick=async()=>{const pg=await labDestPage(v,it.dest);if(pg)v.goto(pg)};
  tg.onclick=()=>{if(labOutClosed.has(id))labOutClosed.delete(id);else labOutClosed.add(id);sync()};
  row.append(tg,b);list.append(row);rows.push({id,row,tg,hasKids:kids,anc});
  if(kids)add(it.items,depth+1,[...anc,id],id)})};
 add(items,0,[],"");sync()}
{const rawOpen=yx.prototype.open;
 yx.prototype.open=async function(...a){const r=await rawOpen.apply(this,a);if(this.root===at("#pdf")){labMainPdf=this;labSafe(()=>labPdfOutline(this))}return r}}
{const rawZ=$Z;$Z=function(){rawZ.apply(this,arguments);if(labMainPdf&&Ot.get(fi)?.kind=="pdf"&&labMainPdf.path==fi)labSafe(()=>labPdfOutline(labMainPdf))}}
// ===== Labrador 0.10.0: second window =====
if(labSecondary){
 document.title="Labrador (2)";
 const bar=lr("div",null,"Second window. If you edit the same note here and in the first window, Labrador saves the later change as a separate (conflict …) note, so nothing is lost.");bar.id="lab-second";labMain.prepend(bar);
 const labSecHI=HI;
 HI=async function(){
  if(labPendingOpen&&ro&&Ot.has(labPendingOpen)){const p=labPendingOpen;labPendingOpen=null;labForceGraph=false;labTabs=[p];labHistory=[p];labHistoryIndex=0;await vr(p);labRenderTabs();return}
  await labSecHI()};
 at("#graphbtn").onclick=()=>{labForceGraph=true;HI()};
}

// ---------- 0.11.2: open URLs written in the text editor ----------
// Click (or Ctrl/Cmd+click, or middle-click) on a web address in a note opens it in a new tab.
// The opening itself is done by guard.js, which accepts only real user events.
{const URL_RE=/\[[^\]\n]*\]\(\s*<?((?:https?:\/\/|mailto:)[^\s)>]+)>?[^)\n]*\)|<((?:https?:\/\/|mailto:)[^\s>]+)>|(?:https?:\/\/)[^\s<>()\[\]]+/gi;
 const urlAt=(view,ev)=>{const pos=view.posAtCoords({x:ev.clientX,y:ev.clientY});if(pos==null)return null;
  const line=view.state.doc.lineAt(pos),off=pos-line.from;URL_RE.lastIndex=0;let m;
  while((m=URL_RE.exec(line.text))){if(off>=m.index&&off<=m.index+m[0].length){let u=m[1]||m[2]||m[0];u=u.replace(/[.,;:!?]+$/,"");return u}}return null};
 const viewOf=ev=>{const el=ev.target&&ev.target.closest&&ev.target.closest(".cm-editor");return el?Le.findFromDOM(el):null};
 const go=(ev,aux)=>{if(!ev.isTrusted||ev.altKey||ev.shiftKey)return;if(aux&&ev.button!==1)return;if(!aux&&ev.button!==0)return;
  const view=viewOf(ev);if(!view)return;
  if(ev.target.closest&&ev.target.closest(".cm-widgetBuffer,.lab-mathprev,.katex"))return;
  const sel=view.state.selection.main;if(!sel.empty&&!aux)return;
  const u=urlAt(view,ev);if(!u)return;window.labOpenLink(u,ev);if(aux)ev.preventDefault()};
 document.addEventListener("click",ev=>go(ev,false),true);
 document.addEventListener("auxclick",ev=>go(ev,true),true);
 document.addEventListener("mousedown",ev=>{if(ev.button===1&&viewOf(ev))ev.preventDefault()},true);
 document.addEventListener("mousemove",ev=>{const v=viewOf(ev);const c=v?.contentDOM;if(!c)return;const on=!!urlAt(v,ev);if(c.classList.contains("lab-onlink")!==on)c.classList.toggle("lab-onlink",on)},true)}

// ---------- 0.12.0: Alt+L opens Literature; Change folder lives in the Settings window ----------
addEventListener("keydown",e=>{if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.code=="KeyL"&&ro&&!document.querySelector("dialog[open]")){e.preventDefault();e.stopPropagation();at("#litbtn").click()}},true);
at("#open").addEventListener("click",()=>{try{at("#settings").close()}catch{}});

// ---------- 0.12.0: find in the open PDF ----------
// A search box in the PDF toolbar. Matches are counted over the whole document (text taken from the PDF itself),
// shown with the browser's CSS highlight (no change to the PDF file), and Enter / Shift+Enter move between them.
{const hasHL=typeof CSS!=="undefined"&&!!CSS.highlights&&typeof Highlight!=="undefined";
 const make=q=>{const w=q.trim().split(/\s+/).filter(Boolean).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));return w.length?new RegExp(w.join("\\s*"),"giu"):null};
 const domRanges=(page,re)=>{const tl=page.querySelector(".textLayer");if(!tl)return null;
  const nodes=[],offs=[];let s="";const wk=document.createTreeWalker(tl,NodeFilter.SHOW_TEXT);for(let n;n=wk.nextNode();){nodes.push(n);offs.push(s.length);s+=n.data}
  const at_=pos=>{let lo=0,hi=nodes.length-1;while(lo<hi){const mid=(lo+hi+1)>>1;if(offs[mid]<=pos)lo=mid;else hi=mid-1}return[nodes[lo],pos-offs[lo]]};
  const out=[];re.lastIndex=0;for(const m of s.matchAll(re)){if(!m[0].length)continue;const r=document.createRange(),[sn,so]=at_(m.index),[en,eo_]=at_(m.index+m[0].length-1);r.setStart(sn,so);r.setEnd(en,eo_+1);out.push(r)}
  return out};
 function paint(v){const st=v._lf;if(!hasHL)return;if(!st||!st.re){CSS.highlights.delete("lab-find");CSS.highlights.delete("lab-find-cur");return}
  const all=[],cur=[];let curRange=null;
  for(const pg of v.pages.querySelectorAll(".page")){const n=+pg.dataset.n,rs=domRanges(pg,st.re);if(!rs)continue;
   rs.forEach((r,k)=>{all.push(r);const m=st.matches[st.cur];if(m&&m.page==n&&m.k==k){cur.push(r);curRange=r}})}
  CSS.highlights.set("lab-find",new Highlight(...all));
  if(cur.length)CSS.highlights.set("lab-find-cur",new Highlight(...cur));else CSS.highlights.delete("lab-find-cur");
  return curRange}
 async function pageText(v,n){const st=v._lf;if(st.cache.has(n))return st.cache.get(n);const p=await v.doc.getPage(n),tc=await p.getTextContent();const t=tc.items.map(i=>i.str||"").join("");st.cache.set(n,t);return t}
 async function jump(v,i){const st=v._lf;if(!st.matches.length)return;st.cur=((i%st.matches.length)+st.matches.length)%st.matches.length;const m=st.matches[st.cur];
  v.goto(m.page);for(let t=0;t<40;t++){const pg=v.pages.querySelector('.page[data-n="'+m.page+'"]');if(pg&&pg.querySelector(".textLayer span"))break;await new Promise(r=>setTimeout(r,75))}
  const r=paint(v);st.upd();const el=r&&r.startContainer.parentElement;if(el&&el.scrollIntoView)el.scrollIntoView({block:"center",inline:"nearest"})}
 async function search(v,q){const st=v._lf,tok=++st.tok;st.q=q;st.re=make(q);st.matches=[];st.cur=-1;
  if(!st.re){paint(v);st.upd();return}
  const N=v.doc?.numPages||0;
  for(let n=1;n<=N;n++){const t=await pageText(v,n);if(tok!=st.tok)return;let k=0;st.re.lastIndex=0;for(const m of t.matchAll(st.re)){if(!m[0].length)continue;st.matches.push({page:n,k:k++})}if(n%25==0)st.upd(true)}
  if(tok!=st.tok)return;st.upd();
  if(st.matches.length){const cur=(()=>{const r=v.pages.getBoundingClientRect(),p=[...v.pages.children].find(c=>c.getBoundingClientRect().bottom>r.top+40);return p?+p.dataset.n:1})();
   let first=st.matches.findIndex(m=>m.page>=cur);if(first<0)first=0;await jump(v,first)}else paint(v)}
 window.labPdfFindInstall=function(v,bar){
  const wrap=lr("span","lab-find"),inp=document.createElement("input"),cnt=lr("span","lab-findcount",""),prev=lr("button","lab-findbtn","\u2191"),next=lr("button","lab-findbtn","\u2193");
  inp.type="text";inp.className="lab-findinput";inp.placeholder="Find in file";inp.setAttribute("aria-label","Find in file");inp.spellcheck=false;inp.autocomplete="off";
  prev.title="Previous match (Shift+Enter)";next.title="Next match (Enter)";prev.type=next.type="button";
  wrap.append(inp,cnt,prev,next);bar.insertBefore(wrap,bar.querySelector(".hint")||null);
  const st=v._lf={q:"",re:null,matches:[],cur:-1,cache:new Map,tok:0,upd:()=>{cnt.textContent=!st.q.trim()?"":st.matches.length?(st.cur>=0?st.cur+1:"\u2013")+" / "+st.matches.length:"No match"}};
  let timer=0;inp.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>search(v,inp.value),180)};
  const step=d=>{if(!st.matches.length)return;jump(v,(st.cur<0?0:st.cur)+d)};
  prev.onclick=()=>step(-1);next.onclick=()=>step(1);
  inp.onkeydown=e=>{if(e.key=="Enter"){e.preventDefault();if(inp.value!=st.q){clearTimeout(timer);search(v,inp.value)}else step(e.shiftKey?-1:1)}else if(e.key=="Escape"){inp.value="";search(v,"");inp.blur()}};
 };
 const origDraw=yx.prototype.draw;
 yx.prototype.draw=async function(e){const r=await origDraw.call(this,e);try{if(this._lf?.re)paint(this)}catch{}return r};
 addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()=="f"&&!at("#pdf").hidden&&!document.querySelector("dialog[open]")){const i=is.root?.querySelector?.(".lab-findinput");if(i){e.preventDefault();e.stopPropagation();i.focus();i.select()}}},true);
}

// ---------- 0.12.0: graph with filters, groups, display and force options ----------
const LAB_GRAPH_DEFAULTS={search:"",showOrphans:true,showFiles:true,showEnds:true,groups:null,nodeSize:1,linkThickness:1,textFade:.35,arrows:false,centerForce:.5,repelForce:10,linkForce:1,linkDistance:100};
{for(const k of Object.keys(LAB_GRAPH_DEFAULTS))if(labGraphPrefs[k]===undefined)labGraphPrefs[k]=LAB_GRAPH_DEFAULTS[k];
 if(!Array.isArray(labGraphPrefs.groups)){labGraphPrefs.groups=Object.entries(labGraphPrefs.tagColors||{}).map(([tag,color])=>({q:"tag:"+tag,color}));labSaveGraphPrefs()}}
// A query is "type:words". Types: path, tag, line, section. Without a type the words are looked for in the name, path and text.
function labQuery(q){q=String(q||"").trim();const m=/^(path|tag|line|section):\s*(.*)$/i.exec(q),type=m?m[1].toLowerCase():"text",rest=m?m[2]:q;
 const words=[];for(const x of rest.matchAll(/"([^"]+)"|(\S+)/g))words.push(Ui(x[1]||x[2]));
 if(!words.length)return()=>false;
 const body=nd=>{const o=nd.get();return nd.pdf?(o?.pages||[]):[o?.text||""]};
 const lines=nd=>{const o=nd.get(),src=nd.pdf?o?.pages:o?.text;if(nd._ls&&nd._ls[0]===src)return nd._ls[1];const arr=nd.pdf?(src||[]).map(Ui):String(src||"").split("\n").map(Ui);nd._ls=[src,arr];return arr};
 const heads=nd=>{if(nd.pdf)return[];const o=nd.get(),src=o?.text||"";if(nd._hs&&nd._hs[0]===src)return nd._hs[1];const out=[];let fence=false;for(const l of src.split("\n")){if(/^ {0,3}(```|~~~)/.test(l)){fence=!fence;continue}const h=!fence&&/^#{1,6}\s+(.+?)\s*#*$/.exec(l);if(h)out.push(Ui(h[1]))}nd._hs=[src,out];return out};
 if(type=="path")return nd=>{const p=Ui(nd.path);return words.every(w=>p.includes(w))};
 if(type=="tag"){const ws=words.map(w=>w.replace(/^#/,""));return nd=>ws.every(w=>(nd.tags||[]).some(t=>t==w||t.startsWith(w+"/")))}
 if(type=="line")return nd=>lines(nd).some(l=>words.every(w=>l.includes(w)));
 if(type=="section")return nd=>{const hs=heads(nd);return hs.some(h=>words.every(w=>h.includes(w)))};
 return nd=>{const hay=Ui(nd.label+"\n"+nd.path+"\n"+body(nd).join("\n"));return words.every(w=>hay.includes(w))}}
function labGraph(t,all,edgesIdx,open){
 const n=t.getContext("2d"),scale=devicePixelRatio||1,P=labGraphPrefs;
 let zoom=1,panX=0,panY=0,alpha=1,drag=null,hover=null,pan=null,offset=[0,0],pointer=null,raf=0,dirty=true,vis=[],vlinks=[];
 all.forEach((nd,index)=>{const angle=index*2.399963229728653,rad=22*Math.sqrt(index+1);nd.x=Math.cos(angle)*rad;nd.y=Math.sin(angle)*rad;nd.vx=nd.vy=0;nd.deg=nd.out=nd.inn=0;nd._c=null});
 const links=[];edgesIdx.forEach(([a,b])=>{const A=all[a],B=all[b];if(A&&B){A.deg++;B.deg++;A.out++;B.inn++;links.push([A,B])}});
 const colors=()=>{const gs=(P.groups||[]).filter(g=>g.q&&g.q.trim()).map(g=>({f:labQuery(g.q),c:g.color}));for(const nd of all)nd._c=null;for(const nd of vis)for(const g of gs)if(g.f(nd)){nd._c=g.c;break}};
 const compute=()=>{const sq=P.search&&P.search.trim()?labQuery(P.search):null;
  vis=all.filter(nd=>{const orphan=nd.deg==0,end=nd.out==0&&nd.deg>0;if(!P.showOrphans&&orphan)return false;if(!P.showFiles&&nd.pdf)return false;if(!P.showEnds&&end)return false;return !sq||sq(nd)});
  const set=new Set(vis);vlinks=links.filter(([a,b])=>set.has(a)&&set.has(b));if(hover&&!set.has(hover))hover=null;if(drag&&!set.has(drag))drag=null;colors();
  count()};
 const count=()=>{const c=document.getElementById("lab-gcount");if(c)c.textContent=vis.length+" of "+all.length+" nodes"};
 const radius=nd=>(P.sizeByDegree!==false?5+Math.min(10,Math.sqrt(nd.deg)*2.1):6)*(P.nodeSize||1);
 t._nodes=()=>vis.map(nd=>{const rect=t.getBoundingClientRect();return{label:nd.label,x:rect.left+rect.width/2+panX+nd.x*zoom,y:rect.top+rect.height/2+panY+nd.y*zoom}});
 function draw(){const w=t.clientWidth,h=t.clientHeight;if(t.width!==Math.round(w*scale)||t.height!==Math.round(h*scale)){t.width=Math.round(w*scale);t.height=Math.round(h*scale)}
  n.setTransform(scale,0,0,scale,0,0);n.clearRect(0,0,w,h);n.save();n.translate(w/2+panX,h/2+panY);n.scale(zoom,zoom);
  const style=getComputedStyle(t),accent=style.getPropertyValue("--acc").trim()||"#4c6fd0",selected=drag||hover,th=P.linkThickness||1;
  for(const [A,B] of vlinks){const ecol=labEdgeColor(A.path,B.path),hi=A===selected||B===selected,col=hi?(ecol||accent):(ecol||"#8885");n.strokeStyle=col;n.lineWidth=(ecol?2:1)*th/zoom;n.beginPath();n.moveTo(A.x,A.y);n.lineTo(B.x,B.y);n.stroke();
   if(P.arrows){const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,rb=radius(B)+1/zoom,s=(7+2*th)/zoom,tx=B.x-ux*rb,ty=B.y-uy*rb;n.fillStyle=hi?(ecol||accent):(ecol||"#888");n.beginPath();n.moveTo(tx,ty);n.lineTo(tx-ux*s-uy*s*.45,ty-uy*s+ux*s*.45);n.lineTo(tx-ux*s+uy*s*.45,ty-uy*s-ux*s*.45);n.closePath();n.fill()}}
  const op=Math.max(0,Math.min(1,(zoom-(P.textFade||0)*2.5)/.5+1));n.font="11px system-ui";n.textAlign="center";
  for(const nd of vis){const rr=radius(nd);n.fillStyle=nd._c||(nd.pdf?"#999":accent);n.beginPath();n.arc(nd.x,nd.y,rr,0,Math.PI*2);n.fill();if(nd===selected){n.strokeStyle=accent;n.lineWidth=2/zoom;n.stroke()}
   const a=nd===selected?1:op;if(a>0){n.globalAlpha=a;n.fillStyle=style.color;n.fillText(nd.label,nd.x,nd.y+rr+13);n.globalAlpha=1}}
  n.restore()}
 function frame(){const target=drag?.14:0;
  if(drag&&drag.tx!=null){drag.x+=(drag.tx-drag.x)*.45;drag.y+=(drag.ty-drag.y)*.45;if(Math.abs(drag.tx-drag.x)<.05&&Math.abs(drag.ty-drag.y)<.05){drag.x=drag.tx;drag.y=drag.ty}dirty=true}
  if(alpha>0||target>0){const R=(P.repelForce??10)*78,K=.035*(P.linkForce??1),L=P.linkDistance||100,C=.006*(P.centerForce??.5);
   for(let a=0;a<vis.length;a++)for(let b=a+1;b<vis.length;b++){const A=vis[a],B=vis[b],dx=B.x-A.x,dy=B.y-A.y,d2=Math.max(dx*dx+dy*dy,900);if(d2>250000)continue;const f=R*alpha/d2;A.vx-=dx*f;A.vy-=dy*f;B.vx+=dx*f;B.vy+=dy*f}
   for(const [A,B] of vlinks){const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||1,f=(d-L)/d*K*alpha;A.vx+=dx*f;A.vy+=dy*f;B.vx-=dx*f;B.vy-=dy*f}
   for(const nd of vis){if(nd===drag){nd.vx=nd.vy=0;continue}nd.vx=(nd.vx-nd.x*C*alpha)*.82;nd.vy=(nd.vy-nd.y*C*alpha)*.82;const sp=Math.hypot(nd.vx,nd.vy);if(sp>10){nd.vx*=10/sp;nd.vy*=10/sp}nd.x+=nd.vx;nd.y+=nd.vy}
   alpha+=(target-alpha)*.04;if(!drag&&alpha<.006){alpha=0;for(const nd of vis)nd.vx=nd.vy=0}dirty=true}
  if(dirty){draw();dirty=false}if(alpha>0||dirty||drag||pan)raf=requestAnimationFrame(frame);else raf=0}
 const point=ev=>{const rect=t.getBoundingClientRect();return[(ev.clientX-rect.left-t.clientWidth/2-panX)/zoom,(ev.clientY-rect.top-t.clientHeight/2-panY)/zoom]};
 const hit=ev=>{const [x,y]=point(ev);let best=null,dist=16/zoom;for(const nd of vis){const d=Math.hypot(nd.x-x,nd.y-y);if(d<Math.max(dist,radius(nd)+5/zoom)){best=nd;dist=d}}return best};
 const go=()=>{if(!raf)raf=requestAnimationFrame(frame)};
 const wake=()=>{alpha=Math.max(alpha,drag?.12:.24);go()};
 t._labApply=kind=>{if(kind=="count")count();if(kind=="filter")compute();else if(kind=="color")colors();if(kind=="filter"||kind=="force")wake();dirty=true;go()};
 t.onpointerdown=ev=>{t.setPointerCapture(ev.pointerId);pointer=[ev.clientX,ev.clientY,false];drag=hit(ev);if(drag){const [x,y]=point(ev);offset=[drag.x-x,drag.y-y];drag.tx=drag.x;drag.ty=drag.y}else pan=[ev.clientX-panX,ev.clientY-panY];t.style.cursor="grabbing";dirty=true;wake()};
 t.onpointermove=ev=>{if(pointer&&Math.hypot(ev.clientX-pointer[0],ev.clientY-pointer[1])>4)pointer[2]=true;if(drag){const [x,y]=point(ev);drag.tx=x+offset[0];drag.ty=y+offset[1];dirty=true;go()}else if(pan){panX=ev.clientX-pan[0];panY=ev.clientY-pan[1];dirty=true;go()}else{const next=hit(ev);if(next!==hover){hover=next;t.style.cursor=hover?"pointer":"grab";dirty=true;go()}}};
 const finish=ev=>{if(drag&&drag.tx!=null){drag.x=drag.tx;drag.y=drag.ty}if(drag&&!pointer?.[2]&&ev.type==="pointerup"){const path=drag.path;drag=null;pointer=null;open(path);return}drag=pan=pointer=null;t.style.cursor="grab";dirty=true;go()};
 t.onpointerup=t.onpointercancel=finish;t.onwheel=ev=>{ev.preventDefault();zoom=Math.min(4,Math.max(.2,zoom*(ev.deltaY<0?1.1:.9)));dirty=true;go()};
 compute();draw();wake();return()=>{cancelAnimationFrame(raf);t.onpointerdown=t.onpointermove=t.onpointerup=t.onpointercancel=t.onwheel=null;t._labApply=null}}
// ---------- the graph options panel ----------
function labGraphPanelInit(){const box=at("#graph-controls");if(box.dataset.lab)return;box.dataset.lab="1";box.replaceChildren();
 const P=labGraphPrefs,apply=k=>{labSaveGraphPrefs();at("#graph")._labApply?.(k)};
 const top=lr("div","lab-gtop"),btn=lr("button","lab-gopt");btn.type="button";btn.innerHTML=labIcon("sliders")+"<span>Graph options</span>";btn.setAttribute("aria-expanded","false");
 const cnt=lr("span",null,"");cnt.id="lab-gcount";const panel=lr("div","lab-gpanel");panel.id="lab-gpanel";panel.hidden=true;
 top.append(btn,cnt);box.append(top,panel);setTimeout(()=>at("#graph")._labApply?.("count"));
 btn.onclick=()=>{panel.hidden=!panel.hidden;btn.setAttribute("aria-expanded",String(!panel.hidden))};
 const sec=(title,open)=>{const d=lr("details","lab-gsec");d.open=open;d.append(lr("summary",null,title));panel.append(d);return d};
 const toggle=(parent,label,key,kind)=>{const l=lr("label","lab-grow"),i=document.createElement("input");i.type="checkbox";i.checked=P[key]!==false&&!!P[key];i.onchange=()=>{P[key]=i.checked;apply(kind)};l.append(lr("span",null,label),i);parent.append(l);return i};
 const slider=(parent,label,key,min,max,step,kind)=>{const l=lr("label","lab-grow"),i=document.createElement("input");i.type="range";i.min=min;i.max=max;i.step=step;i.value=P[key];i.oninput=()=>{P[key]=+i.value;apply(kind)};l.append(lr("span",null,label),i);parent.append(l);return i};
 // filters
 const f=sec("Filters",true),s=document.createElement("input");s.type="text";s.className="lab-gsearch";s.placeholder="Search, or path: tag: line: section:";s.value=P.search||"";s.setAttribute("aria-label","Filter nodes");s.spellcheck=false;
 let tm=0;s.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{P.search=s.value;apply("filter")},150)};f.append(s);
 toggle(f,"Orphans (no links)","showOrphans","filter");toggle(f,"PDF files","showFiles","filter");toggle(f,"End notes (no outgoing link)","showEnds","filter");
 // groups
 const g=sec("Groups",true),list=lr("div","lab-glist"),palette=["#d0574c","#c28a28","#4f9d69","#398da8","#9b70c9","#d05a86","#71834b"];
 const drawGroups=()=>{list.replaceChildren();P.groups.forEach((gr,ix)=>{const row=lr("div","lab-ggroup"),q=document.createElement("input"),c=document.createElement("input"),x=lr("button","lab-gdel","\u2715");q.type="text";q.value=gr.q;q.placeholder="path: tag: line: section:";q.spellcheck=false;q.setAttribute("aria-label","Group query");c.type="color";c.value=gr.color;c.title="Group colour";x.type="button";x.title="Remove this group";
  q.oninput=()=>{gr.q=q.value;apply("color")};c.oninput=()=>{gr.color=c.value;apply("color")};x.onclick=()=>{P.groups.splice(ix,1);drawGroups();apply("color")};row.append(q,c,x);list.append(row)});
  if(!P.groups.length)list.append(lr("p","lab-ghint","No group yet. The first matching group sets a node's colour."))};
 const add=lr("button","lab-gadd","New group");add.type="button";add.onclick=()=>{P.groups.push({q:"",color:palette[P.groups.length%palette.length]});drawGroups();apply("color");list.querySelector(".lab-ggroup:last-child input")?.focus()};
 g.append(list,add);drawGroups();
 // display
 const d=sec("Display",false);toggle(d,"Size nodes by connections","sizeByDegree","draw");slider(d,"Node size","nodeSize",.4,3,.05,"draw");slider(d,"Link thickness","linkThickness",.3,4,.1,"draw");slider(d,"Text fade threshold","textFade",0,1,.01,"draw");toggle(d,"Arrows","arrows","draw");
 // forces
 const fo=sec("Forces",false);slider(fo,"Center force","centerForce",0,1,.01,"force");slider(fo,"Repel force","repelForce",0,20,.5,"force");slider(fo,"Link force","linkForce",0,1,.01,"force");slider(fo,"Link distance","linkDistance",30,300,5,"force");
 const rs=lr("button","lab-gadd","Reset display and forces");rs.type="button";rs.onclick=()=>{for(const k of["sizeByDegree","nodeSize","linkThickness","textFade","arrows","centerForce","repelForce","linkForce","linkDistance"])P[k]=k=="sizeByDegree"?true:LAB_GRAPH_DEFAULTS[k];labSaveGraphPrefs();box.dataset.lab="";const open=!panel.hidden;labGraphPanelInit();if(open){at("#lab-gpanel").hidden=false;at(".lab-gopt").setAttribute("aria-expanded","true")}at("#graph")._labApply?.("force")};panel.append(rs)}

// ---------- 0.13.0: Tasks ----------
// Tasks live in plain Markdown files: Tasks/Inbox.md, Tasks/Tasks.md, Tasks/Projects/<name>.md, Tasks/Archive/<yyyy-mm>.md.
// A task is a line "- [ ] title due:2026-12-27 plan:2026-12-26 snooze:2026-12-30 priority:high status:someday added:.. touched:.. done:..".
const TK_INBOX="Tasks/Inbox.md",TK_MAIN="Tasks/Tasks.md",TK_PROJ="Tasks/Projects",TK_ARCH="Tasks/Archive";
const TK_CAP=5,TK_URGENT=2,TK_STALE=14,TK_INBOX_FLAG=2,TK_ARCHIVE_AFTER=7;
const tkPad=n=>String(n).padStart(2,"0"),tkIso=d=>d.getFullYear()+"-"+tkPad(d.getMonth()+1)+"-"+tkPad(d.getDate());
const tkToday=()=>tkIso(new Date()),tkDate=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||"");return m?new Date(+m[1],+m[2]-1,+m[3]):null};
const tkAdd=(iso,n)=>{const d=tkDate(iso)||new Date();d.setDate(d.getDate()+n);return tkIso(d)},tkDiff=(a,b)=>Math.round((tkDate(a)-tkDate(b))/864e5);
const TK_LINE=/^(\s*)- \[( |x|X)\] ?(.*?)(\r?)$/;
function tkParseLine(line){const m=TK_LINE.exec(line);if(!m)return null;let rest=m[3];const t={indent:m[1],x:m[2]!=" ",eol:m[4],imp:false,someday:false};
 rest=rest.replace(/(^|\s)(due|plan|snooze|added|touched|done|dropped):(\d{4}-\d{2}-\d{2})(?=\s|$)/g,(a,sp,k,v)=>{t[k+"On"]=v;return " "});
 rest=rest.replace(/(^|\s)priority:(high|urgent)(?=\s|$)/gi,()=>{t.imp=true;return " "}).replace(/(^|\s)status:someday(?=\s|$)/gi,()=>{t.someday=true;return " "});
 t.title=rest.replace(/\s+/g," ").trim();return t}
function tkBuild(t){const p=[t.title];if(t.dueOn)p.push("due:"+t.dueOn);if(t.planOn)p.push("plan:"+t.planOn);if(t.snoozeOn)p.push("snooze:"+t.snoozeOn);if(t.imp)p.push("priority:high");if(t.someday)p.push("status:someday");
 if(t.addedOn)p.push("added:"+t.addedOn);if(t.touchedOn)p.push("touched:"+t.touchedOn);if(t.doneOn)p.push("done:"+t.doneOn);if(t.droppedOn)p.push("dropped:"+t.droppedOn);
 return (t.indent||"")+"- ["+(t.x?"x":" ")+"] "+p.join(" ")+(t.eol||"")}
function tkIndex(){const tasks=[],projects=[];
 for(const [p,e] of Ot){if(e.kind!="md"||!p.startsWith("Tasks/")||p.startsWith(TK_ARCH+"/"))continue;
  const kind=p==TK_INBOX?"inbox":p.startsWith(TK_PROJ+"/")?"project":p==TK_MAIN?"main":null;if(!kind)continue;
  const proj=kind=="project"?{path:p,name:ts(p),tasks:[],context:[]}:null;
  (e.text||"").split("\n").forEach((ln,i)=>{const t=tkParseLine(ln);if(t){Object.assign(t,{path:p,line:i,raw:ln,kind,project:proj?proj.name:""});tasks.push(t);proj?.tasks.push(t)}
   else if(proj&&!(i==0&&/^#\s/.test(ln))&&!/^##\s+Tasks\s*$/i.test(ln))proj.context.push(ln.replace(/\r$/,""))});
  if(proj)projects.push(proj)}
 return{tasks,projects}}
const tkHidden=(t,today)=>t.someday||(t.snoozeOn&&t.snoozeOn>today);
const tkEff=t=>[t.dueOn,t.planOn].filter(Boolean).sort()[0]||null;
const tkUrgent=(t,today)=>!!t.dueOn&&tkDiff(t.dueOn,today)<=TK_URGENT;
const tkAge=(t,today)=>{const d=t.touchedOn||t.addedOn;if(d)return tkDiff(today,d);const e=Ot.get(t.path);return e?.mtime?Math.max(0,Math.round((Date.now()-e.mtime)/864e5)):0};
// ----- writing (serialised, always re-checks the line before changing it) -----
let tkChain=Promise.resolve();
const tkFail=err=>{alert("Could not update the tasks: "+err.message);return false};
async function tkWrite(p,text){const h=await Kh(p,text);const e=Ot.get(p)||{kind:"md"};e.handle=h;e.text=text;e.kind="md";e.mtime=(await h.getFile()).lastModified;Ot.set(p,e);
 p.split("/").slice(0,-1).reduce((s,a)=>{const o=s?s+"/"+a:a;GI.add(o);return o},"")}
async function tkRead(p){const e=Ot.get(p);if(!e)return null;try{return await(await e.handle.getFile()).text()}catch{return null}}
function tkEdit(task,fn){return tkChain=tkChain.then(async()=>{const text=await tkRead(task.path);if(text==null)return false;const lines=text.split("\n");
  if(lines[task.line]!==task.raw){ec("The task file changed. Refreshed.");await Xs();return false}
  const t={...task};fn(t);lines[task.line]=tkBuild(t);await tkWrite(task.path,lines.join("\n"));return true}).catch(tkFail)}
function tkRemove(path,tasks){return tkChain=tkChain.then(async()=>{const text=await tkRead(path);if(text==null)return false;const lines=text.split("\n");let ok=true;
  for(const t of [...tasks].sort((a,b)=>b.line-a.line)){if(lines[t.line]===t.raw)lines.splice(t.line,1);else ok=false}
  await tkWrite(path,lines.join("\n"));if(!ok)ec("Some tasks had changed and were left alone.");return ok}).catch(tkFail)}
function tkAppend(path,line,head){return tkChain=tkChain.then(async()=>{let text=await tkRead(path);if(text==null||!text.trim())text=head+"\n\n";
  const lines=text.replace(/\n+$/,"").split("\n");let last=-1;lines.forEach((l,i)=>{if(TK_LINE.test(l))last=i});
  if(last>=0)lines.splice(last+1,0,line);else{const h=lines.findIndex(l=>/^##\s+Tasks\s*$/i.test(l));if(h>=0)lines.splice(h+1,0,"",line);else lines.splice(Math.min(lines.length,1),0,"",line)}
  await tkWrite(path,lines.join("\n")+"\n");return true}).catch(tkFail)}
const tkArchPath=iso=>TK_ARCH+"/"+iso.slice(0,7)+".md";
async function tkMoveTo(task,dest,fn){const t={...task};fn?.(t);t.indent="";const head=dest==TK_MAIN?"# Tasks":dest==TK_INBOX?"# Inbox":"# "+ts(dest);
 if(await tkAppend(dest,tkBuild(t),head))await tkRemove(task.path,[task])}
async function tkDrop(task){const today=tkToday(),t={...task,indent:"",droppedOn:today};await tkAppend(tkArchPath(today),tkBuild(t),"# Archive "+today.slice(0,7));await tkRemove(task.path,[task]);ec("Dropped. Kept in "+tkArchPath(today))}
// ----- quick-add text: "call Jean fri !" -----
function tkParseText(raw){const DAYS={mon:1,monday:1,lun:1,lundi:1,tue:2,tuesday:2,mar:2,mardi:2,wed:3,wednesday:3,mer:3,mercredi:3,thu:4,thursday:4,jeu:4,jeudi:4,fri:5,friday:5,ven:5,vendredi:5,sat:6,saturday:6,sam:6,samedi:6,sun:0,sunday:0,dim:0,dimanche:0};
 const words=raw.trim().split(/\s+/).filter(Boolean),keep=[],today=tkToday();let due=null,imp=false;
 for(const w of words){const lw=w.toLowerCase().replace(/[.,;]+$/,"");let m;
  if(w=="!"){imp=true;continue}
  if(/^(today|aujourd'hui|auj)$/.test(lw)){due=today;continue}
  if(/^(tomorrow|tmrw|demain)$/.test(lw)){due=tkAdd(today,1);continue}
  if(Object.hasOwn(DAYS,lw)){let d=(DAYS[lw]-new Date().getDay()+7)%7;if(d==0)d=7;due=tkAdd(today,d);continue}
  if((m=/^\+?(\d{1,3})(d|j|w|sem)$/.exec(lw))){due=tkAdd(today,m[1]*(m[2]=="d"||m[2]=="j"?1:7));if(keep.length&&keep[keep.length-1].toLowerCase()=="in")keep.pop();continue}
  if((m=/^(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?$/.exec(lw))){const dd=+m[1],mm=+m[2];if(dd>=1&&dd<=31&&mm>=1&&mm<=12){let y=m[3]?(m[3].length==2?2000+ +m[3]:+m[3]):new Date().getFullYear();let c=y+"-"+tkPad(mm)+"-"+tkPad(dd);if(!m[3]&&c<today)c=(y+1)+"-"+tkPad(mm)+"-"+tkPad(dd);if(tkDate(c)&&tkDate(c).getDate()==dd){due=c;continue}}}
  if(/^\d{4}-\d{2}-\d{2}$/.test(lw)&&tkDate(lw)){due=lw;continue}
  keep.push(w)}
 const title=keep.join(" ").trim();return title?{title,due,imp}:{title:raw.trim(),due:null,imp:false}}
async function tkCapture(raw,projectPath){const p=tkParseText(raw);if(!p.title)return null;const today=tkToday(),t={indent:"",x:false,title:p.title,dueOn:p.due,imp:p.imp,addedOn:today,eol:""};
 const dest=projectPath||((p.due||p.imp)?TK_MAIN:TK_INBOX);await tkAppend(dest,tkBuild(t),dest==TK_INBOX?"# Inbox":dest==TK_MAIN?"# Tasks":"# "+ts(dest));return dest}
// ----- archive: finished tasks leave the lists after 7 days -----
async function tkArchive(){const today=tkToday(),{tasks,projects}=tkIndex();let n=0;const byFile=new Map;
 for(const t of tasks)if(t.kind!="project"&&t.x&&t.doneOn&&tkDiff(today,t.doneOn)>=TK_ARCHIVE_AFTER){(byFile.get(t.path)||byFile.set(t.path,[]).get(t.path)).push(t)}
 for(const [p,ts_] of byFile){for(const t of ts_)await tkAppend(tkArchPath(t.doneOn),tkBuild({...t,indent:""}),"# Archive "+t.doneOn.slice(0,7));await tkRemove(p,ts_);n+=ts_.length}
 let moved=0;for(const pr of projects){if(pr.tasks.length&&pr.tasks.every(t=>t.x&&t.doneOn&&tkDiff(today,t.doneOn)>=TK_ARCHIVE_AFTER)){try{await TR(pr.path,TK_ARCH+"/Projects/"+Ni(pr.path));Ot.delete(pr.path);moved++}catch(e){console.error(e)}}}
 if(moved)await Xs();return n+moved}
// ----- the page -----
const tkPage=lr("div");tkPage.id="lab-tasks";tkPage.hidden=true;labMain.append(tkPage);
let tkView="inbox",tkProj=null,tkOpenKey=null;const tkVIEWS=[["inbox","Inbox"],["today","Today"],["matrix","Matrix"],["projects","Projects"],["review","Review"]];
tkPage.innerHTML='<div class="tk-top"><h2>Tasks</h2><div class="tk-add"><input id="tk-add" type="text" placeholder="Add a task: call Jean fri !   (! = important)" aria-label="Add a task" autocomplete="off" spellcheck="false"><span id="tk-hint"></span></div></div><div class="tk-tabs" id="tk-tabs" role="tablist"></div><div id="tk-body"></div>';
const tkBody=at("#tk-body");
function tkHide(){tkPage.hidden=true;document.body.classList.remove("lab-tasks-open")}
async function tkShow(view){if(!ro||is.busy)return;await vA();if(On)return;labExitSplit();wx?.();wx=null;aV();litHide();
 for(const n of ["welcome","editor","pdf","graph"])at("#"+n).hidden=true;at("#graph-controls").hidden=true;at("#note-heading").hidden=true;at("#annotbox").hidden=true;
 at("#title").textContent="Tasks";at("#status").textContent="";SA();Ox();labRenderTabs();tkView=view||"inbox";tkProj=null;tkOpenKey=null;
 tkPage.hidden=false;document.body.classList.add("lab-tasks-open");tkRender();
 tkArchive().then(n=>{if(n){ec(n+" finished task"+(n>1?"s":"")+" archived");SA();tkRender()}}).catch(e=>console.error(e))}
const tkBtn=(label,fn,cls)=>{const b=lr("button",cls||"tk-act",label);b.type="button";b.onclick=e=>{e.stopPropagation();fn(e)};return b};
function tkPill(text,cls){return lr("span","tk-pill"+(cls?" "+cls:""),text)}
function tkDueLabel(d,today){const n=tkDiff(d,today);if(n<0)return["Overdue "+(-n)+" d","o"];if(n==0)return["Today","td"];if(n==1)return["Tomorrow",""];
 return[tkDate(d).toLocaleDateString("en-GB",n<7?{weekday:"short"}:{day:"numeric",month:"short"}),""]}
function tkPickDate(label,cb){const i=document.createElement("input");i.type="date";i.className="tk-datepick";i.setAttribute("aria-label",label);i.min=tkToday();document.body.append(i);
 i.onchange=()=>{const v=i.value;i.remove();if(/^\d{4}-\d{2}-\d{2}$/.test(v))cb(v)};i.onblur=()=>setTimeout(()=>i.remove(),300);
 if(i.showPicker){try{i.showPicker()}catch{i.focus()}}else i.focus()}
const tkKey=t=>t.path+"#"+t.line;
async function tkAfter(p){await p;tkBadge();tkRender();SA()}
function tkActions(t,ctx){const today=tkToday(),d=lr("div","tk-det"),touch=x=>{x.touchedOn=today};
 const set=fn=>tkAfter(t.kind=="inbox"?tkMoveTo(t,TK_MAIN,x=>{touch(x);fn(x)}):tkEdit(t,x=>{touch(x);fn(x)}));
 if(!t.x){
  d.append(tkBtn("Do today",()=>set(x=>{x.planOn=today})),tkBtn("Do tomorrow",()=>set(x=>{x.planOn=tkAdd(today,1)})),tkBtn("Due on…",()=>tkPickDate("Due date",v=>set(x=>{x.dueOn=v}))));
  d.append(tkBtn(t.imp?"Not important":"Important",()=>tkAfter(t.kind=="inbox"?tkEdit(t,x=>{x.imp=!x.imp}):tkEdit(t,x=>{x.imp=!x.imp;touch(x)}))));
  if(t.kind=="inbox"){d.append(tkBtn("File without a date",()=>set(()=>{})));
   const projs=tkIndex().projects;if(projs.length)d.append(tkBtn("Move to project…",e=>_me(e.currentTarget,projs.map(p=>[p.name,()=>tkAfter(tkMoveTo(t,p.path,touch))]))))}
  d.append(tkBtn("Snooze…",()=>tkPickDate("Snooze until",v=>tkAfter(tkEdit(t,x=>{touch(x);x.snoozeOn=v})))));
  if(t.kind!="project")d.append(tkBtn("Someday",()=>tkAfter(t.kind=="inbox"?tkMoveTo(t,TK_MAIN,x=>{touch(x);x.someday=true;x.planOn=null}):tkEdit(t,x=>{touch(x);x.someday=true;x.planOn=null}))));
  d.append(tkBtn("Edit",()=>{const v=prompt("Edit the task:",t.title);if(v&&v.trim())tkAfter(tkEdit(t,x=>{x.title=v.trim().replace(/\s+/g," ")}))}))}
 d.append(tkBtn("Open file",()=>{tkHide();vr(t.path)}),tkBtn(t.kind=="project"?"Remove":"Drop",()=>tkAfter(tkDrop(t))));return d}
function tkRow(t,o){o=o||{};const today=tkToday(),r=lr("div","tk-row"+(t.imp?" imp":"")+(t.x?" done":""));r.tabIndex=0;r.dataset.key=tkKey(t);
 const cb=lr("button","tk-cb"+(t.x?" on":""));cb.type="button";cb.setAttribute("role","checkbox");cb.setAttribute("aria-checked",String(t.x));cb.setAttribute("aria-label",(t.x?"Mark as not done: ":"Mark as done: ")+t.title);
 cb.onclick=e=>{e.stopPropagation();tkAfter(tkEdit(t,x=>{x.x=!x.x;x.doneOn=x.x?today:null}))};
 const mid=lr("div","tk-t"),title=lr("span","tk-title",t.title);mid.append(title);
 const sub=[];if(t.project&&!o.noProject)sub.push(t.project);if(sub.length)mid.append(lr("small",null,sub.join(" · ")));
 r.append(cb,mid);
 if(t.project&&!o.noProject)r.append(tkPill(t.project,"p"));
 if(!t.x){if(t.kind=="inbox"){const a=tkAge(t,today);r.append(tkPill(a==0?"Today":a==1?"1 day":a+" days",a>=TK_INBOX_FLAG?"td":""))}
  else{const e=tkEff(t);if(e){const [l,c]=tkDueLabel(e,today);r.append(tkPill((t.dueOn?"":"Plan ")+l,c))}}
  if(t.snoozeOn&&t.snoozeOn>today)r.append(tkPill("Until "+tkDate(t.snoozeOn).toLocaleDateString("en-GB",{day:"numeric",month:"short"})));}
 else r.append(tkPill("Done"));
 const open=()=>{tkOpenKey=tkOpenKey==tkKey(t)?null:tkKey(t);tkRender()};
 r.onclick=e=>{if(!e.target.closest("button,input"))open()};r.onkeydown=e=>{if(e.target===r&&(e.key=="Enter"||e.key==" ")){e.preventDefault();open()}};
 const wrap=lr("div","tk-item");wrap.append(r);if(tkOpenKey==tkKey(t)){r.classList.add("open");wrap.append(tkActions(t,o))}return wrap}
function tkSection(title,sub){const s=lr("div","tk-sec");s.append(lr("h3",null,title));if(sub)s.append(lr("span","tk-subtle",sub));return s}
function tkEmpty(text){return lr("p","tk-empty",text)}
function tkCounts(){const today=tkToday(),{tasks}=tkIndex(),open=tasks.filter(t=>!t.x);
 const live=open.filter(t=>t.kind!="inbox"&&!tkHidden(t,today)),od=live.filter(t=>t.dueOn&&t.dueOn<today||(!t.dueOn&&t.planOn&&t.planOn<today)),td=live.filter(t=>tkEff(t)&&tkEff(t)<=today);
 const inbox=open.filter(t=>t.kind=="inbox"),aged=inbox.filter(t=>tkAge(t,today)>=TK_INBOX_FLAG);
 const stale=open.filter(t=>t.kind=="main"&&!t.someday&&!t.dueOn&&!t.planOn&&!(t.snoozeOn&&t.snoozeOn>today)&&tkAge(t,today)>=TK_STALE);
 return{overdue:od.length,today:td.length,inbox:inbox.length,aged:aged.length,stale:stale.length,tasks,live,open,staleList:stale}}
function tkBadge(){const b=at("#tasksbtn")?.querySelector(".rail-badge");if(!b)return;let n=0;try{const c=tkCounts();n=c.today}catch{}b.textContent=n>99?"99+":String(n);b.hidden=!n}
function tkRender(){if(tkPage.hidden)return;const today=tkToday(),c=tkCounts();
 const tabs=at("#tk-tabs");tabs.replaceChildren();
 for(const [k,l] of tkVIEWS){const b=lr("button","tk-tab",l);b.type="button";b.setAttribute("role","tab");b.setAttribute("aria-selected",String(k==tkView));b.dataset.view=k;
  const n=k=="inbox"?c.inbox:k=="today"?c.today:k=="review"?c.stale:k=="projects"?tkIndex().projects.length:0;
  if(n){b.append(lr("span","tk-b"+((k=="inbox"&&c.aged)||(k=="review")?" w":""),String(n)))}
  b.onclick=()=>{tkView=k;tkProj=null;tkOpenKey=null;tkRender()};tabs.append(b)}
 const keepScroll=tkBody.scrollTop;tkBody.replaceChildren();
 ({inbox:tkVInbox,today:tkVToday,matrix:tkVMatrix,projects:tkVProjects,review:tkVReview})[tkView](c,today);
 tkBody.scrollTop=keepScroll}
const tkSortEff=(a,b)=>(tkEff(a)||"9").localeCompare(tkEff(b)||"9")||(b.imp-a.imp);
function tkDoneToday(c,today,except){const l=c.tasks.filter(t=>t.x&&t.doneOn==today);if(!l.length)return;const s=tkSection("Done today","kept until tomorrow");tkBody.append(s);for(const t of l)tkBody.append(tkRow(t))}
function tkVInbox(c,today){const items=c.tasks.filter(t=>t.kind=="inbox"&&!t.x).sort((a,b)=>tkAge(b,today)-tkAge(a,today));
 const s=tkSection("Inbox",items.length?items.length+" to sort"+(c.aged?", "+c.aged+" waiting more than "+TK_INBOX_FLAG+" days":""):null);tkBody.append(s);
 if(!items.length)tkBody.append(tkEmpty("Nothing to sort. Type a task above to capture it."));for(const t of items)tkBody.append(tkRow(t));
 const d=c.tasks.filter(t=>t.kind=="inbox"&&t.x&&t.doneOn==today);if(d.length){tkBody.append(tkSection("Done today"));for(const t of d)tkBody.append(tkRow(t))}}
function tkVToday(c,today){const live=c.live,eff=t=>tkEff(t);
 const bar=lr("div","tk-cap");const f=lr("i");f.style.width=Math.min(100,c.today/TK_CAP*100)+"%";if(c.today>TK_CAP)f.classList.add("over");bar.append(f);
 const chips=lr("div","tk-chips");if(c.overdue)chips.append(lr("span","tk-chip d",c.overdue+" overdue"));chips.append(lr("span","tk-chip"+(c.today>TK_CAP?" w":""),"Today "+c.today+" of "+TK_CAP));
 if(c.today>TK_CAP)chips.append(lr("span","tk-chip w","Too many for one day: move some to tomorrow"));if(c.aged)chips.append(lr("span","tk-chip w",c.aged+" in the inbox to sort"));if(c.stale)chips.append(lr("span","tk-chip w",c.stale+" stale"));
 tkBody.append(chips,bar);
 const od=live.filter(t=>(t.dueOn&&t.dueOn<today)||(!t.dueOn&&t.planOn&&t.planOn<today)).sort(tkSortEff),tdl=live.filter(t=>eff(t)&&eff(t)<=today&&!od.includes(t)).sort(tkSortEff);
 if(od.length){tkBody.append(tkSection("Overdue"));for(const t of od)tkBody.append(tkRow(t))}
 tkBody.append(tkSection("Today"));if(!tdl.length)tkBody.append(tkEmpty(od.length?"Nothing else due today.":"Nothing planned for today. Plan tasks from the Inbox or Matrix."));for(const t of tdl)tkBody.append(tkRow(t));
 const up=live.filter(t=>eff(t)&&eff(t)>today&&tkDiff(eff(t),today)<=7).sort(tkSortEff);if(up.length){tkBody.append(tkSection("Coming up","next 7 days"));for(const t of up)tkBody.append(tkRow(t))}
 tkDoneToday(c,today)}
function tkVMatrix(c,today){const items=c.live.filter(t=>t.kind=="main"||t.dueOn||t.imp);const Q={do:[],plan:[],quick:[],later:[]};
 for(const t of items){const u=tkUrgent(t,today);(t.imp?(u?Q.do:Q.plan):(u?Q.quick:Q.later)).push(t)}
 const g=lr("div","tk-mx");g.id="tk-matrix";
 for(const [k,title,sub] of [["do","Do now","Important and urgent"],["plan","Plan","Important, not urgent"],["quick","Quick or delegate","Urgent, not important"],["later","Later","Neither"]]){
  const q=lr("div","tk-q");q.dataset.q=k;q.append(lr("h4",null,title),lr("p",null,sub));const l=Q[k].sort(tkSortEff);if(!l.length)q.append(lr("p","tk-empty","Empty"));
  l.slice(0,8).forEach(t=>q.append(tkRow(t,{})));if(l.length>8)q.append(lr("p","tk-subtle","+ "+(l.length-8)+" more"));g.append(q)}
 tkBody.append(g,lr("p","tk-subtle","Urgent means due within "+TK_URGENT+" days or overdue. Importance is the mark you set. Sub-tasks in a project appear here only if they have a date or are marked important."))}
function tkVProjects(c,today){const {projects}=tkIndex();
 if(tkProj&&projects.find(p=>p.path==tkProj))return tkVProject(projects.find(p=>p.path==tkProj),today);
 const top=lr("div","tk-sec");top.append(lr("h3",null,"Projects"));const nb=tkBtn("New project",tkNewProject,"tk-primary");top.append(nb);tkBody.append(top);
 if(!projects.length)tkBody.append(tkEmpty("No project yet. A project is a task with sub-tasks and a context note."));
 for(const p of projects){const done=p.tasks.filter(t=>t.x).length,next=p.tasks.find(t=>!t.x),card=lr("button","tk-proj");card.type="button";card.dataset.path=p.path;
  card.append(lr("b",null,p.name),lr("span","tk-pill",done+" of "+p.tasks.length));const bar=lr("div","tk-cap");const f=lr("i");f.style.width=(p.tasks.length?done/p.tasks.length*100:0)+"%";bar.append(f);
  card.append(bar,lr("small",null,next?"Next: "+next.title:p.tasks.length?"All done":"No sub-task yet"));card.onclick=()=>{tkProj=p.path;tkOpenKey=null;tkRender()};tkBody.append(card)}}
async function tkNewProject(){const n=prompt("Name of the new project:")?.trim();if(!n)return;if(LR(n)){alert("That name contains characters that are not allowed.");return}
 const p=TK_PROJ+"/"+n+".md";if(!Ot.has(p))await tkWrite(p,"# "+n+"\n\n## Tasks\n\n## Context\n\n");tkProj=p;SA();tkBadge();tkRender()}
function tkVProject(p,today){const back=tkBtn("All projects",()=>{tkProj=null;tkRender()},"tk-act");back.classList.add("tk-back");tkBody.append(back);
 const g=lr("div","tk-split"),L=lr("div","tk-left"),R=lr("div","tk-right");g.append(L,R);tkBody.append(g);
 const done=p.tasks.filter(t=>t.x).length,next=p.tasks.find(t=>!t.x);
 const hd=lr("div","tk-phead");hd.append(lr("h3",null,p.name),tkPill(done+" of "+p.tasks.length+" done"));L.append(hd);
 const bar=lr("div","tk-cap");const f=lr("i");f.style.width=(p.tasks.length?done/p.tasks.length*100:0)+"%";bar.append(f);L.append(bar);
 if(next){L.append(lr("div","tk-subtle","Next action"));const w=lr("div","tk-next");w.append(lr("b",null,next.title));L.append(w)}
 const add=document.createElement("input");add.type="text";add.className="tk-padd";add.placeholder="Add a sub-task (dates like fri or 3d work here too)";add.setAttribute("aria-label","Add a sub-task");add.autocomplete="off";
 add.onkeydown=async e=>{if(e.key=="Enter"&&add.value.trim()){e.preventDefault();const v=add.value;add.value="";await tkCapture(v,p.path);tkBadge();tkRender()}};L.append(add);
 for(const t of p.tasks){const w=tkRow(t,{noProject:true});const r=w.firstChild;r.style.paddingLeft=(12+Math.min(4,Math.floor((t.indent||"").replace(/\t/g,"  ").length/2))*18)+"px";L.append(w)}
 R.append(lr("h3",null,"Context"));const box=lr("div","tk-ctx");const text=p.context.join("\n").replace(/^\s*## Context\s*$/im,"").trim();
 if(text){if(!Ww)Ww={resolve:El};box.innerHTML=Xo.render(text);box.querySelectorAll("img.embed").forEach(im=>zme(im.dataset.src).then(u=>{if(u)im.src=u}).catch(()=>{}))}else box.append(lr("p","tk-empty","No context yet. Open the project file to write notes, links and [[wikilinks]]."));
 box.onclick=e=>{const w=e.target.closest(".wikilink");if(w&&w.dataset.link){tkHide();zZ(w.dataset.link)}};
 R.append(box,tkBtn("Edit the project file",()=>{tkHide();vr(p.path)},"tk-primary"))}
function tkVReview(c,today){const stale=c.staleList.sort((a,b)=>tkAge(b,today)-tkAge(a,today));
 tkBody.append(tkSection("Stale","untouched for "+TK_STALE+" days or more, no date"));
 if(!stale.length)tkBody.append(tkEmpty("Nothing stale. Good."));
 for(const t of stale){const card=lr("div","tk-rv");card.dataset.key=tkKey(t);card.append(lr("b",null,t.title),lr("span","tk-subtle","Untouched for "+tkAge(t,today)+" days"));
  const a=lr("div","tk-det");a.append(tkBtn("Keep",()=>tkAfter(tkEdit(t,x=>{x.touchedOn=today}))),tkBtn("Snooze…",()=>tkPickDate("Snooze until",v=>tkAfter(tkEdit(t,x=>{x.touchedOn=today;x.snoozeOn=v})))),tkBtn("Someday",()=>tkAfter(tkEdit(t,x=>{x.touchedOn=today;x.someday=true}))),tkBtn("Drop",()=>tkAfter(tkDrop(t))));card.append(a);tkBody.append(card)}
 const sn=c.open.filter(t=>t.kind!="inbox"&&t.snoozeOn&&t.snoozeOn>today&&!t.someday),sd=c.open.filter(t=>t.kind!="inbox"&&t.someday);
 tkBody.append(tkSection("Snoozed",sn.length?sn.length+" hidden until their date":null));if(!sn.length)tkBody.append(tkEmpty("None."));
 for(const t of sn){const card=lr("div","tk-rv");card.append(lr("b",null,t.title),lr("span","tk-subtle","until "+t.snoozeOn));const a=lr("div","tk-det");a.append(tkBtn("Bring back",()=>tkAfter(tkEdit(t,x=>{x.snoozeOn=null;x.touchedOn=today}))));card.append(a);tkBody.append(card)}
 tkBody.append(tkSection("Someday",sd.length?sd.length+" ideas, hidden from daily views":null));if(!sd.length)tkBody.append(tkEmpty("None."));
 for(const t of sd){const card=lr("div","tk-rv");card.append(lr("b",null,t.title));const a=lr("div","tk-det");a.append(tkBtn("Activate",()=>tkAfter(tkEdit(t,x=>{x.someday=false;x.touchedOn=today}))),tkBtn("Drop",()=>tkAfter(tkDrop(t))));card.append(a);tkBody.append(card)}
 const foot=lr("div","tk-foot");foot.append(tkBtn("Archive finished tasks now",async()=>{const n=await tkArchive();ec(n?n+" archived":"Nothing to archive yet (finished tasks stay "+TK_ARCHIVE_AFTER+" days)");SA();tkRender()}),lr("span","tk-subtle","Finished tasks move to "+TK_ARCH+" after "+TK_ARCHIVE_AFTER+" days. Nothing is deleted."));tkBody.append(foot)}
// quick add box
{const inp=at("#tk-add"),hint=at("#tk-hint");
 const preview=()=>{const v=inp.value.trim();if(!v){hint.textContent="";return}const p=tkParseText(v),bits=[];if(p.due){bits.push("due "+tkDate(p.due).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"}))}if(p.imp)bits.push("important");bits.push(p.due||p.imp?"goes to Tasks":"goes to Inbox");hint.textContent=bits.join(", ")};
 inp.oninput=preview;
 inp.onkeydown=async e=>{if(e.key=="Enter"&&inp.value.trim()){e.preventDefault();const v=inp.value;inp.value="";hint.textContent="";const d=await tkCapture(v);if(d){ec("Added to "+(d==TK_INBOX?"Inbox":"Tasks"));SA();tkBadge();tkRender()}}else if(e.key=="Escape")inp.blur()}}
// rail button, shortcut, hide/show wiring
{const btn=lr("button","rail-btn");btn.id="tasksbtn";btn.type="button";btn.dataset.label="Tasks";btn.setAttribute("aria-label","Tasks");btn.innerHTML=labIcon("tasks");const bd=lr("span","rail-badge","");bd.hidden=true;btn.append(bd);at("#graphbtn").after(btn);btn.onclick=()=>tkShow()}
const tkLitClick=at("#litbtn").onclick;at("#litbtn").onclick=()=>{tkHide();return tkLitClick()};
const tkVr=vr;vr=async function(p,g){tkHide();await tkVr(p,g)};
const tkHI=HI;HI=async function(){tkHide();await tkHI()};at("#graphbtn").onclick=()=>{labForceGraph=true;HI()};
const tkXs=Xs;Xs=async function(...a){const r=await tkXs.apply(this,a);try{tkBadge();if(!tkPage.hidden)tkRender()}catch{}return r};
{const sync=()=>at("#tasksbtn").classList.toggle("active",document.body.classList.contains("lab-tasks-open"));new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class"]});sync()}
addEventListener("keydown",e=>{if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.code=="KeyA"&&ro&&!document.querySelector("dialog[open]")){e.preventDefault();e.stopPropagation();(async()=>{if(tkPage.hidden)await tkShow();at("#tk-add").focus()})()}},true);
})();
