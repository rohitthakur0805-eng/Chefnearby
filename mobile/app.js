const CFG={url:"https://oahnbjpiqrdrqnzfpges.supabase.co",key:"sb_publishable_ktr08DmYNTXjPHfWRi_EmA_ywYfmeyV",whatsapp:"917987142929"};
const SERVICES=[
["Party Chef","🎉","Birthdays and home celebrations"],["Private Chef","👨‍🍳","Personalised chef-at-home dining"],["Private Dining","🥂","Restaurant-style dining at home"],["Home Cook","🏠","Fresh everyday meals"],["Daily Cook","🥗","Regular household cooking"],["Bartender","🍸","Beverage service for events"],["Waiter / Server","🧑‍🍽️","Guest and table service"],["Babysitter / Nanny","🧸","Childcare support"],["Cleaner / Housekeeping","🧹","Home cleaning support"],["Event Decorator","🎈","Celebration styling"],["Driver","🚗","Personal driving service"],["Kitchen Helper","🍳","Kitchen assistance"],["Dishwasher","🫧","Utensil and dishwashing"],["Makeup Artist / Beautician","💄","Beauty and makeup services"],["Photographer","📸","Event and family photography"],["Butler","🛎️","Personal guest service"],["Event Host / Anchor","🎤","Event hosting and announcements"]
];
const sb=window.supabase?.createClient(CFG.url,CFG.key);
const $=id=>document.getElementById(id);
const toast=message=>{const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)};
function indiaToday(){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const o=Object.fromEntries(p.map(x=>[x.type,x.value]));return o.year+"-"+o.month+"-"+o.day}
function go(screen){document.querySelectorAll(".screen").forEach(x=>x.classList.toggle("active",x.id===screen));document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.tab===screen));window.scrollTo({top:0,behavior:"smooth"});if(window.Capacitor?.isNativePlatform?.())import("@capacitor/haptics").then(m=>m.Haptics.selectionStart().catch(()=>{})).catch(()=>{})}
function renderServices(){const grid=$("serviceGrid"),select=$("service");grid.innerHTML=SERVICES.map((s,i)=>'<button class="service-card" data-service="'+i+'"><span class="emoji">'+s[1]+'</span><strong>'+s[0]+'</strong><small>'+s[2]+'</small></button>').join("");select.innerHTML=SERVICES.map(s=>'<option>'+s[0]+'</option>').join("");grid.addEventListener("click",e=>{const b=e.target.closest("[data-service]");if(!b)return;select.value=SERVICES[Number(b.dataset.service)][0];go("bookingScreen")})}
document.querySelectorAll("[data-tab],[data-go]").forEach(el=>el.addEventListener("click",()=>go(el.dataset.tab||el.dataset.go)));
$("date").min=indiaToday();$("date").value=indiaToday();renderServices();
$("shareApp").addEventListener("click",async()=>{const text="Book trusted chefs, cooks and home-service professionals with ChefNearby.";try{if(window.Capacitor?.isNativePlatform?.()){const {Share}=await import("@capacitor/share");await Share.share({title:"ChefNearby – Book Home Services",text,url:"https://rohitthakur0805-eng.github.io/Chefnearby/"})}else if(navigator.share)await navigator.share({title:"ChefNearby",text,url:"https://rohitthakur0805-eng.github.io/Chefnearby/"});else{await navigator.clipboard.writeText("https://rohitthakur0805-eng.github.io/Chefnearby/");toast("App link copied")}}catch(e){toast("Share cancelled")}});
$("bookingForm").addEventListener("submit",async e=>{e.preventDefault();const btn=$("submitBooking"),status=$("bookingStatus");btn.disabled=true;btn.textContent="Sending request…";status.textContent="";
try{
if(!sb)throw Error("Secure connection is unavailable. Please try again.");
const name=$("customerName").value.trim(),phone=$("customerPhone").value.replace(/[\s()-]/g,""),service=$("service").value,city=$("city").value,area=$("area").value.trim(),date=$("date").value,time=$("time").value,guests=Math.max(1,Math.min(500,Number($("guests").value)||1)),cuisine=$("cuisine").value,notes=$("notes").value.trim();
if(!/^[+]?[0-9]{10,15}$/.test(phone))throw Error("Please enter a valid WhatsApp number.");
if(date<indiaToday())throw Error("Please select today or a future date.");
const target=({"Party Chef":"private chef","Private Dining":"private chef","Daily Cook":"home cook","Babysitter / Nanny":"babysitter","Cleaner / Housekeeping":"cleaner","Event Decorator":"decorator","Makeup Artist / Beautician":"makeup artist"})[service]||service.toLowerCase();
const {data:cats,error:catError}=await sb.from("service_categories").select("id,name,slug").eq("is_active",true);
if(catError)throw Error("We couldn't load service options. Please try again.");
const slug=target.replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const category=(cats||[]).find(x=>(x.name||"").toLowerCase().trim()===target||(x.slug||"").toLowerCase().trim()===slug);
if(!category)throw Error("This service is not open for online booking yet. Please contact support.");
const customerNotes=["ChefNearby Android app request","Service: "+service,"Cuisine: "+cuisine,"Guest count: "+guests,notes].filter(Boolean).join("\n");
const {data,error:rpcError}=await sb.rpc("submit_website_booking_request",{p_customer_name:name,p_customer_phone:phone,p_booking_date:date,p_start_time:time.length===5?time+":00":time,p_customer_email:null,p_city:city,p_locality:area,p_service_category_id:category.id,p_guest_count:guests,p_estimated_hours:1,p_selected_dishes:[],p_dietary_preferences:cuisine==="Not applicable"?[]:[cuisine],p_allergy_notes:null,p_customer_notes:customerNotes});
if(rpcError)throw Error("Booking couldn't be submitted. Please try again or contact support.");
if(!data?.success||!data?.booking_id)throw Error(data?.message||"Booking wasn't accepted. Please try again.");
status.innerHTML="Request received! Reference: <b>"+data.booking_id+"</b><br>Our team will check availability and send your quote on WhatsApp. No payment is taken now.";
toast("Booking request submitted");
if(window.Capacitor?.isNativePlatform?.())import("@capacitor/haptics").then(m=>m.Haptics.notification({type:"SUCCESS"})).catch(()=>{});
}catch(err){status.textContent=err.message||"Something went wrong. Please try again."}finally{btn.disabled=false;btn.innerHTML='Send booking request <span>→</span>'}
});
$("partnerForm").addEventListener("submit",async e=>{e.preventDefault();const btn=$("partnerSubmit"),status=$("partnerStatus");btn.disabled=true;status.textContent="";
try{
if(!sb)throw Error("Secure connection is unavailable.");
const name=$("partnerName").value.trim(),phone=$("partnerPhone").value.replace(/[\s()-]/g,""),city=$("partnerCity").value.trim(),role=$("partnerRole").value,experience=$("partnerExperience").value.trim(),speciality=$("partnerSkills").value.trim(),areas=$("partnerAreas").value.split(",").map(x=>x.trim()).filter(Boolean),details=$("partnerDetails").value.trim();
if(!/^[+]?[0-9]{10,15}$/.test(phone))throw Error("Please enter a valid phone number.");
const {error}=await sb.from("professional_applications").insert({full_name:name,phone,city,role,experience,speciality,service_areas:areas,details:details||null});
if(error)throw Error("Application couldn't be saved. Please try again or contact support.");
status.textContent="Application received. Our team will review your details and contact you.";
toast("Application submitted");
}catch(err){status.textContent=err.message||"Please try again."}finally{btn.disabled=false;btn.innerHTML='Submit application <span>→</span>'}
});
if(window.Capacitor?.isNativePlatform?.()){
import("@capacitor/status-bar").then(({StatusBar,Style})=>{StatusBar.setStyle({style:Style.Light}).catch(()=>{});StatusBar.setBackgroundColor({color:"#ffffff"}).catch(()=>{})}).catch(()=>{});
import("@capacitor/network").then(({Network})=>Network.addListener("networkStatusChange",s=>{if(!s.connected)toast("You're offline. Reconnect to send requests.")})).catch(()=>{});
import("@capacitor/app").then(({App})=>App.addListener("backButton",({canGoBack})=>{const current=document.querySelector(".screen.active")?.id;if(current!=="homeScreen")go("homeScreen");else if(!canGoBack)App.exitApp()})).catch(()=>{});
}
