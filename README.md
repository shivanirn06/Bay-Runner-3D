# Bay Runner — Sunset City

Extract the ZIP and open index.html in a modern desktop browser. All graphics, scripts and sound effects work offline. In VS Code you can also open the folder and use Live Server. No installation or build is required.

## Controls

Move on foot or drive with WASD or the arrow keys. The camera points north. On touchscreens hold or slide across the direction pad.

- E or Enter car / Exit car switches between walking and driving. Start beside the red car.
- Shift or Boost / Sprint gives a short burst of speed with a six-second cooldown.
- M or Map shows your location in white, available cars in green, patrols in red and the mission objective in gold.
- P, Escape or Pause opens the pause menu. Going back to the mission menu ends the current attempt.

## Modes

Free Roam starts without a mission. Explore the streets for 10 gold treasures. They are visible nearby, and the counter resets on each run.

The story has five missions. Find the missing map, race through six checkpoints, deliver relics, escape a patrol chase, then recover three digits and unlock the vault. Reach a marker in the indicated mode. If the objective says on foot, exit your car inside the gold ring.

High-speed traffic collisions trigger patrols. Stay away from marked patrol cars until the star timer runs down. Getting caught costs hearts. Difficulty changes your hearts, race time, patrol numbers and pursuit speed. The race timer starts when you first enter a vehicle.

Unlocked missions are stored in your browser when local storage is available. Local and hosted copies keep separate saves.

## Project structure

- index.html and city.css define the screens and touch controls.
- play.js handles the mission selector, dialogs, sound and difficulty.
- city.js contains the perspective camera, 3D geometry, traffic, vehicle handling, missions, collectibles and map.
- physics.js handles vehicle collisions, traffic movement, rebound and sparks.
- bay.svg contains the original skyline illustration.

The game uses a fixed overhead perspective and arcade driving in a compact 25-block city. Buildings are scenery. Pedestrians are decorative.
