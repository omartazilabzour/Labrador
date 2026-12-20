// Labrador v0.6.0 navigation, tabs, nested Markdown lists, shortcuts and session restore.
const LAB_VERSION="0.11.2", LAB_TABS_KEY="labrador-open-tabs", LAB_LAST_KEY="labrador-last-note";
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
 ["Open note switcher","Ctrl/⌘ + O"],["Create a new note","Alt + N"],["Save current note","Ctrl/⌘ + S"],
 ["Focus note search","Ctrl/⌘ + Shift + F"],["Insert a Markdown table","Alt + T"],
 ["Previous viewed note","Alt + ←"],["Next viewed note","Alt + →"],["Indent bullet / nested bullet","Tab"],["Outdent bullet","Shift + Tab"]
];
function labRenderShortcuts(){const body=at("#lab-shortcuts-body");body.replaceChildren();for(const [action,keys] of labShortcuts){const tr=document.createElement("tr"),a=document.createElement("td"),k=document.createElement("td"),kbd=document.createElement("kbd");a.textContent=action;kbd.textContent=keys;k.append(kbd);tr.append(a,k);body.append(tr)}}
at("#lab-shortcuts").onclick=()=>{labRenderShortcuts();at("#lab-shortcuts-dialog").showModal()};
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
at("#bottomnav").insertBefore(at("#lab-shortcuts"),at("#settingsbtn"));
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
 split:'<rect x="2.5" y="3.5" width="15" height="13" rx="2"/><path d="M10 3.5v13"/>'
};
function labIcon(k){return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+LAB_ICON[k]+'</svg>'}
at("#litbtn").innerHTML=labIcon("book");at("#graphbtn").innerHTML=labIcon("graph");at("#toolsbtn").innerHTML=labIcon("tools");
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
const labToolList=[["table","Insert table","Alt + T",()=>at("#tablebtn").click(),true],["palette","Insert palette","",()=>labInsertPalette(),true],["sigma","LaTeX macros","",()=>labOpenMacros(),false]];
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
})();
