import { useEffect, useRef, useState } from 'react'
import type { GpsPunkt } from '../modules/lenkzeit/auto'

export type GpsStatus = 'aus' | 'sucht' | 'aktiv' | 'verweigert' | 'fehlt'

/** Beobachtet die Position, solange `an` true ist, und meldet jeden Punkt */
export function useGps(an: boolean, beiPunkt: (p: GpsPunkt) => void): GpsStatus {
  const [status, setStatus] = useState<GpsStatus>('aus')
  const rueckruf = useRef(beiPunkt)
  rueckruf.current = beiPunkt
  useEffect(() => {
    if (!an) {
      setStatus('aus')
      return
    }
    if (!('geolocation' in navigator)) {
      setStatus('fehlt')
      return
    }
    setStatus('sucht')
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setStatus('aktiv')
        rueckruf.current({
          zeit: pos.timestamp,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          speed: pos.coords.speed,
          genauigkeit: pos.coords.accuracy,
        })
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? 'verweigert' : 'sucht'),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 30_000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [an])
  return status
}
