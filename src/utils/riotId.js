/** Split "Faker#KR1" into { gameName, tagLine }. Returns null if invalid. */
function parseRiotId(input) {
  if (!input) return null;
  const idx = input.lastIndexOf('#');
  if (idx <= 0 || idx === input.length - 1) return null;
  const gameName = input.slice(0, idx).trim();
  const tagLine = input.slice(idx + 1).trim();
  if (!gameName || !tagLine) return null;
  return { gameName, tagLine };
}

module.exports = { parseRiotId };
