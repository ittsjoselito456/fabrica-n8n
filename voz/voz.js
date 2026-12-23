import { AGENTES, VOZ } from './agentes.js'
const $ = s => document.querySelector(s)
const micro = $('#micro')
const recordar = (k, v) => { try { return v === undefined ? localStorage['voz-' + k] : (localStorage['voz-' + k] = v) } catch {} }
let modo = 'libre', parar = null, turno = 0
let sesion = crypto.randomUUID()

AGENTES.forEach(([n], i) => $('#agente').add(new Option(n, i)))
$('#agente').onchange = () => { sesion = crypto.randomUUID(); callar(); poner('agente', 'Ahora hablas con: ' + AGENTES[$('#agente').value][0]) }

const TXT = { libre: 'Pulsa el micrófono y habla', oyendo: 'Te escucho. Me paro solo cuando termines', pensando: 'Un momento…', hablando: 'Pulsa para interrumpir' }
function cambiar(m, t) {
  modo = m; $('#estado').textContent = t || TXT[m]
  micro.className = m; micro.disabled = m === 'pensando'
  micro.setAttribute('aria-label', { libre: 'Hablar', oyendo: 'Terminar de hablar', pensando: 'Esperando', hablando: 'Interrumpir' }[m])
}
function poner(clase, t) {
  const d = document.createElement('div'); d.className = 'm ' + clase; d.textContent = t
  $('#charla').append(d); d.scrollIntoView({ block: 'end' }); return d
}

// --- Voz de respuesta: la pone Windows, no sale del equipo
function cargarVoces() {
  const v = speechSynthesis.getVoices().filter(x => x.lang.toLowerCase().startsWith('es'))
    .sort((a, b) => b.localService - a.localService || b.lang.startsWith('es-ES') - a.lang.startsWith('es-ES'))
  $('#voz').replaceChildren(...v.map(x => new Option(x.name.replace(/^Microsoft /, '') + (x.localService ? '' : ' (en línea)'), x.voiceURI)))
  if (!v.length) $('#voz').add(new Option('Sin voz en español', ''))
  const g = recordar('nombre'); if (v.some(x => x.voiceURI === g)) $('#voz').value = g
}
speechSynthesis.addEventListener?.('voiceschanged', cargarVoces); cargarVoces()
$('#voz').onchange = e => recordar('nombre', e.target.value)
function callar() { turno++; speechSynthesis.cancel(); if (modo === 'hablando') cambiar('libre') }
async function hablar(t) {
  const mio = ++turno, voz = speechSynthesis.getVoices().find(v => v.voiceURI === $('#voz').value)
  if (!voz) { cambiar('libre', 'No hay ninguna voz en español instalada en Windows'); return false }
  cambiar('hablando')
  const limpio = t.replace(/[*#`>]/g, '').replace(/^\s*[-•]\s*/gm, '')
  for (const f of limpio.match(/[^.!?\n]+(?:[.!?](?!\s|$)[^.!?\n]*)*[.!?]*/g) || []) {
    if (!f.trim()) continue
    if (mio !== turno) return false
    await new Promise(ok => { const u = new SpeechSynthesisUtterance(f.trim()); u.voice = voz; u.lang = voz.lang; u.onend = u.onerror = ok; speechSynthesis.speak(u) })
  }
  if (mio !== turno) return false
  cambiar('libre'); return true
}

// --- Micrófono
async function grabar() {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  const ctx = new AudioContext(), an = ctx.createAnalyser(), rec = new MediaRecorder(flujo), trozos = []
  an.fftSize = 2048; ctx.createMediaStreamSource(flujo).connect(an)
  const datos = new Float32Array(an.fftSize), ini = performance.now()
  let hablo = 0, ultimo = 0, ruido = 0.004
  try {
    await new Promise((ok, mal) => {
      rec.ondataavailable = e => trozos.push(e.data); rec.onstop = ok; rec.onerror = () => mal(new Error('micro'))
      const fin = () => { clearInterval(reloj); if (rec.state !== 'inactive') rec.stop() }
      parar = fin
      const reloj = setInterval(() => {
        an.getFloatTimeDomainData(datos)
        const nivel = Math.sqrt(datos.reduce((s, x) => s + x * x, 0) / datos.length), t = performance.now()
        if (nivel > Math.max(0.012, ruido * 3)) { hablo++; ultimo = t } else ruido = ruido * 0.95 + nivel * 0.05
        if ((hablo > 3 && t - ultimo > 1600) || (hablo <= 3 && t - ini > 8000) || t - ini > 60000) fin()
      }, 60)
      rec.start()
    })
    if (hablo <= 3) return null
    return await aWav(await ctx.decodeAudioData(await new Blob(trozos, { type: rec.mimeType }).arrayBuffer()))
  } finally { parar = null; flujo.getTracks().forEach(p => p.stop()); ctx.close() }
}
async function aWav(buf) {
  const hz = 16000, off = new OfflineAudioContext(1, Math.ceil(buf.duration * hz), hz), src = off.createBufferSource()
  src.buffer = buf; src.connect(off.destination); src.start()
  const x = (await off.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + x.length * 2))
  const s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  s(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, x.length * 2, true)
  x.forEach((m, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, m)) * 32767, true))
  return new Promise(ok => { const l = new FileReader(); l.onload = () => ok(l.result.split(',')[1]); l.readAsDataURL(new Blob([v])) })
}

