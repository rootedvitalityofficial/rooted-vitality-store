/* ============================================================
   Rooted Vitality Co. — site.js
   SITE_CONFIG is the single source of truth for checkout URLs,
   affiliate links, the official email, and the demo video slot.
   Fill these in with your real Gumroad / Payhip / affiliate URLs.
   ============================================================ */
const SITE_CONFIG = {
  brandName: "Rooted Vitality Co.",
  officialEmail: "hello@rootedvitality.store",
  domain: "https://www.rootedvitality.store",
  // ---- Checkout / product URLs (replace placeholders with your real links) ----
  // Fill with your live Gumroad / Payhip (USD/GBP) links. No medical or price
  // claims are hardcoded. Leave blank to fall back to /gut-reset/.
  checkout: {
    freebie:     "https://rootedvital.gumroad.com/l/3-day-meal-map", // $0 Free 3-Day Meal Map — Gumroad $0 checkout (captures buyer email = the customer data we need)
    mealMap14:  "https://rootedvital.gumroad.com/l/14-day-meal-map" // $12 14-Day Meal Map — live Gumroad product (global USD only; MoR handles local currency)
  },
  // ---- Affiliate links (FTC: disclosed on /essentials) ----
  affiliate: {
    probiotics:   "", // your affiliate link
    magnesium:    "https://nervesana.com/en/nervesana-pdp-fe#aff=Kaplesh", // NerveSana — magnesium bisglycinate nerve formula (Digistore24, aff=Kaplesh)
    cleanPantry:  "https://www.advancedbionutritionals.com/DS24/Pep-Tonic/First-Anti-Aging-Drink/HD.htm#aff=Kaplesh", // Pep Tonic — 50+ superfood drink w/ prebiotics (Digistore24, aff=Kaplesh)
    glucosana:    "https://myglucosana.com/en/glucosana-pdp-fe#aff=Kaplesh", // Glucosana — blood-sugar / metabolic support (Digistore24, aff=Kaplesh)
    collagen:     "https://www.advancedbionutritionals.com/DS24/Collagen/This-Simple-10-Second-Kitchen-Test/HD.htm#aff=Kaplesh" // Advanced Collagen Plus — collagen peptides (Digistore24, aff=Kaplesh)
  },
  // ---- 30-second demo video (leave "" to show a styled placeholder) ----
  demoVideoUrl: "/assets/img/demo.mp4" // Rooted Vitality brand demo — Ken Burns slideshow + voiceover (built 2026-12)
};

/* ---- Helpers ---- */
function getMarket(){
  try { return localStorage.getItem("rv_market") || "global"; } catch(e){ return "global"; }
}
function cfgCheckout(key, market){
  // Global USD only — single checkout slot per product (SSOT 2026-12-23).
  var c = SITE_CONFIG.checkout;
  var url = c[key];
  return (url && url.trim()) ? url : "/gut-reset/";
}
function applyCheckout(){
  document.querySelectorAll("[data-checkout]").forEach(function(a){
    a.href = cfgCheckout(a.dataset.checkout);
  });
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
  }catch(e){ /* user cancelled */ }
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

/* ---- Demo video modal ---- */
function openVideoModal(url){
  var m = document.getElementById("rv-video-modal");
  if(!m){
    m = document.createElement("div"); m.id = "rv-video-modal"; m.className = "video-modal";
    m.innerHTML = '<div class="video-modal__box"><button class="video-modal__close" type="button" aria-label="Close">×</button><div id="rv-video-body"></div></div>';
    document.body.appendChild(m);
    m.addEventListener("click", function(e){ if(e.target === m || e.target.classList.contains("video-modal__close")) closeVideoModal(); });
    document.addEventListener("keydown", function(e){ if(e.key === "Escape") closeVideoModal(); });
  }
  var body = m.querySelector("#rv-video-body");
  if(url && url.trim()){
    var yt = url.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]+)/);
    if(yt){ body.innerHTML = '<iframe src="https://www.youtube.com/embed/'+yt[1]+'?rel=0&autoplay=1" title="Rooted Vitality demo" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>'; }
    else if(/\.mp4($|\?)/.test(url)){ body.innerHTML = '<video src="'+url+'" controls autoplay playsinline></video>'; }
    else { body.innerHTML = '<iframe src="'+url+'" title="Rooted Vitality demo" allowfullscreen></iframe>'; }
  } else {
    body.innerHTML = '<img src="/assets/img/ingredients.jpg" alt="" style="width:100%;display:block"/>'+
      '<div class="video-modal__cap"><h3 style="margin:.2em 0">Our 30-second demo is on the way</h3>'+
      '<p class="muted">Meanwhile, grab the free 3-Day Meal Map — 3 days of done-for-you meals, a clean-label grocery list, and a printable plan. $0, no card.</p>'+
      '<a class="btn btn-primary" href="/gut-reset/">Get the free Meal Map</a></div>';
  }
  m.classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeVideoModal(){
  var m = document.getElementById("rv-video-modal");
  if(m){ m.classList.remove("open"); document.body.style.overflow = ""; }
}

