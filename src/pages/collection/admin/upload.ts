import type { APIRoute } from 'astro';
import { signedIn } from '../../../collection/auth';
import { isCategory } from '../../../collection/categories';
import { jpegSize } from '../../../collection/jpeg';
import { changePieces, newPieceId, storePhoto } from '../../../collection/pieces';

export const prerender = false;

// Adds one photo. Aliya's page shrinks each photo to a JPEG of at most 2,400 pixels before sending it (which also
// drops the camera's location data), so anything bigger or not a JPEG didn't come from there.
const MAX_BYTES = 4 * 1024 * 1024;
const LONGEST_SIDE = 2400;

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!signedIn(cookies)) return Response.json({ error: 'Please sign in again.' }, { status: 401 });

  const form = await request.formData();
  const photo = form.get('photo');
  const category = form.get('category');
  const caption = String(form.get('caption') ?? '').trim().slice(0, 300);
  const unreadable = () =>
    Response.json({ error: 'That photo couldn’t be read. Please try another.' }, { status: 400 });

  if (!(photo instanceof File) || photo.type !== 'image/jpeg' || photo.size > MAX_BYTES) return unreadable();
  // The photo's size, for laying out The Collection, is read from the file itself, which also checks it's a whole JPEG.
  const size = jpegSize(new Uint8Array(await photo.arrayBuffer()));
  if (!size || size.width > LONGEST_SIDE || size.height > LONGEST_SIDE) return unreadable();
  if (!isCategory(category)) return Response.json({ error: 'Please choose a category.' }, { status: 400 });

  const url = await storePhoto(photo);
  await changePieces((pieces) => [
    { id: newPieceId(), category, caption, photo: url, ...size, added: new Date().toISOString() },
    ...pieces
  ]);
  return Response.json({ ok: true });
};
