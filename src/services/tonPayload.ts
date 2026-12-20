const textEncoder = new TextEncoder()

export function encodeTonComment(comment: string) {
  const commentBytes = textEncoder.encode(comment)
  if (commentBytes.length > 120) throw new Error('TON payment comment is too long.')

  const body = new Uint8Array(4 + commentBytes.length)
  body.set(commentBytes, 4)
  const cell = new Uint8Array(2 + body.length)
  cell[0] = 0
  cell[1] = body.length * 2
  cell.set(body, 2)

  const boc = new Uint8Array(11 + cell.length)
  boc.set([0xb5, 0xee, 0x9c, 0x72, 0x01, 0x01, 0x01, 0x01, 0x00, cell.length, 0x00])
  boc.set(cell, 11)
  return btoa(String.fromCharCode(...boc))
}
