export const POINTS_PER_MINUTE = 3
export const REVIEW_BONUS = 50
export function calcPoints(seconds: number): number {
  return Math.max(Math.floor(seconds / 60) * POINTS_PER_MINUTE, 3)
}
export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
