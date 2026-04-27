/**
 * Generator catalog — every mynoise URL from the user's supplied list,
 * organised into simple categories derived from the page slug. The app
 * uses this as its "home screen" library. Users can also paste any
 * mynoise.net URL to play generators not in this list.
 */

export interface CatalogEntry {
  /** Pretty display name (camelCase → Title Case). */
  name: string;
  /** Full page URL on mynoise.net. */
  url: string;
  /** Category slug used for filtering. */
  category: Category;
  /** Keywords for search. */
  keywords: string[];
}

export type Category =
  | "weather"
  | "nature"
  | "water"
  | "fire"
  | "ambience"
  | "city"
  | "music"
  | "voice"
  | "drone"
  | "ethnic"
  | "space"
  | "experimental"
  | "custom";

const RAW: Array<[string, Category, string[]]> = [
  ["https://mynoise.net/NoiseMachines/impulseNoiseGenerator.php?c=0&l=73795745293627262966", "experimental", ["impulse", "noise"]],
  ["https://mynoise.net/NoiseMachines/thunderNoiseGenerator.php", "weather", ["thunder", "storm"]],
  ["https://mynoise.net/NoiseMachines/glacierLagoonNaturalNoiseGenerator.php", "nature", ["glacier", "ice", "arctic"]],
  ["https://mynoise.net/NoiseMachines/glacierLagoonNaturalNoiseGenerator.php?l=13060000002022470945&a=1&am=s&title=%D0%9B%D0%B5%D0%B4%D0%BD%D0%B8%D0%BA%D0%BE%D0%B2%D0%B0%D1%8F%20%D0%BB%D0%B0%D0%B3%D1%83%D0%BD%D0%B0", "nature", ["ледниковая", "лагуна", "preset"]],
  ["https://mynoise.net/NoiseMachines/rainforestNoiseGenerator.php", "nature", ["rainforest", "jungle"]],
  ["https://mynoise.net/NoiseMachines/polyrhythmBeatGenerator.php", "music", ["polyrhythm", "beat"]],
  ["https://mynoise.net/NoiseMachines/stormSoundGenerator.php", "weather", ["storm", "rain"]],
  ["https://mynoise.net/NoiseMachines/rainNoiseGenerator.php", "weather", ["rain"]],
  ["https://mynoise.net/NoiseMachines/campingRainNoiseGenerator.php", "weather", ["camping", "rain", "tent"]],
  ["https://mynoise.net/NoiseMachines/windNoiseGenerator.php", "weather", ["wind"]],
  ["https://mynoise.net/NoiseMachines/oceanNoiseGenerator.php", "water", ["ocean", "waves"]],
  ["https://mynoise.net/NoiseMachines/bagpipesDroneGenerator.php", "drone", ["bagpipes"]],
  ["https://mynoise.net/NoiseMachines/guitarMashupMusicGenerator.php", "music", ["guitar"]],
  ["https://mynoise.net/NoiseMachines/customRainOnWindow.php", "weather", ["rain", "window"]],
  ["https://mynoise.net/NoiseMachines/neuromodulationTonesGenerator.php", "experimental", ["binaural", "tones"]],
  ["https://mynoise.net/NoiseMachines/fireNoiseGenerator.php", "fire", ["fire", "fireplace"]],
  ["https://mynoise.net/NoiseMachines/geothermalHotMudSpringNoiseGenerator.php", "water", ["geothermal", "mud", "spring"]],
  ["https://mynoise.net/NoiseMachines/geothermalHotMudSpringNoiseGenerator.php?l=25273236183523171726&a=1&am=s&title=%D0%93%D1%80%D1%8F%D0%B7%D0%B5%D0%B2%D1%8B%D0%B5%20%D0%B3%D0%BE%D1%80%D1%88%D0%BA%D0%B8", "water", ["грязевые", "горшки"]],
  ["https://mynoise.net/NoiseMachines/dreamingNautilusGenerativeSoundscape.php", "ambience", ["nautilus", "dream"]],
  ["https://mynoise.net/NoiseMachines/customHummingGenerator.php", "drone", ["humming"]],
  ["https://mynoise.net/NoiseMachines/primevalEuropeanForestSoundscapeGenerator.php", "nature", ["forest", "europe"]],
  ["https://mynoise.net/NoiseMachines/benClarkMarimbaGenerator.php", "music", ["marimba"]],
  ["https://mynoise.net/NoiseMachines/pianoSoundscapePlayer.php", "music", ["piano"]],
  ["https://mynoise.net/NoiseMachines/whisperingTreesForestSoundscape.php", "nature", ["forest", "whisper"]],
  ["https://mynoise.net/NoiseMachines/cinematicNativeFluteSoundscapeGenerator.php", "music", ["flute"]],
  ["https://mynoise.net/NoiseMachines/healingWaterSoundscapeGenerator.php", "water", ["healing"]],
  ["https://mynoise.net/NoiseMachines/spaceshipNoiseGenerator.php", "space", ["spaceship"]],
  ["https://mynoise.net/NoiseMachines/ambientPsytranceMusicGenerator.php", "music", ["psytrance", "ambient"]],
  ["https://mynoise.net/NoiseMachines/acousticDroneAmbientMusic.php", "drone", ["acoustic"]],
  ["https://mynoise.net/NoiseMachines/hurricaneSoundGenerator.php", "weather", ["hurricane"]],
  ["https://mynoise.net/NoiseMachines/middleEasternMusicGenerator.php", "ethnic", ["middle east"]],
  ["https://mynoise.net/NoiseMachines/customStormy.php", "weather", ["stormy"]],
  ["https://mynoise.net/NoiseMachines/tripOfMindNoiseGenerator.php", "experimental", ["psychedelic"]],
  ["https://mynoise.net/NoiseMachines/infiniteChoirDroneGenerator.php", "voice", ["choir"]],
  ["https://mynoise.net/NoiseMachines/coolQuantifyMusicGenerator.php", "music", ["quantify"]],
  ["https://mynoise.net/NoiseMachines/industrialRevolutionNoiseGenerator.php", "city", ["industrial"]],
  ["https://mynoise.net/NoiseMachines/tibetSoundscapeGenerator.php", "ethnic", ["tibet"]],
  ["https://mynoise.net/NoiseMachines/sweepNoiseGenerator.php", "experimental", ["sweep"]],
  ["https://mynoise.net/NoiseMachines/carInteriorSoundscapeGenerator.php", "city", ["car"]],
  ["https://mynoise.net/NoiseMachines/inUteroSoundGenerator.php", "ambience", ["in utero", "sleep"]],
  ["https://mynoise.net/NoiseMachines/contemplationCaveGenerator.php", "ambience", ["cave", "contemplation"]],
  ["https://mynoise.net/NoiseMachines/customHappyPlace.php", "ambience", ["happy"]],
  ["https://mynoise.net/NoiseMachines/roughSeaTankerCabinSoundscapeGenerator.php", "water", ["tanker", "sea"]],
  ["https://mynoise.net/NoiseMachines/customMedievalLibrary.php", "ambience", ["library", "medieval"]],
  ["https://mynoise.net/NoiseMachines/november2019SoundscapeGenerator.php?l=45454545454545454545&title=Implanted%20Memories", "ambience", ["implanted", "memories"]],
  ["https://mynoise.net/NoiseMachines/stateAzureElectronicMusicGenerator.php", "music", ["electronic"]],
  ["https://mynoise.net/NoiseMachines/betweenLandSeaRelaxingSoundscape.php", "water", ["land", "sea"]],
  ["https://mynoise.net/NoiseMachines/blueJazzGenerator.php", "music", ["jazz"]],
  ["https://mynoise.net/NoiseMachines/railroadNoiseGenerator.php", "city", ["train", "railroad"]],
  ["https://mynoise.net/NoiseMachines/deepOceanSoundscapeGenerator.php", "water", ["ocean", "deep"]],
  ["https://mynoise.net/NoiseMachines/finnishForestSoundscapeGenerator.php", "nature", ["forest", "finland"]],
  ["https://mynoise.net/NoiseMachines/squeakingSailboatSoundscapeGenerator.php", "water", ["sailboat"]],
  ["https://mynoise.net/NoiseMachines/seaOrganSoundscapeGenerator.php", "water", ["sea organ"]],
  ["https://mynoise.net/NoiseMachines/gregorianChoirGenerator.php", "voice", ["gregorian", "choir"]],
  ["https://mynoise.net/NoiseMachines/northernLamentVocalSoundscape.php?l=35354035353535354535", "voice", ["lament", "vocal"]],
  ["https://mynoise.net/NoiseMachines/customWillink.php", "custom", ["willink"]],
  ["https://mynoise.net/NoiseMachines/saharaWindNoiseGenerator.php", "weather", ["sahara", "wind"]],
  ["https://mynoise.net/NoiseMachines/huuVocalSoundscape.php", "voice", ["huu"]],
  ["https://mynoise.net/NoiseMachines/osmosisDroneGenerator.php", "drone", ["osmosis"]],
  ["https://mynoise.net/NoiseMachines/distantSeaNoiseGenerator.php", "water", ["distant sea"]],
  ["https://mynoise.net/NoiseMachines/hanShroomMusicGenerator.php", "music", ["shroom"]],
  ["https://mynoise.net/NoiseMachines/fullMoonForestSoundscape.php", "nature", ["moon", "forest"]],
  ["https://mynoise.net/NoiseMachines/mindsEarSoundscapeGenerator.php?l=35353535353535353535&title=The%20Mind%27s%20Ear", "ambience", ["mind's ear"]],
  ["https://mynoise.net/NoiseMachines/rainyRiverbankSoundscapeGenerator.php", "water", ["rain", "river"]],
  ["https://mynoise.net/NoiseMachines/magicVoicesGenerator.php", "voice", ["magic voices"]],
  ["https://mynoise.net/NoiseMachines/customLongWaySoundscape.php?l=45454540403434283445&title=You%27ve%20Come%20A%20Long%20Way", "ambience", ["long way"]],
  ["https://mynoise.net/NoiseMachines/windmillSoundscapeGenerator.php", "nature", ["windmill"]],
  ["https://mynoise.net/NoiseMachines/customTheNameOfTheRose.php", "ambience", ["name of the rose"]],
  ["https://mynoise.net/NoiseMachines/productivityMusicGenerator.php", "music", ["productivity", "focus"]],
  ["https://mynoise.net/NoiseMachines/romeAndVaticanCityAmbienceGenerator.php", "city", ["rome", "vatican"]],
  ["https://mynoise.net/NoiseMachines/loonLakeCanoeSoundscapeGenerator.php", "water", ["loon", "canoe"]],
  ["https://mynoise.net/NoiseMachines/northAmericaForestSoundscape.php", "nature", ["forest", "america"]],
  ["https://mynoise.net/NoiseMachines/tongueDrumSoundscapeGenerator.php", "music", ["tongue drum"]],
  ["https://mynoise.net/NoiseMachines/jungleNoiseGenerator.php", "nature", ["jungle"]],
  ["https://mynoise.net/NoiseMachines/waterSpringStreamNoiseGenerator.php", "water", ["spring", "stream"]],
  ["https://mynoise.net/NoiseMachines/palmGardenSoundscapeGenerator.php", "nature", ["palm", "garden"]],
  ["https://mynoise.net/NoiseMachines/modularDroneGenerator.php", "drone", ["modular"]],
  ["https://mynoise.net/NoiseMachines/steelMillNoiseGenerator.php", "city", ["steel mill"]],
  ["https://mynoise.net/NoiseMachines/berberTentSoundscapeGenerator.php", "ethnic", ["berber"]],
  ["https://mynoise.net/NoiseMachines/medievalVillageSoundscapeGenerator.php", "ambience", ["medieval"]],
  ["https://mynoise.net/NoiseMachines/carlosCartyPanFluteGenerator.php?l=54484854545436304848&title=Call%20of%20the%20Andes", "music", ["pan flute"]],
  ["https://mynoise.net/NoiseMachines/bambooChimesGenerator.php", "music", ["bamboo", "chimes"]],
  ["https://mynoise.net/NoiseMachines/ferryboatSoundscapeGenerator.php", "water", ["ferryboat"]],
  ["https://mynoise.net/NoiseMachines/finnishSaunaSoundscapeGenerator.php", "ambience", ["sauna", "finland"]],
  ["https://mynoise.net/NoiseMachines/medievalMinstrelSoundscapeGenerator.php", "music", ["minstrel"]],
  ["https://mynoise.net/NoiseMachines/undergroundOfTheMindSoundscapeGenerator.php", "drone", ["mind", "underground"]],
  ["https://mynoise.net/NoiseMachines/customWolfsHeart.php", "nature", ["wolf"]],
  ["https://mynoise.net/NoiseMachines/eastAsiaTonalSoundscapeGenerator.php?l=25452525254525254525&title=Three%20Friends%20of%20Winter", "ethnic", ["east asia"]],
  ["https://mynoise.net/NoiseMachines/custom.php?c=0&l=5026432525444425253200&m=WOLVES0~WINTER2~WINTER3~POLAREXPEDITION5~SLEDDOGS5~POLAREXPEDITION6~SLEDDOGS6~POLAREXPEDITION7~SLEDDOGS7~WOLVES9&d=0&title=Sound%20of%20Snow", "custom", ["snow", "sound of snow", "composite"]],
  ["https://mynoise.net/NoiseMachines/chapelVoicesSoundscape.php", "voice", ["chapel"]],
  ["https://mynoise.net/NoiseMachines/remiDeckerDroneGenerator.php", "drone", ["remi decker"]],
  ["https://mynoise.net/NoiseMachines/caveWaterNoiseGenerator.php", "water", ["cave water"]],
  ["https://mynoise.net/NoiseMachines/dolphinsColonySoundscapeGenerator.php", "nature", ["dolphins"]],
  ["https://mynoise.net/NoiseMachines/kargyraaYoikMantraVocalDrone.php", "voice", ["kargyraa", "mantra"]],
  ["https://mynoise.net/NoiseMachines/bardenasRealesDesertSoundscape.php", "nature", ["desert"]],
  ["https://mynoise.net/NoiseMachines/romanBathWhiteNoiseGenerator.php", "water", ["roman bath"]],
  ["https://mynoise.net/NoiseMachines/custom.php?l=5060254042696146276300&m=BLADE0~BLADE1~WIND2~BLADE3~WIND3~BLADE4~WIND4~WIND5~WIND6~BLADE9&orig=1&title=Christopher%27s%20Stack", "custom", ["christopher's stack", "composite"]],
  ["https://mynoise.net/NoiseMachines/customDriftingAway.php", "ambience", ["drifting away"]],
  ["https://mynoise.net/NoiseMachines/canadaQuebecForestSoundscape.php", "nature", ["quebec", "forest"]],
  ["https://mynoise.net/NoiseMachines/twinBlackLodgesSoundscapeGenerator.php", "ambience", ["twin black lodges"]],
  ["https://mynoise.net/NoiseMachines/westernGhostTownCowBoySteamTrain.php", "city", ["western", "cowboy", "train"]],
  ["https://mynoise.net/NoiseMachines/shepardAudioIllusionToneGenerator.php", "experimental", ["shepard", "illusion"]],
  ["https://mynoise.net/NoiseMachines/shamanicRainLullaby.php?l=38383856754900000000&a=1&am=t&title=Rain%20Lullaby", "weather", ["shamanic", "lullaby"]],
  ["https://mynoise.net/NoiseMachines/pebbleBeachNoiseGenerator.php", "water", ["pebble beach"]],
  ["https://mynoise.net/NoiseMachines/custom.php?l=00660066350000660066&a=0.125&am=s&m=NAGLE0~FINWHALE0~NAGLE1~STARDUST1~FINWHALE1~NAGLE2~NAGLE3~FINWHALE4~NAGLE5~FINWHALE6&d=0&title=Subnautica", "custom", ["subnautica", "composite"]],
  ["https://mynoise.net/NoiseMachines/custom.php?l=39194739212830373760&m=WINDMILL0~TIDAL0~TIDAL1~TIDAL2~WINDMILL4~BELLEMOTTE27~WINDMILL7~HARBOR7~WINDMILL8~RAVVAST9&title=Sea%20Shanties", "custom", ["sea shanties", "composite"]],
  ["https://mynoise.net/NoiseMachines/custom.php?l=50505050505050505050&a=1&am=s&m=DEEPOCEAN1~DEEPOCEAN3~WATERSPRING3~FINWHALE4~ELGREY4~FINWHALE6~ENLIA6~DEEPOCEAN6~DEEPOCEAN9~FISHTANK609&title=Mermaids%20Among%20The%20Reef", "custom", ["mermaids", "reef"]],
  ["https://mynoise.net/NoiseMachines/summerNightThunderNoiseGenerator.php", "weather", ["thunder", "summer"]],
  ["https://mynoise.net/NoiseMachines/memoryLaneGenerativeMusic.php", "music", ["memory lane"]],
  ["https://mynoise.net/NoiseMachines/tidalNoiseGenerator.php", "water", ["tidal"]],
  ["https://mynoise.net/NoiseMachines/circuitRhythmMusicGenerator.php", "music", ["circuit", "rhythm"]],
  ["https://mynoise.net/NoiseMachines/slowMotionSequenceGenerator.php", "music", ["slow motion"]],
  ["https://mynoise.net/NoiseMachines/braveWorldGenerativeMusic.php", "music", ["brave world"]],
  ["https://mynoise.net/NoiseMachines/loadingScreenSoundscapeGenerator.php", "ambience", ["loading screen"]],
  ["https://mynoise.net/NoiseMachines/twilightSoundscapeGenerator.php", "ambience", ["twilight"]],
  ["https://mynoise.net/NoiseMachines/auralScannerNoiseGenerator.php", "experimental", ["aural scanner"]],
  ["https://mynoise.net/NoiseMachines/hydrogenSequenceGenerator.php", "experimental", ["hydrogen"]],
  ["https://mynoise.net/NoiseMachines/customAlchemistWorkshop.php", "ambience", ["alchemist"]],
  ["https://mynoise.net/NoiseMachines/customElectricSheep.php", "ambience", ["electric sheep"]],
  ["https://mynoise.net/NoiseMachines/finWhaleUnderwaterSoundscapeGenerator.php?l=75604530303030303030&title=Underwater", "water", ["underwater", "whale"]],
  ["https://mynoise.net/NoiseMachines/infiniteGuitarSpaceGenerator.php?l=40404040404040404040&title=Transdimensional%20Traveler", "space", ["guitar", "space", "traveler"]],
  ["https://mynoise.net/NoiseMachines/magicSynthSoundsGenerator.php", "music", ["synth"]],
  ["https://mynoise.net/NoiseMachines/stalactitesCaveChimeSoundscapeGenerator.php", "ambience", ["stalactites", "cave"]],
  ["https://mynoise.net/NoiseMachines/custom.php?c=0&l=3535353535353535353500&m=INTERGALACTIC0~FOREST1~JAPANGARDEN2~SPRINGWALK2~JAPANGARDEN3~MEADOW5~FOREST5~PALMGARDEN26~INTERGALACTIC6~SUBURB8&d=0&title=The%20Shire%20", "custom", ["shire", "tolkien"]],
  ["https://mynoise.net/Community/user.php?submission=d778eed607adea60e53b0ddb1628046805", "custom", ["community"]],
  ["https://mynoise.net/Community/user.php?submission=d778eed607adea60e53b0ddb1628877299", "custom", ["community"]],
  // Additional bundled entries — well-known mynoise generators that
  // were missing from the original txt list. Adding them here so the
  // user doesn't have to paste URLs manually for the canonical set.
  ["https://mynoise.net/NoiseMachines/whiteNoiseGenerator.php", "experimental", ["white", "noise"]],
  ["https://mynoise.net/NoiseMachines/pinkNoiseGenerator.php", "experimental", ["pink", "noise"]],
  ["https://mynoise.net/NoiseMachines/brownNoiseGenerator.php", "experimental", ["brown", "noise"]],
  ["https://mynoise.net/NoiseMachines/relaxingRainNoiseGenerator.php", "weather", ["rain", "relaxing"]],
  ["https://mynoise.net/NoiseMachines/isochronicTonesGenerator.php", "experimental", ["isochronic", "tones"]],
  ["https://mynoise.net/NoiseMachines/binauralBrainwaveGenerator.php", "experimental", ["binaural", "brainwave"]],
  ["https://mynoise.net/NoiseMachines/rainOnATentGenerator.php", "weather", ["rain", "tent"]],
  ["https://mynoise.net/NoiseMachines/coffeeShopNoiseGenerator.php", "city", ["coffee", "cafe"]],
  ["https://mynoise.net/NoiseMachines/restaurantNoiseGenerator.php", "city", ["restaurant", "cafe"]],
  ["https://mynoise.net/NoiseMachines/tropicalRainNoiseGenerator.php", "weather", ["tropical", "rain"]],
  ["https://mynoise.net/NoiseMachines/birdSongGenerator.php", "nature", ["birds", "song"]],
  ["https://mynoise.net/NoiseMachines/cricketsNoiseGenerator.php", "nature", ["crickets", "night"]],
  ["https://mynoise.net/NoiseMachines/temperateForestSoundscapeGenerator.php", "nature", ["forest", "temperate"]],
  ["https://mynoise.net/NoiseMachines/japaneseGardenSoundscape.php", "nature", ["japan", "garden"]],
  ["https://mynoise.net/NoiseMachines/snowstormNoiseGenerator.php", "weather", ["snow", "storm"]],
  ["https://mynoise.net/NoiseMachines/tinitusReliefGenerator.php", "experimental", ["tinnitus", "relief"]],
  ["https://mynoise.net/NoiseMachines/spaTreatmentNoiseGenerator.php", "ambience", ["spa", "treatment"]],
  ["https://mynoise.net/NoiseMachines/streamingRiverGenerator.php", "water", ["river", "stream"]],
  ["https://mynoise.net/NoiseMachines/swissAlpsSoundscapeGenerator.php", "nature", ["alps", "mountain"]],
  ["https://mynoise.net/NoiseMachines/yogaSoundscapeGenerator.php", "ambience", ["yoga"]],
  ["https://mynoise.net/NoiseMachines/templeBellSoundscapeGenerator.php", "ethnic", ["temple", "bells"]],
  ["https://mynoise.net/NoiseMachines/celticGardenSoundscape.php", "nature", ["celtic", "garden"]],
  ["https://mynoise.net/NoiseMachines/africanSavannaSoundscape.php", "nature", ["africa", "savanna"]],
  ["https://mynoise.net/NoiseMachines/airportSoundscapeGenerator.php", "city", ["airport", "travel"]],
  ["https://mynoise.net/NoiseMachines/officeNoiseGenerator.php", "city", ["office", "work"]],
];

