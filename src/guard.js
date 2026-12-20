// Labrador 0.10.1 outside-contact guard. Runs before every other line of code.
// The Content-Security-Policy already stops background requests (fetch, images, forms, workers, frames).
// This closes what the policy cannot: page navigation, pop-ups, and WebRTC.
// Only the user can send the browser somewhere else: a real click on a web link opens it in a new tab
// (no referrer, no connection back to Labrador). Anything a script tries on its own is blocked.
(function(){"use strict";
 const here=()=>location.href.split("#")[0];
 const tell=(what,target)=>{try{dispatchEvent(new CustomEvent("labrador-blocked",{detail:{what,target:String(target).slice(0,200)}}))}catch{}};
 const lock=(name,value)=>{try{Object.defineProperty(window,name,{value,writable:false,configurable:false})}catch{}};
 // 1. WebRTC can open direct connections to other machines: remove it.
 for(const k of ["RTCPeerConnection","webkitRTCPeerConnection","RTCDataChannel","RTCSessionDescription","RTCIceCandidate","RTCRtpSender","RTCRtpReceiver","RTCRtpTransceiver","RTCDtlsTransport","RTCIceTransport","RTCSctpTransport"])lock(k,undefined);
 // 2. Pop-ups: the only window Labrador may open is this same file with #labrador-open=<note>.
 const rawOpen=window.open.bind(window);
 lock("open",function open(url){const u=String(url==null?"":url);
  if(u.startsWith(here()+"#labrador-open="))return rawOpen.apply(null,arguments);
  tell("pop-up",u);return null});
 // 3. Navigation: only reloads, #hash changes of this file, and downloads of blob: files are allowed.
 if(window.navigation&&navigation.addEventListener)navigation.addEventListener("navigate",e=>{
  const dest=e.destination&&e.destination.url||"";
  if(dest.split("#")[0]===here())return;
  if(e.downloadRequest!==null&&e.downloadRequest!==undefined&&dest.startsWith("blob:"))return;
  if(e.cancelable){e.preventDefault();tell("navigation",dest)}});
 // 4. Links. A real click by the user on a web link (http, https, mailto) opens it in a new tab, cut off from Labrador.
 //    A click made by a script (not trusted), or a link to anything else, is cancelled.
 const link=e=>{const a=e.target&&e.target.closest&&e.target.closest("a[href]");if(!a)return;const h=a.href;
  if(a.hasAttribute("download")&&h.startsWith("blob:"))return;
  if(h.split("#")[0]===here())return;
  if(e.type=="auxclick"&&e.button!==1)return;
  e.preventDefault();
  if(e.isTrusted&&/^(https?|mailto):/i.test(h))rawOpen(h,"_blank","noopener,noreferrer");
  else tell("link",h)};
 addEventListener("click",link,true);addEventListener("auxclick",link,true);
 // 5. Links that are not <a> elements (URLs inside the text editor): the app hands the URL and the user's real event here.
 //    Same rule as above: only a trusted (real user) event to an http/https/mailto address opens a new tab.
 lock("labOpenLink",function labOpenLink(url,ev){const h=String(url);
  if(ev&&ev.isTrusted===true&&/^(https?|mailto):/i.test(h)){rawOpen(h,"_blank","noopener,noreferrer");return true}
  tell("link",h);return false});
})();
