/** 3 players = 1 impostor; 4 to 6 = up to 3; 7 to 12 = up to 4. */
export function maxImpostors(players: number): number {
  if (!Number.isFinite(players) || players < 3) return 0
  const count = Math.floor(players)
  if (count <= 3) return 1
  if (count <= 6) return 3
  return 4
}
