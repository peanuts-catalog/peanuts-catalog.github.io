// Convierte etiquetas de Steam, categorías de Nintendo y el género de Metacritic en un perfil legible.

/** Géneros del filtro. `t`: etiquetas de Steam entre las 9 más votadas; `n`: categorías de Nintendo; `m`: género de Metacritic. */
export const GENEROS = {
  action: { nombre: 'Action', t: ['Action', 'Hack and Slash', "Beat 'em up", 'Spectacle fighter', 'Character Action Game', 'Musou'], n: ['Action'], m: /^(action|.*beat-?'?em|open-world action|linear action)/i },
  adventure: { nombre: 'Adventure', t: ['Adventure', 'Action-Adventure', 'Point & Click', 'Narrative', 'Walking Simulator'], n: ['Adventure'], m: /adventure/i },
  rpg: { nombre: 'RPG', t: ['RPG', 'JRPG', 'Action RPG', 'Party-Based RPG', 'CRPG', 'Tactical RPG', 'Strategy RPG'], n: ['RPG'], m: /rpg|role-?playing|roguelike/i },
  platformer: { nombre: 'Platformer', t: ['Platformer', '2D Platformer', '3D Platformer', 'Precision Platformer', 'Puzzle Platformer'], n: ['Platformer'], m: /platformer/i },
  metroidvania: { nombre: 'Metroidvania', t: ['Metroidvania'], n: [], m: /metroidvania/i },
  roguelike: { nombre: 'Roguelike', t: ['Roguelike', 'Roguelite', 'Action Roguelike', 'Roguelike Deckbuilder', 'Traditional Roguelike'], n: [], m: /roguelike/i },
  shooter: { nombre: 'Shooter', t: ['Shooter', 'FPS', 'Third-Person Shooter', "Shoot 'Em Up", 'Twin Stick Shooter', 'Bullet Hell', 'Looter Shooter', 'Top-Down Shooter', 'On-Rails Shooter', 'Arena Shooter', 'Hero Shooter'], n: ['Shooter', 'First-Person Shooter', 'First-Person'], m: /shoot|fps|shmup/i },
  fighting: { nombre: 'Fighting', t: ['Fighting', '2D Fighter', '3D Fighter'], n: ['Fighting'], m: /fighting|wrestling/i },
  strategy: { nombre: 'Strategy', t: ['Strategy', 'Turn-Based Strategy', 'Turn-Based Tactics', 'RTS', 'Tactical', 'Tower Defense', 'Grand Strategy', '4X', 'Tactical RPG', 'Strategy RPG', 'Auto Battler'], n: ['Strategy'], m: /strategy|tactics|tower defense|4x/i },
  cards: { nombre: 'Cards and board games', t: ['Card Game', 'Card Battler', 'Deckbuilding', 'Board Game', 'Roguelike Deckbuilder', 'Chess', 'Mahjong', 'Tabletop'], n: ['Board Game'], m: /card|board|parlor/i },
  puzzle: { nombre: 'Puzzle', t: ['Puzzle', 'Puzzle Platformer', 'Sokoban', 'Logic', 'Match 3', 'Hidden Object'], n: ['Puzzle'], m: /puzzle|matching|hidden object/i },
  racing: { nombre: 'Racing', t: ['Racing', 'Driving', 'Automobile Sim', 'Combat Racing'], n: ['Racing'], m: /racing|driving|automobile/i },
  sports: { nombre: 'Sports', t: ['Sports', 'Football (Soccer)', 'Football (American)', 'Basketball', 'Baseball', 'Tennis', 'Golf', 'Cricket', 'Skateboarding', 'Wrestling', 'Boxing', 'Cycling', 'Skating', 'Hockey', 'Volleyball'], n: ['Sports'], m: /sports?|tennis|soccer|football|basketball|baseball|golf|cricket|skat|wrestling|boxing|ski/i },
  simulation: { nombre: 'Simulation and life', t: ['Simulation', 'Life Sim', 'Farming Sim', 'Colony Sim', 'City Builder', 'Management', 'Immersive Sim', 'Dating Sim', 'Cooking', 'Space Sim', 'Political Sim'], n: ['Simulation', 'Lifestyle'], m: /sim\b|simulat|virtual life|management|tycoon|farming/i },
  survival: { nombre: 'Survival and building', t: ['Open World Survival Craft', 'Base Building', 'Building'], n: [], m: /sandbox/i },
  'visual-novel': { nombre: 'Visual novel', t: ['Visual Novel'], n: [], m: /visual novel/i },
  horror: { nombre: 'Horror', t: ['Horror', 'Survival Horror', 'Psychological Horror'], n: [], m: /horror/i },
  music: { nombre: 'Music and rhythm', t: ['Rhythm', 'Music'], n: ['Music'], m: /rhythm|music|dancing/i },
  party: { nombre: 'Party', t: ['Party', 'Party Game', 'Minigames'], n: ['Party'], m: /party|minigame/i },
  education: { nombre: 'Educational', t: ['Education', 'Typing', 'Trivia'], n: ['Education', 'Training', 'Study'], m: /edutainment|trivia|exercise/i }
};

const mapa = s => Object.fromEntries(s.trim().split('\n').map(l => l.split('=').map(x => x.trim())));
/** Filas de la ficha: etiqueta de Steam = cómo se dice aquí. */
export const PERFIL = {
  vista: { nombre: 'Viewpoint', max: 3, t: mapa(`
First-Person=First person
Third Person=Third person
Third-Person Shooter=Third person
FPS=First person
Top-Down=Top-down
Isometric=Isometric
Side Scroller=Side view
2D Platformer=Side view
2D=2D
2.5D=2.5D
3D=3D`) },
  ritmo: { nombre: 'Pace', max: 3, t: mapa(`
Turn-Based Combat=Turn-based combat
Turn-Based Strategy=Turn-based
Turn-Based Tactics=Turn-based tactics
Turn-Based=Turn-based
Real-Time with Pause=Real-time with pause
Real Time Tactics=Real-time tactics
Real-Time=Real-time
RTS=Real-time strategy
Fast-Paced=Fast and frantic
Hack and Slash=Real-time melee combat
Action RPG=Real-time combat
Time Attack=Against the clock
Relaxing=Slow-paced
Quick-Time Events=Quick-time events (QTE)`) },
  estructura: { nombre: 'Structure', max: 5, t: mapa(`
Open World=Open world
Open World Survival Craft=Open world survival
Linear=Linear, by chapters or levels
Nonlinear=Non-linear progression
Metroidvania=Interconnected map
Roguelike=Runs that start from scratch
Roguelite=Runs that start from scratch, with upgrades
Action Roguelike=Runs that start from scratch
Roguelike Deckbuilder=Runs that start from scratch
Procedural Generation=Randomly generated levels
Dungeon Crawler=Dungeon exploration
Sandbox=Total freedom
Exploration=Lots of exploration
Choices Matter=Your choices change the story
Multiple Endings=Multiple endings
Crafting=Crafting
Base Building=Base building
Building=Building
City Builder=City building
Resource Management=Resource management
Deckbuilding=Deckbuilding
Creature Collector=Creature collecting
Loot=Loot hunting
Souls-like=Tough bosses and checkpoints
Boss Rush=One boss after another
Level Editor=Level editor
Collectathon=Lots of collectibles
Stealth=Stealth
Perma Death=Permadeath
Score Attack=Beating your high score
Episodic=Episodic
Minigames=Minigames`) },
  tono: { nombre: 'Tone', max: 4, t: mapa(`
Story Rich=Story-rich
Atmospheric=Atmospheric
Funny=Humor
Comedy=Humor
Dark Humor=Dark humor
Dark Comedy=Dark humor
Dark=Dark
Cute=Cute
Cozy=Cozy
Wholesome=Wholesome
Relaxing=Relaxing
Emotional=Emotional
Drama=Dramatic
Horror=Horror
Psychological Horror=Psychological horror
Survival Horror=Survival horror
Psychological=Psychological
Mystery=Mystery
Thriller=Thriller
Romance=Romance
Surreal=Surreal
Epic=Epic
Philosophical=Philosophical`) },
  mundo: { nombre: 'Setting', max: 4, t: mapa(`
Fantasy=Fantasy
Dark Fantasy=Dark fantasy
Sci-fi=Sci-fi
Cyberpunk=Cyberpunk
Steampunk=Steampunk
Space=Space
Futuristic=Futuristic
Post-apocalyptic=Post-apocalyptic
Medieval=Medieval
Historical=Historical
Alternate History=Alternate history
World War II=World War II
Military=Military
War=War
Western=Western
Mythology=Mythology
Magic=Magic
Demons=Demons
Zombies=Zombies
Vampire=Vampires
Gothic=Gothic
Lovecraftian=Cosmic horror
Aliens=Aliens
Robots=Robots
Mechs=Mechs
Superhero=Superheroes
Crime=Crime
Detective=Detectives
Investigation=Investigation
Noir=Noir
Ninja=Ninjas
Samurai=Samurai
Martial Arts=Martial arts
Pirates=Pirates
Dinosaurs=Dinosaurs
Dragons=Dragons
Nature=Nature
Underwater=Underwater
Agriculture=Countryside
Modern=Present day`) },
  aspecto: { nombre: 'Look', max: 3, t: mapa(`
Pixel Graphics=Pixel art
Anime=Anime
Cartoony=Cartoon
Cartoon=Cartoon
Hand-drawn=Hand-drawn
Realistic=Realistic
Stylized=Stylized
Colorful=Colorful
Minimalist=Minimalist
Comic Book=Comic book
Retro=Retro
Beautiful=Beautiful
Cinematic=Cinematic
Voxel=Voxel`) },
  compania: { nombre: 'With others', max: 4, t: mapa(`
Local Co-Op=Same-screen co-op
Online Co-Op=Online co-op
Co-op=Co-op
Co-op Campaign=Co-op campaign
Split Screen=Split screen
Local Multiplayer=Local multiplayer
4 Player Local=Up to 4 players locally
PvP=Competitive
Competitive=Competitive
Massively Multiplayer=Massively multiplayer`) },
  aviso: { nombre: 'Sensitive content', max: 4, t: mapa(`
Violent=Violence
Gore=Gore
Sexual Content=Sexual content
Nudity=Nudity
Mature=Mature themes
NSFW=Adult content
Gambling=Gambling mechanics
Jump Scare=Jump scares`) }
};

/** Qué se hace de verdad en cada tipo de juego. Las más específicas primero. */
export const GLOSARIO = [
  ['Metroidvania', 'Metroidvania', 'You explore one large connected map. New abilities open up areas you could not reach before, so backtracking is part of the game.'],
  ['Souls-like', 'Souls-like', 'Demanding combat you learn by dying: read the enemy, manage your stamina and recover what you lost when you fell.'],
  ['Roguelike Deckbuilder', 'Card roguelike', 'You build a deck on the fly in every run. If you lose, you start another with different cards and encounters.'],
  ['Roguelite', 'Roguelite', 'Short runs that change every time. Dying sends you back to the start, but you keep some upgrades.'],
  ['Action Roguelike', 'Action roguelike', 'Action runs that change every time. When you die you start over, with different weapons and levels.'],
  ['Roguelike', 'Roguelike', 'Each run generates different levels, and dying sends you back to the start. Repeating is the point.'],
  ['Visual Novel', 'Visual novel', 'Mostly reading: dialogue with illustrated characters and, in many cases, choices that change the story. Little or no action.'],
  ['Tactical RPG', 'Tactical RPG', 'You move your team around a board, turn by turn. Positioning, terrain and how you develop each character all matter.'],
  ['Strategy RPG', 'Tactical RPG', 'You move your team around a board, turn by turn. Positioning, terrain and how you develop each character all matter.'],
  ['JRPG', 'Japanese RPG (JRPG)', 'A long adventure with a party of characters, plenty of story, and battles that let you level up and improve your gear.'],
  ['Action RPG', 'Action RPG', 'You fight in real time and also level up, choose skills and look for better gear.'],
  ['CRPG', 'Classic RPG', 'An RPG of choices and dialogue, with deep stats. There is a lot to read, and your decisions carry weight.'],
  ['Musou', 'Musou', 'You take on hundreds of enemies at once with flashy combos. More spectacle than challenge.'],
  ['Character Action Game', 'Combo-driven action', 'Technical combat with long combos, scored on your style.'],
  ["Beat 'em up", "Beat 'em up", 'You move across the screen brawling with waves of enemies. Straightforward, and great with company.'],
  ['Hack and Slash', 'Hack and slash', 'Fast, constant melee combat against lots of enemies.'],
  ['Survival Horror', 'Survival horror', 'Constant tension with scarce resources: running away or saving ammo is often wiser than fighting.'],
  ['Precision Platformer', 'Precision platformer', 'Jumps timed to the pixel. You will fail many times, but retrying is instant.'],
  ['Puzzle Platformer', 'Puzzle platformer', 'You progress by jumping and solving puzzles in the environment. More thinking than running.'],
  ['3D Platformer', '3D platformer', 'You jump around and explore three-dimensional levels in search of goals and collectibles.'],
  ['2D Platformer', '2D platformer', 'You move sideways, jumping over obstacles and enemies, with mechanics that are easy to grasp.'],
  ['Card Battler', 'Card battler', 'You fight by playing cards. What matters is which cards you carry and how they combine.'],
  ['Deckbuilding', 'Deckbuilding', 'You collect and combine cards so your deck works better and better.'],
  ['Farming Sim', 'Farming', 'You grow crops, raise animals and improve your land day by day, at your own pace.'],
  ['Life Sim', 'Life sim', "You live your character's daily life: chores, neighbors, home and friendships. No rush and no fixed ending."],
  ['City Builder', 'City builder', 'You plan and grow a settlement, balancing resources and needs.'],
  ['Colony Sim', 'Colony management', 'You look after a group of settlers, assigning tasks and keeping everything from falling apart.'],
  ['Management', 'Management', 'You juggle resources, time and upgrades to keep the business or base running.'],
  ['Tower Defense', 'Tower defense', 'You place defenses to hold off waves of enemies. It is all about planning.'],
  ['RTS', 'Real-time strategy', 'You gather, build and command armies without turns, so you have to decide quickly.'],
  ['4X', '4X strategy', 'You explore, expand, exploit resources and conquer. Matches last many hours.'],
  ['Turn-Based Tactics', 'Turn-based tactics', 'Unhurried battles where every move counts. You think before you act.'],
  ['Turn-Based Strategy', 'Turn-based strategy', 'You decide calmly, then your rival responds. The better planner wins.'],
  ['Immersive Sim', 'Immersive sim', 'You solve each mission your way: stealth, force or ingenuity.'],
  ['Looter Shooter', 'Looter shooter', 'You shoot, pick up better weapons and repeat against tougher enemies.'],
  ['Bullet Hell', 'Bullet hell', 'The screen fills with projectiles and you have to dodge them with precision.'],
  ["Shoot 'Em Up", "Shoot 'em up", 'You shoot nonstop while dodging. Short, intense sessions.'],
  ['FPS', 'First-person shooter', "You see through the character's eyes, and almost everything comes down to aiming and shooting."],
  ['Third-Person Shooter', 'Third-person shooter', 'You see your character from behind, aim, and usually take cover.'],
  ['2D Fighter', '2D fighter', 'One-on-one fights on a single plane. Easy to pick up, hard to master.'],
  ['3D Fighter', '3D fighter', 'One-on-one fights where you also move in depth.'],
  ['Fighting', 'Fighting', 'Short bouts decided by reflexes and knowing your character.'],
  ['Combat Racing', 'Racing with items', 'You race while firing and dodging attacks. Accessible and chaotic.'],
  ['Racing', 'Racing', 'You compete to finish first: racing lines and vehicle control are what count.'],
  ['Rhythm', 'Rhythm', 'You press buttons in time with the music. Best played with good sound.'],
  ['Point & Click', 'Point-and-click adventure', 'You investigate scenes, talk to people and combine objects. No rush and no combat.'],
  ['Walking Simulator', 'Narrative adventure', 'You walk and uncover a story. There is hardly any challenge or combat.'],
  ['Creature Collector', 'Creature collecting', 'You catch creatures, train them and build your team.'],
  ['Dungeon Crawler', 'Dungeon crawler', 'You descend through dungeons full of enemies in search of loot.'],
  ['Open World Survival Craft', 'Survival', 'You gather, craft and build to hold out in a hostile world.'],
  ['Party Game', 'Party game', 'Short, simple challenges made for laughing in a group.'],
  ['Stealth', 'Stealth', 'It is better not to be seen: you watch routines, hide and pick your moment.'],
  ['Sports', 'Sports', 'Recreates a real sport, or a more lighthearted take on one.'],
  ['Puzzle', 'Puzzle', 'The challenge is thinking: puzzles that gradually introduce new ideas.'],
  ['Open World', 'Open world', 'You roam a large map with plenty of freedom: you decide where to go and which missions to do first.'],
  ['Action-Adventure', 'Action-adventure', 'A mix of combat, exploration and the odd puzzle over the course of a story.'],
  ['Platformer', 'Platformer', 'Everything revolves around jumping, dodging and reaching the end of each level.'],
  ['Simulation', 'Simulation', 'Recreates an activity in some detail and lets you experiment with it.']
];

/** Cómo se dicen aquí los géneros de Metacritic. Los vacíos son demasiado vagos y no se muestran; el script avisa de los que falten. */
export const GENERO_MC = {
  "JRPG": "Japanese RPG (JRPG)",
  "Action RPG": "Action RPG",
  "Logic Puzzle": "Logic puzzle",
  "2D Platformer": "2D platformer",
  "Action Adventure": "Action-adventure",
  "Metroidvania": "Metroidvania",
  "Open-World Action": "Open-world action",
  "Survival": "",
  "3D Platformer": "3D platformer",
  "Turn-Based Tactics": "Turn-based tactics",
  "Trainer RPG": "Creature-training RPG",
  "Compilation": "",
  "FPS": "First-person shooter",
  "Auto Racing": "Car racing",
  "Virtual Life": "Life sim",
  "Action Puzzle": "Action puzzle",
  "Linear Action Adventure": "Linear action-adventure",
  "Party": "Party game",
  "2D Fighting": "2D fighter",
  "Sandbox": "Building sandbox",
  "Card Battle": "Card battler",
  "Puzzle": "Puzzle",
  "Top-Down Shoot-'Em-Up": "Top-down shooter",
  "RPG": "RPG",
  "3D Beat-'Em-Up": "3D beat 'em up",
  "2D Beat-'Em-Up": "2D beat 'em up",
  "Strategy": "Strategy",
  "First-Person Adventure": "First-person adventure",
  "Visual Novel": "Visual novel",
  "Rhythm": "Rhythm",
  "Western RPG": "Western RPG",
  "Tycoon": "Business management",
  "3D Fighting": "3D fighter",
  "Soccer Sim": "Soccer sim",
  "Turn-Based Strategy": "Turn-based strategy",
  "4X Strategy": "4X strategy",
  "Tennis": "Tennis",
  "Soccer": "Soccer",
  "Roguelike": "Roguelike",
  "Point-and-Click": "Point-and-click adventure",
  "Virtual Career": "Job sim",
  "Light Gun": "Rail shooter",
  "Real-Time Tactics": "Real-time tactics",
  "Vertical Shoot-'Em-Up": "Vertical shoot 'em up",
  "Cricket": "Cricket",
  "Vehicle Combat Sim": "Vehicle combat",
  "Defense": "Tower defense",
  "Simulation": "Simulation",
  "Command RTS": "Real-time strategy",
  "Real-Time Strategy": "Real-time strategy",
  "Third-Person Adventure": "Third-person adventure",
  "Biking": "Motorcycle racing",
  "Auto Racing Sim": "Racing sim",
  "Basketball Sim": "Basketball sim",
  "Rail Shooter": "Rail shooter",
  "Matching Puzzle": "Matching puzzle",
  "Arcade Racing": "Arcade racing",
  "Stacking Puzzle": "Block-stacking puzzle",
  "Third Person Shooter": "Third-person shooter",
  "Adventure": "Adventure",
  "Management": "Management",
  "Football Sim": "American football sim",
  "Soccer Management": "Soccer management",
  "Career Management": "Sports management"
};

const palabras = s => s.toLowerCase().split(/[\s,()]+/);
/** Etiquetas que suelen ser secundarias: solo explican el juego si están entre las `n` más votadas. */
const LIMITE = { Stealth: 4, 'Dungeon Crawler': 4, 'Open World Survival Craft': 4, Puzzle: 3, "Beat 'em up": 5, Management: 5, Simulation: 4, Racing: 5, 'Life Sim': 6 };

export function clasificar({ etiquetas, nintendo, generoMC }) {
  const pos = new Map(etiquetas.map((t, i) => [t, i]));
  const puntos = [];
  for (const [id, g] of Object.entries(GENEROS)) {
    const mejor = Math.min(...g.t.map(t => pos.get(t) ?? 99));
    const deNintendo = g.n.some(n => nintendo.includes(n));
    const deMC = generoMC && g.m.test(generoMC);
    let p = 0;
    if (mejor < 9) p += 10 - mejor;
    if (deNintendo) p += etiquetas.length ? 2 : 6;
    if (deMC) p += etiquetas.length ? 6 : 8;
    if (p >= 3) puntos.push([id, p]);
  }
  const generos = puntos.sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);

  const perfil = {};
  for (const [k, g] of Object.entries(PERFIL)) {
    const todas = [...new Set(etiquetas.filter(t => g.t[t]).map(t => g.t[t]))];
    // "Horror" sobra junto a "Survival horror": se quita lo que otra frase ya dice entero.
    const v = todas.filter(a => !todas.some(b => b !== a && palabras(a).every(x => palabras(b).includes(x))));
    if (v.length) perfil[k] = v.slice(0, g.max);
  }
  // "2D" sobra si ya se dice "Side view", y "3D" si ya hay primera o tercera persona.
  if (perfil.vista?.some(v => /person|Side|Top|Isom/.test(v))) perfil.vista = perfil.vista.filter(v => !/^[23]D$/.test(v));

  const tiene = (...t) => t.some(x => pos.has(x));
  const dificultad = tiene('Difficult', 'Unforgiving', 'Souls-like', 'Precision Platformer') ? 'hard'
    : tiene('Casual', 'Family Friendly', 'Relaxing', 'Cozy') ? 'easy' : '';

  const como = [], vistos = new Set();
  for (const [t, titulo, texto] of GLOSARIO) {
    if ((pos.get(t) ?? 99) >= (LIMITE[t] ?? 10) || vistos.has(titulo)) continue;
    vistos.add(titulo); como.push([pos.get(t), titulo, texto]);
  }
  // Se quita lo genérico cuando ya hay algo más concreto.
  const generico = { Fighting: /^\dD fighter/, Roguelike: /^Roguelite|^(Action|Card) roguelike/, 'Action roguelike': /^Roguelite/, Platformer: / platformer$/, Deckbuilding: /^Card /, 'Card battler': /^Card roguelike/, 'Turn-based strategy': /tactic/i, 'Turn-based tactics': /^Tactical RPG/, Racing: /items/, Puzzle: /^Puzzle platformer/, 'Hack and slash': /Musou|Combo/, Simulation: /./, 'Action-adventure': /Metroidvania|Souls|RPG|horror|Hack|Combo|Musou/, Sports: /^Racing/ };
  const utiles = como.filter(([, t]) => !como.some(([, o]) => o !== t && generico[t]?.test(o)));
  return { generos, perfil, dificultad, como: utiles.sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, t, x]) => [t, x]) };
}
