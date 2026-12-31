/* The short loops at the top of each section.
   A scene is a list of timed steps that send cards between the stops marked
   data-at in the HTML. Scenes play only while they are on screen. Visitors who
   prefer reduced motion get a still from near the end of each loop. */
(() => {
  'use strict';

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const TRAVEL = 0.8;

  /* Scenes. Times are in seconds. at(time, step) schedules a step.
     card(id, stop, icon, title, note, tone, badge)  shows a card at a stop
     go(id, stop)                                    sends it to another stop
     say(id, note, tone, badge)                      changes what it says
     work(id, seconds)                               fills its progress bar
     token(id, stop, icon)                           shows a small round icon
     drop(id)                                        takes an item away
     light(part)                                     outlines the active part
     on(part)                                        switches a part on       */
  const SCENES = {
    how: {
      length: 17, still: 15.5,
      script({ at, card, go, say, work, light }) {
        at(0, () => { light('ask'); card('ask', 'ask', 'shield', 'Hazard check', 'New request', '', 'chat'); });
        [['read', 'Reading', 'book'], ['analyze', 'Comparing', 'chart'], ['draft', 'Drafting', 'pen']].forEach(([stop, note, badge], i) => {
          at(1.2 + i * 1.6, () => { light('works'); go('ask', stop); say('ask', note, '', badge); });
          at(2 + i * 1.6, () => work('ask', 0.8));
        });
        ['KES-102', 'KES-103', 'KES-104'].forEach((name, i) => {
          at(6 + i * 0.2, () => { if (!i) { light('stops'); } card(name, 'draft', 'list', name, 'Needs approval', 'review', 'lock'); go(name, `stop${i}`); });
        });
        at(6.1, ({ drop }) => drop('ask'));
        [0, 1].forEach((i) => {
          const name = ['KES-102', 'KES-103'][i];
          at(7.8 + i * 2.2, () => { light('decide'); go(name, 'decide'); say(name, 'Approving', 'review', 'stamp'); });
          at(9.4 + i * 2.2, () => { go(name, `record${i}`); say(name, 'J. Rivera', 'ok', 'check'); });
        });
        at(12, () => { go('KES-104', 'decide'); say('KES-104', 'Skipping', 'review', 'eye'); });
        at(13.3, () => { light('works'); go('KES-104', 'draft'); say('KES-104', 'AI adjusts', '', 'back'); });
        at(14.6, () => { light('record'); go('KES-104', 'record2'); say('KES-104', 'Skipped, noted', '', 'list'); });
      },
    },

    structure: {
      length: 15, still: 13,
      script({ at, card, go, say, drop, light }) {
        at(0, () => {
          card('standards', 'org0', 'book', 'Standards', 'For everyone');
          card('policies', 'org1', 'shield', 'Policies', 'For everyone');
          card('eng', 'eng-own', 'compare', 'Specs, ICDs', 'Team only');
          card('office', 'office-own', 'doc', 'SOWs, CDRLs', 'Team only');
          card('soft', 'soft-own', 'code', 'Repositories', 'Team only');
          card('skill', 'eng-me', 'spark', 'Hazard check', 'Personal Skill', '', 'lock');
          card('mine1', 'office-me', 'chat', 'My threads', 'Private', '', 'lock');
          card('mine2', 'soft-me', 'chat', 'My threads', 'Private', '', 'lock');
          light('org');
        });
        ['eng', 'office', 'soft'].forEach((team, i) => {
          at(1 + i * 0.15, () => { card(`down${i}`, 'org0', 'book', 'Standards', 'From the top'); go(`down${i}`, `${team}-new`); });
          at(3.8, () => drop(`down${i}`));
        });
        at(4.4, () => { light('eng'); go('skill', 'eng-new'); say('skill', 'Team Skill', '', 'up'); });
        at(7, () => { light('org'); go('skill', 'org2'); say('skill', 'Shared upward', 'ok', 'up'); });
        ['office', 'soft', 'eng'].forEach((team, i) => at(9.2 + i * 0.4, () => {
          card(`copy${i}`, 'org2', 'spark', 'Hazard check', 'Ready to use', 'ok', 'check');
          go(`copy${i}`, `${team}-new`);
        }));
      },
    },

    models: {
      length: 15.4, still: 14.2,
      script({ at, card, go, say, work, light }) {
        const tasks = [
          ['Draft report', 'doc', 'fast', 'Fast model'],
          ['Hard review', 'eye', 'strong', 'Strongest model'],
          ['Fix a script', 'code', 'coding', 'Coding model'],
          ['Sensitive data', 'lock', 'own', 'Your own GPUs'],
        ];
        at(0, () => tasks.forEach(([title, icon], i) => card(i, `task${i}`, icon, title, 'Next')));
        tasks.forEach(([, , model, note], i) => {
          const t = 0.8 + i * 3.4;
          at(t, () => { light('keep'); go(i, 'hub'); say(i, 'Picking a model', '', 'compare'); });
          at(t + 1, () => { light(model); go(i, model); say(i, note, '', 'spark'); });
          at(t + 1.8, () => work(i, 0.9));
          at(t + 2.8, () => { go(i, `task${i}`); say(i, 'Done', 'ok', 'check'); });
        });
      },
    },

    adoption: {
      length: 14.5, still: 13,
      script({ at, crew, card, go, work, light }) {
        const stages = [
          [['Reading', 'book'], ['Drafting', 'pen']],
          [['Weekly review', 'eye'], ['Research', 'chart'], ['Cross-check', 'compare'], ['Caught early', 'alert']],
          [['Team Library', 'book'], ['Shared Skill', 'spark'], ['Know-how', 'people'], ['New member', 'plug'], ['Best practice', 'shield'], ['Less rework', 'back']],
        ];
        const notes = ['Faster', 'More often', 'Shared'];
        const starts = [0.6, 4, 8.6];
        at(0, () => { crew('crew', 'crew1'); light('stage1'); });
        stages.forEach((cards, s) => {
          if (s) at(starts[s] - 0.9, () => { go('crew', `crew${s + 1}`); light(`stage${s + 1}`); });
          cards.forEach(([title, icon], i) => {
            const id = `${s}-${i}`;
            at(starts[s] + i * 0.55, () => { card(id, `crew${s + 1}`, icon, title, notes[s], '', s === 0 ? 'clock' : 'check'); go(id, `s${s + 1}-${i}`); });
            at(starts[s] + i * 0.55 + 0.8, () => work(id, 0.7));
          });
        });
      },
    },

    features: {
      length: 16, still: 14.8,
      script({ at, card, go, say, work, light }) {
        [
          ['Torque limit?', 'eye', 'Answer', 'With its source', 'ok', 'check'],
          ['Update tracker', 'list', 'KES-102', 'Needs approval', 'review', 'stamp'],
          ['Make a brief', 'pen', 'Briefing', 'Ready to share', 'ok', 'check'],
          ['Open risks?', 'chart', 'Risk board', 'Always current', 'ok', 'check'],
          ['Two versions', 'compare', 'Differences', 'All in writing', 'ok', 'check'],
          ['Every Monday', 'clock', 'Weekly digest', 'Starts itself', 'ok', 'check'],
        ].forEach(([ask, icon, title, note, tone, badge], i) => {
          const t = i * 2.3;
          at(t, () => { light('ask'); card(i, 'ask', icon, ask, 'Asking', '', 'chat'); });
          at(t + 0.8, () => { light('fyder'); go(i, 'hub'); say(i, 'Working on it', '', 'spark'); });
          at(t + 1.6, () => work(i, 0.6));
          at(t + 2.3, ({ rename }) => { light('results'); rename(i, title); go(i, `r${i}`); say(i, note, tone, badge); });
        });
      },
    },

    close: {
      length: 12, still: 11,
      script({ at, card, go, say, work, token, drop, light, on }) {
        at(0, () => { light('one'); card('job', 'problem', 'alert', 'Real problem', 'One to start', '', 'pen'); });
        at(0.9, () => work('job', 1.2));
        at(2.3, () => { light('measure'); go('job', 'result'); say('job', 'Measuring', 'review', 'chart'); });
        [0, 1, 2, 3].forEach((i) => at(3.2 + i * 0.5, () => on(`bar${i}`)));
        at(5.4, () => say('job', 'It works', 'ok', 'check'));
        [0, 1, 2, 3, 4, 5].forEach((i) => {
          const t = 6 + i * 0.45;
          at(t, () => { if (!i) light('scale'); token(i, 'result', 'spark'); go(i, `unit${i}`); });
          at(t + TRAVEL, () => { on(`unit${i}`); drop(i); });
        });
      },
    },
  };

  function make(tag, className, ...children) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.append(...children);
    return el;
  }

  function draw(id, className = 'icon') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('class', className);
    use.setAttribute('href', `#${id}`);
    svg.append(use);
    return svg;
  }
  const icon = (name) => draw(`i-${name}`);

  function start(root, { length, still, script }) {
    const layer = root.querySelector('.cards');
    const button = root.querySelector('.flow-pause');
    const parts = [...root.querySelectorAll('[data-part]')];
    let stops = {};
    let items = {};
    let steps = [];
    let clock = 0;
    let next = 0;
    let paused = false;
    let visible = false;

    function measure() {
      const origin = layer.getBoundingClientRect();
      stops = {};
      root.querySelectorAll('[data-at]').forEach((el) => {
        const r = el.getBoundingClientRect();
        stops[el.dataset.at] = { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
      });
    }

    function target(item) {
      const stop = stops[item.stop];
      if (!item.centred) return stop;
      return { ...stop, x: stop.x + stop.w / 2 - 15, y: stop.y + stop.h / 2 - 15 };
    }

    function position(item) {
      const to = target(item);
      const t = item.travel ? Math.min(1, (clock - item.since) / item.travel) : 1;
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      return { x: item.from.x + (to.x - item.from.x) * eased, y: item.from.y + (to.y - item.from.y) * eased };
    }

    function add(id, stop, el, extra) {
      const item = { el, stop, travel: 0, since: clock, born: clock, ...extra };
      item.from = target(item);
      items[id] = item;
      layer.append(el);
    }

    function fade(el) {
      if (reducedMotion.matches) return el.remove();
      el.animate([{ opacity: el.style.opacity || 1 }, { opacity: 0 }], 300).onfinish = () => el.remove();
      el.style.opacity = 0;
    }

    const stage = {
      card(id, stop, picture, title, note, tone, badge) {
        const item = { title: make('b', '', title), note: make('span'), bar: make('i'), badge: make('span', 'badge') };
        add(id, stop, make('div', 'card', make('span', 'card-icon', icon(picture)), item.title, item.note, item.bar, item.badge), item);
        stage.say(id, note, tone, badge);
      },
      token(id, stop, picture) { add(id, stop, make('div', 'token', icon(picture)), { centred: true }); },
      crew(id, stop) { add(id, stop, make('div', 'crew', ...['chen', 'okafor', 'rivera', 'patel'].map((name) => draw(`face-${name}`, 'face'))), {}); },
      go(id, stop) {
        const item = items[id];
        item.from = position(item);
        Object.assign(item, { stop, travel: TRAVEL, since: clock, job: null });
      },
      say(id, note, tone = '', badge = '') {
        const item = items[id];
        item.note.textContent = note;
        item.el.className = `card ${tone && `card-${tone}`}`;
        item.badge.hidden = !badge;
        item.badge.className = `badge badge-${badge}`;
        item.badge.replaceChildren(...(badge ? [icon(badge)] : []));
      },
      rename(id, title) { items[id].title.textContent = title; },
      work(id, seconds) { items[id].job = { since: clock, seconds }; },
      drop(id) { fade(items[id].el); delete items[id]; },
      light(name) { parts.forEach((el) => el.classList.toggle('is-lit', el.dataset.part === name)); },
      on(name) { parts.find((el) => el.dataset.part === name).classList.add('is-on'); },
    };

    script({ ...stage, at: (time, run) => steps.push({ time, run }) });
    steps.sort((a, b) => a.time - b.time);

    function reset() {
      Object.values(items).forEach((item) => fade(item.el));
      items = {};
      clock = 0;
      next = 0;
      parts.forEach((el) => el.classList.remove('is-lit', 'is-on'));
    }

    function advance(dt) {
      clock += dt;
      if (clock >= length) reset();
      while (next < steps.length && steps[next].time <= clock) steps[next++].run(stage);
    }

    function render() {
      Object.values(items).forEach((item) => {
        const { x, y } = position(item);
        const hidden = !stops[item.stop].w;
        const settled = clock - item.since >= item.travel;
        item.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        item.el.style.opacity = hidden ? 0 : reducedMotion.matches ? 1 : Math.min(1, (clock - item.born) / 0.3).toFixed(2);
        item.el.style.zIndex = settled ? 1 : 2;
        if (item.bar) item.bar.style.transform = `scaleX(${item.job ? Math.min(1, (clock - item.job.since) / item.job.seconds).toFixed(3) : 0})`;
      });
    }

    function showStill() {
      reset();
      while (clock < still) advance(0.05);
      Object.values(items).forEach((item) => { item.travel = 0; });
      render();
    }

    let frame = 0;
    let last = 0;
    function wake() {
      if (frame || paused || !visible || reducedMotion.matches) return;
      if (performance.now() - last > 200) last = performance.now();
      frame = requestAnimationFrame((now) => {
        frame = 0;
        advance(Math.max(0, Math.min(0.05, (now - last) / 1000)));
        last = now;
        render();
        wake();
      });
    }

    button.addEventListener('click', () => {
      paused = !paused;
      button.textContent = paused ? 'Play' : 'Pause';
      root.classList.toggle('is-paused', paused);
      wake();
    });

    measure();
    if (reducedMotion.matches) showStill();
    new ResizeObserver(() => { measure(); render(); }).observe(root);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }, { rootMargin: '-15% 0px' }).observe(root);
    reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) showStill(); else wake(); });
  }

  document.querySelectorAll('[data-scene]').forEach((root) => start(root, SCENES[root.dataset.scene]));
})();