/* ---- Header scroll state + mobile nav ---- */
document.addEventListener("DOMContentLoaded", function(){
  const header = document.querySelector(".site-header");
  const onScroll = ()=> header && header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll(); window.addEventListener("scroll", onScroll, {passive:true});

  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if(toggle && links){ toggle.addEventListener("click", ()=> links.classList.toggle("open")); }

  /* ---- Scroll reveal ---- */
  /* Uses a MutationObserver so dynamically-injected .reveal nodes (e.g. the
     gut-quiz questions added by tools.js) also get observed and revealed. */
  if("IntersectionObserver" in window){
    const io = new IntersectionObserver((entries)=>{
      entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("is-visible"); io.unobserve(e.target); } });
    }, {threshold:.14});
    const observeReveals = ()=> document.querySelectorAll(".reveal:not(.is-visible)").forEach(el=>io.observe(el));
    observeReveals();
    const mo = new MutationObserver((muts)=>{
      let added=false;
      for(const m of muts){ if(m.addedNodes && m.addedNodes.length){ added=true; break; } }
      if(added) observeReveals();
    });
    mo.observe(document.documentElement, { childList:true, subtree:true });
  } else {
    document.querySelectorAll(".reveal").forEach(el=>el.classList.add("is-visible"));
  }

  /* ---- Sticky mobile CTA ---- */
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

  /* ---- FAQ accordions ---- */
  document.querySelectorAll(".faq-q").forEach(q=>{
    q.addEventListener("click", ()=>{
      const item = q.closest(".faq-item");
      item.classList.toggle("open");
      const a = item.querySelector(".faq-a");
      a.style.maxHeight = item.classList.contains("open") ? a.scrollHeight+"px" : null;
    });
  });

  /* ---- SITE_CONFIG-driven links ---- */
  document.querySelectorAll("[data-checkout]").forEach(a=>{ a.href = cfgCheckout(a.dataset.checkout); });
  document.querySelectorAll("[data-affiliate]").forEach(a=>{
    const u = SITE_CONFIG.affiliate[a.dataset.affiliate];
    if(u && u.trim()){
      a.href = u;
      a.target = "_blank";
      a.rel = "sponsored noopener nofollow";
    } else {
      a.addEventListener("click", e=>{
        e.preventDefault();
        toast("Live pricing link lands shortly — meanwhile, start free.");
      });
    }
  });
  const y = document.getElementById("year"); if(y) y.textContent = new Date().getFullYear();

  /* ---- Demo video slot (always shows a poster + play; embeds when URL is set) ---- */
  const slot = document.querySelector("[data-video-slot]");
  if(slot){
    slot.innerHTML =
      '<button class="video-play" type="button" aria-label="Play demo video"><svg viewBox="0 0 24 24" width="30" height="30" fill="#2F4F3B"><path d="M8 5v14l11-7z"/></svg></button>'+
      '<div class="video-cap"><p class="eyebrow">Watch · 30 sec</p><h3>See the 3-Day Meal Map in action</h3></div>';
    slot.style.backgroundImage = "linear-gradient(rgba(34,48,42,.42),rgba(34,48,42,.42)), url('/assets/img/ingredients.jpg')";
    slot.addEventListener("click", function(){ openVideoModal(SITE_CONFIG.demoVideoUrl); });
  }
});

