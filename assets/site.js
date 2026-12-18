(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const config=window.CHEFNEARME||{};
const dict={
en:{home:'Home',services:'Services',staff:'For Professionals',hire:'Hire Staff',blog:'Guides & Blog',customer:'Customer Area',book:'Book a Service',assistant:'ChefNearby Assistant',welcome:'Hi! I can help with bookings, staff registration, hiring and service questions. What do you need?',send:'Send',thinking:'Thinking…',fallback:'The live AI assistant is being configured. You can still reach our team on WhatsApp: +91 79871 42929.',help:'Ask about services, booking, jobs or payments…'},
hi:{home:'होम',services:'सर्विसेज़',staff:'प्रोफेशनल के लिए',hire:'स्टाफ हायर करें',blog:'गाइड और ब्लॉग',customer:'कस्टमर एरिया',book:'सर्विस बुक करें',assistant:'ChefNearby सहायक',welcome:'नमस्ते! मैं बुकिंग, स्टाफ रजिस्ट्रेशन, हायरिंग और सर्विस से जुड़े सवालों में मदद कर सकता हूँ। बताइए क्या चाहिए?',send:'भेजें',thinking:'जवाब तैयार हो रहा है…',fallback:'लाइव AI सहायक सेट किया जा रहा है। हमारी टीम से WhatsApp पर संपर्क करें: +91 79871 42929',help:'सर्विस, बुकिंग, काम या पेमेंट के बारे में पूछें…'},
kn:{home:'ಮುಖಪುಟ',services:'ಸೇವೆಗಳು',staff:'ವೃತ್ತಿಪರರಿಗಾಗಿ',hire:'ಸಿಬ್ಬಂದಿ ನೇಮಕ',blog:'ಮಾರ್ಗದರ್ಶಿಗಳು ಮತ್ತು ಬ್ಲಾಗ್',customer:'ಗ್ರಾಹಕ ವಿಭಾಗ',book:'ಸೇವೆ ಬುಕ್ ಮಾಡಿ',assistant:'ChefNearby ಸಹಾಯಕ',welcome:'ನಮಸ್ಕಾರ! ಬುಕ್ಕಿಂಗ್, ಸಿಬ್ಬಂದಿ ನೋಂದಣಿ, ನೇಮಕಾತಿ ಮತ್ತು ಸೇವೆಗಳ ಬಗ್ಗೆ ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ನಿಮಗೆ ಏನು ಬೇಕು?',send:'ಕಳುಹಿಸಿ',thinking:'ಯೋಚಿಸುತ್ತಿದೆ…',fallback:'ಲೈವ್ AI ಸಹಾಯಕವನ್ನು ಹೊಂದಿಸಲಾಗುತ್ತಿದೆ. WhatsApp ಮೂಲಕ ಸಂಪರ್ಕಿಸಿ: +91 79871 42929',help:'ಸೇವೆ, ಬುಕ್ಕಿಂಗ್, ಕೆಲಸ ಅಥವಾ ಪಾವತಿ ಬಗ್ಗೆ ಕೇಳಿ…'}
};
function lang(){return localStorage.getItem('chefnearby-lang')||'en'}
function applyLang(v){localStorage.setItem('chefnearby-lang',v);document.documentElement.lang=v;$$('[data-en]').forEach(el=>{const val=el.getAttribute('data-'+v);if(val)el.textContent=val});$('[data-placeholder-en]').forEach(el=>{const val=el.getAttribute('data-placeholder-'+v);if(val)el.placeholder=val});$('[data-lang-panel]').forEach(el=>el.classList.toggle('hide',el.getAttribute('data-lang-panel')!==v));const sel=$('#languageSelect');if(sel)sel.value=v;const b=$('#assistantSend');if(b)b.textContent=dict[v].send;const inp=$('#assistantText');if(inp)inp.placeholder=dict[v].help;const h=$('#assistantTitle');if(h)h.textContent=dict[v].assistant}
function nav(){const btn=$('#mobileMenu'),links=$('#navLinks');if(btn&&links)btn.addEventListener('click',()=>links.classList.toggle('open'));const sel=$('#languageSelect');if(sel){sel.value=lang();sel.addEventListener('change',()=>applyLang(sel.value))}applyLang(lang())}
function assistant(){
if(document.body.dataset.assistant==='off')return;
const audience=document.body.dataset.assistant||'general';
const history=[];
const launch=document.createElement('button');launch.className='assistant-launch';launch.type='button';launch.textContent='✦ Ask ChefNearby';
const panel=document.createElement('section');panel.className='assistant-panel';panel.innerHTML='<div class="assistant-head"><div><b id="assistantTitle">ChefNearby Assistant</b><small>Customer • Staff • Hiring help</small></div><button type="button" id="assistantClose" aria-label="Close" style="background:transparent;color:white;border:0;font-size:22px">×</button></div><div class="assistant-messages" id="assistantMessages"></div><form class="assistant-input" id="assistantForm"><input id="assistantText" autocomplete="off" placeholder="Ask about services, booking, jobs or payments…"><button id="assistantSend" type="submit">Send</button></form>';
document.body.append(launch,panel);
const messages=$('#assistantMessages',panel);
function bubble(text,who){const el=document.createElement('div');el.className='assistant-msg '+(who||'');el.textContent=text;messages.append(el);messages.scrollTop=messages.scrollHeight}
bubble(dict[lang()].welcome,'');
launch.addEventListener('click',()=>panel.classList.toggle('open'));
$('#assistantClose',panel).addEventListener('click',()=>panel.classList.remove('open'));
$('#assistantForm',panel).addEventListener('submit',async e=>{
e.preventDefault();const input=$('#assistantText',panel);const text=input.value.trim();if(!text)return;input.value='';bubble(text,'user');history.push({role:'user',content:text});const waiting=document.createElement('div');waiting.className='assistant-msg';waiting.textContent=dict[lang()].thinking;messages.append(waiting);messages.scrollTop=messages.scrollHeight;
try{
const res=await fetch((config.supabaseUrl||'')+'/functions/v1/chefnearby-assistant',{method:'POST',headers:{'Content-Type':'application/json','apikey':config.supabasePublishableKey||'','Authorization':'Bearer '+(config.supabasePublishableKey||'')},body:JSON.stringify({audience,messages:history.slice(-10)})});
const data=await res.json();waiting.remove();if(!res.ok)throw new Error(data.error||'Unavailable');const reply=data.reply||dict[lang()].fallback;history.push({role:'assistant',content:reply});bubble(reply,'');
}catch(err){waiting.remove();bubble(dict[lang()].fallback,'');}
});
}
document.addEventListener('DOMContentLoaded',()=>{const prefix=location.hostname.endsWith('github.io')?'/Chefnearby':'';if(prefix)$('a[href^="/"]').forEach(a=>a.setAttribute('href',prefix+a.getAttribute('href')));nav();assistant();$('[data-year]').forEach(el=>el.textContent=new Date().getFullYear())});
})();