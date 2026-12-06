(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const steps = [
    { name: 'Разбудим спину', cues: ['Устройся поудобнее.\nНачнём с маленького движения.', 'Если удобно, мягко потянись.\nСовсем без усилия.', 'Дыши спокойно.\nДвигайся совсем немного.', 'Ещё чуть-чуть.\nПусть плечи отдохнут.'], easy: ['Можно остаться на стуле.\nПросто отпусти плечи.', 'Чуть опусти подбородок.\nБез усилия.', 'Дыши как обычно.\nБольших движений не нужно.', 'Побудь так ещё немного.\nЯ рядом.'] },
    { name: 'Спокойное дыхание', cues: ['Устройся удобно.\nПочувствуй опору под ногами.', 'Спокойный вдох.\nМягкий, неспешный выдох.', 'Можно прикрыть глаза.\nПусть дыхание идёт своим чередом.', 'Ничего не нужно менять.\nПросто побудь здесь.'], easy: ['Просто сиди, как удобно.\nДыхание можно не менять.', 'Почувствуй опору.\nВсё в своём темпе.', 'Обычный вдох.\nОбычный выдох.', 'Этого достаточно.\nЯ рядом.'] },
    { name: 'Мягко встряхнём плечи', cues: ['Руки свободно.\nУстроимся поудобнее.', 'Чуть подними плечи.\nИ мягко отпусти.', 'Можно слегка пошевелить кистями.\nСовсем без усилия.', 'Почувствуй, как тебе сейчас.\nИ отпусти плечи.'], easy: ['Можно остаться без движения.\nПросто почувствуй плечи.', 'Чуть отпусти плечи вниз.\nНастолько, насколько удобно.', 'Пусть руки отдыхают.\nМожно ничего не делать.', 'Спокойный вдох.\nЯ рядом.'] }
  ];
  const state = { index: 0, elapsed: 0, paused: false, easy: false, modal: false, ended: false, completed: new Set(), last: performance.now(), cue: -1, lastSecond: -1 };
  let previousFocus = null;
  const video = $('partner-video');
  const media = { pending: false, blocked: false, waiting: video.readyState < 2, failed: false };
  video.muted = true;
  video.defaultMuted = true;
  function syncVideo() {
    const running = !state.paused && !state.modal && !state.ended && !document.hidden;
    if (!running) { if (!video.paused) video.pause(); }
    else if (video.paused && !media.pending && !media.blocked && !media.failed) {
      media.pending = true;
      const attempt = video.play();
      if (attempt) attempt.then(() => {
        media.blocked = false;
        if (state.paused || state.modal || state.ended || document.hidden) video.pause();
      }).catch(() => {
        if (!state.paused && !state.modal && !state.ended && !document.hidden && !media.failed) media.blocked = true;
      }).finally(() => { media.pending = false; updateVideoStatus(); });
      else media.pending = false;
    }
    updateVideoStatus();
  }
  function updateVideoStatus() {
    $('video-start').hidden = !(media.blocked || media.failed) || state.modal || state.ended || state.paused;
    $('video-start').textContent = media.failed ? 'Загрузить видео ещё раз' : 'Включить видео';
    $('video-status').textContent = media.failed ? 'Видео не загрузилось' : media.blocked ? 'Демо · нажми, чтобы включить видео' : media.waiting ? 'Демо · загружаем видео' : 'Демо · видео без звука';
  }
  video.addEventListener('playing', () => { media.waiting = false; media.blocked = false; state.last = performance.now(); updateVideoStatus(); });
  video.addEventListener('waiting', () => { media.waiting = true; updateVideoStatus(); });
  video.addEventListener('canplay', () => { media.waiting = false; updateVideoStatus(); });
  video.addEventListener('error', () => { media.failed = true; media.pending = false; updateVideoStatus(); });
  video.querySelector('source').addEventListener('error', () => { media.failed = true; media.pending = false; updateVideoStatus(); });
  $('video-start').addEventListener('click', () => {
    if (media.failed) { media.failed = false; media.waiting = true; video.load(); }
    media.blocked = false; media.pending = false; syncVideo();
  });
  function announce(text) { $('announcement').textContent = text; }
  function setCaption(text) { $('caption').replaceChildren(...text.split('\n').flatMap((line, i) => i ? [document.createElement('br'), document.createTextNode(line)] : [document.createTextNode(line)])); }
  function render() {
    const seconds = Math.min(60, state.elapsed / 1000);
    $('ring-progress').style.strokeDashoffset = String(238.761 * (1 - seconds / 60));
    document.querySelectorAll('.segment span').forEach((el, i) => { el.style.width = (state.completed.has(i) ? 100 : i === state.index ? seconds / 60 * 100 : 0) + '%'; });
    document.querySelectorAll('.step').forEach((el, i) => {
      el.classList.toggle('active', state.index === i);
      if (state.index === i) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
      el.querySelector('.step-mark').innerHTML = state.completed.has(i) ? '<svg viewBox="0 0 20 20"><path d="m4 10 4 4 8-8" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>' : state.index === i ? '<svg viewBox="0 0 20 20"><path d="M7 5v10l8-5z"/></svg>' : String(i + 1).padStart(2, '0');
    });
    const whole = Math.floor(seconds);
    if (whole !== state.lastSecond) {
      $('avatar-ring').setAttribute('aria-valuenow', String(whole));
      $('avatar-ring').setAttribute('aria-valuetext', `Прошло ${whole} из 60 секунд`);
      state.lastSecond = whole;
    }
    const cue = Math.min(3, Math.floor(seconds / 15));
    if (cue !== state.cue) { state.cue = cue; setCaption((state.easy ? steps[state.index].easy : steps[state.index].cues)[cue]); }
    const speaking = !state.paused && !state.modal && !state.ended && seconds % 15 < 7;
    $('avatar-ring').classList.toggle('speaking', speaking);
    $('wave').classList.toggle('quiet', !speaking);
    $('partner-status').textContent = state.paused ? 'Можно не торопиться' : state.easy ? 'Рядом · мягкий вариант' : 'Рядом с тобой';
    $('pause').setAttribute('aria-label', state.paused ? 'Продолжить минуту' : 'Приостановить минуту');
    $('pause').setAttribute('aria-pressed', String(state.paused));
    $('pause-icon').innerHTML = state.paused ? '<path d="m9 6 9 6-9 6z"/>' : '<path d="M9 6v12M15 6v12"/>';
    $('easier').classList.toggle('selected', state.easy);
    $('easier').querySelector('span').textContent = state.easy ? 'Уже легче' : 'Легче';
    $('easier').disabled = state.easy;
    $('permission').textContent = state.easy ? 'Можно совсем немного. Этого достаточно.' : 'В своём темпе. Как получается.';
    $('next').textContent = state.index === 2 ? 'Завершить минутку' : 'Следующая минутка';
    syncVideo();
  }
  function start(index, easy = false) {
    hideModal(); media.blocked = false; state.completed.delete(index); state.index = index; state.elapsed = 0; state.paused = false; state.easy = easy; state.ended = false; state.cue = -1; state.last = performance.now(); state.lastSecond = -1;
    render(); announce(`${steps[index].name}. Минута началась${easy ? ', мягкий вариант' : ''}.`);
  }
  function easier() { media.blocked = false; state.easy = true; state.cue = -1; state.paused = false; state.last = performance.now(); render(); announce('Мягкий вариант. Время продолжается.'); }
  function showModal(kind) {
    previousFocus = document.activeElement; state.modal = true; $('overlay').hidden = false;
    document.querySelector('.top').inert = true; document.querySelector('.bottom').inert = true; $('video-start').inert = true;
    const configurations = {
      finish: { eyebrow: 'Минута закончилась', title: 'Как тебе сейчас?', copy: 'Можно продолжить, а можно просто<br>побыть в этом ощущении.', actions: [ ['Хорошо', 'primary', () => state.index < 2 ? start(state.index + 1) : end()], ['Хочу полегче', 'secondary', () => start(state.index, true)], ['Пока достаточно', 'text-button', end] ] },
      exit: { eyebrow: 'Можно сделать паузу', title: 'На сегодня достаточно?', copy: 'К минутке можно вернуться<br>в любое удобное время.', actions: [ ['Продолжить минутку', 'primary', () => {hideModal(); state.last = performance.now(); render();}], ['Пока достаточно', 'secondary', end] ] },
      end: { eyebrow: 'Спасибо за эту минуту', title: 'Побудь с этим.', copy: 'Пусть в дне останется<br>немного места для себя.', actions: [ ['Вернуться к минуткам', 'primary', () => {state.completed.clear(); start(0);} ] ] }
    };
    const config = configurations[kind];
    $('sheet-eyebrow').textContent = config.eyebrow; $('sheet-title').textContent = config.title; $('sheet-copy').innerHTML = config.copy;
    $('sheet-actions').replaceChildren(...config.actions.map(([label, className, action]) => { const button = document.createElement('button'); button.className = `button ${className}`; button.textContent = label; button.addEventListener('click', action); return button; }));
    $('sheet').dataset.kind = kind; render(); $('sheet').focus();
  }
  function hideModal() { state.modal = false; $('overlay').hidden = true; document.querySelector('.top').inert = false; document.querySelector('.bottom').inert = false; $('video-start').inert = false; if (previousFocus && document.contains(previousFocus)) previousFocus.focus({preventScroll: true}); }
  function finish() { state.elapsed = 60000; state.completed.add(state.index); showModal('finish'); announce('Минута закончилась. Как тебе сейчас?'); }
  function end() { state.ended = true; showModal('end'); }
  $('pause').addEventListener('click', () => { media.blocked = false; state.paused = !state.paused; state.last = performance.now(); if (state.paused) setCaption('Можно не торопиться.\nЯ рядом.'); else state.cue = -1; render(); announce(state.paused ? 'Минута на паузе.' : 'Продолжаем минуту.'); });
  $('easier').addEventListener('click', easier);
  $('next').addEventListener('click', () => state.index < 2 ? start(state.index + 1) : finish());
  $('close').addEventListener('click', () => showModal('exit'));
  document.querySelectorAll('.step').forEach(el => el.addEventListener('click', () => {const index = Number(el.dataset.step); if (index !== state.index) start(index);}));
  document.addEventListener('keydown', (event) => {
    if (!state.modal) return;
    if (event.key === 'Escape' && $('sheet').dataset.kind === 'exit') { hideModal(); state.last = performance.now(); render(); }
    if (event.key === 'Tab') {
      const buttons = [...$('sheet').querySelectorAll('button')];
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === $('sheet'))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === $('sheet'))) { event.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('visibilitychange', () => { state.last = performance.now(); if (!document.hidden) media.blocked = false; syncVideo(); });
  let lastRender = 0;
  function frame(now) {
    const delta = Math.max(0, Math.min(1000, now - state.last)); state.last = now;
    if (!state.paused && !state.modal && !state.ended && !document.hidden && !video.paused && video.readyState >= 2 && !video.seeking && !media.waiting) { state.elapsed = Math.min(60000, state.elapsed + delta); if (state.elapsed >= 60000) finish(); else if (now - lastRender >= 200) { render(); lastRender = now; } }
    requestAnimationFrame(frame);
  }
  render(); requestAnimationFrame(frame);
})();
