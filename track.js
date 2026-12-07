/* Michigan Playrooms click tracking for Umami (cloud.umami.is).
   Loaded on every page. Sends custom events you can see under Events in the Umami dashboard.

   Automatic, no tagging needed:
     visualizer-open  any button or link that opens the Playroom Visualizer   {from, page}
     text-click       any "Text me" link (sms:)                                 {from, page}
     call-click       any phone link (tel:)                                     {from, page}
     email-click      any email link (mailto:)                                  {from, page}
     scroll-depth     how far down the page people read: 50 and 90 percent      {depth, page}
     section-view     a tagged section came into view (data-view="name")        {section, page}

   Tag anything else with data-track="event-name" plus optional data-track-<key>="value".
   Add data-track-wait to a link that leaves the page so the event is sent first.

   "from" is the part of the page the click came from: menu, hero, popup, footer, a layout
   such as l-shape, or whatever data-area says on a parent element. */
(function(){
  if (window.mpTrack) return;
  var page = (location.pathname.replace(/^\/|\.html$/g, '') || 'home');
  if (page === 'index') page = 'home';

  function track(name, data){
    var d = data || {}; d.page = d.page || page;
    // Two Umami websites are tagged on every page. umami.track only reaches the one whose
    // script loaded last, so send each event to every website-id on the page.
    try {
      if (window.umami && umami.track) {
        var ids = [].map.call(document.querySelectorAll('script[data-website-id]'),
          function(s){ return s.getAttribute('data-website-id'); });
        if (!ids.length) return umami.track(name, d);
        return Promise.all(ids.map(function(id){
          return umami.track(function(p){ p.website = id; p.name = name; p.data = d; return p; });
        }));
      }
    } catch(_){}
    return Promise.resolve();
  }
  window.mpTrack = track;

  function area(el){
    var a = el.closest('[data-area]'); if (a) return a.getAttribute('data-area');
    if (el.closest('.mpc')) return 'popup';
    if (el.closest('.mpq')) return 'visualizer';
    if (el.closest('nav')) return 'menu';
    if (el.closest('footer')) return 'footer';
    if (el.closest('.textme')) return 'floating-text-button';
    var s = el.closest('article[id],section[id],header[id]');
    if (s) return s.id === 'top' ? 'hero' : s.id;
    if (el.closest('header')) return 'hero';
    return 'page';
  }
  function extra(el){
    var d = {};
    for (var i = 0; i < el.attributes.length; i++){
      var n = el.attributes[i].name;
      if (n.indexOf('data-track-') === 0 && n !== 'data-track-wait') d[n.slice(11)] = el.attributes[i].value;
    }
    return d;
  }

  document.addEventListener('click', function(e){
    var el = e.target.closest && e.target.closest('a,button,[data-track]');
    if (!el) return;
    var name = el.getAttribute('data-track'), href = el.getAttribute('href') || '';
    if (!name){
      if (el.hasAttribute('data-quiz')) name = 'visualizer-open';
      else if (/^sms:/i.test(href)) name = 'text-click';
      else if (/^tel:/i.test(href)) name = 'call-click';
      else if (/^mailto:/i.test(href)) name = 'email-click';
      else return;
    }
    var d = extra(el); d.from = d.from || area(el);
    var leaving = el.hasAttribute('data-track-wait') && el.href && !e.metaKey && !e.ctrlKey && !e.shiftKey && el.target !== '_blank';
    if (!leaving){ track(name, d); return; }
    e.preventDefault();
    var go = function(){ if (go) { go = null; location.href = el.href; } };
    Promise.race([track(name, d), new Promise(function(r){ setTimeout(r, 450); })]).then(function(){ go && go(); }, function(){ go && go(); });
  });

  // How far down people read
  var marks = [50, 90], sent = {};
  function depth(){
    var d = document.documentElement, max = d.scrollHeight - window.innerHeight;
    if (max < 200) return;
    var pct = window.scrollY / max * 100;
    marks.forEach(function(m){ if (pct >= m && !sent[m]){ sent[m] = 1; track('scroll-depth', { depth: m + '%' }); } });
  }
  window.addEventListener('scroll', depth, { passive: true });

  // Sections people actually look at: <section data-view="name">
  function views(){
    var els = document.querySelectorAll('[data-view]');
    if (!els.length || !('IntersectionObserver' in window)) return;
    // Counts a section once it sits in the middle of the screen for about a second,
    // so scrolling quickly past it (or jumping to another part of the page) doesn't count.
    var io = new IntersectionObserver(function(es){
      es.forEach(function(x){
        var t = x.target;
        if (x.isIntersecting){
          t._mpView = setTimeout(function(){ io.unobserve(t); track('section-view', { section: t.getAttribute('data-view') }); }, 1000);
        } else clearTimeout(t._mpView);
      });
    }, { rootMargin: '-40% 0px -40% 0px' });
    els.forEach(function(el){ io.observe(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', views); else views();
})();