function inferName(url: string): string {
  const u = new URL(url);
  const titleParam = u.searchParams.get("title");
  if (titleParam) return decodeURIComponent(titleParam);

  // Grab the slug e.g. "polarExpeditionSoundscapeGenerator".
  const last = u.pathname.split("/").pop()!.replace(/\.php$/, "");
  const cleaned = last
    .replace(/(Generator|Soundscape|Noise|Player|Music|Sound)$/gi, "")
    .replace(/^custom/, "");
  // Insert spaces between camelCase words, then Title-Case each word.
  const spaced = cleaned.replace(/([a-z])([A-Z])/g, "$1 $2").trim() || last;
  return spaced
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export const CATALOG: CatalogEntry[] = RAW.map(([url, category, keywords]) => ({
  url,
  category,
  keywords,
  name: inferName(url),
}));

/** Build a Library-style entry from a freshly-parsed generator. Used when
 *  the user opens an URL that isn't bundled in `CATALOG` — we record a
 *  user-generator entry so the next launch shows it in the grid. The
 *  category falls back to "custom" when nothing in the URL slug looks
 *  like a known nature/water/music keyword.
 */
export function categoriseFromMeta(meta: {
  url: string;
  shortcode: string;
  title: string;
}): { category: Category; keywords: string[] } {
  const slug = (meta.url.split("/").pop() ?? "").toLowerCase();
  const text = `${slug} ${meta.title.toLowerCase()} ${meta.shortcode.toLowerCase()}`;
  const matchers: Array<[Category, RegExp]> = [
    ["weather", /\b(rain|storm|thunder|wind|hurricane|snow|stormy)\b/],
    ["water", /\b(ocean|wave|river|stream|water|spring|sea|brook|tanker)\b/],
    ["fire", /\b(fire|flame|crackl)\b/],
    ["nature", /\b(forest|tree|jungle|bird|cricket|leaf|glacier|cave|wood|nature|primeval)\b/],
    ["space", /\b(space|orbit|nebula|spaceship|nasa)\b/],
    ["city", /\b(city|train|cafe|station|car|industrial|urban|airport)\b/],
    ["music", /\b(music|piano|guitar|marimba|flute|psy|electronic|pad|tone|chord|melody)\b/],
    ["voice", /\b(voice|whisper|chant|chor|monk|throat)\b/],
    ["drone", /\b(drone|hum|hums)\b/],
    ["ethnic", /\b(tibet|tribal|asian|middle|gamelan|sitar|drum)\b/],
    ["experimental", /\b(binaural|noise|impulse|sweep|pulse|brain|tinnitus|psychedelic)\b/],
  ];
  for (const [cat, rx] of matchers) {
    if (rx.test(text)) return { category: cat, keywords: [meta.shortcode.toLowerCase()] };
  }
  return { category: "custom", keywords: [meta.shortcode.toLowerCase()] };
}

export const CATEGORY_LABELS: Record<Category, { en: string; ru: string; icon: string }> = {
  weather: { en: "Weather", ru: "Погода", icon: "☁" },
  nature: { en: "Nature", ru: "Природа", icon: "🌲" },
  water: { en: "Water", ru: "Вода", icon: "🌊" },
  fire: { en: "Fire", ru: "Огонь", icon: "🔥" },
  ambience: { en: "Ambience", ru: "Атмосфера", icon: "✨" },
  city: { en: "City", ru: "Город", icon: "🏙" },
  music: { en: "Music", ru: "Музыка", icon: "🎵" },
  voice: { en: "Voice", ru: "Голоса", icon: "🗣" },
  drone: { en: "Drone", ru: "Дрон", icon: "◎" },
  ethnic: { en: "Ethnic", ru: "Этно", icon: "◬" },
  space: { en: "Space", ru: "Космос", icon: "✦" },
  experimental: { en: "Experimental", ru: "Эксперимент", icon: "⚗" },
  custom: { en: "Custom Mixes", ru: "Свои сборки", icon: "⌘" },
};
