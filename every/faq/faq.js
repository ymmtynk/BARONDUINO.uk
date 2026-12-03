const searchArea = document.querySelector('.faq-search');
const searchInput = document.getElementById('faq-search');
const searchStatus = document.getElementById('faq-status');
const groups = Array.from(document.querySelectorAll('.faq-group'));
const questions = Array.from(document.querySelectorAll('.faq-item'));
const searchableText = new Map(questions.map(question => [
  question,
  question.textContent.normalize('NFKC').toLocaleLowerCase()
]));

function filterQuestions() {
  const query = searchInput.value.normalize('NFKC').toLocaleLowerCase().trim();
  const terms = query.split(/\s+/).filter(Boolean);
  let matches = 0;

  for (const question of questions) {
    const visible = terms.every(term => searchableText.get(question).includes(term));
    question.hidden = !visible;
    if (terms.length) question.open = visible;
    if (visible) matches += 1;
  }

  for (const group of groups) {
    group.hidden = !Array.from(group.querySelectorAll('.faq-item')).some(question => !question.hidden);
  }

  const result = document.documentElement.lang === 'en'
    ? `${matches} ${matches === 1 ? 'question found' : 'questions found'}`
    : `${matches}件の質問が見つかりました`;
  searchStatus.textContent = query ? result : '';
}

function revealHash() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;

  if (searchInput.value) {
    searchInput.value = '';
    filterQuestions();
  }

  if (target.matches('.faq-item')) target.open = true;
  target.scrollIntoView();
}

searchArea.hidden = false;
searchInput.addEventListener('input', filterQuestions);
window.addEventListener('hashchange', revealHash);
revealHash();
