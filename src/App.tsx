import { lazy, Suspense } from 'react'
import { useAtomValue } from 'jotai'
import { screenAtom } from './state/atoms'
import { MainMenu } from './components/pages/MainMenu'

const Game = lazy(() => import('./components/pages/Game').then((module) => ({ default: module.Game })))

export default function App() {
	const screen = useAtomValue(screenAtom)
	if (screen === 'game') {
		return (
			<Suspense fallback={null}>
				<Game />
			</Suspense>
		)
	}
	return <MainMenu />
}
