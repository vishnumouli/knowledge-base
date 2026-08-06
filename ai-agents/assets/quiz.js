// Shared quiz widget. Usage in a lesson:
//
//   <div class="quiz" id="quiz"></div>
//   <script src="../assets/quiz.js"></script>
//   <script>
//     renderQuiz(document.getElementById('quiz'), [
//       { q: 'Question text?', options: ['A', 'B', 'C', 'D'], answer: 1, explain: 'Why B is right.' },
//     ]);
//   </script>
//
// Feedback is immediate (shown on click), which keeps the retrieval-practice
// feedback loop as tight as possible.

function renderQuiz(root, questions) {
  let answered = 0;
  let correct = 0;

  const scoreEl = document.createElement('p');
  scoreEl.className = 'quiz-score';

  questions.forEach((item, qi) => {
    const card = document.createElement('div');
    card.className = 'quiz-question';

    const qText = document.createElement('p');
    qText.className = 'q-text';
    qText.textContent = (qi + 1) + '. ' + item.q;
    card.appendChild(qText);

    const feedback = document.createElement('div');
    feedback.className = 'quiz-feedback';

    const buttons = item.options.map((opt, oi) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        buttons.forEach((b) => (b.disabled = true));
        buttons[item.answer].classList.add('correct');

        const isRight = oi === item.answer;
        if (isRight) {
          correct += 1;
          feedback.className = 'quiz-feedback show-good';
          feedback.textContent = 'Correct. ' + item.explain;
        } else {
          btn.classList.add('incorrect');
          feedback.className = 'quiz-feedback show-bad';
          feedback.textContent = 'Not quite. ' + item.explain;
        }

        answered += 1;
        if (answered === questions.length) {
          scoreEl.textContent = 'Score: ' + correct + ' / ' + questions.length +
            (correct === questions.length
              ? ' — solid. You can move on.'
              : ' — reread the sections for the ones you missed, then try again tomorrow.');
          scoreEl.classList.add('show');
        }
      });
      card.appendChild(btn);
      return btn;
    });

    card.appendChild(feedback);
    root.appendChild(card);
  });

  root.appendChild(scoreEl);
}
