const CFG={url:"https://oahnbjpiqrdrqnzfpges.supabase.co",key:"sb_publishable_ktr08DmYNTXjPHfWRi_EmA_ywYfmeyV",support:"917987142929"};
const sb=window.supabase.createClient(CFG.url,CFG.key);const $=id=>document.getElementById(id);
const show=(id)=>{["auth","onboard","dashboard"].forEach(x=>$(x).hidden=x!==id);$("signOut").hidden=id==="auth"};
const msg=(id,t)=>$(id).textContent=t;
function e164(v){let n=String(v||"").trim().replace(/[\s()-]/g,"");if(/^\+91[6-9]\d{9}$/.test(n))return n;if(/^91[6-9]\d{9}$/.test(n))return "+"+n;if(/^[6-9]\d{9}$/.test(n))return "+91"+n;throw Error("Enter a valid Indian mobile number.")} 
async function loadAccount(user){const {data,error}=await sb.from("website_professional_accounts").select("professional_id,display_name,phone,experience_years,onboarding_status,is_available,country_code").eq("user_id",user.id).maybeSingle();if(error)throw error;if(!data){show("onboard");$("displayName").value=user.user_metadata?.full_name||"";return}
$("partnerName").textContent=data.display_name||"Partner";$("verification").textContent="Onboarding: "+(data.onboarding_status||"pending");$("accountState").textContent=data.onboarding_status||"Pending";$("available").checked=!!data.is_available;$("availabilityState").textContent=data.is_available?"Available":"Offline";show("dashboard");await loadLocations();await loadOffers();}
async function loadLocations(){const {data,error}=await sb.from("website_professional_service_locations").select("id,city_name,locality_name,service_radius_km,is_primary,is_active").order("is_primary",{ascending:false});const box=$("locations");box.replaceChildren();if(error){box.textContent="Locations will appear after permissions are enabled.";return}if(!data?.length){box.textContent="No service areas added yet.";return}data.forEach(x=>{const el=document.createElement("div");el.className="empty";el.style.margin="8px 0";el.textContent=x.city_name+" · "+x.locality_name+" · "+x.service_radius_km+" km"+(x.is_primary?" · Primary":"");box.append(el)})}
$("sendOtp").addEventListener("click",async()=>{try{const phone=e164($("phone").value);msg("authStatus","Sending verification code…");const {error}=await sb.auth.signInWithOtp({phone,options:{shouldCreateUser:true,data:{app_role:"professional"}}});if(error)throw error;$("otpArea").hidden=false;msg("authStatus","OTP sent. Check your messages.")}catch(e){msg("authStatus",e.message||"Could not send OTP.")}});
$("verifyOtp").addEventListener("click",async()=>{try{const phone=e164($("phone").value),token=$("otp").value.trim();if(!/^\d{6}$/.test(token))throw Error("Enter the 6-digit OTP.");const {data,error}=await sb.auth.verifyOtp({phone,token,type:"sms"});if(error)throw error;await loadAccount(data.user)}catch(e){msg("authStatus",e.message||"Verification failed.")}});
$("registerForm").addEventListener("submit",async e=>{e.preventDefault();const b=$("registerBtn");b.disabled=true;msg("registerStatus","Creating your secure partner account…");try{const {data:{user}}=await sb.auth.getUser();if(!user)throw Error("Please verify your mobile number first.");const {data:professionalId,error}=await sb.rpc("register_website_professional",{p_display_name:$("displayName").value.trim(),p_phone:user.phone,p_country_code:"IN",p_experience_years:Number($("experience").value)});if(error)throw error;const {error:locError}=await sb.rpc("save_website_professional_location",{p_city_name:$("city").value.trim(),p_locality_name:$("locality").value.trim(),p_country_code:"IN",p_service_radius_km:Number($("radius").value),p_is_primary:true});if(locError)throw locError;msg("registerStatus","Partner profile created. Loading your dashboard…");await loadAccount(user);toast("Partner account created")}catch(e){msg("registerStatus",e.message||"Registration failed.")}finally{b.disabled=false}});
$("available").addEventListener("change",async e=>{const {data:{user}}=await sb.auth.getUser();if(!user){e.target.checked=false;return}const {error}=await sb.rpc("set_website_professional_availability",{p_is_available:e.target.checked});if(error){e.target.checked=!e.target.checked;msg("availabilityStatus","Could not update availability. Please check account permissions.");return} $("availabilityState").textContent=e.target.checked?"Available":"Offline";msg("availabilityStatus","Availability updated.")});
$("locationForm").addEventListener("submit",async e=>{e.preventDefault();try{const {data:{user}}=await sb.auth.getUser();if(!user)throw Error("Sign in again.");const {error}=await sb.rpc("save_website_professional_location",{p_city_name:$("newCity").value.trim(),p_locality_name:$("newLocality").value.trim(),p_country_code:"IN",p_service_radius_km:Number($("newRadius").value),p_is_primary:$("primaryLocation").checked});if(error)throw error;msg("locationStatus","Service area saved.");await loadLocations()}catch(e){msg("locationStatus",e.message||"Could not save location.")}});
$("signOut").addEventListener("click",async()=>{await sb.auth.signOut();show("auth");msg("authStatus","Signed out.")});
async function loadOffers(){
 const box=$("offers"),jobs=$("myJobs");box.replaceChildren();jobs.replaceChildren();
 const {data,error}=await sb.rpc("get_my_website_booking_offers");
 if(error){box.textContent="Offers could not be loaded: "+error.message;jobs.textContent="Accepted jobs are unavailable until the offer feed is accessible.";return}
 const rows=Array.isArray(data)?data:[];
 const pending=rows.filter(o=>o.offer_status==="pending");
 const accepted=rows.filter(o=>["accepted","assigned","in_progress","confirmed","completed"].includes(String(o.offer_status||"").toLowerCase()));
 $("acceptedJobsCount").textContent=String(accepted.length);
 const total=accepted.reduce((sum,o)=>sum+Number(o.estimated_payout||0),0);
 $("acceptedPayout").textContent="₹"+total.toLocaleString("en-IN",{maximumFractionDigits:0});
 const makeCard=(o,isJob)=>{
  const card=document.createElement("article");card.className="offer-card";
  const title=document.createElement("b");title.textContent=o.service_name||"Service booking";
  const meta=document.createElement("p");meta.textContent=[o.city,o.locality,o.booking_date?new Date(o.booking_date+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):"",String(o.start_time||"").slice(0,5),o.guest_count?o.guest_count+" guests":""].filter(Boolean).join(" · ");
  const payout=document.createElement("strong");payout.textContent=(o.currency_code==="INR"?"₹":(o.currency_code||"")+" ")+Number(o.estimated_payout||0).toLocaleString("en-IN");
  const status=document.createElement("small");status.textContent="Status: "+o.offer_status+(o.expires_at&&!isJob?" · Expires "+new Date(o.expires_at).toLocaleString("en-IN"):"");
  card.append(title,meta,payout,status);
  if(!isJob&&o.offer_status==="pending"){
   const btn=document.createElement("button");btn.className="primary";btn.type="button";btn.textContent="Accept booking";
   btn.addEventListener("click",async()=>{
    btn.disabled=true;btn.textContent="Accepting…";
    const {data,error}=await sb.rpc("accept_website_booking_offer",{p_offer_id:o.offer_id});
    if(error){msg("offersStatus",error.message);btn.disabled=false;btn.textContent="Accept booking";return}
    if(!data){msg("offersStatus","This offer is no longer available.");}
    else{msg("offersStatus","Booking accepted successfully. It is now in My accepted jobs.");}
    await loadOffers();
   });card.append(btn);
  }
  return card;
 };
 if(pending.length){pending.forEach(o=>box.append(makeCard(o,false)))}else{const el=document.createElement("div");el.className="empty";el.textContent="No new booking offers right now. Keep your profile available for opportunities.";box.append(el)}
 if(accepted.length){accepted.forEach(o=>jobs.append(makeCard(o,true)))}else{const el=document.createElement("div");el.className="empty";el.textContent="No accepted jobs yet. When you accept an offer, it will appear here.";jobs.append(el)}
 msg("offersStatus",rows.length?rows.length+" booking offer(s) found.":"");
}
$("refreshOffers").addEventListener("click",loadOffers);
function toast(t){const el=$("toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
sb.auth.getSession().then(({data})=>{if(data.session)loadAccount(data.session.user).catch(e=>{show("auth");msg("authStatus",e.message)})});
sb.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_IN"&&session?.user)setTimeout(()=>loadAccount(session.user).catch(e=>msg("authStatus",e.message)),0);if(event==="SIGNED_OUT")show("auth")});
if(window.Capacitor?.isNativePlatform?.()){import("@capacitor/status-bar").then(({StatusBar,Style})=>{StatusBar.setStyle({style:Style.Light}).catch(()=>{});StatusBar.setBackgroundColor({color:"#ffffff"}).catch(()=>{})}).catch(()=>{});import("@capacitor/app").then(({App})=>App.addListener("backButton",()=>{if(!$("auth").hidden)App.exitApp();else show("dashboard")})).catch(()=>{})}
