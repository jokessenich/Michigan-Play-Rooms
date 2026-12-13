/* Michigan Playrooms "Playroom Visualizer" quiz.
   Any link or button with data-quiz opens it as a popup. A page whose <body> has data-quiz-open opens it on load.
   Steps: favorite room -> setup -> room photo (optional) -> contact -> render.
   Step 1 also offers a quick name-and-phone form for people who would rather just talk.
   Leads go to Formspree before the render is made; renders come from /api/render. */
(function(){
  if (window.__mpQuiz) return; window.__mpQuiz = true;

  var ENDPOINT = 'https://formspree.io/f/xjyvegab';
  var DAILY = 3;
  var LOOKS = [['coastal','Coastal blues'],['peaks','Mountain peaks'],['ribbons','Rainbow ribbons'],['forest','Forest'],['lake','Michigan lake'],['pony','Pastel rainbow']];
  var SHAPES = [['clean','Clean & simple'],['arches','Soft arches'],['flowing','Curvy & flowing'],['geometric','Playful geometric']];
  var SETUPS = [['single','Single Run',12000],['lshape','L-Shape',15000],['double','Clubhouse',17000],['twinclub','Twin Clubhouse',24000]];
  var STEPS = ['look','layout','room','contact'];
  // Opt-in for marketing calls and texts. Unchecked by default and never required: the render works either way.
  var CONSENT = 'Yes, Michigan Playrooms can call and text me at the number above with ideas, offers and updates, including by automated means. Not required to get a render or buy anything. Message and data rates may apply. Reply STOP to opt out.';

  var CSS = '\
.mpq{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(10,16,12,.72);backdrop-filter:blur(4px);opacity:0;transition:opacity .2s}\
.mpq[hidden]{display:none}\
.mpq.on{opacity:1}\
.mpq *{box-sizing:border-box}\
.mpq-card{position:relative;width:100%;max-width:760px;max-height:calc(100dvh - 48px);display:flex;flex-direction:column;background:#F8F2E4;color:#2B2318;border-radius:20px;box-shadow:0 40px 90px -30px rgba(0,0,0,.8);overflow:hidden;font-family:"Karla","Helvetica Neue",Arial,sans-serif;font-size:16.5px;line-height:1.55;transform:translateY(14px) scale(.98);transition:transform .25s cubic-bezier(.34,1.4,.64,1)}\
.mpq.on .mpq-card{transform:none}\
.mpq-top{display:flex;align-items:center;gap:12px;padding:14px 16px 12px;border-bottom:1px solid #E4D8BF;flex:none}\
.mpq-back,.mpq-x{width:40px;height:40px;border-radius:50%;border:1.5px solid #DCCFB6;background:#FFFCF5;color:#1B2A20;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center;flex:none}\
.mpq-back[hidden]{display:grid;visibility:hidden}\
.mpq-prog{flex:1;display:flex;flex-direction:column;gap:6px}\
.mpq-prog span{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#7A6A50}\
.mpq-bar{height:6px;background:#E4D8BF;border-radius:6px;overflow:hidden}\
.mpq-bar i{display:block;height:100%;background:#F0B44C;border-radius:6px;transition:width .3s}\
.mpq-body{overflow-y:auto;padding:22px 22px 24px;flex:1;-webkit-overflow-scrolling:touch}\
.mpq h2{font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-variation-settings:"wdth" 112;font-weight:800;font-size:clamp(23px,3.4vw,30px);letter-spacing:-.022em;line-height:1.08;color:#1B2A20;margin:0}\
.mpq h2:focus{outline:none}\
.mpq .sub{color:#6E6152;margin:8px 0 18px;font-size:15.5px}\
.mpq-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}\
.mpq-grid.g3{grid-template-columns:repeat(3,minmax(0,1fr))}\
.mpq-pick{display:flex;flex-direction:column;gap:7px;padding:6px 6px 10px;border:2px solid #DCCFB6;border-radius:14px;background:#FFFCF5;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:border-color .15s,transform .15s,box-shadow .15s}\
.mpq-pick:hover{border-color:#C9A96A;transform:translateY(-2px)}\
.mpq-pick:focus-visible{outline:2.5px solid #B88A2E;outline-offset:3px}\
.mpq-pick[aria-pressed=true]{border-color:#1B2A20;box-shadow:0 0 0 3px #F0B44C}\
.mpq-pick img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:9px;display:block}\
.mpq-pick b{font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-variation-settings:"wdth" 112;font-size:16px;letter-spacing:-.01em;color:#1B2A20;padding:0 5px;line-height:1.2}\
.mpq-pick small{font-family:"Space Mono",ui-monospace,monospace;font-size:12.5px;color:#3B6045;padding:0 5px}\
.mpq-drop{position:relative;display:grid;place-items:center;aspect-ratio:3/2;border:2px dashed #C9B795;border-radius:14px;background:#EFE6D3;cursor:pointer;text-align:center;padding:18px;overflow:hidden}\
.mpq-drop:hover{border-color:#B88A2E}\
.mpq-drop input{position:absolute;inset:0;opacity:0;cursor:pointer}\
.mpq-drop b{display:block;font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-variation-settings:"wdth" 112;font-size:19px;color:#1B2A20}\
.mpq-drop span{font-size:14.5px;color:#6E6152}\
.mpq-drop img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}\
.mpq-drop .chg{position:absolute;right:10px;bottom:10px;background:rgba(27,42,32,.88);color:#F2E9D7;font-size:13px;font-weight:700;padding:6px 12px;border-radius:100px;pointer-events:none}\
.mpq-row{display:flex;gap:10px;margin-top:18px;flex-wrap:wrap}\
.mpq-btn{flex:1 1 auto;min-height:50px;padding:13px 22px;border-radius:100px;border:0;background:#F0B44C;color:#2A1E08;font:inherit;font-weight:700;font-size:16px;cursor:pointer;text-align:center;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 4px 0 rgba(43,35,24,.18)}\
.mpq-btn:hover{background:#F5C978}\
.mpq-btn:disabled{opacity:.5;cursor:not-allowed}\
.mpq-btn.ghost{background:transparent;box-shadow:inset 0 0 0 2px #C9B795;color:#1B2A20}\
.mpq-btn.ghost:hover{background:#EFE6D3}\
.mpq-quick{margin:18px 0 0;padding-top:14px;border-top:1px solid #E3D6BA;text-align:center;font-size:14.5px;color:#5E5244}\
.mpq-quick a,.mpq-link{color:#1B2A20;font:inherit;font-weight:700;text-decoration:underline;background:none;border:0;padding:0;cursor:pointer}\
.mpq-btn.dark{background:#1B2A20;color:#F2E9D7;box-shadow:none}\
.mpq-btn.dark:hover{background:#243727}\
.mpq-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}\
.mpq-f label{display:block;font-size:13.5px;font-weight:700;color:#5A4E3E}\
.mpq-f label em{font-style:normal;font-weight:500;color:#8A7C66}\
.mpq-f input{display:block;width:100%;margin-top:5px;font:inherit;font-size:16px;color:#2B2318;padding:12px 13px;border:1.5px solid #D6C7A8;border-radius:10px;background:#FFFCF5}\
.mpq-f input:focus{outline:none;border-color:#B88A2E;box-shadow:0 0 0 3px rgba(240,180,76,.35)}\
.mpq-f .bad input{border-color:#C4472F}\
.mpq-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}\
.mpq-err{color:#B23A22;font-weight:700;font-size:15px;margin-top:12px}\
.mpq-fine{font-size:13px;color:#7A6A50;margin-top:12px}\
.mpq-fine a,.mpq-ok a{color:#5A4E3E}\
.mpq-ok{display:flex;gap:10px;align-items:flex-start;margin-top:14px;font-size:13px;line-height:1.45;color:#6E6152;cursor:pointer}\
.mpq-ok input{flex:none;width:20px;height:20px;margin:1px 0 0;accent-color:#1B2A20;cursor:pointer}\
.mpq-wait{text-align:center;padding:40px 6px}\
.mpq-wait .mpq-bar{max-width:380px;margin:24px auto 0;height:8px}\
.mpq-wait .mpq-bar i{transition:width 1s linear}\
.mpq-shot{position:relative;margin:0 0 18px;border-radius:14px;overflow:hidden}\
.mpq-shot img{width:100%;display:block}\
.mpq-shot figcaption{position:absolute;left:12px;bottom:12px;background:rgba(19,30,23,.86);color:#F2E9D7;font-size:12.5px;font-weight:700;padding:5px 11px;border-radius:100px}\
.mpq-price{font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-variation-settings:"wdth" 112;font-weight:800;font-size:clamp(24px,3.4vw,32px);letter-spacing:-.022em;line-height:1.1;color:#1B2A20}\
.mpq-price em{font-style:normal;color:#B5761A}\
.mpq-note{font-size:14px;color:#7A6A50;margin-top:10px}\
@media (max-width:600px){.mpq{padding:0}.mpq-card{max-width:none;max-height:none;height:100dvh;border-radius:0}.mpq-body{padding:18px 16px 26px}.mpq-grid.g3{grid-template-columns:repeat(2,minmax(0,1fr))}.mpq-f{grid-template-columns:1fr}.mpq-pick{padding:5px 5px 9px}.mpq-pick b{font-size:15px}}\
@media (prefers-reduced-motion:reduce){.mpq,.mpq-card,.mpq-pick,.mpq-bar i{transition:none!important}}';

  var S = { step:0, look:'', lines:'arches', layout:'', inspo:null, room:null, leadSent:false, busy:false, name:'', phone:'', email:'', city:'', ok:false };
  var el, body, lastFocus, timer, t0;
  // Umami events (see track.js). Funnel: quiz-step -> quiz-submit -> render-done / render-fail.
  function T(n, d){ try{ if(window.mpTrack) mpTrack(n, d || {}); else if(window.umami) umami.track(n, d || {}); }catch(_){} }

  function h(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function name(list, k){ for(var i=0;i<list.length;i++) if(list[i][0]===k) return list[i][1]; return ''; }
  function price(k){ for(var i=0;i<SETUPS.length;i++) if(SETUPS[i][0]===k) return SETUPS[i][2]; return 0; }
  function money(n){ return '$' + n.toLocaleString('en-US'); }
  function store(k,v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(_){ return null; } }
  function today(){ return new Date().toISOString().slice(0,10); }
  function used(){ var o={}; try{ o=JSON.parse(store('mp-renders')||'{}'); }catch(_){} return o.d===today() ? (o.n||0) : 0; }
  function addUse(){ store('mp-renders', JSON.stringify({ d:today(), n:used()+1 })); }

  function build(){
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div');
    el.className = 'mpq'; el.hidden = true;
    el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Playroom Visualizer');
    el.innerHTML = '<div class="mpq-card"><div class="mpq-top"><button class="mpq-back" type="button" aria-label="Back">&larr;</button><div class="mpq-prog"><span></span><div class="mpq-bar"><i></i></div></div><button class="mpq-x" type="button" aria-label="Close">&times;</button></div><div class="mpq-body"></div></div>';
    document.body.appendChild(el);
    body = el.querySelector('.mpq-body');
    el.querySelector('.mpq-x').onclick = close;
    el.querySelector('.mpq-back').onclick = function(){ if(S.step === -1 && !S.busy){ go(0); return; } if(S.step>0 && S.step<STEPS.length){ go(S.step-1); } else if(S.step>=STEPS.length && !S.busy){ go(0); } };
    el.addEventListener('click', function(e){ if(e.target === el) close(); });
    document.addEventListener('keydown', function(e){
      if(el.hidden) return;
      if(e.key === 'Escape') close();
      if(e.key === 'Tab'){
        var f = el.querySelectorAll('button:not([disabled]),a[href],input:not([tabindex="-1"])'), list=[];
        for(var i=0;i<f.length;i++) if(f[i].offsetParent !== null) list.push(f[i]);
        if(!list.length) return;
        if(e.shiftKey && document.activeElement === list[0]){ e.preventDefault(); list[list.length-1].focus(); }
        else if(!e.shiftKey && document.activeElement === list[list.length-1]){ e.preventDefault(); list[0].focus(); }
      }
    });
  }

  function open(){
    if(!el) build();
    lastFocus = document.activeElement;
    el.hidden = false; document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function(){ el.classList.add('on'); });
    if(S.step === -1){ if(!S.busy) quick(); } else if(!S.busy && S.step < STEPS.length) go(S.step);
  }
  function close(){
    if(!el) return;
    if(!el.hidden) T('quiz-close', { at: S.step === -1 ? 'quick' : S.busy ? 'waiting' : (STEPS[S.step] || 'result') });
    el.classList.remove('on'); document.documentElement.style.overflow = '';
    setTimeout(function(){ el.hidden = true; }, 180);
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function top(n, label){
    var pct = Math.round(Math.min(n, STEPS.length) / STEPS.length * 100);
    el.querySelector('.mpq-prog span').textContent = label;
    el.querySelector('.mpq-bar i').style.width = pct + '%';
    el.querySelector('.mpq-back').hidden = n === 0 || S.busy;
  }
  function focusHead(){ var hd = body.querySelector('h2'); if(hd){ hd.setAttribute('tabindex','-1'); hd.focus({preventScroll:true}); } body.scrollTop = 0; }

  function picks(list, key, folder, cols, showPrice){
    return '<div class="mpq-grid' + (cols===3?' g3':'') + '">' + list.map(function(o){
      return '<button type="button" class="mpq-pick" data-k="'+key+'" data-v="'+o[0]+'" aria-pressed="'+(S[key]===o[0])+'"><img src="/img/'+folder+'/'+o[0]+'.jpg" alt="" width="900" height="600" loading="lazy"><b>'+h(o[1])+'</b>' + (showPrice ? '<small>from '+money(o[2])+'</small>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function drop(key, title, hint){
    var v = S[key];
    return '<label class="mpq-drop"><input type="file" accept="image/*" data-up="'+key+'" aria-label="'+h(title)+'">' +
      (v ? '<img src="'+v+'" alt=""><span class="chg">Change photo</span>' : '<div><b>'+h(title)+'</b><span>'+h(hint)+'</span></div>') + '</label>';
  }

  function go(n){
    S.step = n; clearInterval(timer);
    var k = STEPS[n], html = '';
    if(n < STEPS.length){ top(n, 'Step ' + (n+1) + ' of ' + STEPS.length); T('quiz-step', { step: (n+1) + '-' + STEPS[n] }); }
    if(k === 'look'){
      html = '<h2>Which room do you love?</h2><p class="sub">Don’t overthink it. Tap the one your family would love most.</p>' + picks(LOOKS, 'look', 'looks', 3) +
        '<p class="mpq-quick">Rather just talk? <a href="sms:+17342498126">Text me</a> or <button type="button" class="mpq-link" data-quick>leave your name and number</button> and I’ll reach out.</p>';
    } else if(k === 'layout'){
      html = '<h2>Which setup?</h2><p class="sub">Same room, four ways to build it.</p>' + picks(SETUPS, 'layout', 'layouts', 2, true);
    } else if(k === 'room'){
      html = '<h2>Want to see it in your room?</h2><p class="sub">Add a photo of your basement or bonus room and the playroom gets built right into it. Stand in a corner and turn your phone sideways. Not home right now? Skip it and you’ll see a sample basement.</p>' + drop('room','Add a photo of your room','Tap to take one or choose from your phone') +
        (S.room ? '<div class="mpq-row"><button type="button" class="mpq-btn" data-next>Next</button></div>'
                : '<div class="mpq-row"><button type="button" class="mpq-btn" data-skip>Skip, use a sample basement</button></div>');
    } else if(k === 'contact'){
      html = '<h2>Where should I send it?</h2><p class="sub">Your render shows up right here. I’ll also text you about your room. No spam, no list.</p>' +
        '<div class="mpq-f"><label data-f="name">Your name<input id="mpq-name" autocomplete="name" value="'+h(S.name)+'"></label>' +
        '<label data-f="phone">Phone<input id="mpq-phone" type="tel" autocomplete="tel" inputmode="tel" value="'+h(S.phone)+'"></label>' +
        '<label data-f="email">Email<input id="mpq-email" type="email" autocomplete="email" inputmode="email" value="'+h(S.email)+'"></label>' +
        '<label>City <em>(optional)</em><input id="mpq-city" autocomplete="address-level2" value="'+h(S.city)+'"></label></div>' +
        '<label class="mpq-ok"><input type="checkbox" id="mpq-ok"'+(S.ok?' checked':'')+'><span>' + CONSENT + ' <a href="/terms.html" target="_blank" rel="noopener">Terms &amp; Privacy</a></span></label>' +
        '<div class="mpq-hp" aria-hidden="true"><label>Website<input id="mpq-web" tabindex="-1" autocomplete="off"></label></div>' +
        '<p class="mpq-err" id="mpq-err" hidden></p>' +
        '<div class="mpq-row"><button type="button" class="mpq-btn" data-render>See my playroom</button></div>' +
        '<p class="mpq-fine">The render is an AI concept to get you dreaming, not a design. What fits your room, what’s behind the walls and your firm price come from a free visit. Photos you add are sent to our AI provider (OpenAI) only to make your render. By continuing you agree to the <a href="/terms.html" target="_blank" rel="noopener">Terms &amp; Privacy</a>.</p>';
    }
    body.innerHTML = html;
    focusHead();
  }

  function shrink(file, max, cb){
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function(){
      var k = Math.min(1, max/Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width*k); c.height = Math.round(im.height*k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      var q = .86, out = c.toDataURL('image/jpeg', q);
      while(out.length > 3.9e6 && q > .5){ q -= .12; out = c.toDataURL('image/jpeg', q); }
      URL.revokeObjectURL(url); cb(out);
    };
    im.onerror = function(){ URL.revokeObjectURL(url); cb(null); };
    im.src = url;
  }

  function onClick(e){
    if(!el || el.hidden) return;
    var p = e.target.closest('.mpq-pick');
    if(p){
      S[p.dataset.k] = p.dataset.v; T('quiz-pick', { question: p.dataset.k, answer: p.dataset.v });
      body.querySelectorAll('.mpq-pick').forEach(function(b){ b.setAttribute('aria-pressed', b === p ? 'true' : 'false'); });
      var at = S.step; setTimeout(function(){ if(S.step === at) go(at+1); }, 260);
      return;
    }
    if(e.target.closest('[data-skip]')){ T('quiz-skip', { photo: STEPS[S.step] }); S[STEPS[S.step]] = null; go(S.step+1); return; }
    if(e.target.closest('[data-next]')){ go(S.step+1); return; }
    if(e.target.closest('[data-render]')){ submit(); return; }
    if(e.target.closest('[data-quick]')){ T('quick-open'); quick(); return; }
    if(e.target.closest('[data-quicksend]')){ quickSend(); return; }
    if(e.target.closest('[data-again]')){ T('render-again'); go(0); return; }
  }

  function onChange(e){
    var t = e.target; if(!t.dataset || !t.dataset.up || !t.files || !t.files[0]) return;
    var key = t.dataset.up;
    shrink(t.files[0], key === 'room' ? 1536 : 1024, function(out){
      if(!out){ alert('That photo couldn’t be opened. Try a JPG or PNG.'); return; }
      S[key] = out; T('quiz-photo', { photo: key }); go(S.step);
    });
  }

  // Quick contact: name and phone only, for people who would rather talk than build a render.
  function quick(){
    S.step = -1; clearInterval(timer);
    top(0, 'Quick contact');
    body.innerHTML = '<h2>Leave your number</h2><p class="sub">I’ll text you to talk about your room. No spam, no list.</p>' +
      '<div class="mpq-f"><label data-f="name">Your name<input id="mpq-name" autocomplete="name" value="'+h(S.name)+'"></label>' +
      '<label data-f="phone">Phone<input id="mpq-phone" type="tel" autocomplete="tel" inputmode="tel" value="'+h(S.phone)+'"></label></div>' +
      '<label class="mpq-ok"><input type="checkbox" id="mpq-ok"'+(S.ok?' checked':'')+'><span>' + CONSENT + ' <a href="/terms.html" target="_blank" rel="noopener">Terms &amp; Privacy</a></span></label>' +
      '<div class="mpq-hp" aria-hidden="true"><label>Website<input id="mpq-web" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="mpq-err" id="mpq-err" hidden></p>' +
      '<div class="mpq-row"><button type="button" class="mpq-btn" data-quicksend>Send</button></div>';
    el.querySelector('.mpq-back').hidden = false;
    focusHead();
  }
  function quickSend(){
    if(S.busy) return;
    save();
    var digits = S.phone.replace(/\D/g,''), okName = !!S.name, okPhone = digits.length >= 10 && digits.length <= 11;
    body.querySelector('[data-f=name]').classList.toggle('bad', !okName);
    body.querySelector('[data-f=phone]').classList.toggle('bad', !okPhone);
    var er = document.getElementById('mpq-err');
    if(!okName || !okPhone){ er.textContent = 'Add your name and phone so I can reach you.'; er.hidden = false; return; }
    var web = document.getElementById('mpq-web');
    if(web && web.value){ return; }
    S.busy = true;
    var btn = body.querySelector('[data-quicksend]'); if(btn){ btn.disabled = true; btn.textContent = 'Sending…'; }
    fetch(ENDPOINT, {
      method:'POST', headers:{ 'Content-Type':'application/json', 'Accept':'application/json' },
      body: JSON.stringify({ _subject:'Quick contact: ' + S.name, name:S.name, phone:S.phone, source:'Visualizer quick contact',
        marketing_consent:S.ok ? 'YES' : 'no', consent_text:S.ok ? CONSENT : '', consent_time:new Date().toISOString(), consent_page:location.href })
    }).then(function(r){
      if(!r.ok) throw new Error('send');
      T('quick-submit', { consent:S.ok?'yes':'no' }); store(DONE_KEY, '1');
      body.innerHTML = '<h2>Got it, thanks!</h2><p class="sub">I’ll text you soon. If you want to talk sooner, text me at <a href="sms:+17342498126">(734) 249-8126</a>.</p>' +
        '<div class="mpq-row"><button type="button" class="mpq-btn ghost" data-again>See the Playroom Visualizer</button></div>';
      focusHead();
    }).catch(function(){
      er.textContent = 'That didn’t go through. Text me at (734) 249-8126.'; er.hidden = false;
      if(btn){ btn.disabled = false; btn.textContent = 'Send'; }
    }).then(function(){ S.busy = false; });
  }

  function save(){ ['name','phone','email','city'].forEach(function(f){ var i = document.getElementById('mpq-'+f); if(i) S[f] = i.value.trim(); }); var c = document.getElementById('mpq-ok'); if(c) S.ok = c.checked; }

  function submit(){
    if(S.busy) return;
    save();
    var digits = S.phone.replace(/\D/g,'');
    var okName = !!S.name, okPhone = digits.length >= 10 && digits.length <= 11;
    var okEmail = /^\S+@\S+\.\S+$/.test(S.email);
    body.querySelector('[data-f=name]').classList.toggle('bad', !okName);
    body.querySelector('[data-f=phone]').classList.toggle('bad', !okPhone);
    body.querySelector('[data-f=email]').classList.toggle('bad', !okEmail);
    var er = document.getElementById('mpq-err');
    function fail(m){ er.textContent = m; er.hidden = false; }
    if(!okName || !okPhone || !S.email){ T('quiz-form-error', { missing: [!okName&&'name', !okPhone&&'phone', !S.email&&'email'].filter(Boolean).join(',') }); fail('Add your name, phone and email so I can reach you.'); return; }
    if(!okEmail){ T('quiz-form-error', { missing: 'bad-email' }); fail('That email doesn’t look right.'); return; }
    if(!S.lines) S.lines = 'arches';
    if(!S.look || !S.layout){ go(!S.look ? 0 : 1); return; }
    if(used() >= DAILY){ T('render-limit'); fail('That’s ' + DAILY + ' renders today. Text me at (734) 249-8126 and I’ll sketch more ideas for your room.'); return; }

    S.busy = true;
    var c = { look:S.look, lines:S.lines, layout:S.layout };
    T('quiz-submit', { setup:c.layout, look:c.look, shapes:c.lines, room_photo:S.room?'yes':'no', inspo_photo:S.inspo?'yes':'no', consent:S.ok?'yes':'no' });
    top(STEPS.length, 'Building your playroom');
    body.innerHTML = '<div class="mpq-wait"><h2 id="mpq-wh">Framing the platform…</h2><p class="sub" style="margin-bottom:0">This usually takes about a minute. Keep this open.</p><div class="mpq-bar"><i id="mpq-wb"></i></div></div>';
    focusHead();
    t0 = Date.now(); var msgs = ['Framing the platform…','Filling the foam pit…','Hanging the monkey bars…','Painting the mural…','Almost there…'];
    timer = setInterval(function(){
      var s = (Date.now()-t0)/1000, b = document.getElementById('mpq-wb'), hd = document.getElementById('mpq-wh');
      if(b) b.style.width = Math.min(95, s/70*100) + '%';
      if(hd) hd.textContent = msgs[Math.min(msgs.length-1, Math.floor(s/14))];
    }, 1000);

    var lead = S.leadSent ? Promise.resolve() : fetch(ENDPOINT, {
      method:'POST', headers:{ 'Content-Type':'application/json', 'Accept':'application/json' },
      body: JSON.stringify({ _subject:'Playroom Visualizer lead: ' + S.name, name:S.name, phone:S.phone, email:S.email, city:S.city, source:'Playroom Visualizer',
        favorite_room:name(LOOKS,c.look), shapes:name(SHAPES,c.lines), setup:name(SETUPS,c.layout),
        room_photo:S.room ? 'yes' : 'no', inspiration_photo:S.inspo ? 'yes' : 'no',
        marketing_consent:S.ok ? 'YES' : 'no', consent_text:S.ok ? CONSENT : '', consent_time:new Date().toISOString(), consent_page:location.href })
    }).then(function(r){ if(r.ok) S.leadSent = true; }).catch(function(){});
    store(DONE_KEY, '1');

    var ctl = window.AbortController ? new AbortController() : null;
    var kill = setTimeout(function(){ if(ctl) ctl.abort(); }, 150000);
    var web = document.getElementById('mpq-web');
    var render = fetch('/api/render', {
      method:'POST', headers:{ 'Content-Type':'application/json' }, signal: ctl ? ctl.signal : undefined,
      body: JSON.stringify({ look:c.look, lines:c.lines, layout:c.layout, photo:S.room || undefined, inspo:S.inspo || undefined, website: web ? web.value : '' })
    }).then(function(r){ return r.json().catch(function(){ return {}; }); });

    Promise.all([lead, render]).then(function(res){
      var j = res[1] || {};
      if(!j.image) throw new Error(j.error || 'The render didn’t come through. Try again in a minute.');
      addUse(); clearInterval(timer);
      var left = DAILY - used();
      var sms = 'Hi Johnny, I tried the Playroom Visualizer on your site (' + name(SETUPS,c.layout) + ', ' + name(LOOKS,c.look) + '). I’d like to book the free visit.';
      top(STEPS.length, 'Your playroom');
      body.innerHTML = '<figure class="mpq-shot"><img src="'+j.image+'" alt="Concept render of your playroom"><figcaption>Design concept</figcaption></figure>' +
        '<h2 class="mpq-price">' + h(name(SETUPS,c.layout)) + ' rooms start around <em>' + money(price(c.layout)) + '</em></h2>' +
        '<p class="sub" style="margin-bottom:0">That’s with a 4′ × 8′ foam pit, paint and a mural. Stairs, a bigger pit and other upgrades add to it. Your firm price comes with your design after a free visit. <a href="/layouts.html" style="color:#3B6045">See every layout and upgrade</a></p>' +
        '<div class="mpq-row" data-area="visualizer-result"><a class="mpq-btn" href="sms:+17342498126?&body='+encodeURIComponent(sms)+'">Text me to book your free visit</a></div>' +
        '<div class="mpq-row" style="margin-top:10px"><a class="mpq-btn ghost" href="'+j.image+'" download="my-playroom-concept.jpg" data-track="render-save">Save the image</a>' +
        (left > 0 ? '<button type="button" class="mpq-btn ghost" data-again>Try another style</button>' : '') + '</div>' +
        '<p class="mpq-note">' + (left > 0 ? 'You can try ' + left + ' more style' + (left===1?'':'s') + ' today.' : 'That’s all the renders for today. Text me for more ideas.') + '</p>';
      S.step = STEPS.length + 1; focusHead();
      T('render-done', { setup:c.layout, look:c.look, room_photo:S.room?'yes':'no', seconds: Math.round((Date.now()-t0)/1000) });
    }).catch(function(ex){
      clearInterval(timer);
      T('render-fail', { reason: ex && ex.name === 'AbortError' ? 'timeout' : String((ex && ex.message) || 'unknown').slice(0,60) });
      go(STEPS.length - 1);
      var er = document.getElementById('mpq-err');
      er.textContent = ex && ex.name === 'AbortError' ? 'That took too long. Try again in a minute.' : (ex && ex.message) || 'The render didn’t come through. Try again in a minute.';
      er.hidden = false;
    }).then(function(){ clearTimeout(kill); S.busy = false; el.querySelector('.mpq-back').hidden = S.step === 0; });
  }

  /* Popup card that invites visitors to try the Playroom Visualizer.
     Shows once they scroll halfway down or move to leave the page on a computer. At most once a week, never on the visualizer page itself.
     Centered card over a dimmed page; compact on phones. */
  var ctaWhy = 'scroll';
  var CTA_KEY = 'mp-cta', DONE_KEY = 'mp-viz-done', WEEK = 7*24*3600*1000, cta, ctaTimer, ctaFocus;
  // Saved in this browser once someone sends their info through the Visualizer: they never see the popup again.
  function vizDone(){ return store(DONE_KEY) === '1'; }
  var CTA_CSS = '\
.mpc-bg{position:fixed;inset:0;z-index:150;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(10,16,12,.6);backdrop-filter:blur(3px);opacity:0;transition:opacity .25s}\
.mpc-bg.on{opacity:1}\
.mpc{position:relative;width:420px;max-width:100%;max-height:calc(100dvh - 40px);overflow:auto;background:#F8F2E4;color:#2B2318;border-radius:20px;box-shadow:0 40px 90px -30px rgba(0,0,0,.8);font-family:"Karla","Helvetica Neue",Arial,sans-serif;font-size:15.5px;line-height:1.5;transform:translateY(16px) scale(.97);transition:transform .35s cubic-bezier(.34,1.3,.64,1)}\
.mpc-bg.on .mpc{transform:none}\
.mpc *{box-sizing:border-box}\
.mpc-img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}\
.mpc-in{padding:20px 24px 20px;text-align:center}\
.mpc-eye{font-family:"Space Mono",ui-monospace,monospace;font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;color:#3B6045}\
.mpc h2{font-family:"Archivo","Helvetica Neue",Arial,sans-serif;font-variation-settings:"wdth" 112;font-weight:800;font-size:26px;letter-spacing:-.022em;line-height:1.08;color:#1B2A20;margin:8px 0 8px}\
.mpc p{margin:0 auto;color:#5E5244;max-width:34ch}\
.mpc-go{display:flex;align-items:center;justify-content:center;width:100%;min-height:52px;margin-top:18px;border:0;border-radius:100px;background:#F0B44C;color:#2A1E08;font:inherit;font-weight:700;font-size:17px;cursor:pointer;box-shadow:0 4px 0 rgba(43,35,24,.18)}\
.mpc-go:hover{background:#F5C978}\
.mpc-no{display:block;margin:12px auto 0;background:none;border:0;font:inherit;font-size:14px;color:#7A6A50;text-decoration:underline;cursor:pointer}\
.mpc-x{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:0;background:rgba(19,30,23,.72);color:#F2E9D7;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center}\
.mpc-go:focus-visible,.mpc-no:focus-visible,.mpc-x:focus-visible{outline:2.5px solid #B88A2E;outline-offset:3px}\
@media (max-width:600px){.mpc-bg{padding:16px}.mpc-img{aspect-ratio:16/8}.mpc-in{padding:16px 18px 16px}.mpc h2{font-size:22px}.mpc p{font-size:14.5px}}\
@media (prefers-reduced-motion:reduce){.mpc-bg,.mpc{transition:none}}';

  function ctaRecent(){ var t = +store(CTA_KEY) || 0; return Date.now() - t < WEEK; }
  function ctaMark(){ store(CTA_KEY, String(Date.now())); }
  function ctaHide(){
    clearTimeout(ctaTimer); window.removeEventListener('scroll', ctaScroll); document.removeEventListener('mouseout', ctaLeave);
    if(!cta) return; var c = cta; cta = null;
    c.classList.remove('on'); document.documentElement.style.overflow = '';
    setTimeout(function(){ c.remove(); }, 300);
    if(ctaFocus && ctaFocus.focus) try{ ctaFocus.focus({preventScroll:true}); }catch(_){}
  }
  function nearForm(){
    var f = document.getElementById('waitlist'); if(!f) return false;
    var r = f.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0;
  }
  function ctaShow(){
    if(nearForm()){ clearTimeout(ctaTimer); ctaTimer = setTimeout(ctaShow, 5000); return; } // never cover the booking form
    clearTimeout(ctaTimer); window.removeEventListener('scroll', ctaScroll);
    if(cta || ctaRecent() || (el && !el.hidden) || ((used() > 0 || vizDone()) && !CTA_TEST)) return;
    ctaMark();
    var st = document.createElement('style'); st.textContent = CTA_CSS; document.head.appendChild(st);
    ctaFocus = document.activeElement;
    cta = document.createElement('div');
    cta.className = 'mpc-bg';
    cta.innerHTML = '<div class="mpc" role="dialog" aria-modal="true" aria-labelledby="mpc-h"><img class="mpc-img" src="/img/looks/lake.jpg" alt="" width="900" height="600">' +
      '<button type="button" class="mpc-x" aria-label="Close">&times;</button>' +
      '<div class="mpc-in"><div class="mpc-eye">Free &middot; about a minute</div>' +
      '<h2 id="mpc-h">See your playroom before it’s built</h2>' +
      '<p>Pick a style, add a photo of your room, and the Playroom Visualizer shows you a concept and a starting price.</p>' +
      '<button type="button" class="mpc-go">Try the Playroom Visualizer</button>' +
      '<button type="button" class="mpc-no">No thanks</button></div></div>';
    document.body.appendChild(cta);
    document.documentElement.style.overflow = 'hidden';
    cta.addEventListener('click', function(e){ if(e.target === cta){ T('popup-dismiss', { how:'outside' }); ctaHide(); } });
    cta.querySelector('.mpc-go').onclick = function(){ T('popup-click'); T('visualizer-open', { from:'popup' }); ctaHide(); open(); };
    cta.querySelector('.mpc-x').onclick = function(){ T('popup-dismiss', { how:'x' }); ctaHide(); };
    cta.querySelector('.mpc-no').onclick = function(){ T('popup-dismiss', { how:'no-thanks' }); ctaHide(); };
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if(cta){ cta.classList.add('on'); cta.querySelector('.mpc-go').focus({preventScroll:true}); } }); });
    T('popup-show', { trigger: ctaWhy });
  }
  window.addEventListener('scroll', function(){ if(cta && nearForm()) ctaHide(); }, { passive:true });
  function ctaLeave(e){ if(!e.relatedTarget && e.clientY <= 0){ document.removeEventListener('mouseout', ctaLeave); ctaWhy = 'leaving'; ctaShow(); } }
  function ctaScroll(){
    var d = document.documentElement, max = d.scrollHeight - window.innerHeight;
    if(max > 0 && window.scrollY / max >= 0.5){ ctaWhy = 'scroll'; ctaShow(); }
  }
  var CTA_TEST = /[?&]popup\b/.test(location.search); // add ?popup to any page to see it again (for testing)
  function ctaArm(){
    if(document.body.hasAttribute('data-quiz-open') || location.hash === '#quiz') return;
    if(CTA_TEST){ try{ localStorage.removeItem(CTA_KEY); }catch(_){} ctaTimer = setTimeout(ctaShow, 2000); return; }
    if(ctaRecent() || vizDone()) return;
    window.addEventListener('scroll', ctaScroll, { passive:true });
    document.addEventListener('mouseout', ctaLeave);
  }
  document.addEventListener('keydown', function(e){
    if(!cta) return;
    if(e.key === 'Escape'){ T('popup-dismiss', { how:'esc' }); ctaHide(); return; }
    if(e.key === 'Tab'){
      var f = cta.querySelectorAll('button'), a = f[0], z = f[f.length-1];
      if(e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); }
      else if(!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); }
      else if(!cta.contains(document.activeElement)){ e.preventDefault(); a.focus(); }
    }
  });

  document.addEventListener('click', function(e){
    var t = e.target.closest && e.target.closest('[data-quiz]');
    if(t){ e.preventDefault(); ctaHide(); ctaMark(); open(); return; }
    onClick(e);
  });
  document.addEventListener('change', onChange);
  document.addEventListener('input', function(e){ if(e.target.id && e.target.id.indexOf('mpq-') === 0) save(); });
  document.addEventListener('change', function(e){ if(e.target.id === 'mpq-ok') save(); });
  function auto(){ if(document.body.hasAttribute('data-quiz-open') || location.hash === '#quiz'){ T('visualizer-open', { from:'visualizer-page' }); open(); } else ctaArm(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
