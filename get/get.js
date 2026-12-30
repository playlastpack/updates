// updates.playlastpack.com/get/#ID.SECRET: asks for the key of the newest file, loads the locked file from our update address, unlocks it here, adds the file number and saves the ZIP.
const W = document.currentScript.dataset.worker, $ = i => document.getElementById(i), NAMES = { 'fpv-sluggers': 'FPV Sluggers', 'fpv-gate-crashers': 'FPV Gate Crashers', 'fpv-age-cores': 'FPV Age Cores', standsmith: 'Standsmith', app: 'Last Pack', setup: 'Last Pack Goggles Setup' }, ZIP = ['zip', 'application/zip'], KIND = { app: ['apk', 'application/vnd.android.package-archive'], setup: ['exe', 'application/octet-stream'] }
const m = /^#([a-z0-9-]{2,40})\.([A-Za-z0-9_-]{22,64})$/.exec(location.hash), phone = /Android/.test(navigator.userAgent), inApp = /; wv\)|Patreon|FBAN|FBAV|Instagram|Discord/i.test(navigator.userAgent), say = t => { $('say').textContent = t }
const WHY = { 404: 'This link doesn’t work. Open it again from your purchase on Patreon.', 410: 'This link has ended. The new one is in your purchase on Patreon.', 503: 'There is no version to download right now. Please come back later.', 429: 'Too many downloads today. Please come back tomorrow.' }, TRY = 'It didn’t work. Check your internet and try again.'
const ask = async what => { const r = await fetch(W, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: `${m[1]} ${m[2]} ${what}`, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' }); if (!r.ok) throw { why: WHY[r.status] || TRY }; return r.json() }
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n }), crc = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0 }
async function open(f, id) {
  if (!/^[a-z0-9][a-z0-9.-]{3,80}\.locked$/.test(f.file) || !(f.size > 28 && f.size < 2 ** 28)) throw {}; const r = await fetch('../' + f.file, { credentials: 'omit' }); if (!r.ok) throw {}
  const b = new Uint8Array(await r.arrayBuffer()), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join(''); if (b.length !== f.size || h !== f.sha) throw {}
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: new TextEncoder().encode(`${id} ${f.version}`) }, await crypto.subtle.importKey('raw', b64(f.key), 'AES-GCM', false, ['decrypt']), b.subarray(12)))
}
/** The ZIP with one more file, stored beside lastpack.list. Everything that was in it stays byte for byte. */
function add(zip, text) {
  const v = new DataView(zip.buffer, zip.byteOffset, zip.length), T = new TextDecoder(); let e = zip.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw {}
  const count = v.getUint16(e + 10, true), size = v.getUint32(e + 12, true), at = v.getUint32(e + 16, true); if (count === 65535 || at === 0xffffffff || at + size !== e) throw {}; let folder = null
  for (let p = at, i = 0; i < count; i++) { if (v.getUint32(p, true) !== 0x02014b50) throw {}; const n = v.getUint16(p + 28, true), name = T.decode(zip.subarray(p + 46, p + 46 + n)); if (/^[^/]+\/(app\/)?lastpack\.list$/.test(name)) folder = name.slice(0, -13); if (name.endsWith('/lastpack.group')) throw {}; p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true) }
  if (folder === null) throw {}; const data = new TextEncoder().encode(text), name = new TextEncoder().encode(folder + 'lastpack.group'), c = crc(data), L = new Uint8Array(30 + name.length), C = new Uint8Array(46 + name.length), l = new DataView(L.buffer), d = new DataView(C.buffer), end = zip.slice(e), x = new DataView(end.buffer)
  const same = (o, s) => { o.setUint16(s, 20, true); o.setUint16(s + 8, 0x5c21, true); o.setUint32(s + 10, c, true); o.setUint32(s + 14, data.length, true); o.setUint32(s + 18, data.length, true); o.setUint16(s + 22, name.length, true) }   // the date in every number file is 1 Jan 2026
  l.setUint32(0, 0x04034b50, true); same(l, 4); L.set(name, 30); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); same(d, 6); d.setUint32(42, at, true); C.set(name, 46)
  x.setUint16(8, count + 1, true); x.setUint16(10, count + 1, true); x.setUint32(12, size + C.length, true); x.setUint32(16, at + L.length + data.length, true); return [zip.subarray(0, at), L, data, zip.subarray(at, e), C, end]
}
const save = (parts, name, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4) }
const fail = e => { say(e?.why || TRY); $('go').disabled = $('src').disabled = false }
async function get(what) {
  $('go').disabled = $('src').disabled = true; say('Downloading. Keep this page open.')
  try {
    const f = await ask(what), z = await open(f, m[1]), base = `${NAMES[m[1]].replace(/ /g, '-')}-${f.version}`; [end, type] = what === 'file' && KIND[m[1]] || ZIP; save(f.number ? add(z, f.number) : [z], `${base}${what === 'source' ? '-source' : ''}.${end}`, type); say('Your download is ready.')
    if (what === 'file') { $('how').textContent = m[1] === 'app' ? 'Open the file on your Android phone and allow the install.' : m[1] === 'setup' ? 'Open the file on your Windows computer.' : phone ? 'Open the file and choose Last Pack. The game is then in your Library.' : 'Unpack the ZIP and open START-HERE. On an Android phone, open this link on the phone.'; $('next').hidden = false } $('go').disabled = $('src').disabled = false
  } catch (e) { fail(e) }
}
if (!m || !NAMES[m[1]]) say(WHY[404]); else {
  $('name').textContent = NAMES[m[1]]; document.title = `${NAMES[m[1]]} download`
  if (inApp) say('Open this page in Chrome: use the menu at the top, then “Open in browser”.'); else ask('look').then(f => { say(`Version ${f.version}, ${Math.ceil(f.size / 1e6)} MB`); $('go').hidden = false; $('src').hidden = !f.source }).catch(fail)
  $('go').onclick = () => get('file'); $('src').onclick = () => get('source')
}
