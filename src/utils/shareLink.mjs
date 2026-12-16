// A saved report is opened later, on any computer, so its links cannot point at this
// app's own local address.
export function shareLink(url, origin) {
  if (!url.startsWith('/')) return url;
  const local = /^https?:\/\/(127\.0\.0\.1|localhost)(:|$)/.test(origin);
  return (local ? 'https://diwali-game-six.vercel.app' : origin) + url;
}
