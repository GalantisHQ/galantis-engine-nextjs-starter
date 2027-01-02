if (process.env.NODE_ENV === 'production') {
  throw new Error('Write hasAccount and setPassword in lib/password-reset/people.ts for your own accounts.')
}

/** To try it, everybody at example.com has an account. */
export async function hasAccount(email: string): Promise<boolean> {
  return email.endsWith('@example.com')
}

/** Store a hash made for passwords, such as argon2id, and end every session of this person: somebody else may be signed in. */
export async function setPassword(email: string, password: string): Promise<void> {
  if (!email || !password) throw new Error('An address and a password are needed.')
}
