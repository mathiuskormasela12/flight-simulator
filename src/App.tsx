import { Prototype3D } from './prototype/Prototype3D'
import { PrototypeHud } from './prototype/PrototypeHud'

export default function App() {
  if (window.location.pathname.startsWith('/prototype/3d')) {
    return <Prototype3D />
  }
  if (window.location.pathname.startsWith('/prototype/hud')) {
    return <PrototypeHud />
  }
  return (
    <main className="flex h-screen flex-col items-center justify-center gap-4 bg-slate-950 text-white">
      <h1 className="text-4xl font-black tracking-[0.3em]">SKYBOUND</h1>
      <p className="text-sky-200">Real game not built yet. UI prototype lives at /prototype/hud</p>
      <a href="/prototype/3d" className="rounded-full bg-yellow-400 px-6 py-3 font-bold text-slate-900">
        Open 3D prototype →
      </a>
      <a href="/prototype/hud?variant=A" className="rounded-full bg-white/15 px-6 py-3 font-bold text-white">
        Open HUD variants →
      </a>
    </main>
  )
}
