const { config } = require('../config');

// Dev keys allow 20 req/s and 100 req/2min. We space requests out and
// serialize them so bursts from spammed commands stay under the limit.
const MIN_INTERVAL_MS = 75;
let chain = Promise.resolve();

function throttle() {
  const next = chain.then(
    () => new Promise((resolve) => setTimeout(resolve, MIN_INTERVAL_MS))
  );
  chain = next.catch(() => {});
  return next;
}

function apiError(message, userMessage) {
  const err = new Error(message);
  err.userMessage = userMessage;
  return err;
}

/**
 * Fetch a Riot API endpoint.
 * Returns parsed JSON, or null on 404 (player/game not found).
 * Throws with a user-friendly message on auth/rate-limit/server errors.
 */
async function riotFetch(url, attempt = 0) {
  await throttle();

  const res = await fetch(url, {
    headers: { 'X-Riot-Token': config.riotApiKey },
  });

  if (res.status === 404) return null;

  if (res.status === 401 || res.status === 403) {
    throw apiError(
      `Riot API auth error ${res.status}`,
      'The Riot API key is invalid or expired (dev keys only last 24 hours). ' +
        'Get a fresh one at https://developer.riotgames.com/ and update the .env file.'
    );
  }

  if (res.status === 429) {
    if (attempt >= 3) {
      throw apiError(
        'Riot API rate limit exceeded',
        'The Riot API rate limit was hit. Try again in a couple of minutes.'
      );
    }
    const waitSec = Number(res.headers.get('retry-after')) || 2;
    await new Promise((resolve) => setTimeout(resolve, waitSec * 1000));
    return riotFetch(url, attempt + 1);
  }

  if (!res.ok) {
    throw apiError(
      `Riot API error ${res.status} for ${url}`,
      `Riot's servers returned an error (${res.status}). Try again shortly.`
    );
  }

  return res.json();
}

module.exports = { riotFetch };
