/**
 * Removes hidden metadata from a JPEG (EXIF with GPS location and camera serials, XMP, IPTC)
 * without re-encoding the picture. The browser already re-encodes photos before upload, which
 * drops it too; this is the server-side guarantee for uploads that skip the browser step.
 * Non-JPEG bytes are returned unchanged.
 */
export function stripJpegMetadata(input: Uint8Array): Uint8Array {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) return input;
  const parts: Uint8Array[] = [input.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= input.length) {
    if (input[i] !== 0xff) return input; // not a marker where one should be: leave the file alone
    const marker = input[i + 1]!;
    if (marker === 0xda) {
      // start of scan: the rest is picture data
      parts.push(input.subarray(i));
      return concat(parts);
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01 || marker === 0xff) {
      parts.push(input.subarray(i, i + 2));
      i += 2;
      continue;
    }
    const len = (input[i + 2]! << 8) | input[i + 3]!;
    if (len < 2 || i + 2 + len > input.length) return input;
    // APP1 (EXIF/XMP), APP13 (IPTC/Photoshop), COM (comments) are dropped
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!drop) parts.push(input.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return input;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