/* ===== Privacy-first email capture + lead magnet ===== */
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
        '<div><h3 class="lead-title">Get the free 3-Day Meal Map</h3>'+
        '<p class="lead-sub">3 days of done-for-you meals, a clean-label grocery list, and a printable plan. $0. No card.</p></div>'+
      '</div>'+
      '<form class="lead-form" novalidate>'+
        '<label class="sr-only" for="lead-email">Your email</label>'+
        '<input type="email" id="lead-email" placeholder="you@email.com" autocomplete="email" required />'+
        '<button class="btn btn-primary" type="submit">Save my email in this browser</button>'+
      '</form>'+
      '<p class="lead-privacy"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6l7-3Z"/></svg> Private by design: your email is saved only in this browser. Nothing is uploaded — this site has no email-list backend, no newsletter is ever sent, and submitting this form sends nothing to anyone.</p>';
  },
  done: function(){
    var mailto = "mailto:hello@rootedvitality.store?subject=" + encodeURIComponent("My free 3-Day Meal Map") + "&body=" + encodeURIComponent("Hi! Please send my free 3-Day Meal Map. Thank you — Rooted Vitality Co.");
    return ''+
      '<div class="lead-done">'+
        '<p class="lead-done-msg"><b>Saved in this browser only — nothing was sent to anyone.</b> This site has no email backend, so this step cannot send any message or newsletter.</p>'+
        '<p class="lead-done-msg" style="margin:.3em 0 .8em">Three swaps to start now:</p>'+
        '<ul class="lead-swaps">'+
          '<li><b>Swap refined wheat flour →</b> whole oats or sorghum (jowar) for steadier energy.</li>'+
          '<li><b>Swap sugary drinks →</b> water with chia or psyllium (isabgol) for gentle fibre.</li>'+
          '<li><b>Swap fried snacks →</b> roasted makhana or steamed veg to calm bloating.</li>'+
        '</ul>'+

        '<div class="tool-actions" style="margin-top:14px">'+
          '<a class="btn btn-gold" href="'+mailto+'">Open a pre-filled email draft (sends only when you press send)</a>'+
          '<a class="btn btn-ghost" href="/gut-reset/">Get the free Meal Map — no email needed</a>'+
        '</div>'+
        '<p class="lead-done-msg" style="font-size:.85rem;margin-top:10px">The draft button opens your own email app — it sends only when you press send yourself, and delivery then depends on your mail provider. No email is needed for the Meal Map itself.</p>'+
        '<p style="margin:10px 0 0"><a href="#" id="lead-forget" class="muted" style="font-size:.85rem">Delete the saved email from this browser</a></p>'+
      '</div>';
  },
  wireForm: function(el){
    var form = el.querySelector("form.lead-form");
    if(!form) return;
    form.addEventListener("submit", function(ev){
      ev.preventDefault();
      var input = form.querySelector('input[type="email"]');
      var email = (input.value || "").trim();
      if(!email || email.indexOf("@") < 1){ input.focus(); input.classList.add("invalid"); return; }
      EmailLead.save(email);
      el.innerHTML = EmailLead.done();
      EmailLead.wireDone(el);
      if(el.scrollIntoView) el.scrollIntoView({ behavior:"smooth", block:"center" });
    });
  },
  wireDone: function(el){
    var f = el.querySelector("#lead-forget");
    if(f) f.addEventListener("click", function(ev){
      ev.preventDefault();
      EmailLead.forget();
      el.innerHTML = EmailLead.form();
      EmailLead.wireForm(el);
    });
  },
  forget: function(){
    try { localStorage.removeItem(this.KEY); } catch(e){}
  },
  render: function(el){
    if(!el) return;
    el.classList.add("lead-card");
    if(el.dataset.leadReady) return;
    el.dataset.leadReady = "1";
    if(this.already()){ el.innerHTML = this.done(); this.wireDone(el); return; }
    el.innerHTML = this.form();
    this.wireForm(el);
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
  // Initialize PageFind search UI if a #search container exists on this page
  if (window.PagefindUI && document.getElementById('search')) {
    try { new window.PagefindUI({ element: "#search", showSubResults: true }); }
    catch (e) { console.warn('PageFind init failed:', e); }
  }
});

// Register the PWA service worker (offline support via Workbox)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function (e) {
      console.warn('Service worker registration failed:', e);
    });
  });
}
