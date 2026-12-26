import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity'
import { cleanName, LeagueError } from './league-store'

const filter = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers })

export function publicNickname(input: unknown) {
  const name = cleanName(input, 24).normalize('NFKC').replace(/\s+/g, ' ')
  const compact = name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  if (name.length > 24 || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N}_ -]*$/u.test(name) ||
      /(?:admin|moderator|pitwall|pitleague|official|support|https?|www)/.test(compact) ||
      filter.hasMatch(name) || filter.hasMatch(compact)) {
    throw new LeagueError('Choose a different nickname. Use letters, numbers, spaces, hyphens or underscores.', 400)
  }
  return name
}
