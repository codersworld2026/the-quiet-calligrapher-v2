// A JPEG's width and height, read from its frame header, or nothing if the file isn't a whole JPEG: one that opens
// with the start-of-image marker, has a frame header before its image data, and closes with the end-of-image marker.
export function jpegSize(bytes: Uint8Array): { width: number; height: number } | undefined {
  const at = (i: number) => (bytes[i] << 8) | bytes[i + 1];
  if (bytes.length < 4 || at(0) !== 0xffd8 || at(bytes.length - 2) !== 0xffd9) return;
  let i = 2;
  while (i + 4 <= bytes.length && bytes[i] === 0xff) {
    const marker = bytes[i + 1];
    // Fill bytes, and the markers that stand alone without a length.
    if (marker === 0xff) {
      i += 1;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    // The image data, or the end, came before any frame header.
    if (marker === 0xda || marker === 0xd9) return;
    const length = at(i + 2);
    if (length < 2 || i + 2 + length > bytes.length) return;
    // A frame header (markers C0 to CF, apart from C4, C8 and CC, which are other segments): precision, height, width.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      if (length < 8) return;
      const height = at(i + 5);
      const width = at(i + 7);
      return width && height ? { width, height } : undefined;
    }
    i += 2 + length;
  }
}
