/* The Mercury Fest order server on Railway (repo IvanISK/gens-matcha-mercuryfest).
   Used by mercuryfest/index.html, mercuryfest/counter/ and mercuryfest/order/.
   If the Railway address ever changes, this is the only line to update. */
window.MF_API = 'https://gens-matcha-mercuryfest-production.up.railway.app';

// Testing on a computer: a local copy of the site talks to a local server.
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.MF_API = 'http://localhost:3100';
