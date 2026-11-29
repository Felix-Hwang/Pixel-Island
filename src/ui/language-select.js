'use strict';
(() => {
  const TITLE = 'Choose a language'; // always English, because no language is chosen yet on the first run
  PI.ui.language = {
    open(done) {
      const guess = PI.lang() || PI.detectLang();
      const panel = document.createElement('div'), title = document.createElement('h1'), list = document.createElement('div');
      panel.className = 'panel lang';
      title.id = 'screen-title';
      title.lang = 'en';
      title.textContent = TITLE;
      list.className = 'buttons';
      for (const l of PI.langs()) {
        const b = document.createElement('button'), name = document.createElement('span');
        b.type = 'button'; b.lang = l;
        name.className = 'name';
        name.textContent = PI.langName(l);
        b.append(PI.ui.flag(l), name);
        if (PI.langEnglish(l) !== PI.langName(l)) {
          const english = document.createElement('span');
          english.className = 'english'; english.lang = 'en';
          english.textContent = PI.langEnglish(l);
          b.append(english);
        }
        if (l === guess) { b.classList.add('current'); b.autofocus = true; }
        b.addEventListener('click', () => {
          for (const other of list.children) other.disabled = true;
          b.setAttribute('aria-busy', 'true');
          const ready = () => { b.removeAttribute('aria-busy'); for (const other of list.children) other.disabled = false; };
          PI.needLang(l).then(() => { ready(); PI.setLang(l); done(); }, ready);
        });
        list.append(b);
      }
      panel.append(title, list);
      PI.ui.modal.show(panel);
    },
  };
})();
