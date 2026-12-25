import { useAtomValue } from 'jotai'
import { Prototype3D } from './prototype/Prototype3D'
import { PrototypeHud } from './prototype/PrototypeHud'
import { screenAtom } from './state/atoms'
import { Game } from './components/pages/Game'
import { MainMenu } from './components/pages/MainMenu'

export default function App() {
	const screen = useAtomValue(screenAtom)
	if (window.location.pathname.startsWith('/prototype/3d')) {
		return <Prototype3D />
	}
	if (window.location.pathname.startsWith('/prototype/hud')) {
		return <PrototypeHud />
	}

	if (screen === 'game') {
		return <Game />
	}
	return <MainMenu />
}
