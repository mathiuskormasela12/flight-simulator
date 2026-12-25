# Skybound

A 3D flight simulator game in which a single pilot flies one aircraft over one island, taking off from and landing on its strips.

## Aircraft & Flight

**Skyhopper**:
The game's single aircraft: a high-wing, single-engine trainer with fixed landing gear.
_Avoid_: Plane, jet, prop plane

**Aircraft**:
The **Skyhopper** as the pilot's vehicle in flight. The game has one **Aircraft**.
_Avoid_: Vehicle, craft

**Throttle**:
The pilot's control of engine power, from idle to full.
_Avoid_: Power, speed control

**Stall**:
The flight condition below stall speed where lift is insufficient and the nose drops with a warning.
_Avoid_: Crash, spin

**Flare**:
The final nose-up input just before touchdown, easing the descent onto a **Strip**.
_Avoid_: Pull-up

**Flaps**:
Wing trailing-edge surfaces toggled with F that lower the stall speed when down, aiding gentle approaches and Landings.
_Avoid_: Slats

**Stability Assist**:
A gentle aid that levels the **Aircraft** when the pilot lets go of the controls.
_Avoid_: Autopilot, auto-level

**Takeoff Roll**:
The ground phase in which the **Aircraft** accelerates down a **Strip** from parked to rotation speed.
_Avoid_: Taxi, runway roll

**Approach**:
The airborne phase low over terrain and descending toward a **Strip**.
_Avoid_: Descent (as a phase), final

**Crash**:
A hard ground impact, a stall into the ground, or a splashdown in the sea, which resets the **Aircraft** to the Main Strip with no permanent damage.
_Avoid_: Wreck, failure

## World & Goals

**Island**:
The single world of the game: land surrounded by sea, containing all **Strips**.
_Avoid_: Map, terrain

**Strip**:
A landing runway on the **Island**. The game has three: one paved Main Strip and two Grass Strips.
_Avoid_: Runway, airfield, airport

**Main Strip**:
The paved **Strip** where the **Aircraft** starts and to which it resets after a **Crash**.
_Avoid_: Home base, hangar

**Grass Strip**:
One of the two unpaved **Strips** on the **Island**.
_Avoid_: Dirt runway

**Challenge**:
A "Land here" run: the pilot selects a target **Strip** and is scored on landing there.
_Avoid_: Mission, level, quest

**Landing**:
A touchdown on a **Strip**, rated by sink rate, flare, and alignment.
_Avoid_: Touchdown (as a separate concept), arrival

**Landing Rating**:
The quality of a **Landing**, as Perfect, Good, or Hard.
_Avoid_: Score, grade

**Open Field**:
A touchdown away from every **Strip**, rated Hard.
_Avoid_: Field landing, crash landing

## Views & Display

**HUD**:
The heads-up display of glass-cockpit instruments overlaid on the 3D view: airspeed, altitude, attitude, heading, and throttle.
_Avoid_: Cockpit, dashboard

**Chase View**:
The default camera behind and slightly above the **Aircraft**, following it in flight.
_Avoid_: Third-person, follow cam

**Hood View**:
The camera over the nose of the **Aircraft**, used for precision landing.
_Avoid_: Cockpit view

**Orbit View**:
The camera that circles the **Aircraft** freely under mouse control.
_Avoid_: Free camera, orbit cam
