export const ROLL_TICKS: readonly number[] = [10, 20, 30, 45, 60]

export function pitchLadderTicks(): number[] {
	const ticks = new Set<number>()
	for (let deg = -60; deg <= 60; deg += 10) {
		ticks.add(deg)
	}
	for (let deg = -55; deg <= 55; deg += 5) {
		ticks.add(deg)
	}
	for (const deg of [-17.5, -12.5, -7.5, -2.5, 2.5, 7.5, 12.5, 17.5]) {
		ticks.add(deg)
	}
	return [...ticks].sort((a, b) => a - b)
}
