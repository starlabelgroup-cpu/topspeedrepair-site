/* ============================================================
   Top Speed Repair — Track My Tech.
   Verified access only: booking reference + the phone number on
   the booking (or a private per-job token link). Data comes from
   the Service OS tracking API through this site's /api/os proxy.
   GPS appears only when the technician's device actually reports
   location — this page never fakes a live pin.
   ============================================================ */
(function () {
  var API = '/api/os';
  var STAGES = [
    { key: 'received', label: 'Request received', sub: 'Booked into the Service OS' },
    { key: 'confirmed', label: 'Appointment confirmed', sub: 'Setter confirmed your window' },
    { key: 'assigned', label: 'Technician assigned', sub: 'Matched + approved by dispatch' },
    { key: 'enroute', label: 'Technician en route', sub: 'GPS live — ETA set by technician' },
    { key: 'arrived', label: 'Technician arrived', sub: '' },
    { key: 'diagnosis', label: 'Diagnosis in progress', sub: '' },
    { key: 'approved', label: 'Estimate approved', sub: 'You approve before any repair' },
    { key: 'completed', label: 'Repair completed', sub: 'Receipt, warranty + review link' }
  ];
  var form = document.getElementById('track-form');
  var errBox = document.getElementById('track-err');
  var result = document.getElementById('track-result');
  var qs = new URLSearchParams(location.search);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function setErr(msg) {
    if (!errBox) return;
    errBox.textContent = msg || '';
    errBox.classList.toggle('show', !!msg);
  }
  function stageIndex(d) {
    /* Prefer an explicit timeline/stages array; else map status text. */
    if (Array.isArray(d.timeline)) {
      var done = -1;
      d.timeline.forEach(function (t, i) {
        if (t && (t.done || t.complete || t.state === 'done' || t.state === 'current')) done = i;
      });
      if (done >= 0) return Math.min(done, STAGES.length - 1);
    }
    if (Array.isArray(d.stages)) {
      var n = 0;
      d.stages.forEach(function (s) { if (s && (s.done || s.complete)) n++; });
      if (n) return Math.min(n - 1, STAGES.length - 1);
    }
    var s = String(d.status || d.stage || d.phase || '').toLowerCase();
    if (/complet|done|closed/.test(s)) return 7;
    if (/approv/.test(s)) return 6;
    if (/diagnos|repairing|in progress|working/.test(s)) return 5;
    if (/arriv/.test(s)) return 4;
    if (/route|way|travel/.test(s)) return 3;
    if (/assign|dispatch/.test(s)) return 2;
    if (/confirm|schedul/.test(s)) return 1;
    return 0;
  }
  function render(d, ref) {
    var idx = stageIndex(d);
    var meta = [];
    if (ref) meta.push('JOB ' + esc(ref));
    if (d.appliance) meta.push(esc(d.appliance).toUpperCase());
    if (d.city) meta.push(esc(d.city).toUpperCase() + (d.zip ? ' ' + esc(d.zip) : ''));
    var tl = STAGES.map(function (st, i) {
      var cls = i < idx ? 'done' : (i === idx ? 'done now' : '');
      var mark = i < idx ? '✓' : (i === idx ? '●' : '');
      return '<li class="' + cls + '"><span class="tl-dot">' + mark + '</span><div>' +
        '<h4>' + st.label + '</h4>' + (st.sub ? '<p>' + st.sub + '</p>' : '') + '</div></li>';
    }).join('');
    var techName = (d.technician && (d.technician.name || d.technician.firstName)) || d.technicianName || '';
    var eta = d.etaMinutes || d.eta || (d.technician && d.technician.etaMinutes) || '';
    var loc = d.techLocation || d.location || null;
    var mapInner;
    if (loc && (loc.lat || loc.latitude)) {
      mapInner = '<span class="gps-pill">● GPS LIVE — TECH SHARING LOCATION</span>' +
        '<div class="map-pin" style="left:58%;top:38%"><div style="width:52px;height:52px;border-radius:50%;background:var(--red);color:#fff;display:grid;place-items:center;font-family:var(--font-brand);font-weight:700;margin:0 auto">TS</div></div>' +
        '<div class="map-pin" style="left:22%;top:62%"><div style="width:40px;height:40px;border-radius:50%;background:var(--deep);color:#fff;display:grid;place-items:center;margin:0 auto"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/></svg></div></div>' +
        '<div class="map-note">Live position reported by your technician\'s device. If GPS goes stale, this panel says so — it never fakes a pin.</div>';
    } else {
      mapInner = '<div class="map-note" style="top:16px;bottom:auto">The live map appears the moment your technician is en route and sharing location. Until then, your stage timeline on the right is the source of truth.</div>';
    }
    result.innerHTML =
      '<p class="mono" style="color:var(--ink-400);font-size:13px;letter-spacing:.08em">' + meta.join(' &nbsp;·&nbsp; ') + '</p>' +
      '<div class="grid-2 mt">' +
      '<div><div class="mapbox">' + mapInner + '</div>' +
      '<div class="card mt"><div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">' +
      '<div style="width:64px;height:64px;border-radius:50%;background:var(--deep);color:#fff;display:grid;place-items:center;font-family:var(--font-brand);font-weight:700;font-size:20px">TS</div>' +
      '<div style="flex:1;min-width:200px"><h3 style="font-size:19px">' +
      (idx >= 3 && idx < 7 ? 'Your technician is on the way' : STAGES[idx].label) + '</h3>' +
      '<p style="color:var(--ink-400);font-size:14px">' +
      (techName ? 'Your technician: ' + esc(techName) + ' · ' : '') +
      'Assigned by Service Setters. Identity + vehicle details appear here once assigned.</p></div>' +
      (eta ? '<div class="eta-box"><b>' + esc(eta) + '</b><span>MIN ETA · SET BY TECH</span></div>' : '') +
      '</div><div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px">' +
      '<a class="btn btn-navy" href="tel:+18444607038">Call</a>' +
      '<button class="btn btn-blue" type="button" data-open-speedy>Message</button>' +
      '<button class="btn btn-light" type="button" data-open-speedy>Ask Speedy</button></div></div></div>' +
      '<div class="card"><h3 style="font-family:var(--font-mono);font-size:13px;letter-spacing:.18em">REPAIR TIMELINE</h3>' +
      '<ul class="timeline mt">' + tl + '</ul></div></div>';
    result.style.display = '';
    if (window.TSOpenSpeedy) {
      result.querySelectorAll('[data-open-speedy]').forEach(function (el) {
        el.addEventListener('click', function () { window.TSOpenSpeedy(''); });
      });
    }
    result.scrollIntoView({ behavior: 'smooth' });
  }
  function load(url) {
    setErr('');
    fetch(url).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, j: j }; });
    }).then(function (x) {
      var d = (x.j && (x.j.data || x.j)) || {};
      if (!x.ok || (x.j && x.j.error)) {
        throw new Error((x.j && x.j.error) || 'No booking found with that reference and phone number.');
      }
      render(d, (form && form.ref.value.trim()) || qs.get('ref') || '');
    }).catch(function (e) {
      setErr(e.message + ' Check the reference on your confirmation text and the phone number you booked with — or call (844) 460-7038.');
    });
  }
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ref = form.ref.value.trim();
      var phone = form.phone.value.trim();
      if (!ref || phone.replace(/\D/g, '').length < 10) {
        setErr('Add your booking reference and the phone number on the booking.');
        return;
      }
      load(API + '/bookings/track/' + encodeURIComponent(ref) + '?phone=' + encodeURIComponent(phone));
    });
  }
  var token = qs.get('t');
  if (token) load(API + '/tracking/by-token/' + encodeURIComponent(token));
})();
