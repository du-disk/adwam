import { useEffect, useState, type ReactNode } from 'react'

/** The design is drawn at 390px wide. Scale it to the phone's width and give it the full height. */
export function useFrame() {
  const calc = () => {
    const w = window.innerWidth
    const h = window.innerHeight
    const phone = w <= 560
    const scale = phone ? w / 390 : Math.min(1, h / 844)
    const height = phone ? h / scale : Math.min(844, h / scale)
    return { scale, height, phone }
  }
  const [f, setF] = useState(calc)
  useEffect(() => {
    const on = () => setF(calc())
    window.addEventListener('resize', on)
    window.visualViewport?.addEventListener('resize', on)
    return () => {
      window.removeEventListener('resize', on)
      window.visualViewport?.removeEventListener('resize', on)
    }
  }, [])
  return f
}

export function Frame({ children }: { children: ReactNode }) {
  const { scale, height, phone } = useFrame()
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'clip',
        background: phone ? '#F3F3EF' : '#DCDDD8',
        display: 'flex',
        justifyContent: 'center',
        alignItems: phone ? 'flex-start' : 'center',
      }}
    >
      <div
        style={
          {
            width: 390,
            height,
            flex: '0 0 auto',
            transform: `scale(${scale})`,
            transformOrigin: phone ? '0 0' : 'center',
            position: phone ? 'absolute' : 'relative',
            left: 0,
            top: 0,
            borderRadius: phone ? 0 : 36,
            overflow: 'clip',
            boxShadow: phone ? 'none' : '0 30px 80px rgba(10,30,24,.25)',
            '--adwam-h': height + 'px',
          } as React.CSSProperties
        }
      >
        {children}
      </div>
    </div>
  )
}
