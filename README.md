# Fyder homepage

A static page in plain HTML, CSS and a little JavaScript. There is no build step and nothing to install.

- `index.html`: the page
- `css/styles.css`: all styles, with colours as custom properties at the top
- `js/governance.js`: the animated work, team and AI scene at the top of the page. Speeds, task names and people are settings at the top of the file
- `assets/voice/`: the recordings for the story told over that scene. The words, their timing and which recording goes with them are in `STORY` in `js/governance.js`
- `js/scenes.js`: the short looping animation at the top of each section. Each one is a list of timed steps
- `assets/`: logos and the Barlow font (licence in `assets/fonts/OFL.txt`)

To view it, open `index.html` in a browser.

The scroll effects are CSS scroll-driven animations. Browsers that don't support
them, and visitors who prefer reduced motion, see the finished state instead.

## Links still to be connected

These have no destination yet: `#pricing`, `#all-features`, `#signin`, `#docs` and `#privacy`.
