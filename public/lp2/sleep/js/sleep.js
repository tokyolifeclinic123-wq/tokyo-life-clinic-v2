const questions = [
  ['いま、一番気になる眠りの悩みは？','眠りの悩み',['寝つくまでに時間がかかる','夜中に何度も目が覚める','朝、予定より早く目が覚める','眠った感じがしない・その他']],
  ['いつ頃から気になっていますか？','気になり始めた時期',['ここ1か月以内','1〜3か月ほど前','3か月より前','はっきり覚えていない']],
  ['睡眠のお薬を使ったことはありますか？','睡眠薬の使用経験',['現在使っている','以前使っていた','使ったことはない','診察のときに話したい']],
];
const art = [
  ['1F6CF','1F319','1F305','1F971'],
  ['1F4C5','1F5D3','1F4DA','1F914'],
  ['1F48A','1F5C2','1F331','1F4AC'],
];
const answers = [];
let step = 0;
let advancing = false;
const el = id => document.getElementById(id);
const legend = document.querySelector('legend');
const draftKey = 'olune.sleep-survey.v1';
const exitDialog = el('exit-dialog');
let destination = null;
let inProgress = false;

function confirmBrowserExit(event) {
  event.preventDefault();
  event.returnValue = true;
}

function saveProgress(resumeAt) {
  inProgress = true;
  window.addEventListener('beforeunload', confirmBrowserExit);
  try {
    sessionStorage.setItem(draftKey, JSON.stringify({ answers, step: resumeAt }));
  } catch {
    // The survey still works when browser storage is unavailable.
  }
}

function restoreProgress() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey));
    // Older tabs may already have reached the former fourth question.
    if (Array.isArray(draft?.answers) && draft.answers.length >= questions.length && draft.step >= questions.length) {
      draft.answers = draft.answers.slice(0, questions.length);
      draft.step = questions.length - 1;
    }
    if (!draft || !Array.isArray(draft.answers) || !draft.answers.length ||
        draft.answers.length > questions.length || !Number.isInteger(draft.step) ||
        draft.step < 0 || draft.step >= questions.length || draft.step > draft.answers.length ||
        !draft.answers.every((choice, i) => questions[i][2].includes(choice))) return;
    answers.push(...draft.answers);
    step = draft.step;
    saveProgress(step);
  } catch {
    // Ignore stale or unavailable tab storage.
  }
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!inProgress || !link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      link.target === '_blank' || typeof exitDialog.showModal !== 'function') return;
  event.preventDefault();
  destination = link.href;
  const remaining = questions.length - answers.length;
  el('exit-message').textContent = remaining
    ? 'あと' + remaining + '問で、睡眠相談メモを確認できます。'
    : '回答内容を見直して、睡眠相談メモを確認できます。';
  exitDialog.returnValue = '';
  exitDialog.showModal();
});

exitDialog.addEventListener('close', () => {
  const url = destination;
  destination = null;
  if (exitDialog.returnValue === 'leave' && url) {
    window.removeEventListener('beforeunload', confirmBrowserExit);
    location.assign(url);
  }
});
window.addEventListener('pageshow', () => {
  if (inProgress) window.addEventListener('beforeunload', confirmBrowserExit);
});

function render(focus = true) {
  const [prompt,,choices] = questions[step];
  legend.textContent = prompt;
  el('counter').textContent = 'あと' + (questions.length - step) + '問';
  [...el('bars').children].forEach((bar,i) => bar.classList.toggle('done', i <= step));
  el('options').replaceChildren(...choices.map((choice, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.setAttribute('aria-label', choice);
    card.setAttribute('aria-pressed', answers[step] === choice);
    const picture = '/lp2/sleep/img/sleep-cards/' + art[step][index] + '.png';
    card.innerHTML = '<span class="turn"><span class="front face"><img alt=""><b></b></span><span class="rear face"><small>✓ 選択中</small><b></b></span></span>';
    card.querySelector('img').src = picture;
    card.querySelectorAll('b').forEach(text => text.textContent = choice);
    card.onclick = () => {
      if (advancing) return;
      advancing = true;
      el('prev').disabled = true;
      answers[step] = choice;
      saveProgress(Math.min(step + 1, questions.length - 1));
      el('options').querySelectorAll('.card').forEach(button => {
        button.setAttribute('aria-pressed', button.getAttribute('aria-label') === answers[step]);
      });
      const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 640;
      window.setTimeout(() => {
        advancing = false;
        el('prev').disabled = false;
        advance();
      }, delay);
    };
    return card;
  }));
  el('prev').hidden = step === 0;
  if (focus) { legend.focus({preventScroll:true}); window.scrollTo(0,0); }
}
function advance() {
  if (step < questions.length - 1) { step++; render(); return; }
  inProgress = false;
  window.removeEventListener('beforeunload', confirmBrowserExit);
  try { sessionStorage.removeItem(draftKey); } catch { /* Storage can be disabled. */ }
  if (exitDialog.open) exitDialog.close('continue');
  const list = document.querySelector('dl');
  list.replaceChildren();
  questions.forEach((q,i) => {
    const term = document.createElement('dt');
    const value = document.createElement('dd');
    term.textContent = q[1];
    value.textContent = answers[i];
    list.append(term,value);
  });
  el('quiz').hidden = true;
  el('result').hidden = false;
  document.body.classList.add('finished');
  el('status').textContent = '';
  document.querySelector('h2').focus({preventScroll:true});
  window.scrollTo(0,0);
}
el('prev').onclick = () => { step--; saveProgress(step); render(); };
el('edit').onclick = () => {
  saveProgress(step);
  document.body.classList.remove('finished');
  el('result').hidden = true;
  el('quiz').hidden = false;
  render();
};
el('copy').onclick = async () => {
  const memo = questions.map((q,i) => q[1] + '：' + answers[i]).join('\n');
  try {
    await navigator.clipboard.writeText(memo);
    el('status').textContent = '相談メモをコピーしました。';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector('dl'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    el('status').textContent = 'メモを選択しました。端末のコピー操作で保存できます。';
  }
};
restoreProgress();
render(false);
