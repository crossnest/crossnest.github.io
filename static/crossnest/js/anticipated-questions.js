(function () {
  "use strict";
  const questions = Array.from(document.querySelectorAll(".cn-faq-questions details"));
  const expand = document.getElementById("faq-expand-all");
  const collapse = document.getElementById("faq-collapse-all");
  if (expand) expand.addEventListener("click", () => questions.forEach(q => { q.open = true; }));
  if (collapse) collapse.addEventListener("click", () => questions.forEach(q => { q.open = false; }));
  function revealHash() {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const target = document.getElementById(id);
    if (target && target.tagName === "DETAILS") { target.open = true; target.scrollIntoView(); }
  }
  window.addEventListener("hashchange", revealHash);
  revealHash();
})();
