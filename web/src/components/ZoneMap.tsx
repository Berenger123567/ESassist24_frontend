import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Crosshair, MapPin } from 'lucide-react'

export interface MapPoint {
  lat: number
  lng: number
  accuracyMeters?: number | null
  label?: string
}

interface ZoneMapProps {
  center: MapPoint | null
  onPointChange?: (point: MapPoint) => void
  radiusKm?: number
  readOnly?: boolean
}

const MIN_RADIUS_METERS = 500
const PRECISION_DIGITS = 3

function roundCoordinate(value: number): number {
  const factor = 10 ** PRECISION_DIGITS
  return Math.round(value * factor) / factor
}

function isCoordinate(value: string): value is string {
  const parsed = Number(value)
  return value.trim() !== '' && Number.isFinite(parsed)
}

function approximateRadius(point: MapPoint | null): number {
  if (!point || typeof point.accuracyMeters !== 'number' || point.accuracyMeters <= 0) {
    return 1000
  }
  return Math.max(MIN_RADIUS_METERS, Math.round(point.accuracyMeters))
}

export function ZoneMap({
  center,
  onPointChange,
  radiusKm,
  readOnly = false,
}: ZoneMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const circleRef = useRef<L.Circle | null>(null)
  const changeRef = useRef(onPointChange)
  const readOnlyRef = useRef(readOnly)
  const initialCenterRef = useRef(center)

  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    changeRef.current = onPointChange
    readOnlyRef.current = readOnly
  }, [onPointChange, readOnly])

  useEffect(() => {
    const container = containerRef.current
    if (!container || mapRef.current) return

    const initialCenter = initialCenterRef.current
    const initial = initialCenter ?? { lat: 9.5, lng: 2.2 }
    const map = L.map(container, { scrollWheelZoom: false }).setView(
      [initial.lat, initial.lng],
      initialCenter ? 11 : 6,
    )
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; contributeurs OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (readOnlyRef.current) return
      const next = {
        lat: roundCoordinate(event.latlng.lat),
        lng: roundCoordinate(event.latlng.lng),
        accuracyMeters: null,
      }
      setNotice('Point approximatif sélectionné sur la carte.')
      changeRef.current?.(next)
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
      circleRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (markerRef.current) {
      markerRef.current.remove()
      markerRef.current = null
    }
    if (circleRef.current) {
      circleRef.current.remove()
      circleRef.current = null
    }

    if (!center) return

    const meters =
      typeof radiusKm === 'number' && radiusKm > 0
        ? Math.round(radiusKm * 1000)
        : approximateRadius(center)

    circleRef.current = L.circle([center.lat, center.lng], {
      radius: meters,
      color: '#0b2545',
      fillColor: '#f2b705',
      fillOpacity: 0.16,
      weight: 2,
    }).addTo(map)
    markerRef.current = L.marker([center.lat, center.lng]).addTo(map)
    map.setView([center.lat, center.lng], map.getZoom(), { animate: false })
  }, [center, center?.lat, center?.lng, center?.accuracyMeters, radiusKm])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (!active) return
      setLatitude(center ? roundCoordinate(center.lat).toFixed(PRECISION_DIGITS) : '')
      setLongitude(center ? roundCoordinate(center.lng).toFixed(PRECISION_DIGITS) : '')
    })
    return () => {
      active = false
    }
  }, [center])

  function locate() {
    setNotice(null)
    if (!('geolocation' in navigator)) {
      setNotice('Géolocalisation indisponible : saisissez des coordonnées approximatives.')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        const next = {
          lat: roundCoordinate(position.coords.latitude),
          lng: roundCoordinate(position.coords.longitude),
          accuracyMeters: position.coords.accuracy,
        }
        setNotice(
          `Position approximative obtenue (précision annoncée : ${Math.round(position.coords.accuracy)} m).`,
        )
        changeRef.current?.(next)
      },
      () => {
        setLocating(false)
        setNotice('Position refusée ou indisponible : saisissez des coordonnées approximatives.')
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  function submitManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isCoordinate(latitude) || !isCoordinate(longitude)) return

    const lat = Number(latitude)
    const lng = Number(longitude)
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setNotice('Coordonnées invalides.')
      return
    }

    changeRef.current?.({
      lat: roundCoordinate(lat),
      lng: roundCoordinate(lng),
      accuracyMeters: null,
    })
    setNotice('Coordonnées approximatives enregistrées : aucune précision exacte n’est garantie.')
  }

  const displayRadius =
    typeof radiusKm === 'number' && radiusKm > 0
      ? Math.round(radiusKm * 1000)
      : approximateRadius(center)

  return (
    <div className="zone-map">
      <div
        className="zone-map__canvas"
        ref={containerRef}
        role="img"
        aria-label="Carte de localisation approximative"
      />

      <div className="zone-map__toolbar">
        {!readOnly ? (
          <>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={locate}
              disabled={locating}
            >
              <Crosshair size={15} aria-hidden="true" />
              {locating ? 'Localisation…' : 'Utiliser ma position'}
            </button>

            <form className="zone-map__manual" onSubmit={submitManual}>
              <label>
                Latitude approx.
                <input
                  type="text"
                  inputMode="decimal"
                  value={latitude}
                  onChange={(event) => setLatitude(event.target.value)}
                  placeholder="6.367"
                />
              </label>
              <label>
                Longitude approx.
                <input
                  type="text"
                  inputMode="decimal"
                  value={longitude}
                  onChange={(event) => setLongitude(event.target.value)}
                  placeholder="2.417"
                />
              </label>
              <button type="submit" className="btn btn--outline btn--sm">
                Appliquer
              </button>
            </form>
          </>
        ) : null}
      </div>

      {notice ? (
        <p className="zone-map__notice" role="status">
          {notice}
        </p>
      ) : null}

      <p className="zone-map__legend">
        <MapPin size={14} aria-hidden="true" />
        {center
          ? `Zone affichée avec une marge d’environ ${Math.max(1, Math.round(displayRadius / 1000))} km : la position exacte n’est pas publiée.`
          : 'Aucune position sélectionnée. Le point peut venir de la carte, du navigateur ou d’une saisie manuelle.'}
      </p>
    </div>
  )
}
