import { supabase } from './supabase'

// Shrinks a photo to at most 512px so phone pictures upload quickly.
export async function shrink(file, max = 512) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
  return new Promise((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error('Could not read that image'))), 'image/jpeg', 0.85))
}

export async function uploadAvatar(userId, file) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file')
  const blob = await shrink(file)
  const path = `${userId}/avatar`
  const up = await supabase.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg' })
  if (up.error) throw up.error
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId)
  if (error) throw error
  return path
}

// Photos for the public website (executives). Admins only; stored in the public 'site-media' bucket.
export async function uploadSitePhoto(file, folder = 'executives', max = 600) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file')
  const blob = await shrink(file, max)
  const path = `${folder}/${Date.now()}.jpg`
  const { error } = await supabase.storage.from('site-media').upload(path, blob, { contentType: 'image/jpeg' })
  if (error) throw error
  return path
}
