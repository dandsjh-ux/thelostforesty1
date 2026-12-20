# The Lost Forest

A spoken survival story for Year 1 phonics. You and Pip the pup are lost in the forest. Read the signs, set up camp, find food, cook it, and get through the night, while something with big yellow eyes watches from the trees.

A full game is about 12 to 15 minutes. Progress is saved on the device, so chapters already reached can be opened from the title screen.

## How to play

- **Walk:** touch and hold the ground, and follow the little lights. One finger does everything. (On a computer: mouse, arrow keys or WASD.)
- **Read:** the voice says a word. Tap the sign that shows it. The wrong signs are close on purpose, such as *tent / ten / map* or *moon / mop / spoon*.
- **Sound buttons:** dots and lines under each word show its sounds. After a sign is tapped, the word is sounded out and blended.
- **Stuck?** The yellow button says the instruction again. After two misses the right sign glows and is sounded out.
- **Pause menu:** sound on or off, narration shown as text (Aa), back to the start.

| | Chapter | What happens | Words to read |
|---|---|---|---|
| 1 | Lost | find the bag, choose the path | bag, camp |
| 2 | Tent | open the boxes, put up the tent, bang in the pegs | tent, mat, pegs |
| 3 | Food | read a word with no voice, then find it; catch a fish | nuts, log, plum, fish, chop, shell |
| 4 | Cook | rub sticks to make fire, fill the pot, stir | corn, leek |
| 5 | Eyes in the dark | shine the torch; zip the tent; keep hands off the screen | zip |
| 6 | Into the dark | find Pip; creep past while its eyes are shut | moon, den |
| 7 | Run! | hide in the log, then run and read fast | log, hill, tree, camp |
| 8 | Home | find out who the Hob really is | plum, road |

The scary parts are spooky, not nasty: if the Hob sees you, it roars and you try that bit again. It turns out to be kind. The last screen lists the words read. Green means right first time, orange means it needed another go. Tap a word to hear it.

## Run it

It is a plain web page with no build step and nothing loaded from other sites, but it needs a web server:

    python tools/serve.py

then open http://localhost:8805. It also works as it is on GitHub Pages.

`?chapter=5` on the end of the address opens every chapter button on the title screen.

## Change it

- Words, sounds and narration are in `js/data.js`.
- To re-record: set `OPENROUTER_API_KEY`, then `node tools/gen-audio.mjs` (needs ffmpeg). It only makes missing clips. Add clip names, such as `w_tent a1`, to remake those.
- The single sounds are `audio/ph_*.mp3`. Record your own over them if you like, with the same file names.
- `tools/autoplay.js` plays the chapters by itself, for testing.

## Credits

Narration: HeyGen Voice 1 Turbo (free) through OpenRouter. 3D: [three.js](https://threejs.org) r160, MIT licence. Reading font: [Andika](https://software.sil.org/andika/) by SIL, Open Font License. Single sounds and forest ambience come from our earlier games, Anomaly Store and One Night in the Forest. Everything else is made in code.
