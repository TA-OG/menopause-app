/**
 * The URL fragment that points at one plan card: /my-plan?tab=diet#rec-<id>.
 *
 * Its own module (not exported from PlanCard) because the dashboard is a server
 * component and cannot call a function imported from a 'use client' file.
 */
export function recAnchor(id: string): string {
  return `rec-${id}`
}
