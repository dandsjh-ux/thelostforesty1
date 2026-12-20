// All words and narration for The Lost Forest. Pure data (no DOM), so tools/gen-audio.mjs can read it too.

// grapheme -> name of the sound clip (audio/ph_<key>.mp3)
const GMAP = { c: 'k', ck: 'k', ll: 'l', ss: 's' };

// g = graphemes, one sound button each.  p = only when the sounds differ from the spelling.
export const WORDS = {
  bag: { g: 'b a g' }, bug: { g: 'b u g' }, big: { g: 'b i g' },
  camp: { g: 'c a m p' }, bog: { g: 'b o g' },
  tent: { g: 't e n t' }, ten: { g: 't e n' }, mat: { g: 'm a t' }, map: { g: 'm a p' },
  pegs: { g: 'p e g s', p: 'p e g z' }, pigs: { g: 'p i g s', p: 'p i g z' },
  nuts: { g: 'n u t s' }, log: { g: 'l o g' }, plum: { g: 'p l u m' }, rock: { g: 'r o ck' }, shell: { g: 'sh e ll' },
  fish: { g: 'f i sh' }, dish: { g: 'd i sh' }, fin: { g: 'f i n' },
  chop: { g: 'ch o p' }, shop: { g: 'sh o p' }, hop: { g: 'h o p' }, sell: { g: 's e ll' }, bell: { g: 'b e ll' },
  corn: { g: 'c or n' }, leek: { g: 'l ee k' }, mud: { g: 'm u d' }, moss: { g: 'm o ss' }, milk: { g: 'm i l k' },
  zip: { g: 'z i p' }, zap: { g: 'z a p' }, sip: { g: 's i p' },
  moon: { g: 'm oo n' }, spoon: { g: 's p oo n' }, mop: { g: 'm o p' },
  den: { g: 'd e n' }, hen: { g: 'h e n' }, pen: { g: 'p e n' }, fog: { g: 'f o g' },
  hill: { g: 'h i ll' }, well: { g: 'w e ll' }, tree: { g: 't r ee' }, toad: { g: 't oa d' }, cap: { g: 'c a p' },
  drum: { g: 'd r u m' }, plug: { g: 'p l u g' }, road: { g: 'r oa d' }, rod: { g: 'r o d' },
};

// [{ g: 'sh', ph: 'sh' }, ...]
export function parts(w) {
  const d = WORDS[w], g = d.g.split(' '), p = (d.p || d.g).split(' ');
  return g.map((x, i) => ({ g: x, ph: GMAP[p[i]] || p[i] }));
}
export const PHONEMES = [...new Set(Object.keys(WORDS).flatMap(w => parts(w).map(x => x.ph)))];

