const CFG={url:"https://oahnbjpiqrdrqnzfpges.supabase.co",key:"sb_publishable_ktr08DmYNTXjPHfWRi_EmA_ywYfmeyV",whatsapp:"917987142929"};
const FN=CFG.url+"/functions/v1/";
const headers={"Content-Type":"application/json","apikey":CFG.key,"Authorization":"Bearer "+CFG.key};
const SERVICES=[
["Party Chef","🎉","Birthdays and home celebrations"],["Private Chef","👨‍🍳","Personalised chef-at-home dining"],["Private Dining","🥂","Restaurant-style dining at home"],["Home Cook","🏠","Fresh everyday meals"],["Daily Cook","🥗","Regular household cooking"],["Bartender","🍸","Beverage service for events"],["Waiter / Server","🧑‍🍽️","Guest and table service"],["Babysitter / Nanny","🧸","Childcare support"],["Cleaner / Housekeeping","🧹","Home cleaning support"],["Event Decorator","🎈","Celebration styling"],["Driver","🚗","Personal driving service"],["Kitchen Helper","🍳","Kitchen assistance"],["Dishwasher","🫧","Utensil and dishwashing"],["Makeup Artist / Beautician","💄","Beauty and makeup services"],["Photographer","📸","Event and family photography"],["Butler","🛎️","Personal guest service"],["Event Host / Anchor","🎤","Event hosting and announcements"]
];
const sb=window.supabase?.createClient(CFG.url,CFG.key);
const $=id=>document.getElementById(id);
const toast=message=>{const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)};
function indiaToday(){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const o=Object.fromEntries(p.map(x=>[x.type,x.value]));return o.year+"-"+o.month+"-"+o.day}
function go(screen){document.querySelectorAll(".screen").forEach(x=>x.classList.toggle("active",x.id===screen));document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.tab===screen));window.scrollTo({top:0,behavior:"smooth"});if(window.Capacitor?.isNativePlatform?.())import("@capacitor/haptics").then(m=>m.Haptics.selectionStart().catch(()=>{})).catch(()=>{})}
function serviceGroup(name){if(/chef|cook|kitchen|dishwasher/i.test(name))return "culinary";if(/bartender|waiter|decorator|photographer|butler|host|anchor/i.test(name))return "events";if(/babysitter|cleaner|driver|nanny/i.test(name))return "home";if(/makeup|beautician/i.test(name))return "beauty";return "home"}
let activeServiceFilter="all";
function renderServices(){
 const grid=$("serviceGrid"),select=$("service");
 select.innerHTML=SERVICES.map(s=>'<option>'+s[0]+'</option>').join("");
 const draw=()=>{
  const query=($("serviceSearch")?.value||"").trim().toLowerCase();
  grid.innerHTML=SERVICES.map((s,i)=>({s,i})).filter(({s})=>(activeServiceFilter==="all"||serviceGroup(s[0])===activeServiceFilter)&&(!query||(s[0]+" "+s[2]).toLowerCase().includes(query))).map(({s,i})=>'<button class="service-card" data-service="'+i+'"><span class="emoji">'+s[1]+'</span><strong>'+s[0]+'</strong><small>'+s[2]+'</small></button>').join("")||'<p class="fine-print">No services match your search.</p>';
 };
 draw();
 $("serviceSearch")?.addEventListener("input",draw);
 $("serviceFilters")?.addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;activeServiceFilter=b.dataset.filter;document.querySelectorAll(".filter-chip").forEach(x=>x.classList.toggle("active",x===b));draw()});
 grid.addEventListener("click",e=>{const b=e.target.closest("[data-service]");if(!b)return;select.value=SERVICES[Number(b.dataset.service)][0];go("bookingScreen")});
}
document.querySelectorAll("[data-tab],[data-go]").forEach(el=>el.addEventListener("click",()=>go(el.dataset.tab||el.dataset.go)));
$("date").min=indiaToday();$("date").value=indiaToday();renderServices();
let recipeRows=[],activeCuisine="all";
const titleCase=s=>String(s||"").replaceAll("-"," ").replace(/\b\w/g,c=>c.toUpperCase());
async function loadRecipes(){
 const grid=$("recipeGrid"),filters=$("recipeFilters");if(!grid||!sb)return;
 grid.replaceChildren();const loading=document.createElement("div");loading.className="empty";loading.textContent="Loading recipes…";grid.append(loading);
 const {data,error}=await sb.from("dishes").select("id,name,cuisine_region,description,image_url,food_type,contains_egg,prep_time_minutes,cook_time_minutes,total_time_minutes,recipe_ingredients,recipe_instructions,recipe_tips,servings,is_active").eq("is_active",true).order("sort_order",{ascending:true}).order("name",{ascending:true}).limit(100);
 if(error){grid.replaceChildren();const el=document.createElement("div");el.className="empty";el.textContent="Recipes are temporarily unavailable. Please try again later.";grid.append(el);$("recipeStatus").textContent=error.message;return}
 recipeRows=data||[];const cuisines=[...new Set(recipeRows.map(x=>x.cuisine_region).filter(Boolean))].sort();
 filters.innerHTML='<button type="button" class="filter-chip active" data-cuisine="all">All cuisines</button>'+cuisines.map(c=>'<button type="button" class="filter-chip" data-cuisine="'+String(c).replaceAll('"','&quot;')+'">'+titleCase(c)+'</button>').join("");
 filters.addEventListener("click",e=>{const b=e.target.closest("[data-cuisine]");if(!b)return;activeCuisine=b.dataset.cuisine;filters.querySelectorAll(".filter-chip").forEach(x=>x.classList.toggle("active",x===b));drawRecipes()});
 $("recipeSearch").addEventListener("input",drawRecipes);
 grid.addEventListener("click",e=>{
  const toggle=e.target.closest("[data-recipe-toggle]");if(toggle){const panel=grid.querySelector('[data-recipe-detail="'+toggle.dataset.recipeToggle+'"]');if(panel){panel.hidden=!panel.hidden;toggle.textContent=panel.hidden?"View recipe ↓":"Hide recipe ↑"}return}
  const book=e.target.closest("[data-book-dish]");if(book){const dish=recipeRows.find(x=>x.id===book.dataset.bookDish);if(dish){$("service").value="Private Chef";$("cuisine").value="Multi-cuisine";$("notes").value="Please prepare this dish: "+dish.name+(dish.description?" · "+dish.description:"");go("bookingScreen")}return}
 });
 drawRecipes();$("recipeStatus").textContent=recipeRows.length+" dishes available in the ChefNearby kitchen.";
}
function drawRecipes(){
 const grid=$("recipeGrid");if(!grid)return;grid.replaceChildren();
 const q=($("recipeSearch")?.value||"").trim().toLowerCase();
 const list=recipeRows.filter(d=>(activeCuisine==="all"||d.cuisine_region===activeCuisine)&&(!q||[d.name,d.cuisine_region,d.description].join(" ").toLowerCase().includes(q)));
 if(!list.length){const el=document.createElement("div");el.className="empty";el.textContent="No dishes match this search. Try another cuisine or keyword.";grid.append(el);return}
 list.forEach(d=>{
  const card=document.createElement("article");card.className="recipe-card";
  if(d.image_url){const img=document.createElement("img");img.className="recipe-photo";img.src=d.image_url;img.alt=d.name;img.loading="lazy";img.onerror=()=>{img.hidden=true};card.append(img)}
  const body=document.createElement("div");body.className="recipe-body";
  const cuisine=document.createElement("small");cuisine.className="recipe-cuisine";cuisine.textContent=titleCase(d.cuisine_region||"ChefNearby kitchen");
  const name=document.createElement("h3");name.textContent=d.name;
  const desc=document.createElement("p");desc.textContent=d.description||"A dish from the ChefNearby kitchen.";
  const meta=document.createElement("div");meta.className="recipe-meta";meta.textContent=[d.total_time_minutes?d.total_time_minutes+" min":"",d.food_type||"",d.contains_egg?"Contains egg":""].filter(Boolean).join(" · ");
  const actions=document.createElement("div");actions.className="recipe-actions";
  const view=document.createElement("button");view.type="button";view.className="secondary-btn";view.dataset.recipeToggle=d.id;view.textContent="View recipe ↓";
  const book=document.createElement("button");book.type="button";book.className="primary-btn";book.dataset.bookDish=d.id;book.textContent="Book a chef →";actions.append(view,book);body.append(cuisine,name,desc,meta,actions);
  const detail=document.createElement("div");detail.className="recipe-detail";detail.dataset.recipeDetail=d.id;detail.hidden=true;
  const intro=document.createElement("p");intro.textContent=d.recipe_intro||"Ingredients and preparation";detail.append(intro);
  const ingTitle=document.createElement("b");ingTitle.textContent="Ingredients";detail.append(ingTitle);
  const ingredients=Array.isArray(d.recipe_ingredients)?d.recipe_ingredients:[];
  const ul=document.createElement("ul");ingredients.forEach(x=>{const li=document.createElement("li");li.textContent=[x.quantity,x.name].filter(Boolean).join(" ");ul.append(li)});if(!ingredients.length){const li=document.createElement("li");li.textContent="Ingredient list coming soon.";ul.append(li)}detail.append(ul);
  const stepsTitle=document.createElement("b");stepsTitle.textContent="Preparation";detail.append(stepsTitle);
  const steps=Array.isArray(d.recipe_instructions)?d.recipe_instructions:[];
  const ol=document.createElement("ol");steps.forEach(x=>{const li=document.createElement("li");li.textContent=typeof x==="string"?x:(x.text||x.instruction||"");ol.append(li)});if(!steps.length){const li=document.createElement("li");li.textContent="Preparation method coming soon.";ol.append(li)}detail.append(ol);
  body.append(detail);card.append(body);grid.append(card);
 });
}
loadRecipes();
$("shareApp").addEventListener("click",async()=>{const text="Book trusted chefs, cooks and home-service professionals with ChefNearby.";try{if(window.Capacitor?.isNativePlatform?.()){const {Share}=await import("@capacitor/share");await Share.share({title:"ChefNearby – Book Home Services",text,url:"https://rohitthakur0805-eng.github.io/Chefnearby/"})}else if(navigator.share)await navigator.share({title:"ChefNearby",text,url:"https://rohitthakur0805-eng.github.io/Chefnearby/"});else{await navigator.clipboard.writeText("https://rohitthakur0805-eng.github.io/Chefnearby/");toast("App link copied")}}catch(e){toast("Share cancelled")}});
$("bookingForm").addEventListener("submit",async e=>{e.preventDefault();const btn=$("submitBooking"),status=$("bookingStatus");btn.disabled=true;btn.textContent="Sending request…";status.textContent="";
try{
if(!sb)throw Error("Secure connection is unavailable. Please try again.");
const {data:{session}}=await sb.auth.getSession();
if(!session?.user?.phone){status.textContent="Please verify your mobile number first. Opening your account…";go("accountScreen");return;}
const name=$("customerName").value.trim(),phone=session.user.phone,service=$("service").value,city=$("city").value,area=$("area").value.trim(),date=$("date").value,time=$("time").value,guests=Math.max(1,Math.min(500,Number($("guests").value)||1)),cuisine=$("cuisine").value,notes=$("notes").value.trim();
$("customerPhone").value=phone;
if(!/^[+]?[0-9]{10,15}$/.test(phone))throw Error("Please enter a valid WhatsApp number.");
if(date<indiaToday())throw Error("Please select today or a future date.");
const target=service.toLowerCase();
const {data:cats}=await sb.from("service_categories").select("id,name,slug").eq("is_active",true);
// Category rows may not yet be configured in this project. The booking RPC accepts a nullable category ID, so keep the request usable while the catalogue is being populated.
const slug=target.replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const category=(cats||[]).find(x=>(x.slug||"").toLowerCase().trim()===slug)||(cats||[]).find(x=>(x.name||"").toLowerCase().trim()===target);

const customerNotes=["ChefNearby Android app request","Requested service: "+service,"Cuisine: "+cuisine,"Guest count: "+guests,notes].filter(Boolean).join("\n");
const {data,error:rpcError}=await sb.rpc("submit_website_booking_request",{p_customer_name:name,p_customer_phone:phone,p_booking_date:date,p_start_time:time.length===5?time+":00":time,p_customer_email:null,p_city:city,p_locality:area,p_service_category_id:category?.id||null,p_guest_count:guests,p_estimated_hours:1,p_selected_dishes:[],p_dietary_preferences:cuisine==="Not applicable"?[]:[cuisine],p_allergy_notes:null,p_customer_notes:customerNotes});
if(rpcError)throw Error("Booking couldn't be submitted. Please try again or contact support.");
if(!data?.success||!data?.booking_id)throw Error(data?.message||"Booking wasn't accepted. Please try again.");
status.innerHTML="Request received! Your booking reference is <b>"+data.booking_id+"</b>. Check your booking below for the team's quote and pay securely inside ChefNearby.";
$("trackBookingId").value=data.booking_id;$("trackPhone").value=phone;await checkBooking();
toast("Booking request submitted");
if(window.Capacitor?.isNativePlatform?.())import("@capacitor/haptics").then(m=>m.Haptics.notification({type:"SUCCESS"})).catch(()=>{});
}catch(err){status.textContent=err.message||"Something went wrong. Please try again."}finally{btn.disabled=false;btn.innerHTML='Send booking request <span>→</span>'}
});

