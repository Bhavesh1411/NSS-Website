/* Provide feedback on a slow document without locking navigation or scrolling. */
(() => {
  const status = document.createElement('div');
  status.id = 'nss-offline';
  status.setAttribute('role', 'status');
  document.body.append(status);
  function syncConnection() {
    status.hidden = navigator.onLine;
    status.textContent = navigator.onLine ? '' : 'Check your internet connection';
  }
  window.addEventListener('online', syncConnection);
  window.addEventListener('offline', syncConnection);
  syncConnection();

  if (document.readyState !== 'loading') return;
  let indicator;
  const delay = setTimeout(() => {
    indicator = document.createElement('div');
    indicator.id = 'nss-preloader';
    indicator.setAttribute('role', 'status');
    indicator.textContent = 'Loading…';
    document.body.append(indicator);
  }, 350);
  function finish() {
    clearTimeout(delay);
    indicator?.remove();
  }
  document.addEventListener('DOMContentLoaded', finish, { once: true });
  setTimeout(finish, 2500);
})();
