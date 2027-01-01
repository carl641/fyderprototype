/* The animated work, team and AI scene at the top of the homepage.
   A small simulation decides where each card is; the CSS decides where the
   stops are. Visitors who prefer reduced motion get a still of each state. */
(() => {
  'use strict';

  const scene = document.getElementById('governance');
  if (!scene) return;

  const $ = (selector) => scene.querySelector(selector);
  const $$ = (selector) => [...scene.querySelectorAll(selector)];

  const stage = $('.scene');
  const cardLayer = $('.cards');
  const playButton = $('.gov-play');
  const switchButton = $('.gov-switch');
  const caption = $('.gov-caption');
  const recordList = $('[data-record]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  /* Settings. Times are in seconds. ---------------------------------------- */
  const BEFORE = { arrival: 1.6, travel: 0.9, byHand: 11, withAI: 6.5, pasteAt: 1.2 };
  const AFTER = { arrival: 1.95, travel: 1, intake: 0.8, prepare: 2.2, review: 2.2, sendBackEvery: 6, perDay: 6 };
  const WARM_UP = 11;        // the scene is already busy when it first appears
  const MAX_WAITING = 40;

  const TASKS = [['Hazard review', 'shield'], ['Budget', 'coins'], ['Proposal', 'doc'], ['Test plan', 'list'], ['Contract', 'pen'], ['Weekly report', 'chart'], ['Spec check', 'compare'], ['Risk memo', 'alert'], ['Training guide', 'book'], ['Site survey', 'pin']];
  // Bigger work people do themselves: while it runs, once it is done, icon, days.
  // The first four match the "No time" places in index.html, one per person.
  const FOCUS = [
    ['Strategy session', 'Strategy set', 'compare', 4],
    ['Revising policies', 'Policies revised', 'pen', 5],
    ['Discussing contract', 'Contract agreed', 'chat', 3],
    ['Mentoring new hires', 'New hires ready', 'people', 4],
    ['Meeting a customer', 'Customer met', 'people', 3],
    ['Planning next year', 'Plan agreed', 'chart', 5],
    ['Training the team', 'Team trained', 'book', 4],
  ];
  const ERRORS = ['Wrong figures', 'Made-up source', 'Out of date', 'Missing section'];
  const DATA = [['Customer list', 'people'], ['Source code', 'code'], ['Contract', 'doc'], ['Staff records', 'list'], ['Budget file', 'coins']];
  const NAMES = ['M. Chen', 'A. Okafor', 'J. Rivera', 'S. Patel'];
  const USES_AI = [false, true, false, true];
  const PACE = [1, 0.9, 1.2, 1.15];   // so people don't all finish together
  const READERS = [0, 1];
  const APPROVERS = [2, 3];

  /* The story, laid over the scene one line at a time. For each line the scene
     freezes and turns grey while the words are spoken and typed. Then it runs for
     `show` seconds, with the point being made blinking (see data-show in the CSS).
     A line without `show` waits for its button.
       at      when each word is spoken, in seconds
       length  when the speaking ends
       lead    seconds the scene runs before the line starts
       says    speech bubbles, by a person's place in NAMES */
  const HEY = 'Hey, let\u2019s use AI!';
  const STORY = [
    { voice: '1-figure-out-ai', text: 'Everyone wants to figure out AI.', at: [0, 0.5, 0.71, 0.8, 1.13, 1.34], length: 1.9, show: 3.5, says: { 0: HEY, 1: HEY, 2: HEY, 3: HEY } },
    { voice: '2-unapproved-systems', text: 'Your team uses some systems, some of which may not be approved, efficient, or accurate.', at: [0, 0.22, 0.55, 0.89, 1.08, 1.89, 2.11, 2.2, 2.42, 2.59, 2.78, 2.91, 3.66, 4.3, 4.48], length: 5, show: 4 },
    { voice: '3-leaks-and-errors', text: 'Without collaborating or approvals, an unorganized system like this leaks data and introduces potential error.', at: [0.1, 0.41, 1.15, 1.35, 2.27, 2.42, 3.15, 3.49, 3.73, 4.26, 4.63, 5.12, 5.27, 5.86, 6.38], length: 6.9, show: 5 },
    { voice: '4-fix-it', text: 'Fix it with Fyder. Click the button.', at: [0, 0.3, 0.38, 0.56, 1.21, 1.48, 1.57], length: 2, button: 'IMPLEMENT FYDER' },
    { voice: '5-secure-environment', text: 'Now the team can assign AI to do work in a secure environment.', at: [0.08, 0.24, 0.33, 0.6, 0.74, 1.14, 1.59, 1.72, 1.84, 2.14, 2.23, 2.26, 2.71], length: 3.4, lead: 1.6, show: 6 },
    { voice: '6-checked-by-people', text: 'All decisions are still checked and initiated by people.', at: [0, 0.23, 0.78, 0.88, 1.24, 1.67, 1.8, 2.42, 2.57], length: 3.1, show: 8 },
    { voice: '7-projects', text: 'They can work on projects that busy work was preventing.', at: [0, 0.21, 0.35, 0.61, 0.76, 1.33, 1.56, 1.88, 2.17, 2.31], length: 3, show: 6.5, says: { 0: 'What if we do this?', 1: 'Ooh, I have an idea!' } },
    { voice: '8-bright-future', text: 'The future of work with AI is bright!', at: [0, 0.16, 0.6, 0.72, 0.95, 1.15, 1.47, 1.67], length: 2.4, button: 'See it without Fyder' },
  ];
  const WITH_FYDER = 4;      // the line the button leads to

  const STATUS = {
    before: 'Illustration: work piles up faster than the team can finish it. Some people paste company data into unapproved AI tools, the data leaks, and some finished work has errors. Nobody has time for bigger work, such as a strategy session or revising policies.',
    after: 'Illustration, with Fyder: the team takes in more work. Fyder reads the sources, drafts and checks each piece inside your network, in a locked FedRAMP IL5 environment. One person reads it, another approves it, and every step is recorded. Work finishes faster and errors are caught in review. With the time freed up, each person also does bigger work of their own that takes days, such as a strategy session, revising policies or discussing a contract.',
  };

  /* State ------------------------------------------------------------------ */
  let mode, waiting, done, people, stations, leaks, record, counts, made, arrivalClock, toolTurn, fixing, focusTurn;
  let moving = [];           // every card and data chip on screen
  let box;                   // measured positions
  let visible = true;
  let chapter = 0;
  let phase = 'ready';       // ready, lead, speak or show
  let chapterClock = 0;

  /* Layout ----------------------------------------------------------------- */
  function measure() {
    const origin = stage.getBoundingClientRect();
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
    };
    const probe = $('.ai-fyder .slot');
    const cardHeight = probe.offsetHeight;
    box = {
      cardHeight,
      work: rect($('[data-pile="work"]')),
      done: rect($('[data-pile="done"]')),
      // Each desk: work in hand, review, then the person's own bigger work
      desks: $$('.person').map((el) => [...el.querySelectorAll('.slot:not(.slot-focus)'), el.querySelector('.slot-focus')].map(rect)),
      stations: $$('.ai-fyder .ai-cell').map((el) => [...el.querySelectorAll('.slot')].map(rect)),
      tools: $$('[data-tool]').map(rect),
      tray: rect($('[data-tray]')),
    };
    const upper = $$('.zone').map(rect);
    const bottom = Math.max(...upper.map((r) => r.y + r.h));
    stage.style.setProperty('--network-before', `${bottom + 16}px`);
  }

  const pileStep = (name) => (name === 'work' && mode === 'before' ? 28 : box.cardHeight + 4);
  const pileRoom = (name) => Math.floor((box[name].h - box.cardHeight) / pileStep(name) + 0.05) + 1;

  function stopAt(item) {
    const [place, a, b] = item.at;
    if (place === 'work' || place === 'done') {
      const room = pileRoom(place);
      return { x: box[place].x, y: box[place].y + Math.min(a, room - 1) * pileStep(place), hidden: a >= room };
    }
    if (place === 'desk') return box.desks[a][b];
    if (place === 'station') return box.stations[a][b];
    if (place === 'answer') return { x: box.desks[a][0].x - 4, y: box.desks[a][0].y + 6 };
    if (place === 'tool') {
      const t = box.tools[a];
      return { x: t.x + t.w / 2 - 58, y: t.y + t.h - 16 };
    }
    // Leaked data: a column when the tray is tall, a row when it is wide
    const { tray } = box;
    const column = tray.h > 60;
    const room = Math.max(1, Math.floor(column ? tray.h / 30 : (tray.w + 6) / 122));
    const i = Math.min(a, room - 1);
    return { x: tray.x + (column ? 0 : i * 122), y: tray.y + (column ? i * 30 : 0), hidden: a >= room };
  }

  /* Cards ------------------------------------------------------------------ */
  function position(item) {
    const to = stopAt(item);
    const t = item.travel ? Math.min(1, item.elapsed / item.travel) : 1;
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    return {
      x: item.from.x + (to.x - item.from.x) * eased,
      y: item.from.y + (to.y - item.from.y) * eased,
      opacity: item.from.opacity + ((to.hidden ? 0 : 1) - item.from.opacity) * eased,
    };
  }

  function move(item, at, travel) {
    item.from = position(item);
    item.at = at;
    item.travel = travel;
    item.elapsed = 0;
    item.clock = 0;
  }

  const landed = (item) => item.elapsed >= item.travel;

  function add(item, className, from) {
    item.el = document.createElement('div');
    item.el.className = className;
    Object.assign(item, { from, elapsed: 0, clock: 0 });
    cardLayer.append(item.el);
    moving.push(item);
    return item;
  }

  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('class', 'icon');
    use.setAttribute('href', `#i-${name}`);
    svg.append(use);
    return svg;
  }

  /* What a card says, its colour, and the small moving badge on its corner */
  function label(card, note, tone = '', badge = '') {
    card.note.textContent = note;
    card.badge.hidden = !badge;
    card.badge.className = `badge badge-${badge}`;
    card.badge.replaceChildren(...(badge ? [icon(badge)] : []));
    card.el.className = `card ${tone && `card-${tone}`}`;
  }

  function makeCard([name, pictureName], details, from) {
    const card = add({ title: name, progress: 0, travel: 0.6, ...details }, 'card', from);
    const title = card.heading = document.createElement('b');
    title.textContent = card.title;
    card.note = document.createElement('span');
    card.bar = document.createElement('i');
    card.badge = document.createElement('span');
    const picture = document.createElement('span');
    picture.className = 'card-icon';
    picture.append(icon(pictureName));
    card.el.append(picture, title, card.note, card.bar, card.badge);
    return card;
  }

  function newCard() {
    const n = made++;
    const card = makeCard(
      TASKS[n % TASKS.length],
      { number: n, tilt: ((n * 37) % 9) - 4, at: ['work', waiting.length] },
      { x: box.work.x - 50, y: box.work.y + box.work.h / 2, opacity: 0 },
    );
    label(card, 'Waiting');
    waiting.push(card);
  }

  function remove(item) {
    moving = moving.filter((other) => other !== item);
    const { el } = item;
    if (reducedMotion.matches) return el.remove();
    el.animate([{ opacity: el.style.opacity || 1 }, { opacity: 0 }], 300).onfinish = () => el.remove();
    el.style.opacity = 0;
  }

  /* Close gaps in a pile after a card joins or leaves */
  function settle(pile, place) {
    pile.forEach((item, i) => { if (item.at[0] !== place || item.at[1] !== i) move(item, [place, i], 0.4); });
  }

  function finish(card, note, tone, badge, travel) {
    card.progress = 0;
    label(card, note, tone, badge);
    done.unshift(card);
    move(card, ['done', 0], travel);
    settle(done, 'done');
    while (done.length > 8) remove(done.pop());
    counts.finished++;
  }

  function takeWork(travel, note) {
    people.forEach((person, p) => {
      if (person.desk || !waiting.length) return;
      const card = waiting.shift();
      person.desk = card;
      label(card, ...note(p));
      move(card, ['desk', p, 0], travel);
      settle(waiting, 'work');
    });
  }

  /* The story -------------------------------------------------------------- */
  const bubbles = $$('.person').map((el) => {
    const bubble = document.createElement('span');
    bubble.className = 'bubble';
    el.append(bubble);
    return bubble;
  });
  /* One player for every line: phones only let a player that was started by a tap
     keep starting on its own */
  const voice = new Audio();
  const recording = (line) => `assets/voice/${line.voice}.mp3`;
  let silent = false;        // no sound for this line, so time it by the clock
  let stuck = 0;
  let heard = 0;

  function playVoice() {
    const line = chapter;
    voice.play().catch((error) => {
      if (error.name !== 'AbortError' && line === chapter) silent = true;
    });
  }

  function setPhase(next) {
    phase = next;
    chapterClock = 0;
    const line = STORY[chapter];
    const showing = phase === 'show';
    scene.classList.toggle('is-ready', phase === 'ready');
    scene.classList.toggle('is-paused', phase === 'ready' || phase === 'speak');
    scene.classList.toggle('is-told', phase === 'speak' || showing);
    scene.classList.toggle('has-button', showing && Boolean(line.button));
    scene.dataset.show = showing ? chapter : '';
    if (line.button) switchButton.textContent = line.button;
    bubbles.forEach((bubble, p) => {
      const words = showing && line.says && line.says[p];
      if (words) bubble.textContent = words;
      bubble.classList.toggle('is-on', Boolean(words));
    });
  }

  function startLine(next) {
    chapter = next;
    setPhase('lead');
    if (!STORY[chapter].lead) speak();
  }

  function speak() {
    const line = STORY[chapter];
    setPhase('speak');
    silent = false;
    stuck = 0;
    heard = 0;
    typed = -1;
    type(reducedMotion.matches ? Infinity : 0);
    document.getElementById('gov-line').textContent = line.text;
    voice.src = recording(line);
    playVoice();
  }

  /* How far into the line the voice is. If it can't play, the clock takes over. */
  function spokenTime(dt) {
    if (silent) return chapterClock;
    if (voice.ended) return Infinity;
    const t = voice.currentTime;
    stuck = t === heard ? stuck + dt : 0;
    heard = t;
    if (voice.error || stuck > 2.5) {
      silent = true;
      voice.pause();
      chapterClock = t;
    }
    return t;
  }

  /* Types up to the word being spoken. The rest is there but clear, so the box
     has its full size from the start and no word jumps to the next row. */
  const shown = document.createElement('span');
  const caret = document.createElement('i');
  const rest = document.createElement('span');
  rest.className = 'is-untyped';
  caption.append(shown, caret, rest);
  let typed = -1;

  function type(t) {
    const { text, at, length } = STORY[chapter];
    let count = 0;
    text.split(' ').forEach((word, i) => {
      const letters = word.length + 1;
      const pace = Math.min(0.09, ((at[i + 1] || length) - at[i]) / letters);
      count += Math.max(0, Math.min(letters, Math.floor((t - at[i]) / pace)));
    });
    if (count === typed) return;
    typed = count;
    shown.textContent = text.slice(0, count);
    rest.textContent = text.slice(count);
  }

  function tellStory(dt) {
    const { lead, length, show } = STORY[chapter];
    chapterClock += dt;
    if (phase === 'lead' && chapterClock >= lead) {
      speak();
    } else if (phase === 'speak') {
      const t = spokenTime(dt);
      if (!reducedMotion.matches) type(t);
      if (t < length) return;
      type(Infinity);
      setPhase('show');
    } else if (phase === 'show' && show && chapterClock >= show) {
      startLine(chapter + 1);
    }
  }

  /* Without governance ----------------------------------------------------- */
  function leakData(p) {
    const start = box.desks[p][0];
    const chip = add(
      { leak: true, at: ['tool', toolTurn++ % box.tools.length], travel: 0.9 },
      'leak',
      { x: start.x + 20, y: start.y + 8, opacity: 0 },
    );
    const [name, picture] = DATA[(toolTurn - 1) % DATA.length];
    chip.el.append(icon(picture), name);
    chip.owner = p;
  }

  function stepBefore(dt) {
    people.forEach((person, p) => {
      const card = person.desk;
      if (!card || !landed(card)) return;
      card.clock += dt;
      const total = (USES_AI[p] ? BEFORE.withAI : BEFORE.byHand) * PACE[p];
      card.progress = Math.min(1, card.clock / total);
      if (USES_AI[p] && !card.pasted && card.clock > BEFORE.pasteAt) {
        card.pasted = true;
        label(card, 'Pasted into AI', 'bad', 'spark');
        leakData(p);
      }
      if (card.clock < total) return;
      person.desk = null;
      person.finished++;
      // AI users get two in three wrong, people working by hand one in three
      const wrong = USES_AI[p] ? person.finished % 3 !== 0 : person.finished % 3 === 2;
      if (wrong) counts.errors++;
      finish(card, wrong ? ERRORS[counts.errors % ERRORS.length] : 'No record kept', wrong ? 'bad' : '', wrong ? 'cross' : '', BEFORE.travel);
    });

    moving.filter((item) => item.leak && item.at[0] === 'tool' && landed(item)).forEach((chip) => {
      chip.clock += dt;
      if (chip.clock < 0.7) return;
      counts.leaks++;
      // The AI's answer goes back to the person while their data goes elsewhere
      const answer = add({ answer: true, at: ['answer', chip.owner], travel: 0.9 }, 'answer', { ...position(chip), opacity: 1 });
      answer.el.append(icon('spark'));
      leaks.unshift(chip);
      move(chip, ['tray', 0], 1);
      settle(leaks, 'tray');
      while (leaks.length > 6) remove(leaks.pop());
    });

    moving.filter((item) => item.answer && landed(item)).forEach(remove);

    takeWork(BEFORE.travel, (p) => (USES_AI[p] ? ['In progress', '', 'pen'] : ['Working by hand', '', 'pen']));
  }

  /* With Fyder ------------------------------------------------------------- */
  const PREPARING = ['Reading sources', 'Drafting', 'Checking'];

  function toStation(card, k) {
    const slot = stations[k].findIndex((held) => !held);
    if (slot < 0) return false;
    stations[k][slot] = card;
    label(card, PREPARING[k], '', ['book', 'spark', 'shield'][k]);
    move(card, ['station', k, slot], AFTER.travel);
    return true;
  }

  function toReviewer(card, group, note, badge) {
    const free = group.filter((p) => !people[p].review);
    if (!free.length) return false;
    const p = free[card.number % free.length];
    people[p].review = card;
    label(card, note, 'review', badge);
    move(card, ['desk', p, 1], AFTER.travel);
    return true;
  }

  function note(card, text) {
    record.unshift([card.title, text]);
    record.length = Math.min(record.length, 3);
    recordList.replaceChildren(...record.map(([title, what]) => {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = title;
      li.append(b, ` ${what}`);
      return li;
    }));
  }

  /* True once a card has been at its stop for the given time */
  function ready(card, dt, time) {
    if (!card || !landed(card)) return false;
    card.clock += dt;
    card.progress = Math.min(1, card.clock / time);
    return card.clock >= time;
  }

  /* Each person's own work: days long, while Fyder's work passes in moments */
  function focusWork(dt) {
    people.forEach((person, p) => {
      const card = person.focus;
      if (!card) {
        person.focusIn -= dt;
        if (person.focusIn > 0) return;
        const [doing, outcome, picture, days] = FOCUS[focusTurn++ % FOCUS.length];
        const place = box.desks[p][2];
        person.focus = makeCard([doing, picture], { outcome, days, at: ['desk', p, 2] }, { x: place.x, y: place.y + 14, opacity: 0 });
        label(person.focus, `Day 1 of ${days}`, 'focus', 'pen');
        return;
      }
      const finished = ready(card, dt, card.days * AFTER.perDay);
      const day = Math.min(card.days, Math.floor(card.progress * card.days) + 1);
      const text = `Day ${day} of ${card.days}`;
      if (card.note.textContent !== text) card.note.textContent = text;
      if (!finished) return;
      person.focus = null;
      person.focusIn = 0.8;
      card.heading.textContent = card.outcome;
      finish(card, `By ${NAMES[p]}`, 'own', 'check', BEFORE.travel);
    });
  }

  /* Runs from the end of the line to the start, so a freed stop can be refilled */
  function stepAfter(dt) {
    APPROVERS.forEach((p) => {
      const card = people[p].review;
      if (!ready(card, dt, AFTER.review)) return;
      people[p].review = null;
      note(card, `approved by ${NAMES[p]}`);
      finish(card, NAMES[p], 'ok', 'check', AFTER.travel);
    });

    READERS.forEach((p) => {
      const card = people[p].review;
      if (!ready(card, dt, AFTER.review)) return;
      // Only one card at a time can go back, or two readers could block the line
      if (!fixing && !card.fixed && card.number % AFTER.sendBackEvery === 2) fixing = card;
      if (fixing === card && !card.fixed) {
        if (!toStation(card, 1)) return;
        card.fixed = true;
        label(card, 'Sent back to fix', 'bad', 'cross');
        counts.caught++;
        note(card, `sent back by ${NAMES[p]}`);
      } else {
        if (!toReviewer(card, APPROVERS, 'Approving', 'stamp')) return;
        if (fixing === card) fixing = null;
      }
      people[p].review = null;
    });

    for (let k = 2; k >= 0; k--) {
      // Hold the next draft place for a card that is being sent back
      if (k === 0 && fixing && !fixing.fixed) continue;
      stations[k].forEach((card, slot) => {
        if (!ready(card, dt, AFTER.prepare)) return;
        const moved = k === 2 ? toReviewer(card, READERS, 'Being read', 'eye') : toStation(card, k + 1);
        if (moved) stations[k][slot] = null;
      });
    }

    people.forEach((person) => {
      if (ready(person.desk, dt, AFTER.intake) && toStation(person.desk, 0)) person.desk = null;
    });

    takeWork(AFTER.travel, () => ['Handing to Fyder']);
    focusWork(dt);
  }

  /* Running ---------------------------------------------------------------- */
  function step(dt) {
    moving.forEach((item) => { item.elapsed += dt; });
    arrivalClock += dt;
    const every = mode === 'before' ? BEFORE.arrival : AFTER.arrival;
    if (arrivalClock >= every) {
      arrivalClock -= every;
      if (waiting.length < MAX_WAITING) newCard();
    }
    (mode === 'before' ? stepBefore : stepAfter)(dt);
  }

  function setCount(name, plain, alert = '') {
    const el = $(`[data-count="${name}"]`);
    const key = `${plain}|${alert}`;
    if (el.dataset.shown === key) return;
    el.dataset.shown = key;
    el.textContent = plain;
    if (alert) {
      const em = document.createElement('em');
      em.textContent = alert;
      el.append(plain ? ' ' : '', em);
    }
  }

  function draw() {
    moving.forEach((item) => {
      const { x, y, opacity } = position(item);
      const untidy = mode === 'before' && item.at[0] === 'work' ? item.tilt : 0;
      item.lean = reducedMotion.matches ? untidy : (item.lean || 0) + (untidy - (item.lean || 0)) * 0.15;
      item.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${item.lean.toFixed(2)}deg)`;
      item.el.style.opacity = opacity.toFixed(2);
      item.el.style.zIndex = landed(item) ? 1 : 2;
      if (item.bar) item.bar.style.transform = `scaleX(${item.progress.toFixed(3)})`;
    });
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    setCount('work', `${waiting.length} waiting`);
    setCount('done', `${counts.finished} finished`, counts.errors ? plural(counts.errors, 'error') : '');
    setCount('leaks', '', plural(counts.leaks, 'data leak'));
    setCount('caught', `${plural(counts.caught, 'error')} caught`);
  }

  function run(seconds) {
    for (let t = 0; t < seconds; t += 0.05) step(0.05);
  }

  function reset() {
    [...moving].forEach(remove);
    waiting = [];
    done = [];
    leaks = [];
    record = [];
    people = NAMES.map(() => ({ desk: null, review: null, focus: null, focusIn: 0, finished: 0 }));
    stations = [[null, null], [null, null], [null, null]];
    counts = { finished: 0, errors: 0, leaks: 0, caught: 0 };
    made = 0;
    arrivalClock = 0;
    toolTurn = 0;
    fixing = null;
    focusTurn = 0;
    recordList.replaceChildren();
    for (let i = 0; i < 6; i++) newCard();
    run(WARM_UP);
  }

  /* A still has nothing in mid-air */
  function still() {
    run(mode === 'before' ? 6 : 36);
    moving.forEach((item) => { item.elapsed = item.travel; });
    draw();
  }

  function setMode(next) {
    mode = next;
    scene.dataset.mode = next;
    if (next === 'before') {
      reset();
    } else {
      // Work already in hand carries straight on; the leaks stop
      moving.filter((item) => item.leak || item.answer).forEach(remove);
      leaks = [];
      counts = { finished: 0, errors: 0, leaks: 0, caught: 0 };
      arrivalClock = 0;
      people.forEach((person, p) => {
        person.focusIn = 1.2 + p * 0.5;   // time frees up one person after another
        if (person.desk) { person.desk.clock = 0; label(person.desk, 'Handing to Fyder'); }
      });
      waiting.forEach((card, i) => move(card, ['work', i], 0.5));
    }
    if (reducedMotion.matches) still(); else draw();
  }

  switchButton.addEventListener('click', () => {
    setMode(mode === 'before' ? 'after' : 'before');
    document.getElementById('gov-status').textContent = STATUS[mode];
    tellFrom(mode === 'before' ? 0 : WITH_FYDER);
  });

  playButton.addEventListener('click', () => {
    tellFrom(0);
    // Fetch the other recordings now, so each is ready when its line comes up
    STORY.slice(1).forEach((line) => fetch(recording(line)).catch(() => {}));
  });

  function tellFrom(line) {
    startLine(line);
    $('.gov-story').focus({ preventScroll: true });   // the button that was clicked is gone
    wake();
  }

  let frame = 0;
  let last = 0;
  function tick(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tellStory(dt);
    if ((phase === 'lead' || phase === 'show') && !reducedMotion.matches) {
      step(dt);
      draw();
    }
    wake();
  }
  function wake() {
    if (frame || !visible || phase === 'ready') return;
    if (performance.now() - last > 200) last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  measure();
  setMode('before');
  setPhase('ready');

  /* The voice waits while the scene is out of sight */
  function checkVoice() {
    if (!visible || document.hidden) voice.pause();
    else if (phase === 'speak' && !silent && !voice.ended) playVoice();
  }
  document.addEventListener('visibilitychange', checkVoice);

  new ResizeObserver(() => { measure(); draw(); }).observe(stage);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; checkVoice(); wake(); }).observe(stage);
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) still(); });

  /* The hero now sits below this scene, so its entrance waits until it is seen */
  const hero = document.querySelector('.hero');
  if (hero) {
    hero.classList.add('is-waiting');
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      hero.classList.remove('is-waiting');
      seen.disconnect();
    }, { rootMargin: '0px 0px -15% 0px' });
    seen.observe(hero);
  }
})();
