import { useState } from 'react'
import { Icon } from '../components/Icon'
import { Sheet, toast } from '../components/ui'
import { useSettings } from '../state/settings'

export const CITIES: [string, number, number][] = [
  ['Jakarta', -6.2088, 106.8456],
  ['Bandung', -6.9175, 107.6191],
  ['Bekasi', -6.2383, 106.9756],
  ['Bogor', -6.595, 106.8166],
  ['Depok', -6.4025, 106.7942],
  ['Tangerang', -6.1783, 106.6319],
  ['Serang', -6.1201, 106.1503],
  ['Cirebon', -6.732, 108.5523],
  ['Semarang', -6.9667, 110.4167],
  ['Yogyakarta', -7.7956, 110.3695],
  ['Solo', -7.5755, 110.8243],
  ['Surabaya', -7.2575, 112.7521],
  ['Malang', -7.9666, 112.6326],
  ['Denpasar', -8.6705, 115.2126],
  ['Mataram', -8.5833, 116.1167],
  ['Kupang', -10.1772, 123.607],
  ['Medan', 3.5952, 98.6722],
  ['Banda Aceh', 5.5483, 95.3238],
  ['Padang', -0.9471, 100.4172],
  ['Pekanbaru', 0.5071, 101.4478],
  ['Batam', 1.0456, 104.0305],
  ['Jambi', -1.6101, 103.6131],
  ['Palembang', -2.9761, 104.7754],
  ['Bengkulu', -3.8004, 102.2655],
  ['Bandar Lampung', -5.3971, 105.2668],
  ['Pontianak', -0.0263, 109.3425],
  ['Palangka Raya', -2.2136, 113.9108],
  ['Banjarmasin', -3.3194, 114.5908],
  ['Balikpapan', -1.2379, 116.8529],
  ['Samarinda', -0.5022, 117.1536],
  ['Makassar', -5.1477, 119.4327],
  ['Manado', 1.4748, 124.8421],
  ['Palu', -0.8917, 119.8707],
  ['Kendari', -3.9985, 122.5129],
  ['Gorontalo', 0.5435, 123.0568],
  ['Ambon', -3.6954, 128.1814],
  ['Ternate', 0.7893, 127.3753],
  ['Jayapura', -2.5337, 140.7181],
  ['Sorong', -0.8762, 131.2558],
]

export function useGps() {
  const set = useSettings((s) => s.set)
  const [busy, setBusy] = useState(false)
  const locate = () =>
    new Promise<boolean>((resolve) => {
      if (!navigator.geolocation) {
        toast('Lokasi tidak didukung di perangkat ini')
        return resolve(false)
      }
      setBusy(true)
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude: lat, longitude: lng } = pos.coords
          // nearest known city for a friendly name; no network call needed
          let best = CITIES[0]
          let bd = Infinity
          for (const c of CITIES) {
            const d = (c[1] - lat) ** 2 + (c[2] - lng) ** 2
            if (d < bd) {
              bd = d
              best = c
            }
          }
          const name = bd < 0.5 ? best[0] : 'Lokasi saya'
          set({ place: { lat, lng, name }, placeFromGps: true })
          setBusy(false)
          toast(`Lokasi: ${name}`)
          resolve(true)
        },
        () => {
          setBusy(false)
          toast('Izin lokasi ditolak. Pilih kota manual.')
          resolve(false)
        },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600_000 },
      )
    })
  return { locate, busy }
}

export function CityList({ onPick }: { onPick?: () => void }) {
  const set = useSettings((s) => s.set)
  const current = useSettings((s) => s.place.name)
  const [q, setQ] = useState('')
  const list = CITIES.filter((c) => c[0].toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="flex flex-col gap-2">
      <label className="flex h-11 items-center gap-2 rounded-2xl bg-soft px-3">
        <Icon name="search" size={18} className="text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kota" className="flex-1 bg-transparent text-[15px] outline-none" aria-label="Cari kota" />
      </label>
      <div className="max-h-[40vh] overflow-y-auto no-scrollbar">
        {list.map(([name, lat, lng]) => (
          <button
            key={name}
            onClick={() => {
              set({ place: { name, lat, lng }, placeFromGps: false })
              onPick?.()
            }}
            className={`flex h-12 w-full items-center justify-between rounded-xl px-3 text-left text-[15px] font-semibold ${current === name ? 'bg-mint text-emerald-dark' : ''}`}
          >
            {name}
            {current === name && <Icon name="check" size={18} />}
          </button>
        ))}
      </div>
    </div>
  )
}

export function LocationPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { locate, busy } = useGps()
  return (
    <Sheet open={open} onClose={onClose} label="Pilih lokasi">
      <div className="flex flex-col gap-3">
        <div className="text-[22px] font-extrabold">Lokasi jadwal sholat</div>
        <button disabled={busy} onClick={async () => (await locate()) && onClose()} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-green text-[15px] font-bold text-white disabled:opacity-60">
          <Icon name="pin" size={18} /> {busy ? 'Mencari lokasi…' : 'Pakai lokasi saya'}
        </button>
        <CityList onPick={onClose} />
      </div>
    </Sheet>
  )
}
