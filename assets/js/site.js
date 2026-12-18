/* Top Speed Repair — site shell: mobile nav, attribution capture,
   and the floating Ask Speedy panel (fleet pattern, proxied chat). */
(function () {
  /* mobile nav */
  var burger = document.querySelector('.nav-burger');
  var links = document.querySelector('.nav-links');
  if (burger && links) {
    burger.addEventListener('click', function () { links.classList.toggle('open'); });
  }

  /* attribution: keep referral code + UTMs for the booking payloads */
  try {
    var qs = new URLSearchParams(location.search);
    if (qs.get('ref')) sessionStorage.setItem('tsos_ref_code', qs.get('ref'));
  } catch (e) {}

  /* floating Ask Speedy */
  var fab = document.createElement('div');
  fab.className = 'ts-fab';
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'fab-speedy';
  b.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="#FFB21A" aria-hidden="true"><path d="M12 2l2.1 7.9L22 12l-7.9 2.1L12 22l-2.1-7.9L2 12l7.9-2.1z"/></svg> Ask Speedy';
  fab.appendChild(b);
  document.body.appendChild(fab);

  var box = document.createElement('div');
  box.className = 'chat-panel ts-chatbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Ask Speedy');
  box.innerHTML =
    '<button class="close-x" aria-label="Close">×</button>' +
    '<div class="chat-head"><span class="t">SPEEDY AI</span>' +
    '<span class="status live">LIVE</span></div>' +
    '<div class="chat-body"></div>' +
    '<div class="chat-input"><input type="text" placeholder="Type or tap the mic and say it…" aria-label="Message Speedy">' +
    '<button class="mic" type="button" aria-label="Voice input"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>' +
    '<button class="send" type="button" aria-label="Send"><svg width="17" height="17" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M3 11l18-8-8 18-2.5-7.5L3 11z"/></svg></button></div>' +
    '<p class="chat-fine">Speedy books real jobs into Book OS. It never invents prices or certifies a repair is safe — a technician diagnoses on site.</p>';
  document.body.appendChild(box);

  var chat = null;
  function openChat(prefill) {
    box.classList.add('open');
    if (!chat && window.TSChat) chat = window.TSChat.mount(box, {});
    if (prefill && chat) chat.send(prefill);
    var inp = box.querySelector('.chat-input input');
    if (inp) inp.focus();
  }
  window.TSOpenSpeedy = openChat;
  b.addEventListener('click', function () {
    if (box.classList.contains('open')) box.classList.remove('open');
    else openChat('');
  });
  box.querySelector('.close-x').addEventListener('click', function () {
    box.classList.remove('open');
  });

  /* hero "Meet Speedy" ask row + any [data-speedy-ask] form */
  document.querySelectorAll('[data-speedy-ask]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = form.querySelector('input');
      openChat(inp ? inp.value : '');
      if (inp) inp.value = '';
    });
  });
  document.querySelectorAll('[data-open-speedy]').forEach(function (el) {
    el.addEventListener('click', function (e) { e.preventDefault(); openChat(''); });
  });
})();