async function checkBooking(){
 const id=$("trackBookingId").value.trim(),phone=$("trackPhone").value.replace(/[^0-9]/g,"");
 const out=$("trackStatus"),btn=$("checkBooking");
 if(!id||phone.length<10){out.textContent="Enter your booking reference and the phone number used for booking.";return}
 btn.disabled=true;btn.textContent="Checking…";out.textContent="";
 try{
  const r=await fetch(FN+"chefnearby-booking-status",{method:"POST",headers,body:JSON.stringify({booking_id:id,phone})});
  const d=await r.json();if(!r.ok||!d.success)throw Error(d.error||"Booking not found.");
  const b=d.booking,p=d.payment,advance=(b.total*p.advance_percent/100);
  $("bookingPaymentPanel").hidden=false;
  $("bookingSummary").innerHTML="<b>"+b.customer_name+"</b><br>"+b.city+(b.locality?", "+b.locality:"")+"<br>"+new Date(b.booking_date+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+" · "+String(b.start_time).slice(0,5)+"<br><span class='status-chip'>"+b.status.replaceAll("_"," ")+"</span>";
  $("bookingTotal").textContent="₹"+b.total.toLocaleString("en-IN",{maximumFractionDigits:2});
  $("bookingAdvance").textContent="₹"+advance.toLocaleString("en-IN",{maximumFractionDigits:2})+" ("+p.advance_percent+"%)";
  $("bookingBalance").textContent="₹"+(b.total-advance).toLocaleString("en-IN",{maximumFractionDigits:2});
  const pay=$("payNow");
  if(p.paid){pay.disabled=true;pay.textContent="✓ Advance payment verified";out.textContent="Payment received and verified. Your booking is confirmed."}
  else if(p.can_pay){pay.disabled=false;pay.textContent="Pay advance securely →";out.textContent="Your quote is ready. Pay the advance below to confirm your booking."}
  else{pay.disabled=true;pay.textContent="Awaiting quote / verification";out.textContent=b.status==="cancelled"?"This booking has been cancelled.":"Our team is checking availability and preparing your final quote. Refresh this screen after the quote is approved."}
 }catch(e){$("bookingPaymentPanel").hidden=true;out.textContent=e.message||"Could not check booking."}
 finally{btn.disabled=false;btn.textContent="Check booking status"}
}
$("checkBooking").addEventListener("click",checkBooking);
$("payNow").addEventListener("click",async()=>{
 const btn=$("payNow"),id=$("trackBookingId").value.trim(),phone=$("trackPhone").value.replace(/[^0-9]/g,"");
 btn.disabled=true;btn.textContent="Creating secure checkout…";
 try{
  if(typeof window.Razorpay!=="function")throw Error("Secure checkout could not load. Check your internet and try again.");
  const orderRes=await fetch(FN+"razorpay-create-order",{method:"POST",headers,body:JSON.stringify({booking_id:id,phone})});
  const order=await orderRes.json();if(!orderRes.ok)throw Error(order.error||"Could not start payment.");
  const checkout=new window.Razorpay({key:order.key_id,amount:order.amount,currency:order.currency,name:"ChefNearby",description:order.description,order_id:order.order_id,prefill:{contact:phone},theme:{color:"#176b52"},
   handler:async response=>{
    $("trackStatus").textContent="Payment received by Razorpay. Verifying securely…";
    try{
     const vr=await fetch(FN+"razorpay-verify-payment",{method:"POST",headers,body:JSON.stringify({booking_id:id,phone,razorpay_order_id:response.razorpay_order_id,razorpay_payment_id:response.razorpay_payment_id,razorpay_signature:response.razorpay_signature})});
     const verified=await vr.json();if(!vr.ok||!verified.success)throw Error(verified.message||verified.error||"Verification is still pending. Please refresh status.");
     toast("Payment verified. Booking confirmed.");await checkBooking();
    }catch(err){$("trackStatus").textContent=err.message+" Do not pay again until you refresh the booking status."}
   },
   modal:{ondismiss:()=>{btn.disabled=false;btn.textContent="Pay advance securely →";$("trackStatus").textContent="Payment window closed. Your booking is still awaiting payment."}}
  });
  checkout.on("payment.failed",r=>{$("trackStatus").textContent=r.error?.description||"Payment failed. You can retry after checking your booking status.";btn.disabled=false;btn.textContent="Retry secure payment →"});
  checkout.open();
 }catch(e){$("trackStatus").textContent=e.message||"Payment could not be started.";btn.disabled=false;btn.textContent="Pay advance securely →"}
});


function toE164(value){
 const raw=String(value||"").trim().replace(/[\s()-]/g,"");
 if(/^\+91[6-9]\d{9}$/.test(raw))return raw;
 if(/^91[6-9]\d{9}$/.test(raw))return "+"+raw;
 if(/^[6-9]\d{9}$/.test(raw))return "+91"+raw;
 throw Error("Enter a valid Indian mobile number with 10 digits.");
}
async function loadCustomerAccount(user){
 if(!user)return;
 $("authCard").hidden=true;$("profilePanel").hidden=false;
 $("verifiedPhone").textContent="Verified mobile: "+(user.phone||"");
 $("trackPhone").value=user.phone||"";$("customerPhone").value=user.phone||"";
 const {data,error}=await sb.from("profiles").select("full_name,email,address_line1,address_line2,area,city,state,pincode").eq("id",user.id).single();
 if(error)throw error;
 $("profileTitle").textContent=data.full_name||"Your profile";
 $("profileName").value=data.full_name||user.user_metadata?.full_name||"";
 $("profileEmail").value=data.email||user.email||"";
 $("profileAddress1").value=data.address_line1||"";$("profileAddress2").value=data.address_line2||"";
 $("profileArea").value=data.area||"";$("profilePincode").value=data.pincode||"";
 $("profileCity").value=data.city||"Bengaluru";$("profileState").value=data.state||"Karnataka";
 $("customerName").value=data.full_name||"";
 await loadSavedAddresses(user);
 await loadBookingHistory(user);
}

async function loadSavedAddresses(user){
 const box=$("savedAddressList");box.replaceChildren();
 const {data,error}=await sb.from("customer_saved_addresses").select("id,label,recipient_name,recipient_phone,address_line1,address_line2,locality,city,state,pincode,landmark,is_default").eq("user_id",user.id).order("is_default",{ascending:false}).order("created_at",{ascending:false});
 if(error){box.textContent="Saved addresses could not be loaded: "+error.message;return;}
 if(!data?.length){box.textContent="No saved addresses yet. Add your Home or Work address above.";return;}
 data.forEach(a=>{
  const card=document.createElement("article");card.className="history-card";
  const title=document.createElement("strong");title.textContent=a.label+(a.is_default?" · Default":"");card.append(title);
  const detail=document.createElement("p");detail.textContent=[a.address_line1,a.address_line2,a.landmark,a.locality,a.city,a.state,a.pincode].filter(Boolean).join(", ");card.append(detail);
  const actions=document.createElement("div");actions.className="history-meta";
  const choose=document.createElement("button");choose.type="button";choose.className="secondary-btn";choose.textContent="Use for next booking";
  choose.addEventListener("click",()=>{$("area").value=a.locality;$("city").value=a.city;$("notes").value=[$("notes").value,a.address_line1,a.address_line2,a.landmark,a.pincode].filter(Boolean).join(" · ");go("bookingScreen");toast("Address added to booking details")});
  const remove=document.createElement("button");remove.type="button";remove.className="secondary-btn";remove.textContent="Delete";
  remove.addEventListener("click",async()=>{if(!confirm("Delete this saved address?"))return;const {error}=await sb.from("customer_saved_addresses").delete().eq("id",a.id);if(error){$("addressStatus").textContent=error.message;return;}await loadSavedAddresses(user)});
  actions.append(choose,remove);card.append(actions);box.append(card);
 });
}
$("saveAddress").addEventListener("click",async()=>{
 const btn=$("saveAddress"),out=$("addressStatus");btn.disabled=true;out.textContent="Saving address…";
 try{
  const {data:{user}}=await sb.auth.getUser();if(!user)throw Error("Sign in with your mobile number first.");
  const phone=user.phone||"";const {data:profile}=await sb.from("profiles").select("full_name").eq("id",user.id).single();
  const row={user_id:user.id,label:$("addressLabel").value.trim()||"Home",recipient_name:profile?.full_name||$("profileName").value.trim()||"Customer",recipient_phone:phone,address_line1:$("addressLine1").value.trim(),address_line2:null,locality:$("addressLocality").value.trim(),city:$("addressCity").value.trim(),state:$("addressState").value.trim()||null,pincode:$("addressPincode").value.trim()||null,landmark:$("addressLandmark").value.trim()||null,is_default:$("addressDefault").checked};
  if(row.address_line1.length<3||row.locality.length<2||row.city.length<2)throw Error("Enter house/street, locality and city.");
  if(row.is_default){const {error}=await sb.from("customer_saved_addresses").update({is_default:false}).eq("user_id",user.id);if(error)throw error;}
  const {error}=await sb.from("customer_saved_addresses").insert(row);if(error)throw error;
  out.textContent="Address saved to your account.";toast("Address saved");$("addressLine1").value="";$("addressLandmark").value="";$("addressLocality").value="";$("addressPincode").value="";await loadSavedAddresses(user);
 }catch(e){out.textContent=e.message||"Could not save address."}
 finally{btn.disabled=false}
});

async function loadBookingHistory(user){
 const box=$("bookingHistory");box.replaceChildren();
 const {data,error}=await sb.from("website_booking_requests").select("id,customer_name,booking_date,start_time,booking_status,estimated_total,currency,city,locality,created_at").eq("customer_user_id",user.id).order("created_at",{ascending:false}).limit(30);
 if(error){box.textContent="Booking history could not be loaded: "+error.message;return;}
 if(!data?.length){box.textContent="No bookings yet. Your requests will appear here.";return;}
 data.forEach(b=>{
  const card=document.createElement("article");card.className="history-card";
  const title=document.createElement("strong");title.textContent=b.customer_name+" · "+(b.city||"");card.append(title);
  const detail=document.createElement("p");detail.textContent=new Date(b.booking_date+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+" · "+String(b.start_time).slice(0,5)+(b.locality?" · "+b.locality:"");card.append(detail);
  const meta=document.createElement("div");meta.className="history-meta";
  const status=document.createElement("span");status.className="status-chip";status.textContent=String(b.booking_status||"pending").replaceAll("_"," ");meta.append(status);
  const amount=document.createElement("b");amount.textContent=b.estimated_total?new Intl.NumberFormat("en-IN",{style:"currency",currency:b.currency||"INR",maximumFractionDigits:0}).format(Number(b.estimated_total)):"Quote pending";meta.append(amount);card.append(meta);
  const view=document.createElement("button");view.className="secondary-btn";view.type="button";view.textContent="View quote & payment";
  view.addEventListener("click",()=>{$("trackBookingId").value=b.id;$("trackPhone").value=user.phone||"";go("bookingScreen");checkBooking()});card.append(view);box.append(card);
 });
}
$("sendOtp").addEventListener("click",async()=>{
 const btn=$("sendOtp"),out=$("authStatus");btn.disabled=true;out.textContent="Sending verification code…";
 try{
  const phone=toE164($("authPhone").value),fullName=$("authFullName").value.trim();
  if(fullName.length<2)throw Error("Enter your full name first.");
  const {error}=await sb.auth.signInWithOtp({phone,options:{data:{full_name:fullName},channel:"sms"}});
  if(error)throw error;
  $("authPhone").value=phone;$("otpPanel").hidden=false;
  out.textContent="OTP sent to "+phone+". Enter the 6-digit code. If it does not arrive, SMS provider setup may be incomplete.";
 }catch(e){out.textContent=e.message||"Could not send OTP."}
 finally{btn.disabled=false}
});
$("verifyOtp").addEventListener("click",async()=>{
 const btn=$("verifyOtp"),out=$("authStatus");btn.disabled=true;out.textContent="Verifying code…";
 try{
  const phone=toE164($("authPhone").value),token=$("authOtp").value.trim();
  if(!/^\d{6}$/.test(token))throw Error("Enter the 6-digit OTP.");
  const {data,error}=await sb.auth.verifyOtp({phone,token,type:"sms"});
  if(error)throw error;
  await loadCustomerAccount(data.user);
  $("authStatus").textContent="Mobile verified. Your account is ready.";
  $("profileStatus").textContent="Signed in securely.";toast("Welcome to ChefNearby");
 }catch(e){out.textContent=e.message||"OTP verification failed."}
 finally{btn.disabled=false}
});
$("saveProfile").addEventListener("click",async()=>{
 const btn=$("saveProfile"),out=$("profileStatus");btn.disabled=true;out.textContent="Saving your details…";
 try{
  const {data:{user}}=await sb.auth.getUser();if(!user)throw Error("Please sign in again.");
  const values={full_name:$("profileName").value.trim(),email:$("profileEmail").value.trim()||null,address_line1:$("profileAddress1").value.trim()||null,address_line2:$("profileAddress2").value.trim()||null,area:$("profileArea").value.trim()||null,pincode:$("profilePincode").value.trim()||null,city:$("profileCity").value.trim()||null,state:$("profileState").value.trim()||null,updated_at:new Date().toISOString()};
  if(values.full_name.length<2)throw Error("Please enter your name.");
  const {error}=await sb.from("profiles").update(values).eq("id",user.id);if(error)throw error;
  $("customerName").value=values.full_name;out.textContent="Profile updated successfully.";toast("Account details saved");
 }catch(e){out.textContent=e.message||"Profile update failed."}
 finally{btn.disabled=false}
});
$("signOut").addEventListener("click",async()=>{
 const {error}=await sb.auth.signOut();if(error){$("profileStatus").textContent=error.message;return;}
 $("authCard").hidden=false;$("profilePanel").hidden=true;$("bookingHistory").textContent="Sign in to view your bookings.";$("authOtp").value="";$("otpPanel").hidden=true;$("authStatus").textContent="You have signed out.";toast("Signed out");
});

$("sendSupportRequest").addEventListener("click",async()=>{
 const btn=$("sendSupportRequest"),out=$("supportStatus");btn.disabled=true;out.textContent="Submitting your request…";
 try{
  const {data:{user}}=await sb.auth.getUser();if(!user)throw Error("Please sign in with your verified mobile number.");
  const bookingId=$("supportBookingId").value.trim(),reason=$("supportReason").value.trim(),details=$("supportDetails").value.trim(),type=$("supportType").value;
  if(!bookingId)throw Error("Enter the booking reference.");
  if(reason.length<3)throw Error("Please provide a short reason.");
  const {error}=await sb.from("website_booking_support_requests").insert({booking_id:bookingId,customer_user_id:user.id,request_type:type,reason,details:details||null});
  if(error)throw error;
  out.textContent="Request submitted. You can follow up with support using this booking reference.";toast("Support request received");
  $("supportReason").value="";$("supportDetails").value="";
 }catch(e){out.textContent=e.message||"Could not submit request."}
 finally{btn.disabled=false}
});

async function restoreCustomerSession(){
 const {data:{session}}=await sb.auth.getSession();
 if(session?.user){try{await loadCustomerAccount(session.user)}catch(e){$("profileStatus").textContent="Account profile is being prepared. Refresh in a moment."}}
}
if(sb){restoreCustomerSession();sb.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"){$("authCard").hidden=false;$("profilePanel").hidden=true;$("bookingHistory").textContent="Sign in to view your bookings."}else if(event==="SIGNED_IN"&&session?.user){setTimeout(()=>loadCustomerAccount(session.user).catch(e=>$("profileStatus").textContent=e.message),0)}})}

if(window.Capacitor?.isNativePlatform?.()){
import("@capacitor/status-bar").then(({StatusBar,Style})=>{StatusBar.setStyle({style:Style.Light}).catch(()=>{});StatusBar.setBackgroundColor({color:"#ffffff"}).catch(()=>{})}).catch(()=>{});
import("@capacitor/network").then(({Network})=>Network.addListener("networkStatusChange",s=>{if(!s.connected)toast("You're offline. Reconnect to send requests.")})).catch(()=>{});
import("@capacitor/app").then(({App})=>App.addListener("backButton",({canGoBack})=>{const current=document.querySelector(".screen.active")?.id;if(current!=="homeScreen")go("homeScreen");else if(!canGoBack)App.exitApp()})).catch(()=>{});
}