export const LINES = {
  title: 'The Lost Forest!',
  pick: 'Who will you be? Tap to pick.',
  // 1 lost
  a1: 'Oh no. You and Pip the pup are lost in the forest.',
  a2: 'Whoosh! The wind took your red cap!',
  a3: 'Did you see that? Something is in the trees.',
  a4: 'Touch the ground to walk. Follow the little lights.',
  a5: 'Look, signs! We can read the signs to help us.',
  p_tap: 'Tap the sign that says...',
  a6: 'You got your bag! Now we can camp.',
  a7: 'Look, two paths. One goes to a wet, muddy bog. One goes to the camp.',
  p_way: 'Which way? Go to the...',
  a8: 'This is a good spot. But soon it will be dark!',
  a9: 'We need three things. A tent. Some food. And a fire.',
  // 2 tent
  b1: 'First, the tent. Read the words on the boxes.',
  p_box: 'Open the box that says...',
  b2: 'We have it all! Tap to put down the mat.',
  b3: 'Now put up the tent. Tap, tap, tap!',
  b4: 'Bang in the pegs! Tap each peg.',
  b5: 'What a good tent! Well done.',
  // 3 food
  c1: 'Now we need food, and a log for the fire.',
  c2: 'Read the word at the top. Then go and find it!',
  c_next: 'Here is a new word. Read it, and find it!',
  c3: 'We need some fish too. Go to the pond.',
  c4: 'Look! The fish have words on them.',
  p_fish: 'Catch the fish that says...',
  c5: 'Wait. What is that, in the water?',
  c6: 'It went away. Go back to the camp. Quick!',
  // 4 fire and cook
  d1: 'It is getting dark, and it is cold. Go to the fire pit.',
  d2: 'Rub the sticks! Slide your finger side to side. Fast, fast, fast!',
  d3: 'Hooray! The fire is hot.',
  d4: 'Now we can cook. Read the jars.',
  p_pot: 'Put in the...',
  d5: 'Now stir the pot. Slide your finger round and round.',
  d6: 'Yum, yum! Hot soup for you, and hot soup for Pip.',
  // 5 eyes
  e1: 'It is night now. The forest is very, very dark.',
  e2: 'Shhh. Did you hear that?',
  e3: 'Something is looking at us! Slide your finger to shine the torch.',
  e_owl: 'It is just an owl. Phew!',
  e_rabbit: 'It is just a rabbit. Hello, rabbit!',
  e_frog: 'It is just a frog. Silly frog!',
  e4: 'One more. Oh. Those eyes are very big.',
  e5: 'It is the Hob! Get in the tent! Quick!',
  p_zip: 'Shut the tent! Tap the word...',
  e6: 'Shhh. It is outside. Hands off the screen. Do not move!',
  e_moved: 'Shhh! It can hear you. Hands off the screen!',
  e7: 'It has gone. That was very close.',
  // 6 into the dark
  f1: 'Wait. Where is Pip? Pip? Pip!',
  f2: 'Pip ran into the dark. We must find him. Take the lamp, and be brave!',
  f3: 'Big stones! One of them is magic.',
  p_stone: 'Tap the stone that says...',
  f4: 'Stop! It is the Hob. It is sitting by the path.',
  f5: 'Hold your finger on the screen to walk. Let go when its eyes open!',
  f_caught: 'It saw you! Go back, and try again.',
  f_near: 'Good. Keep going. Very quiet.',
  f6: 'You did it! You are so quiet.',
  f_bark: 'Listen! That is Pip. He is in the den.',
  f7: 'Pip! There you are! Good pup.',
  // 7 run
  g1: 'Oh no! The Hob is coming! We must hide!',
  p_hide: 'Quick! Hide in the...',
  g2: 'Hold your finger on the screen. Hold your breath. Do not let go!',
  g_let: 'Hold on! Put your finger back!',
  g3: 'It is going away. Now, run!',
  g4: 'Run! Run! Tap, tap, tap to run fast!',
  p_run: 'Run to the...',
  g5: 'Oh no! It is here!',
  // 8 home
  h1: 'Wait. Look at its hand. It has your red cap!',
  h2: 'The Hob is not bad. It just wanted to give you your cap.',
  h3: 'Tap the cap to take it.',
  h4: 'The Hob looks hungry. Give it some food.',
  p_give: 'Give the Hob the...',
  h5: 'Yum! The Hob is happy. Now it is our friend.',
  h6: 'The Hob knows the way. Follow the Hob!',
  p_home: 'Which way is home? Look for the...',
  h7: 'You did it! You got out of the lost forest!',
  h8: 'Goodbye, Hob! Goodbye, forest!',
  h9: 'Look at all the words you read! Tap a word to hear it.',
  // feedback
  good_1: 'Well done!', good_2: 'Good reading!', good_3: 'Yes! You read it!', good_4: 'Super reading!', good_5: 'That is right!',
  no_1: 'Oops! That says...', no_2: 'Not that one. That says...',
  again: 'Try again. Say the sounds.',
  no_obj: 'That is not it. This one is...',
  help: 'Look. This one says...',
};
