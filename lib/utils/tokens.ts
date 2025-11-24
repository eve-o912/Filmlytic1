const DEFAULT_TOKEN_PREFIX = "EVT"
const TOKEN_CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
const TOKEN_LENGTH = 6

export function generateRandomToken(prefix: string = DEFAULT_TOKEN_PREFIX) {
  const normalizedPrefix = prefix?.trim().toUpperCase() || DEFAULT_TOKEN_PREFIX
  let randomPart = ""
  for (let i = 0; i < TOKEN_LENGTH; i++) {
    const idx = Math.floor(Math.random() * TOKEN_CHARSET.length)
    randomPart += TOKEN_CHARSET[idx]
  }
  return `${normalizedPrefix}-${randomPart}`
}

export function generateTokenBatch(count: number, prefix?: string) {
  if (!Number.isFinite(count) || count <= 0) {
    throw new Error("Token count must be a positive number")
  }

  const generated = new Set<string>()
  while (generated.size < count) {
    generated.add(generateRandomToken(prefix))
  }
  return Array.from(generated)
}

