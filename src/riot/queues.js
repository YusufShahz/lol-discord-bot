// Common queue IDs -> readable names. Fallback: "Queue <id>".
const QUEUES = {
  0: 'Custom',
  400: 'Normal (Draft)',
  420: 'Ranked Solo/Duo',
  430: 'Normal (Blind)',
  440: 'Ranked Flex',
  450: 'ARAM',
  490: 'Quickplay',
  700: 'Clash',
  720: 'ARAM Clash',
  830: 'Co-op vs AI (Intro)',
  840: 'Co-op vs AI (Beginner)',
  850: 'Co-op vs AI (Intermediate)',
  900: 'ARURF',
  1020: 'One for All',
  1300: 'Nexus Blitz',
  1400: 'Ultimate Spellbook',
  1700: 'Arena',
  1710: 'Arena',
  1900: 'Pick URF',
  2400: 'Swarm',
};

function queueName(queueId, gameMode) {
  return QUEUES[queueId] || gameMode || `Queue ${queueId}`;
}

module.exports = { queueName };
