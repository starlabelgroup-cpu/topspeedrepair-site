/* ============================================================
   Top Speed Repair — Speedy AI chat engine.
   Same public Service OS endpoints as the flagship widget
   (/speedy/chat, /speedy/extract-booking, /speedy/book), reached
   through this site's own /api/os proxy because the Service OS
   API CORS allowlist does not yet include this origin.
   Speedy books real jobs into Book OS. It never invents prices
   or certifies a repair is safe — a technician diagnoses on site.
   ============================================================ */
(function () {
  var PROXY = '/api/os';
  function sid() {
    try {
      var k = 'tsr_speedy_session', v = sessionStorage.getItem(k);
      if (!v) {
        v = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
          : 'sess-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem(k, v);
      }
      return v;
    } catch (e) { return undefined; }
  }
  function post(path, payload) {
    return fetch(PROXY + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, j: j }; });
    });
  }

  /* Mount a chat into a container with .chat-body / .chat-input markup. */
  function mount(root, opts) {
    opts = opts || {};
    var body = root.querySelector('.chat-body');
    var input = root.querySelector('.chat-input input');
    var sendBtn = root.querySelector('.chat-input .send');
    var micBtn = root.querySelector('.chat-input .mic');
    if (!body || !input) return null;
    var history = [], pendingBook = null, bookedRef = '', busy = false;

    function addMsg(text, me, cls) {
      var d = document.createElement('div');
      d.className = 'msg ' + (me ? 'me' : 'bot') + (cls ? ' ' + cls : '');
      d.textContent = text;
      body.appendChild(d);
      body.scrollTop = body.scrollHeight;
      return d;
    }
    function greet() {
      addMsg("Hi! I'm Speedy. What's going on with your appliance?", false);
    }
    function transcript() {
      return history.map(function (h) {
        return (h.role === 'user' ? 'Customer' : 'Speedy') + ': ' + h.content;
      }).join('\n');
    }
    function maybeBook() {
      if (bookedRef || pendingBook) return;
      post('/speedy/extract-booking', { text: transcript() }).then(function (x) {
        var d = (x.j && x.j.data) || {};
        if (!d.ready || pendingBook) return;
        pendingBook = d;
        var card = document.createElement('div');
        card.className = 'book-card';
        var rc = document.createElement('div'); rc.className = 'rc'; rc.textContent = 'READY TO BOOK';
        var h = document.createElement('h4');
        h.textContent = (d.appliance || 'Appliance') + (d.issue ? ' — ' + d.issue : '');
        var p = document.createElement('p');
        var bits = [];
        if (d.city) bits.push(d.city);
        if (d.zip) bits.push(d.zip);
        if (d.preferredDate || d.preferred_date) bits.push(d.preferredDate || d.preferred_date);
        if (d.windowLabel || d.window_label) bits.push(d.windowLabel || d.window_label);
        p.textContent = bits.join(' · ') + ' · $99 diagnostic at booking, credited toward repair';
        var btn = document.createElement('button');
        btn.className = 'btn btn-red'; btn.type = 'button'; btn.textContent = '✓ Confirm booking';
        btn.addEventListener('click', function () {
          btn.disabled = true; btn.textContent = 'Booking…';
          var payload = {
            customer: { name: d.name, phone: d.phone },
            city: d.city, zip: d.zip, appliance: d.appliance, issue: d.issue,
            source: 'SPEEDY_CHAT', sessionId: sid(), via: 'topspeedrepair.com'
          };
          if (d.preferredWindow || d.preferred_window) payload.preferredWindow = d.preferredWindow || d.preferred_window;
          if (d.preferredDate || d.preferred_date) payload.preferredDate = d.preferredDate || d.preferred_date;
          try {
            var rc2 = sessionStorage.getItem('tsos_ref_code');
            if (rc2) payload.referralCode = rc2;
          } catch (e) {}
          post('/speedy/book', payload).then(function (y) {
            var data = y.j && y.j.data;
            if (!y.ok || !data || !data.referenceCode) {
              throw new Error((y.j && y.j.error) || 'Booking failed');
            }
            bookedRef = data.referenceCode;
            card.remove();
            addMsg('Booked — Reference ' + bookedRef + '. A Service Setter confirms your window by text, then your Track My Tech link goes live.', false);
            if (opts.onBooked) opts.onBooked(bookedRef);
          }).catch(function () {
            btn.disabled = false; btn.textContent = '✓ Confirm booking';
            addMsg('That booking did not go through — please check the details and try again, use the booking form, or call (844) 460-7038.', false);
          });
        });
        card.appendChild(rc); card.appendChild(h); card.appendChild(p); card.appendChild(btn);
        body.appendChild(card);
        body.scrollTop = body.scrollHeight;
      }).catch(function () { /* extraction is best-effort */ });
    }
    function send(text) {
      text = (text || '').trim();
      if (!text || busy) return;
      busy = true;
      addMsg(text, true);
      history.push({ role: 'user', content: text });
      input.value = '';
      var t = addMsg('Speedy is typing…', false, 'typing');
      post('/speedy/chat', {
        message: text, history: history.slice(-10),
        sessionId: sid(), source: 'topspeedrepair.com'
      }).then(function (x) {
        var reply = x.j && x.j.data && x.j.data.reply;
        t.remove(); busy = false;
        if (!x.ok || !reply) throw new Error('empty');
        addMsg(reply, false);
        history.push({ role: 'assistant', content: reply });
        maybeBook();
      }).catch(function () {
        t.remove(); busy = false;
        addMsg('Speedy hit a connection snag just now. For the fastest help, call (844) 460-7038 — Mon–Fri 8am–7pm — or use the booking form on this page.', false);
      });
    }
    if (sendBtn) sendBtn.addEventListener('click', function () { send(input.value); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') send(input.value); });
    if (micBtn) {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        micBtn.addEventListener('click', function () {
          addMsg('Voice input is not available in this browser — type your message and I will take it from there.', false);
        });
      } else {
        micBtn.addEventListener('click', function () {
          var rec = new SR();
          rec.lang = 'en-US'; rec.interimResults = false;
          micBtn.classList.add('rec');
          rec.onresult = function (ev) {
            var txt = ev.results[0][0].transcript || '';
            micBtn.classList.remove('rec');
            if (txt) send(txt);
          };
          rec.onerror = function () {
            micBtn.classList.remove('rec');
            addMsg('I could not hear that — check the microphone permission, or type instead.', false);
          };
          rec.onend = function () { micBtn.classList.remove('rec'); };
          try { rec.start(); } catch (e) { micBtn.classList.remove('rec'); }
        });
      }
    }
    greet();
    return { send: send, addMsg: addMsg };
  }

  window.TSChat = { mount: mount };
})();
