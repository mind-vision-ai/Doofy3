// Script classique, exécuté avant l'affichage pour éviter un flash du mauvais thème.
(function () {
  try {
    var theme = localStorage.getItem('mva-theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  } catch (e) { /* stockage indisponible : le thème du système s'applique */ }
})();
