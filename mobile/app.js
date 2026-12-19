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
const {data:cats}=await sb.from("service_categories").select("id,name,slug").eq("is_active",true);
// Category rows may not yet be configured in this project. The booking RPC accepts a nullable category ID, so keep the request usable while the catalogue is being populated.
const slug=target.replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const category=(cats||[]).find(x=>(x.name||"").toLowerCase().trim()===target||(x.slug||"").toLowerCase().trim()===slug);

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
