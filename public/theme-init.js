(function() {
  try {
    var theme = localStorage.getItem('theme');
    // Default to dark if no theme is set
    if (!theme) theme = 'dark';
    
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {
    console.error('Theme init error:', e);
  }
})();
