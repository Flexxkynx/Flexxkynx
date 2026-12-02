/**
 * Alarmsignale: Ton (Web Audio), Vibration, Mitteilung.
 * iPhone: Ton geht nur, wenn er einmal per Tipp freigeschaltet wurde; Mitteilungen nur, wenn die App
 * zum Home-Bildschirm hinzugefügt ist (iOS 16.4+). Vibration gibt es auf dem iPhone im Browser nicht.
 */
let ctx: AudioContext | null = null

/** Muss aus einem Tipp heraus aufgerufen werden (Browser-Regel für Ton) */
export function tonFreischalten(): void {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

/** Drei kurze Töne; dringend = höher und lauter */
export function piepen(dringend = false): void {
  if (!ctx) return
  try {
    const start = ctx.currentTime + 0.05
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.value = dringend ? 1320 : 880
      const t = start + i * 0.32
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(dringend ? 0.35 : 0.2, t + 0.02)
      gain.gain.setValueAtTime(dringend ? 0.35 : 0.2, t + 0.18)
      gain.gain.linearRampToValueAtTime(0, t + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.25)
    }
  } catch {
    /* Ton nicht möglich */
  }
}

export function vibrieren(): void {
  try {
    navigator.vibrate?.([400, 150, 400, 150, 400])
  } catch {
    /* nicht unterstützt */
  }
}

export function mitteilungenErlaubt(): boolean {
  return typeof Notification !== 'undefined' && Notification.permission === 'granted'
}

export async function mitteilungenAnfragen(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false
  if (Notification.permission === 'granted') return true
  try {
    return (await Notification.requestPermission()) === 'granted'
  } catch {
    return false
  }
}

export async function mitteilung(titel: string, text: string, tag: string): Promise<void> {
  if (!mitteilungenErlaubt()) return
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(titel, { body: text, tag, icon: './icon-192.png', badge: './icon-192.png' })
    else new Notification(titel, { body: text, tag })
  } catch {
    /* Mitteilung nicht möglich */
  }
}
