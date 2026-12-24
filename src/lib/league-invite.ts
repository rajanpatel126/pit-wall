// Invitation codes go in a URL fragment so they are not sent with page requests.
export function inviteFromFragment(fragment: string): string | null {
  return /^#invite=([A-Za-z0-9_-]{22})$/.exec(fragment)?.[1] ?? null
}

export function leagueInvitePath(code: string): string {
  if (!/^[A-Za-z0-9_-]{22}$/.test(code)) throw new Error('Invalid invitation code')
  return `/#invite=${code}`
}
