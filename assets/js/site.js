/* ============================================================
   Rooted Vitality Co. — site.js
   SITE_CONFIG is the single source of truth for checkout URLs,
   affiliate links, the official email, and the demo video slot.
   Fill these in with your real Gumroad / Payhip / affiliate URLs.
   ============================================================ */
const SITE_CONFIG = {
  brandName: "Rooted Vitality Co.",
  officialEmail: "hello@rootedvitality.store",
  domain: "https://rootedvitality.store",
  // ---- Checkout / product URLs (replace placeholders with your real links) ----
  checkout: {
    freebie:     "", // e.g. "https://payhip.com/rootedvitality/freebie-cheat-sheet"
    gutReset19:  "", // e.g. "https://payhip.com/rootedvitality/gut-reset-starter"
    gutReset39:  ""  // e.g. "https://payhip.com/rootedvitality/gut-reset-complete"
  },
  // ---- Affiliate links (FTC: disclosed on /essentials) ----
  affiliate: {
    probiotics:   "", // your affiliate link
    magnesium:    "",
    cleanPantry:  ""
  },
  // ---- 30-second demo video (leave "" to show a styled placeholder) ----
  demoVideoUrl: "" // e.g. "https://www.youtube.com/embed/XXXXXXXXXXX"
};

/* ---- Helpers ---- */
function cfgCheckout(key){
  const u = SITE_CONFIG.checkout[key];
  return (u && u.trim()) ? u : "/gut-reset/";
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

/* ---- Header scroll state + mobile nav ---- */
document.addEventListener("DOMContentLoaded", function(){
  const header = document.querySelector(".site-header");
  const onScroll = ()=> header && header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll(); window.addEventListener("scroll", onScroll, {passive:true});

  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if(toggle && links){ toggle.addEventListener("click", ()=> links.classList.toggle("open")); }

  /* ---- Scroll reveal ---- */
  const revs = document.querySelectorAll(".reveal");
  if("IntersectionObserver" in window){
    const io = new IntersectionObserver((entries)=>{
      entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("is-visible"); io.unobserve(e.target); } });
    }, {threshold:.14});
    revs.forEach(el=>io.observe(el));
  } else { revs.forEach(el=>el.classList.add("is-visible")); }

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
    if(u && u.trim()) a.href = u;
  });
  const y = document.getElementById("year"); if(y) y.textContent = new Date().getFullYear();

  /* ---- Demo video slot ---- */
  const slot = document.querySelector("[data-video-slot]");
  if(slot && SITE_CONFIG.demoVideoUrl){
    const u = SITE_CONFIG.demoVideoUrl;
    const yt = u.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]+)/);
    if(yt){ slot.innerHTML = '<iframe src="https://www.youtube.com/embed/'+yt[1]+'?rel=0" title="Rooted Vitality 30s demo" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>'; }
    else if(/\.mp4($|\?)/.test(u)){ slot.innerHTML = '<video src="'+u+'" controls playsinline></video>'; }
    else { slot.innerHTML = '<iframe src="'+u+'" title="Rooted Vitality 30s demo" allowfullscreen></iframe>'; }
  }
});
