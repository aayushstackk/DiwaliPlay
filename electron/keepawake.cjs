// The free Render server sleeps after about 15 minutes without visitors.
// While the app is open, visit its health page often enough to keep it awake.
function keepAwake(apiOrigin, everyMs = 10 * 60 * 1000) {
  const ping = () =>
    fetch(`${apiOrigin}/api/health`, { signal: AbortSignal.timeout(90000) })
      .then((res) => res.arrayBuffer())
      .catch((err) => console.warn('Server ping failed:', err.message));
  ping();
  const timer = setInterval(ping, everyMs);
  return () => clearInterval(timer);
}

module.exports = { keepAwake };
