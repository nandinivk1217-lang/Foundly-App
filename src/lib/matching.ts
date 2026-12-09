import { ItemReport, MatchSuggestion } from '../types/foundly';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'from', 'that', 'this', 'have', 'was',
  'were', 'lost', 'found', 'item', 'inside', 'outside', 'around', 'campus',
  'left', 'building', 'floor', 'room', 'very', 'some', 'small', 'large',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

function jaccardOverlap(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) {
      intersection += 1;
    } else {
      for (const other of setB) {
        if (other.includes(token) || token.includes(other)) {
          intersection += 0.5;
          break;
        }
      }
    }
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : Math.min(1, intersection / union);
}

export function computeItemMatch(source: ItemReport, candidate: ItemReport): MatchSuggestion | null {
  if (source.id === candidate.id) return null;
  if (source.reportType === candidate.reportType) return null;
  if (source.status !== 'active' || candidate.status !== 'active') return null;

  let score = 0;
  const reasons: string[] = [];

  // 1. Category (30 pts)
  if (source.category === candidate.category) {
    score += 30;
    reasons.push(`Same category (${source.category})`);
  }

  // 2. Item name similarity (30 pts)
  const nameA = source.itemName.toLowerCase().trim();
  const nameB = candidate.itemName.toLowerCase().trim();
  if (nameA === nameB) {
    score += 30;
    reasons.push('Exact item name match');
  } else if (nameA.includes(nameB) || nameB.includes(nameA)) {
    score += 24;
    reasons.push('Closely matching item name');
  } else {
    const nameOverlap = jaccardOverlap(tokenize(nameA), tokenize(nameB));
    if (nameOverlap > 0) {
      score += Math.round(nameOverlap * 28);
      reasons.push('Shared item name keywords');
    }
  }

  // 3. Colour similarity (15 pts)
  const colourA = tokenize(source.colour);
  const colourB = tokenize(candidate.colour);
  const colourOverlap = jaccardOverlap(colourA, colourB);
  if (colourOverlap > 0) {
    score += Math.round(colourOverlap * 15);
    reasons.push(`Similar colour (${candidate.colour})`);
  }

  // 4. Location similarity (15 pts)
  const locOverlap = jaccardOverlap(tokenize(source.location), tokenize(candidate.location));
  if (locOverlap > 0) {
    score += Math.round(locOverlap * 15);
    reasons.push(`Nearby location (${candidate.location})`);
  }

  // 5. Description keyword overlap (10 pts)
  const descOverlap = jaccardOverlap(tokenize(source.description), tokenize(candidate.description));
  if (descOverlap > 0) {
    score += Math.round(descOverlap * 10);
    reasons.push('Matching description details');
  }

  const finalScore = Math.min(99, Math.round(score));
  if (finalScore < 30 || reasons.length === 0) {
    return null;
  }

  return {
    sourceItem: source,
    candidateItem: candidate,
    score: finalScore,
    reasons,
  };
}

export function findMatchesForItem(target: ItemReport, allItems: ItemReport[], maxResults = 5): MatchSuggestion[] {
  const suggestions: MatchSuggestion[] = [];
  for (const candidate of allItems) {
    const match = computeItemMatch(target, candidate);
    if (match) {
      suggestions.push(match);
    }
  }
  return suggestions.sort((a, b) => b.score - a.score).slice(0, maxResults);
}

export function findMatchesForUserItems(
  userItems: ItemReport[],
  allItems: ItemReport[],
  maxResults = 8,
): MatchSuggestion[] {
  const activeUserItems = userItems.filter((item) => item.status === 'active');
  const allMatches: MatchSuggestion[] = [];
  for (const item of activeUserItems) {
    allMatches.push(...findMatchesForItem(item, allItems, 3));
  }
  return allMatches.sort((a, b) => b.score - a.score).slice(0, maxResults);
}
