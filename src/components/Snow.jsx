import { useEffect, useRef } from 'preact/hooks'

// Nieve suave en canvas (ligera: ~45 copos, se pausa con la app en segundo plano)
export function Snow({ count = 45 }) {
  const ref = useRef()
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current, ctx = c.getContext('2d')
    let w, h, raf, dpr = Math.min(devicePixelRatio || 1, 2)
    const resize = () => { w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr }
    resize(); addEventListener('resize', resize)
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: (Math.random() * 1.8 + 0.6) * dpr,
      s: (Math.random() * 0.5 + 0.25) * dpr, d: Math.random() * Math.PI * 2, o: Math.random() * 0.5 + 0.25,
    }))
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      for (const f of flakes) {
        f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.3 * dpr
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w }
        ctx.globalAlpha = f.o
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fillStyle = '#fff'; ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    const vis = () => { cancelAnimationFrame(raf); if (document.visibilityState === 'visible') raf = requestAnimationFrame(tick) }
    document.addEventListener('visibilitychange', vis)
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); document.removeEventListener('visibilitychange', vis) }
  }, [])
  return <canvas ref={ref} class="snow" aria-hidden="true" />
}

// Góndola sobre olas animadas (cabecera y login)
export function Gondola({ class: cls = '' }) {
  return (
    <svg class={'gondola ' + cls} viewBox="0 0 320 120" aria-hidden="true">
      <defs>
        <linearGradient id="wv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3fd3b5" stop-opacity=".55" /><stop offset="1" stop-color="#1e6fff" stop-opacity=".05" /></linearGradient>
      </defs>
      <g class="g-boat">
        <path d="M40 78c40 14 180 16 236-8 6-3 12-10 14-18-6 6-12 9-20 10-60 8-150 8-222 0-4 2-6 10-8 16z" fill="#0b1430" stroke="#f6c66b" stroke-width="2" />
        <path d="M282 52c4-8 4-18-2-26l8 2c4 8 4 16-2 26z" fill="#f6c66b" />
        <path d="M52 66c-6-4-8-10-6-16" stroke="#f6c66b" stroke-width="2" fill="none" />
        <rect x="140" y="54" width="44" height="10" rx="3" fill="#ff5d73" />
        <g class="g-man">
          <circle cx="226" cy="24" r="6" fill="#eef2ff" />
          <path d="M218 20h16l-2-4h-12z" fill="#0b1430" stroke="#f6c66b" stroke-width="1.2" />
          <path d="M226 30v22M226 36l-10 10M226 36l12 6M226 52l-5 10M226 52l5 10" stroke="#eef2ff" stroke-width="3" stroke-linecap="round" />
          <path d="M238 42 270 102" stroke="#f6c66b" stroke-width="2.4" stroke-linecap="round" />
          <path d="M219 34h14v6h-14z" fill="#ff5d73" /><path d="M219 42h14v3h-14z" fill="#eef2ff" />
        </g>
      </g>
      <path class="w1" d="M0 88c20 0 20-6 40-6s20 6 40 6 20-6 40-6 20 6 40 6 20-6 40-6 20 6 40 6 20-6 40-6 20 6 40 6 20-6 40-6 20 6 40 6v40H0z" fill="url(#wv)" />
      <path class="w2" d="M0 98c20 0 20-5 40-5s20 5 40 5 20-5 40-5 20 5 40 5 20-5 40-5 20 5 40 5 20-5 40-5 20 5 40 5 20-5 40-5 20 5 40 5v30H0z" fill="#1e6fff" opacity=".25" />
    </svg>
  )
}
