const SITE_CONFIG = {
brandName: "Rooted Vitality Co.",
officialEmail: "hello@rootedvitality.store",
domain: "https://rootedvitality.store",
checkout: {
freebie:     "",
gutReset19:  "",
gutReset39:  "",
india: {
enabled: false,
gutReset19: "",
gutReset39: "",
note: "Local INR / UPI payment is coming soon. Email hello@rootedvitality.store to be notified, or grab the free cheat sheet now."
}
},
affiliate: {
probiotics:   "",
magnesium:    "",
cleanPantry:  ""
},
demoVideoUrl: ""
};
function getMarket(){
try { return localStorage.getItem("rv_market") || "global"; } catch(e){ return "global"; }
}
function cfgCheckout(key, market){
market = market || getMarket();
var c = SITE_CONFIG.checkout;
if(market === "india"){
var i = c.india || {};
var u = i[key];
if(i.enabled && u && u.trim()) return u;
return "/gut-reset/";
}
var url = c[key];
return (url && url.trim()) ? url : "/gut-reset/";
}
function applyCheckout(){
var market = getMarket();
document.querySelectorAll("[data-checkout]").forEach(function(a){
a.href = cfgCheckout(a.dataset.checkout, market);
});
var note = document.querySelector("[data-india-note]");
if(note){ note.hidden = (market !== "india"); }
}
function toast(msg){
let t = document.getElementById("rv-toast");
if(!t){ t = document.createElement("div"); t.id="rv-toast"; t.className="toast"; document.body.appendChild(t); }
t.textContent = msg; t.classList.add("show");
clearTimeout(t._t); t._t = setTimeout(()=>t.classList.remove("show"), 2200);
}
async function shareCard(title, text){
const payload = { title: SITE_CONFIG.brandName+" — "+title, text, url: location.href };
try{
if(navigator.share){ await navigator.share(payload); return; }
}catch(e){  }
try{
await navigator.clipboard.writeText(text+"\n"+payload.url);
toast("Copied to clipboard — paste anywhere!");
}catch(e){
toast("Copy not supported — long-press to select.");
}
}
function saveLocal(key, obj){
try{ localStorage.setItem("rv_"+key, JSON.stringify({t:Date.now(), d:obj})); return true; }catch(e){ return false; }
}
document.addEventListener("DOMContentLoaded", function(){
const header = document.querySelector(".site-header");
const onScroll = ()=> header && header.classList.toggle("is-scrolled", window.scrollY > 8);
onScroll(); window.addEventListener("scroll", onScroll, {passive:true});
const toggle = document.querySelector(".nav-toggle");
const links = document.querySelector(".nav-links");
if(toggle && links){ toggle.addEventListener("click", ()=> links.classList.toggle("open")); }
const revs = document.querySelectorAll(".reveal");
if("IntersectionObserver" in window){
const io = new IntersectionObserver((entries)=>{
entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("is-visible"); io.unobserve(e.target); } });
}, {threshold:.14});
revs.forEach(el=>io.observe(el));
} else { revs.forEach(el=>el.classList.add("is-visible")); }
const cta = document.querySelector(".sticky-cta");
if(cta){
const showAt = document.querySelector("[data-cta-trigger]");
if(showAt){
const so = new IntersectionObserver((es)=>{
es.forEach(e=> cta.classList.toggle("show", !e.isIntersecting && e.boundingClientRect.top < 0));
}, {threshold:0});
so.observe(showAt);
} else { cta.classList.add("show"); }
}
document.querySelectorAll(".faq-q").forEach(q=>{
q.addEventListener("click", ()=>{
const item = q.closest(".faq-item");
item.classList.toggle("open");
const a = item.querySelector(".faq-a");
a.style.maxHeight = item.classList.contains("open") ? a.scrollHeight+"px" : null;
});
});
document.querySelectorAll("[data-checkout]").forEach(a=>{ a.href = cfgCheckout(a.dataset.checkout); });
document.querySelectorAll("[data-affiliate]").forEach(a=>{
const u = SITE_CONFIG.affiliate[a.dataset.affiliate];
if(u && u.trim()) a.href = u;
});
const y = document.getElementById("year"); if(y) y.textContent = new Date().getFullYear();
const slot = document.querySelector("[data-video-slot]");
if(slot && SITE_CONFIG.demoVideoUrl){
const u = SITE_CONFIG.demoVideoUrl;
const yt = u.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]+)/);
if(yt){ slot.innerHTML = '<iframe src="https://www.youtube.com/embed/'+yt[1]+'?rel=0" title="Rooted Vitality 30s demo" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>'; }
else if(/\.mp4($|\?)/.test(u)){ slot.innerHTML = '<video src="'+u+'" controls playsinline></video>'; }
else { slot.innerHTML = '<iframe src="'+u+'" title="Rooted Vitality 30s demo" allowfullscreen></iframe>'; }
}
});
var EmailLead = {
KEY: "rv_email_capture",
already: function(){
try { return !!localStorage.getItem(this.KEY); } catch(e){ return false; }
},
save: function(email){
try { localStorage.setItem(this.KEY, JSON.stringify({ email: email, ts: Date.now() })); } catch(e){}
},
form: function(){
return ''+
'<div class="lead-head">'+
'<svg class="lead-ico" viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="18" stroke="#2F4F3B" stroke-width="2"/><path d="M20 29V15" stroke="#2F4F3B" stroke-width="2" stroke-linecap="round"/><path d="M20 21c-5 0-8-3.5-8-8 4.5 0 8 3 8 8Z" fill="#2F4F3B"/><path d="M20 18c5 0 8-3.5 8-8-4.5 0-8 3-8 8Z" fill="#C78933"/></svg>'+
'<div><h3 class="lead-title">Get the free Gut &amp; Fiber Swap Cheat Sheet</h3>'+
'<p class="lead-sub">12 clean-label swaps (global + India staples) and a gentle 3-day reset. $0. No card.</p></div>'+
'</div>'+
'<form class="lead-form" novalidate>'+
'<label class="sr-only" for="lead-email">Your email</label>'+
'<input type="email" id="lead-email" placeholder="you@email.com" autocomplete="email" required />'+
'<button class="btn btn-primary" type="submit">Send my free sheet</button>'+
'</form>'+
'<label class="lead-consent"><input type="checkbox" checked /> I\'d like calm gut tips by email. Easy unsubscribe.</label>'+
'<p class="lead-privacy"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6l7-3Z"/></svg> Private by design: your email is saved only in this browser until you choose to email us. Nothing is uploaded.</p>';
},
done: function(){
var mailto = "mailto:hello@rootedvitality.store?subject=" + encodeURIComponent("My free Gut & Fiber Swap Cheat Sheet") + "&body=" + encodeURIComponent("Hi! Please send my free Gut & Fiber Swap Cheat Sheet. Thank you — Rooted Vitality Co.");
return ''+
'<div class="lead-done">'+
'<p class="lead-done-msg">You\'re in! Three swaps to start now:</p>'+
'<ul class="lead-swaps">'+
'<li><b>Swap refined wheat flour →</b> whole oats or sorghum (jowar) for steadier energy.</li>'+
'<li><b>Swap sugary drinks →</b> water with chia or psyllium (isabgol) for gentle fibre.</li>'+
'<li><b>Swap fried snacks →</b> roasted makhana or steamed veg to calm bloating.</li>'+
'</ul>'+
'<div class="lead-code">Use code <b>RVFRIEND10</b> for 10% off the Gut Reset Kit.</div>'+
'<div class="tool-actions" style="margin-top:14px">'+
'<a class="btn btn-gold" href="'+mailto+'">Email me the full sheet</a>'+
'<a class="btn btn-ghost" href="/gut-reset/">Get the full kit</a>'+
'</div>'+
'</div>';
},
render: function(el){
if(!el) return;
el.classList.add("lead-card");
if(el.dataset.leadReady) return;
el.dataset.leadReady = "1";
if(this.already()){ el.innerHTML = this.done(); return; }
el.innerHTML = this.form();
var form = el.querySelector("form.lead-form");
if(form){
form.addEventListener("submit", function(ev){
ev.preventDefault();
var input = form.querySelector('input[type="email"]');
var email = (input.value || "").trim();
if(!email || email.indexOf("@") < 1){ input.focus(); input.classList.add("invalid"); return; }
EmailLead.save(email);
el.innerHTML = EmailLead.done();
if(el.scrollIntoView) el.scrollIntoView({ behavior:"smooth", block:"center" });
});
}
}
};
function showLead(el){
if(!el) return;
if(el.hasAttribute("hidden")) el.removeAttribute("hidden");
EmailLead.render(el);
}
function mountAllLeads(){
document.querySelectorAll("[data-lead-autoload]").forEach(function(n){ showLead(n); });
}
function initMarketSwitch(){
var sw = document.querySelector("[data-market-switch]");
if(!sw) return;
var market = getMarket();
sw.querySelectorAll("button[data-market]").forEach(function(b){
b.classList.toggle("active", b.getAttribute("data-market") === market);
b.addEventListener("click", function(){
try { localStorage.setItem("rv_market", b.getAttribute("data-market")); } catch(e){}
sw.querySelectorAll("button[data-market]").forEach(function(x){ x.classList.remove("active"); });
b.classList.add("active");
applyCheckout();
});
});
}
window.RV = { showLead: showLead, applyCheckout: applyCheckout, cfgCheckout: cfgCheckout };
document.addEventListener("DOMContentLoaded", function(){
try { applyCheckout(); } catch(e){}
try { mountAllLeads(); } catch(e){}
try { initMarketSwitch(); } catch(e){}
});