// --- n8n
async function pedir(url, chatInput) {
  let r
  try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'sendMessage', sessionId: sesion, chatInput }), signal: AbortSignal.timeout(90000) }) }
  catch { throw new Error('No he podido conectar con n8n. Comprueba que Docker está en marcha.') }
  if (r.status === 401 || r.status === 403) throw new Error('Tienes que iniciar sesión en n8n en este navegador: abre http://localhost:5678, entra y vuelve aquí.')
  if (r.status === 404 || r.status === 502) throw new Error('n8n todavía está arrancando o el agente no está publicado. Prueba en un minuto.')
  const j = await r.json().catch(() => null)
  if (!r.ok || typeof j?.output !== 'string') throw new Error('El agente ha dado un error. Revisa la clave en Credentials > Gemini Synkotech.')
  return j.output
}
async function preguntar(t) {
  poner('yo', t); cambiar('pensando')
  const espera = poner('agente', '…')
  try { const r = await pedir(AGENTES[$('#agente').value][1], t); espera.textContent = r; espera.scrollIntoView({ block: 'end' }); return await hablar(r) }
  catch (e) { espera.remove(); throw e }
}
async function fallo(e) {
  cambiar('libre')
  poner('error', e.name === 'NotAllowedError' ? 'El navegador no tiene permiso para usar el micrófono. Actívalo en el icono junto a la dirección.' : e.name === 'NotFoundError' ? 'No encuentro ningún micrófono en este equipo.' : e.message)
}
async function turnoDeVoz() {
  try {
    do {
      cambiar('oyendo')
      const audio = await grabar()
      if (!audio) return cambiar('libre', 'No te he oído. Pulsa y prueba otra vez')
      cambiar('pensando', 'Pasando tu voz a texto…')
      const t = (await pedir(VOZ, audio)).trim()
      if (!t || t.includes('[NADA]')) return cambiar('libre', 'No te he entendido. Pulsa y prueba otra vez')
      if (!await preguntar(t)) return
    } while ($('#seguida').checked)
  } catch (e) { fallo(e) }
}
micro.onclick = () => { if (modo === 'libre') turnoDeVoz(); else if (modo === 'oyendo') parar?.(); else if (modo === 'hablando') callar() }
$('#escrito').onsubmit = async e => {
  e.preventDefault(); const t = $('#texto').value.trim()
  if (!t || modo === 'pensando' || modo === 'oyendo') return
  callar(); $('#texto').value = ''
  try { await preguntar(t) } catch (x) { fallo(x) }
}
