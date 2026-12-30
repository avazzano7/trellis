export function addUp(usage) {
  const total = { read: 0, written: 0 };
  for (const used of usage) {
    total.read += used.read;
    total.written += used.written;
  }
  return total;
}

// One line for the Lead and each agent, with the biggest first.
export function groupByAgent(usage) {
  const names = [...new Set(usage.map((used) => used.name))];
  return names
    .map((name) => {
      const own = usage.filter((used) => used.name === name);
      return { ...own.at(-1), ...addUp(own) };
    })
    .sort((a, b) => countTokens(b) - countTokens(a));
}

export function countTokens({ read, written }) {
  return read + written;
}

const short = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

export function showTokens(used) {
  return short.format(countTokens(used));
}

export function showReadAndWritten({ read, written }) {
  return `${short.format(read)} read · ${short.format(written)} written`;
}
