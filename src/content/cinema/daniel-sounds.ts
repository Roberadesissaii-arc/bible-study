// Sounds and music shared by the Daniel episodes: generated once, reused by every chapter that needs them (the cache
// key is the prompt, so the same id in two episodes is one asset and one charge).
import type { Sound } from "./types";

const fx = (id: string, prompt: string, extra: Partial<Sound> = {}): Sound => ({ id, layer: "sfx", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", prompt, cls: "action-interpreted", ...extra });
const bed = (id: string, prompt: string, extra: Partial<Sound> = {}): Sound => ({ id, layer: "environment", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", seconds: 15, loop: true, prompt: `${prompt} Seamless loop. No music, no clear words.`, cls: "atmosphere", ...extra });
const music = (id: string, seconds: number, prompt: string): Sound => ({ id, layer: "music", provenance: "elevenlabs", model: "music_v2_5", seconds, cls: "atmosphere",
  prompt: `Original cinematic underscore, instrumental only: ${prompt} Ancient Near Eastern colour (frame drum, ney flute, lyre, low strings), no vocals, no pop drums, not imitating any existing film score.` });
const local = (id: string, layer: Sound["layer"], recipe: string, seconds: number, note: string, loop = false): Sound => ({ id, layer, provenance: "local", recipe, seconds, loop, cls: "atmosphere", note });

export const DANIEL_SOUNDS: Sound[] = [
  // beds
  bed("dan-siege", "An ancient city under siege heard from outside its walls: a heavy battering ram striking wooden gates at intervals, distant shouting, crackling fires, war horns far away, dust and wind."),
  bed("dan-palace", "A vast Babylonian palace hall: high stone and glazed-brick walls, quiet footsteps of servants on stone, a fountain trickling, distant murmur of courtiers, soft deep reverberation."),
  bed("dan-dining", "A royal dining hall in an ancient palace: silver cups and plates set down, servants moving, quiet conversations in another language, lamps hissing, warm reverberation."),
  bed("dan-night-palace", "An ancient palace bedchamber at night: deep silence, a night wind through high windows, an oil lamp flickering, a distant guard's slow footsteps."),
  bed("dan-city", "The streets of ancient Babylon by day: crowds, carts, donkeys, merchants calling in the distance without clear words, a canal lapping, warm city ambience."),
  bed("dan-plain", "A vast open plain at midday with an enormous gathered crowd standing quiet, banners snapping in a dry wind, shuffling feet, a low murmur."),
  bed("dan-furnace", "A gigantic brick furnace roaring with fire close by: deep rumbling flames, crackling, waves of heat, metal doors rattling.", { seconds: 15 }),
  // one-shots
  fx("dan-captives-road", "Many people walking slowly on a long dusty road: hundreds of sandalled feet, ox carts creaking, children crying softly, a soldier's shout far off. Distant, outdoors, sad. No music."),
  fx("dan-chest", "Heavy gold and silver temple vessels carefully placed into a large wooden chest one after another, metal clinking, then the lid closed. Close, stone room. No voices, no music."),
  fx("dan-scroll", "A clay tablet set down on a wooden table and a scroll unrolled; a reed stylus scratching. Close, quiet room. No voices, no music."),
  fx("dan-gong", "A single deep bronze gong struck in a large stone palace hall, ringing long. No voices, no music."),
  fx("dan-doors", "Huge cedar palace doors swung open by servants, echoing in a grand hall, footsteps entering. No voices, no music."),
  fx("dan-guards-run", "Armed palace guards running through stone corridors, armour and spears rattling, fading away. No voices, no music."),
  fx("dan-wake", "A man waking suddenly from a nightmare in bed: a sharp gasp, linen sheets thrown back, heavy breathing in a quiet room at night. No words, no music."),
  fx("dan-horns", "A great royal orchestra of ancient instruments sounding together at once: horns, flutes, zither, lyre, harps and pipes, a short ceremonial fanfare in a vast open plain."),
  fx("dan-crowd-bow", "A huge crowd of thousands falling to the ground at once on an open plain: a great rustle of robes and a deep thud, then silence. No voices, no music."),
  fx("dan-bind", "Ropes pulled tight around a man's arms, soldiers grunting, heavy footsteps dragging. Close. No words, no music."),
  fx("dan-whoosh-fire", "A blast of fire bursting out of a furnace door, a roaring flare and screams cut short far away. No music."),
  bed("dan-feast", "A huge royal banquet at night in an ancient palace: a thousand guests laughing and drinking, gold cups clinking, lyres and drums playing in the background, roaring conversation."),
  bed("dan-den", "Inside a deep stone pit at night: heavy slow breathing and low rumbling growls of several large lions nearby, padding paws on stone, dripping water, cold echo."),
  bed("dan-river", "The bank of a great wide river: water flowing steadily, reeds rustling in the wind, distant birds."),
  bed("dan-sea-storm", "A dark sea churned by great winds: crashing waves, howling wind from every direction, thunder far away."),
  fx("dan-hand-writes", "A strange scraping sound of something carving into plaster on a wall in a hushed hall, slow strokes, then sudden silence and a cup dropped onto a stone floor. No voices, no music."),
  fx("dan-crowd-gasp", "A great banquet hall falling suddenly silent: a crowd gasping, a lyre string snapping, a cup dropped. No words, no music."),
  fx("dan-stone-seal", "A huge stone slab dragged across the mouth of a pit, grinding heavily into place, then wax pressed and a seal stamped. No voices, no music."),
  fx("dan-lions-roar", "Several lions roaring together inside a stone pit, echoing, then falling quiet. No voices, no music."),
  fx("dan-window", "Wooden window shutters opened in an upper room, birds outside, then a man kneeling on a reed mat. No voices, no music."),
  // music (reused across episodes)
  music("mus-dan-babylon", 50, "a majestic, foreign royal court theme for the empire of Babylon, proud and imposing, slow processional."),
  music("mus-dan-faith", 50, "a gentle, prayerful theme of quiet faith in exile, a solo ney over soft strings, warm and hopeful."),
  music("mus-dan-tension", 45, "rising suspense and danger, low pulsing strings and frame drum, building, ending unresolved."),
  music("mus-dan-wonder", 50, "awe and revelation, shimmering strings and choir-like pads without words, wide and mysterious, building to a luminous resolution."),
  // local sound design
  local("loc-dan-wind", "environment", "wind", 30, "Night wind.", true),
  local("loc-dan-room", "environment", "room-tone", 20, "Small-room tone.", true),
  local("loc-dan-steps", "sfx", "roof-steps", 3.2, "Footsteps on a stone floor."),
  local("loc-dan-cloth", "sfx", "cloth", 1.2, "Clothing movement."),
];
