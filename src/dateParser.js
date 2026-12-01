const MONTHS = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const ISSUE_RE = /issu/i;
const EXPIRY_RE = /expir|valid\s*(until|till|to|thru|through)|\bexp\b/i;
const BIRTH_RE = /birth|\bdob\b|\bborn\b/i;

function makeDate(year, month, day) {
  if (year < 1900 || year > 2100) return null;
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function monthIndex(name) {
  const key = name.slice(0, 3).toLowerCase();
  return Object.prototype.hasOwnProperty.call(MONTHS, key) ? MONTHS[key] : null;
}

const PATTERNS = [
  {
    re: /\b(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/g,
    build: (a, b, c) => makeDate(+a, +b - 1, +c),
  },
  {
    re: /\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})\b/g,
    build: (a, b, c) => makeDate(+c, +b - 1, +a) || makeDate(+c, +a - 1, +b),
  },
  {
    re: /\b(\d{1,2})(?:st|nd|rd|th)?[\s\-\/.]*([A-Za-z]{3,9})[\s\-\/.,]*(\d{4})\b/g,
    build: (a, b, c) => {
      const m = monthIndex(b);
      return m === null ? null : makeDate(+c, m, +a);
    },
  },
  {
    re: /\b([A-Za-z]{3,9})[\s.]*(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})\b/g,
    build: (a, b, c) => {
      const m = monthIndex(a);
      return m === null ? null : makeDate(+c, m, +b);
    },
  },
];

function findDates(text) {
  const all = [];
  for (const { re, build } of PATTERNS) {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(text)) !== null) {
      const date = build(match[1], match[2], match[3]);
      if (date) {
        all.push({ date, start: match.index, end: match.index + match[0].length });
      }
    }
  }
  all.sort((x, y) => x.start - y.start || y.end - x.end);
  const result = [];
  let lastEnd = -1;
  for (const item of all) {
    if (item.start >= lastEnd) {
      result.push(item);
      lastEnd = item.end;
    }
  }
  return result;
}

function lastMatchIndex(re, text) {
  const g = new RegExp(re.source, 'gi');
  let last = -1;
  let m;
  while ((m = g.exec(text)) !== null) {
    last = m.index;
    if (m[0].length === 0) g.lastIndex++;
  }
  return last;
}

function classify(context) {
  const issue = lastMatchIndex(ISSUE_RE, context);
  const expiry = lastMatchIndex(EXPIRY_RE, context);
  const birth = lastMatchIndex(BIRTH_RE, context);
  const best = Math.max(issue, expiry, birth);
  if (best < 0) return null;
  if (best === expiry) return 'expiry';
  if (best === issue) return 'issue';
  return 'birth';
}

export function extractDates(text) {
  const found = findDates(text || '');
  let prevEnd = 0;
  const items = found.map((f) => {
    const context = text.slice(prevEnd, f.start).slice(-60);
    prevEnd = f.end;
    return { date: f.date, kind: classify(context) };
  });

  let issue = null;
  const issueItem = items.find((i) => i.kind === 'issue');
  if (issueItem) issue = issueItem.date;

  let expiry = null;
  const expiryItems = items.filter((i) => i.kind === 'expiry');
  if (expiryItems.length) expiry = expiryItems[expiryItems.length - 1].date;

  const others = items
    .filter((i) => i.kind === null)
    .map((i) => i.date)
    .sort((a, b) => a - b);

  if (!issue && !expiry && others.length >= 2) {
    issue = others[0];
    expiry = others[others.length - 1];
  } else if (!expiry && others.length) {
    const candidates = others.filter((d) => !issue || d > issue);
    if (candidates.length) expiry = candidates[candidates.length - 1];
  } else if (!issue && others.length) {
    const candidates = others.filter((d) => !expiry || d < expiry);
    if (candidates.length) issue = candidates[0];
  }

  if (issue && expiry && expiry < issue) {
    const tmp = issue;
    issue = expiry;
    expiry = tmp;
  }

  return { issueDate: issue, expiryDate: expiry };
}