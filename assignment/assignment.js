const printButton = document.getElementById('print');
printButton.hidden = false;
printButton.addEventListener('click', () => window.print());

const languages = document.querySelector('.languages');
function updateLanguageLinks() {
  for (const link of languages.querySelectorAll('a')) link.hash = location.hash;
}
updateLanguageLinks();
window.addEventListener('hashchange', updateLanguageLinks);
languages.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  try {
    localStorage.setItem('assignment-language', link.hreflang);
  } catch { /* Direct language links also work without browser storage. */ }
});
