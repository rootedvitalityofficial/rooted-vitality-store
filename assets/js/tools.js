/* ============================================================
   Rooted Vitality Co. — tools.js
   Ingredient Label Scanner · Gut Trigger Quiz · Bloating Timer
   All processing is 100% client-side. No personal health data
   leaves the browser. This is an educational heuristic tool, not
   a medical device or diagnostic. See disclaimers in the UI.
   ============================================================ */
(function(){
  "use strict";

  /* ---------------- Ingredient knowledge base ---------------- */
  // sev: "bad" | "warn" | "ok"   (ok = clean / preferred)
  const DB = [
    // Industrial / seed oils
    ["soybean oil","bad","Industrial seed oil linked to omega-6 overload."],
    ["canola oil","bad","Refined seed oil; easy to overconsume."],
    ["rapeseed oil","bad","Refined seed oil."],
    ["sunflower oil","bad","High-linoleic seed oil when refined."],
    ["safflower oil","bad","Refined seed oil."],
    ["corn oil","bad","Refined seed oil."],
    ["cottonseed oil","bad","Refined seed oil, often heavily processed."],
    ["grapeseed oil","bad","Refined seed oil."],
    ["rice bran oil","bad","Refined seed oil."],
    ["palm kernel oil","bad","Saturated, highly processed fat."],
    ["palm oil","warn","Saturated fat; watch total intake."],
    ["partially hydrogenated","bad","Source of artificial trans fat."],
    // Preferred fats (ok)
    ["olive oil","ok","Extra-virgin olive oil is a preferred fat."],
    ["avocado oil","ok","A stable, gut-friendly fat."],
    ["coconut oil","ok","Use in moderation."],
    ["cocoa butter","ok","Preferred fat source."],
    // Added sugars
    ["high fructose corn syrup","bad","Concentrated added sugar."],
    ["corn syrup","bad","Added sugar."],
    ["fructose","bad","Added fruit sugar when isolated."],
    ["dextrose","bad","Added sugar (glucose)."],
    ["maltose","bad","Added sugar."],
    ["glucose syrup","bad","Added sugar."],
    ["maltodextrin","bad","Fast-absorbing starch; spikes blood sugar."],
    ["cane sugar","bad","Added sugar."],
    ["sucrose","bad","Table sugar (added)."],
    ["brown rice syrup","bad","Added sweetener, arsenic-risk concern."],
    ["agave nectar","bad","High in fructose."],
    ["evaporated cane juice","bad","Added sugar by another name."],
    // Artificial sweeteners
    ["aspartame","bad","Artificial sweetener; avoid if sensitive."],
    ["sucralose","bad","Artificial sweetener; may alter gut flora."],
    ["saccharin","bad","Artificial sweetener."],
    ["acesulfame","bad","Artificial sweetener (acesulfame K)."],
    ["acesulfame potassium","bad","Artificial sweetener."],
    ["neotame","bad","Artificial sweetener."],
    ["advantame","bad","Artificial sweetener."],
    // Flavour / enhancers
    ["monosodium glutamate","bad","MSG flavour enhancer."],
    ["msg","bad","MSG flavour enhancer."],
    ["natural flavour","warn","Vague; can hide sugars/oils."],
    ["artificial flavour","bad","Synthetic flavouring."],
    ["artificial color","bad","Synthetic dye."],
    ["red 40","bad","Synthetic dye."],
    ["yellow 5","bad","Synthetic dye."],
    ["yellow 6","bad","Synthetic dye."],
    ["blue 1","bad","Synthetic dye."],
    ["caramel color","warn","Often derived from processed sugars."],
    ["titanium dioxide","warn","Whitening agent; minimising is wise."],
    // Preservatives
    ["bha","bad","Preservative; avoid high intake."],
    ["bht","bad","Preservative; avoid high intake."],
    ["tbhq","bad","Preservative in processed oils."],
    ["tert-butylhydroquinone","bad","Preservative in processed oils."],
    ["sodium benzoate","warn","Preservative; mild concern."],
    ["potassium sorbate","warn","Preservative; mild concern."],
    ["sodium nitrite","bad","Cured-meat preservative."],
    ["sodium nitrate","bad","Cured-meat preservative."],
    // Emulsifiers / gums
    ["carrageenan","bad","Emulsifier linked to gut irritation."],
    ["polysorbate 80","bad","Emulsifier; may disrupt gut barrier."],
    ["carboxymethyl cellulose","bad","Emulsifier (CMC)."],
    ["sodium cmc","bad","Emulsifier (CMC)."],
    ["guar gum","warn","Generally mild emulsifier."],
    ["xanthan gum","warn","Generally mild emulsifier."],
    ["locust bean gum","warn","Generally mild emulsifier."],
    ["gellan gum","warn","Generally mild emulsifier."],
    ["soy lecithin","warn","Emulsifier; usually mild."],
    ["sunflower lecithin","warn","Emulsifier; usually mild."],
    // Gut-friendly positives
    ["psyllium","ok","Soluble fibre that supports regularity."],
    ["inulin","ok","Prebiotic fibre (start small)."],
    ["chia","ok","Omega-3 + fibre."],
    ["flaxseed","ok","Omega-3 + fibre."],
    ["apple cider vinegar","ok","May support glycemic response."],
    ["spirulina","ok","Nutrient-dense algae."],
    ["probiotic","ok","Live cultures support the gut."],
    ["fibre","ok","Dietary fibre is gut-friendly."],
    ["fiber","ok","Dietary fibre is gut-friendly."]
  ];

  /* ---------------- Sage Scanner ---------------- */
  function initScanner(){
    const box = document.getElementById("sage-input");
    if(!box) return;
    const go = document.getElementById("sage-go");
    const out = document.getElementById("sage-result");
    const chips = document.querySelector(".sage-chips");

    const samples = ["Enriched wheat flour, soybean oil, high fructose corn syrup, salt, natural flavour, sucralose, carrageenan, BHT.",
                     "Organic oats, olive oil, psyllium, sea salt, apple cider vinegar, chia."];
    if(chips){
      chips.innerHTML = "";
      samples.forEach((s,i)=>{
        const b=document.createElement("button"); b.type="button"; b.className="chip";
        b.textContent = i===0 ? "Paste a processed label" : "Paste a clean label";
        b.addEventListener("click",()=>{ box.value=s; analyze(); });
        chips.appendChild(b);
      });
    }

    function analyze(){
      const raw = (box.value||"").toLowerCase();
      if(raw.trim().length < 4){ out.innerHTML = '<p class="muted">Paste an ingredient list to begin.</p>'; return; }
      const found = [];
      DB.forEach(([name,sev,note])=>{
        if(raw.includes(name)) found.push({name,sev,note});
      });
      let score = 100;
      found.forEach(f=>{ if(f.sev==="bad") score-=16; else if(f.sev==="warn") score-=7; });
      score = Math.max(0, score);
      let verdict, cls;
      if(score>=80){ verdict="Looks Clean"; cls="ok"; }
      else if(score>=50){ verdict="Mostly Clean — a few notes"; cls="warn"; }
      else { verdict="Highly Processed — use caution"; cls="bad"; }

      const order={bad:0,warn:1,ok:2};
      found.sort((a,b)=>order[a.sev]-order[b.sev]);
      const rows = found.length
        ? found.map(f=>'<li><span>'+escapeHtml(f.name)+'<br><span class="muted" style="font-size:.82rem">'+escapeHtml(f.note)+'</span></span><span class="tag tag-'+f.sev+'">'+(f.sev==="bad"?"avoid":f.sev==="warn"?"limit":"good")+'</span></li>').join("")
        : '<li><span>No flagged ingredients matched our database.</span><span class="tag tag-ok">good</span></li>';

      out.className = "result "+cls;
      out.innerHTML =
        '<div class="score-ring"><div class="score-num">'+score+'<span style="font-size:1rem;color:var(--muted)">/100</span></div>'+
        '<div><strong style="font-family:var(--serif);font-size:1.3rem;color:var(--deep-sage)">'+verdict+'</strong>'+
        '<p class="muted" style="margin:.2em 0 0">We scanned <b>'+(box.value.split(",").filter(Boolean).length||1)+'</b> items against our clean-label database.</p></div></div>'+
        '<ul class="flag-list">'+rows+'</ul>'+
        '<p class="muted" style="font-size:.8rem;margin-top:14px">Educational heuristic only — not medical advice. Results depend on the label you pasted.</p>'+
        '<div class="tool-actions"><button class="btn btn-gold btn-sm" id="sage-save">Save my scan</button>'+
        '<button class="btn btn-ghost btn-sm" id="sage-share">Share result</button></div>';

      document.getElementById("sage-save").addEventListener("click",()=>{
        saveLocal("sage_scan",{score,verdict,found:found.map(f=>f.name)});
        toast("Scan saved on this device");
      });
      document.getElementById("sage-share").addEventListener("click",()=>{
        const txt = SITE_CONFIG.brandName+" Ingredient Scan → "+verdict+" ("+score+"/100). Check your labels at "+SITE_CONFIG.domain;
        shareCard("Ingredient Label Scan", txt);
      });
      if(window.RV && window.RV.showLead){ const sl=document.getElementById("sage-lead"); if(sl) window.RV.showLead(sl); }
    }
    if(go) go.addEventListener("click", analyze);
    box.addEventListener("input", ()=>{ if(out.dataset.live) analyze(); });
  }

  /* ---------------- Gut Trigger Quiz ---------------- */
  const QUIZ = [
    {q:"How often do you feel bloated, gassy, or heavy after eating?",
     o:[["Rarely — my digestion is steady",0],["A few times a week",1],["Most days",2],["Daily, and it's exhausting",3]]},
    {q:"What's your #1 gut goal right now?",
     o:[["Just stop the bloating",1],["Steady energy, fewer sugar crashes",2],["Calmer digestion + mood",2],["All of the above",3]]},
    {q:"When you read a food label, how confident are you?",
     o:[["Confident — I know what to avoid",0],["Sort of — I recognize a few names",1],["Not sure what's bad",2],["I skip labels entirely",3]]},
    {q:"Have you tried a gut supplement or plan before?",
     o:[["Yes, and it actually worked",0],["Yes, but it didn't stick",2],["No, but I'm curious",2],["No, and I'm skeptical",3]]}
  ];
  function initQuiz(){
    const form = document.getElementById("gut-quiz");
    if(!form) return;
    const wrap = document.getElementById("quiz-questions");
    wrap.innerHTML = QUIZ.map((item,qi)=>
      '<div class="quiz-q reveal"><p class="q">'+(qi+1)+'. '+escapeHtml(item.q)+'</p>'+
      item.o.map((opt,oi)=>
        '<label class="opt"><input type="radio" name="q'+qi+'" value="'+oi+'"><span>'+escapeHtml(opt[0])+'</span></label>'
      ).join("")+'</div>'
    ).join("");

    form.addEventListener("submit",(e)=>{
      e.preventDefault();
      let total=0, picks=[];
      for(let i=0;i<QUIZ.length;i++){
        const sel=form.querySelector('input[name="q'+i+'"]:checked');
        if(!sel){ toast("Please answer question "+(i+1)); return; }
        const v=+sel.value; total+=v; picks.push(QUIZ[i].o[v][0]);
      }
      const kit = total>=7;
      const rec = kit
        ? {title:"Your gut likely needs a system, not another guess.", plan:"14-Day Meal Map", price:"$12",
           body:"Based on your answers, random tweaks probably won't stick. The 14-Day Meal Map gives you a staged meal framework, a clean-label grocery list, and the label scanner to decode any product in seconds."}
        : {title:"Start simple — you don't need the full kit yet.", plan:"Free 3-Day Meal Map", price:"$0",
           body:"You're closer than you think. Grab the free 3-Day Meal Map: 3 days of done-for-you meals, a clean-label grocery list, and a printable plan. Upgrade to the 14-Day Meal Map only when you're ready."};
      const res = document.getElementById("quiz-result");
      res.innerHTML =
        '<h3>'+escapeHtml(rec.title)+'</h3>'+
        '<p>'+escapeHtml(rec.body)+'</p>'+
        '<div class="tool-actions">'+
        '<a class="btn btn-gold" href="'+cfgCheckout(kit?"mealMap14":"freebie")+'">Get the '+escapeHtml(rec.plan)+' ('+rec.price+')</a>'+
        '<button class="btn btn-ghost" id="quiz-share">Share my result</button></div>';
      res.scrollIntoView({behavior:"smooth",block:"center"});
      document.getElementById("quiz-share").addEventListener("click",()=>{
        const txt = "My Rooted Vitality gut check → recommended: "+rec.plan+" ("+rec.price+"). "+SITE_CONFIG.domain;
        shareCard("Gut Trigger Quiz", txt);
      });
      saveLocal("gut_quiz",{total,kit,picks});
      if(window.RV && window.RV.showLead){ const ql=document.getElementById("quiz-lead"); if(ql) window.RV.showLead(ql); }
    });
  }

  /* ---------------- Bloating Reset Timer ---------------- */
  function initTimer(){
    const root = document.getElementById("bloat-timer");
    if(!root) return;
    const TOTAL=180; // 3 minutes
    const ring = root.querySelector("#timer-ring circle:last-child");
    const num = root.querySelector("#timer-num b");
    const stage = root.querySelector("#timer-stage");
    const startBtn = root.querySelector("#timer-start");
    const resetBtn = root.querySelector("#timer-reset");
    const C = 2*Math.PI*104;
    ring.style.strokeDasharray = C;
    let remaining=TOTAL, running=false, raf=null, last=0, cycle=0;

    function fmt(s){ const m=Math.floor(s/60), ss=s%60; return m+":"+(ss<10?"0":"")+ss; }
    function paint(){
      num.textContent = fmt(remaining);
      ring.style.strokeDashoffset = C*(1-remaining/TOTAL);
      // 4-4-6 breathing cycle (14s)
      const inCycle = cycle % 14;
      stage.textContent = inCycle<4 ? "Breathe in" : inCycle<8 ? "Hold" : "Breathe out";
    }
    function tick(t){
      if(!running) return;
      if(!last) last=t;
      const dt=(t-last)/1000; last=t;
      remaining -= dt; cycle += dt;
      if(remaining<=0){
        remaining=0; running=false; paint();
        stage.textContent="Done";
        const tr=document.getElementById("timer-result");
        if(tr){ tr.hidden=false; tr.className="result ok"; tr.innerHTML='<strong>You completed a 3-minute reset.</strong><p class="muted" style="margin:.3em 0 0">A calmer nervous system helps digestion. Try this after meals when you feel full or tight.</p>'; }
        if(window.RV && window.RV.showLead){ const tl=document.getElementById("timer-lead"); if(tl) window.RV.showLead(tl); }
        toast("Done — notice how you feel."); return;
      }
      paint(); raf=requestAnimationFrame(tick);
    }
    startBtn.addEventListener("click",()=>{
      if(running){ running=false; cancelAnimationFrame(raf); startBtn.textContent="Resume"; return; }
      running=true; last=0; startBtn.textContent="Pause"; raf=requestAnimationFrame(tick);
    });
    resetBtn.addEventListener("click",()=>{
      running=false; cancelAnimationFrame(raf); remaining=TOTAL; cycle=0; paint(); startBtn.textContent="Start";
    });
    paint();
  }

  function escapeHtml(s){ return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  /* ---- Boot ---- */
  document.addEventListener("DOMContentLoaded", function(){
    initScanner();
    initQuiz();
    initTimer();
  });
})();
