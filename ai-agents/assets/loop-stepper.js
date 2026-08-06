// Shared step-through widget: reveals the agent-loop message exchange one
// step at a time, so the learner predicts each step before seeing it.
//
// Usage in a lesson:
//
//   <div id="stepper"></div>
//   <script src="../assets/loop-stepper.js"></script>
//   <script>
//     renderLoopStepper(document.getElementById('stepper'), [
//       { who: 'user', title: 'User asks', detail: '...' },
//       { who: 'llm', title: 'Model requests a tool', code: '{ "name": "getWeather" }' },
//       { who: 'harness', title: 'Your code runs it', detail: '...' },
//     ]);
//   </script>

function renderLoopStepper(root, steps) {
  root.classList.add('stepper');

  const style = document.createElement('style');
  style.textContent = `
    .stepper { font-family: -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif; margin: 1.6rem 0; }
    .stepper-item { display: none; border-left: 3px solid var(--rule); padding: 0.5rem 0 0.5rem 1rem; margin: 0.4rem 0; }
    .stepper-item.revealed { display: block; animation: stepper-in 0.25s ease-out; }
    .stepper-item.who-user    { border-left-color: #3a5a8c; }
    .stepper-item.who-llm     { border-left-color: var(--accent); }
    .stepper-item.who-harness { border-left-color: var(--good); }
    .stepper-who { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
    .who-user .stepper-who    { color: #3a5a8c; }
    .who-llm .stepper-who     { color: var(--accent); }
    .who-harness .stepper-who { color: var(--good); }
    .stepper-title { font-weight: 600; margin: 0.15rem 0; }
    .stepper-detail { font-size: 0.9rem; color: var(--ink-soft); margin: 0.15rem 0; }
    .stepper-item pre { margin: 0.4rem 0 0; font-size: 0.78rem; }
    .stepper-btn {
      font: inherit; font-weight: 600; font-size: 0.9rem;
      background: var(--ink); color: var(--paper);
      border: none; border-radius: 8px; padding: 0.55rem 1.1rem;
      cursor: pointer; margin-top: 0.6rem;
    }
    .stepper-btn:hover { background: var(--accent); }
    .stepper-btn:disabled { background: var(--rule); color: var(--ink-soft); cursor: default; }
    @keyframes stepper-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  `;
  root.appendChild(style);

  const whoLabels = { user: 'User', llm: 'LLM (the model)', harness: 'Harness (your code)' };

  const items = steps.map((step) => {
    const item = document.createElement('div');
    item.className = 'stepper-item who-' + step.who;

    const who = document.createElement('div');
    who.className = 'stepper-who';
    who.textContent = whoLabels[step.who] || step.who;
    item.appendChild(who);

    const title = document.createElement('div');
    title.className = 'stepper-title';
    title.textContent = step.title;
    item.appendChild(title);

    if (step.detail) {
      const detail = document.createElement('div');
      detail.className = 'stepper-detail';
      detail.textContent = step.detail;
      item.appendChild(detail);
    }

    if (step.code) {
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = step.code;
      pre.appendChild(code);
      item.appendChild(pre);
    }

    root.appendChild(item);
    return item;
  });

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'stepper-btn';
  btn.textContent = 'Reveal step 1 of ' + steps.length;

  let revealed = 0;
  btn.addEventListener('click', () => {
    items[revealed].classList.add('revealed');
    revealed += 1;
    if (revealed === steps.length) {
      btn.textContent = 'Loop complete — the model answered in text, so it stops';
      btn.disabled = true;
    } else {
      btn.textContent = 'Reveal step ' + (revealed + 1) + ' of ' + steps.length +
        ' — first, predict what happens next';
    }
  });

  root.appendChild(btn);
}
