export interface StoryLetter {
  id: string;
  num: number;
  recipient: string;
  locationKey: string;
  title: string;
  summary: string;
  reward: number;
  isFinal?: boolean;
  unlockText: string;
  body: string;
}

export type OutfitSlot = 'hat' | 'eyewear' | 'neck';

export interface TailorItem {
  id: string;
  slot: OutfitSlot;
  name: string;
  price: number;
  desc: string;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  color: string;
  tag: string;
}

export interface CropType {
  id: string;
  name: string;
  seedCost: number;
  sellValue: number;
  color: string;
}

export interface VillageProject {
  id: string;
  name: string;
  price: number;
  desc: string;
  reward: string;
}

export interface PosterLease {
  id: string;
  title: string;
  location: string;
  days: number;
  payout: number;
  desc: string;
}

export interface BoardJobTemplate {
  kind: 'mail' | 'freight' | 'sushi' | 'farm';
  badge: string;
  title: string;
  desc: string;
  pickup: string;
  dropoff: string;
  cargo: string;
  slots?: number;
  targetCount?: number;
  reward: number;
}

export const STORY_LETTERS: StoryLetter[] = [
  {
    id: 'letter_1',
    num: 1,
    recipient: 'Gray Seal Lighthouse Keeper',
    locationKey: 'lighthouse',
    title: 'Letter #1 — Lighthouse Lens Schedule',
    summary: 'Follow the north-west cliff footpath up to the Harbor Lighthouse to relight the golden bay beacon.',
    reward: 50,
    unlockText: 'The Harbor Lighthouse flares to life—its golden beam now sweeps across Kelp Bay!',
    body: '"Dear Keeper: The spare wick and oil ledger survived the storm. Light the headland lantern whenever the fog lifts—every ship in Kelp Bay looks for you."',
  },
  {
    id: 'letter_2',
    num: 2,
    recipient: 'Spotted Seal Chef',
    locationKey: 'sushi_counter',
    title: 'Letter #2 — Sleepy Seal Nigiri Sketches',
    summary: 'Bring the hand-drawn sushi face sketches down Market Street to Flipper Sushi Counter.',
    reward: 45,
    unlockText: 'Flipper Sushi Counter celebrates its grand reopening with nose-balanced shifts!',
    body: '"Chef: Draw the nori whiskers slightly curved upward—the cats on Market Street smile before they even take a bite!"',
  },
  {
    id: 'letter_3',
    num: 3,
    recipient: 'Tuxedo Cat Tailor',
    locationKey: 'tailor_shop',
    title: 'Letter #3 — Shell Button Sample Card',
    summary: 'Deliver polished Button Island shell buttons to The Button & Flipper Tailor.',
    reward: 45,
    unlockText: 'Button & Flipper Tailor opens its seasonal rack of raincoats, caps, and sunglasses!',
    body: '"To the Tailor: Cut the seal raincoats clear of the front flippers so nobody snags during a belly-slide."',
  },
  {
    id: 'letter_4',
    num: 4,
    recipient: 'Miso the Tabby Baker',
    locationKey: 'farm_gate',
    title: 'Letter #4 — Sweet Corn & Radish Seed Order',
    summary: 'Walk west down Cottage Lane to drop off the seed manifest at Farm Gate.',
    reward: 40,
    unlockText: 'Miso starts rolling cat-ear and seal-face buns for morning train commuters!',
    body: '"Miso: Plant cucumbers early beside the cottage—the noodle house and sushi counter both promise to buy every crate."',
  },
  {
    id: 'letter_5',
    num: 5,
    recipient: 'Whisker Noodle Chef',
    locationKey: 'noodle_house',
    title: 'Letter #5 — Kelp Broth Recipe Card',
    summary: 'Walk east into Bath Lane and deliver the kelp broth recipe to Whisker Noodle House.',
    reward: 50,
    unlockText: 'Whisker Noodle House starts simmering kelp broth for rainy afternoons!',
    body: '"Bath Lane Kitchen: Double the kelp knots on rainy days—Dot the shuttle driver always orders two bowls."',
  },
  {
    id: 'letter_6',
    num: 6,
    recipient: 'Dot the Seal Conductor',
    locationKey: 'seabreeze_park',
    title: 'Letter #6 — Bell Loop Timetable',
    summary: 'Take the boardwalk (or the Bell Loop Train!) southeast to Seabreeze Park beside the Ferris Wheel.',
    reward: 55,
    unlockText: 'Seabreeze Park rides spin brightly and welcome evening visitors off the Bell Loop train!',
    body: '"Dot: Pause an extra chime at Seabreeze Park when the Fish Tin Carousel finishes a song."',
  },
  {
    id: 'letter_7',
    num: 7,
    recipient: 'Cinema Projectionist',
    locationKey: 'cinema_dock',
    title: 'Letter #7 — Evening Film Reel Note',
    summary: 'Head southwest to the Floating Cinema Dock beside the Crescent Seawater Pool.',
    reward: 50,
    unlockText: 'The Floating Cinema lights up its sea-screen for cats and seals on floating rafts!',
    body: '"Cinema Dock: Leave a lane open between the front rafts so the seaweed-popcorn snack boat can glide through."',
  },
  {
    id: 'letter_8',
    num: 8,
    recipient: 'Snow Peak Innkeeper',
    locationKey: 'hot_spring',
    title: 'Letter #8 — Cedar Bath Towel Parcel',
    summary: 'Climb the winding Snow Peak mountain trail (or take the ski lift!) to the Hot Spring Inn.',
    reward: 65,
    unlockText: 'Steam rises over Snow Peak Inn—and the 6-gate downhill ski/belly-slide run is open!',
    body: '"Hot Spring Inn: Please warn excited seals not to belly-slide straight into the bath—it sends the cats’ folded towels floating away!"',
  },
  {
    id: 'letter_9',
    num: 9,
    recipient: 'Button Island Tea Caretaker',
    locationKey: 'button_island',
    title: 'Letter #9 — The Blank Pier Stamp',
    summary: 'Sail the Puddle Post cargo boat (or swim!) across the bay to Button Island Tea Room.',
    reward: 70,
    unlockText: 'Button Island joins the Lantern Line—and Letter #10 washes ashore!',
    body: '"To whoever spots our lantern at dusk: tea is always warm behind the shuttered post hut. Come sit on the terrace and watch the town lights."',
  },
  {
    id: 'letter_10',
    num: 10,
    recipient: 'Post Office Central (Final Mystery)',
    locationKey: 'post_office',
    title: 'Letter #10 — How the Mailbag Sank',
    summary: 'Return inside Post Office Central after delivering all nine letters to open the tenth wax-sealed letter.',
    reward: 120,
    isFinal: true,
    unlockText: 'The sunken mailbag mystery is solved—and Harbor Town celebrates its official Postie!',
    body: '"Confession from an embarrassed Harbor Seal: I tried to nose-balance the entire mailbag while chasing a shiny mackerel off Button Island. Thank you for rescuing every single letter—the satchel is yours forever!"',
  },
];

export const TAILOR_CATALOG: TailorItem[] = [
  { id: 'honey_sunglasses', slot: 'eyewear', name: '01 Honey Round Sunglasses', price: 22, desc: 'Amber lenses & honey-colored frame.' },
  { id: 'heart_sunglasses', slot: 'eyewear', name: '02 Strawberry Heart Sunglasses', price: 28, desc: 'Pink heart frames for a sunny harbor date.' },
  { id: 'mackerel_aviators', slot: 'eyewear', name: '03 Mackerel Aviators', price: 35, desc: 'Silver frames and deep blue lenses.' },
  { id: 'shell_half_rims', slot: 'eyewear', name: '04 Shell Half-Rims', price: 24, desc: 'Half-moon reading glasses with shell hinges.' },
  { id: 'starfish_sunglasses', slot: 'eyewear', name: '05 Starfish Sunglasses', price: 32, desc: 'Two bright gold stars for a pool visit.' },
  { id: 'ski_goggles', slot: 'eyewear', name: '23 Pinecone Ski Goggles', price: 38, desc: 'Green straps and warm amber lenses for Snow Peak.' },

  { id: 'paper_boat_hat', slot: 'hat', name: '36 Folded Paper Boat Hat', price: 12, desc: 'A creased cap with a printed harbor map.' },
  { id: 'rolled_towel_hat', slot: 'hat', name: '28 Rolled-Towel Hat', price: 12, desc: 'A folded hot-spring towel that wobbles on flops.' },
  { id: 'tin_bell_sailor', slot: 'hat', name: '10 Tin-Bell Sailor Cap', price: 18, desc: 'White sailor cap with a stitched brass bell.' },
  { id: 'cat_ear_baker', slot: 'hat', name: '32 Cat-Ear Baker Hat', price: 18, desc: 'Cream baker cap with dough-shaped ears.' },
  { id: 'blueberry_beret', slot: 'hat', name: '09 Blueberry Beret', price: 25, desc: 'Soft blue knit cap with a stitched leaf.' },
  { id: 'lemon_sun_hat', slot: 'hat', name: '11 Lemon Sun Hat', price: 25, desc: 'Wide straw hat with a sunny lemon-slice band.' },
  { id: 'cream_earmuffs', slot: 'hat', name: '21 Cream-Puff Earmuffs', price: 24, desc: 'Round fleece muffs with a striped band.' },
  { id: 'royal_crown', slot: 'hat', name: '50 Postie Gold Crown', price: 42, desc: 'Festival celebration crown for Harbor Town’s hero.' },

  { id: 'gingerbread_bow', slot: 'neck', name: '44 Gingerbread Bow', price: 10, desc: 'Spice-brown bow with white icing stitching.' },
  { id: 'fish_bow_tie', slot: 'neck', name: '07 Fish-Dry Bow Tie', price: 12, desc: 'Mustard bow tie printed with fish snacks.' },
  { id: 'hot_cocoa_scarf', slot: 'neck', name: '22 Hot Cocoa Scarf', price: 20, desc: 'Chocolate knit scarf with marshmallow tassels.' },
  { id: 'postage_satchel', slot: 'neck', name: '08 Postage Satchel', price: 42, desc: 'Cross-body leather postie bag with a station pin.' },
  { id: 'frog_raincoat', slot: 'neck', name: '16 Frog-Brim Raincoat', price: 52, desc: 'Sunny coastal raincoat fitted clear of flippers!' },
  { id: 'salmon_blanket', slot: 'neck', name: '46 Salmon Blanket Shawl', price: 65, desc: 'Plush coral salmon wrap inspired by Flipper Sushi.' },
];

export const VENUE_MENUS: Record<string, { name: string; items: MenuItem[] }> = {
  sushi: {
    name: 'Flipper Sushi Counter',
    items: [
      { id: 'cucumber_roll', name: '04 Flipper Cucumber Roll', price: 10, color: '#7eb885', tag: '12🐚 Budget Main' },
      { id: 'kelp_inari', name: '08 Kelp Ribbon Inari', price: 12, color: '#d9a868', tag: '12🐚 Budget Main' },
      { id: 'bonito_paw', name: '02 Bonito Paw Roll', price: 16, color: '#d98a7c', tag: 'Cat Favorite' },
      { id: 'snowy_maki', name: '03 Snowy Seal Maki', price: 19, color: '#faf7f2', tag: 'House Roll' },
      { id: 'salmon_nigiri', name: '01 Salmon Blanket Nigiri', price: 22, color: '#f48c6b', tag: 'Signature' },
      { id: 'mackerel_mail', name: '06 Mackerel Mail Pocket', price: 24, color: '#8fa9bd', tag: 'Postie Special' },
      { id: 'calico_chirashi', name: '09 Calico Chirashi', price: 30, color: '#f4c75c', tag: 'Feast Bowl' },
    ],
  },
  noodle_house: {
    name: 'Whisker Noodle House',
    items: [
      { id: 'kelp_vermicelli', name: '24 Kelp Knot Vermicelli', price: 9, color: '#7ea88c', tag: '12🐚 Budget Main' },
      { id: 'rainy_udon', name: '20 Rainy Window Udon', price: 12, color: '#f2dfc4', tag: '12🐚 Rain Favorite' },
      { id: 'corn_ramen', name: '23 Corn Cloud Ramen', price: 16, color: '#f5cf62', tag: 'Farm Special' },
      { id: 'flipper_soba', name: '19 Flipper Fish-Cake Soba', price: 19, color: '#9c826b', tag: 'Driver Favorite' },
      { id: 'cat_dumpling', name: '18 Cat-Ear Dumpling Noodles', price: 24, color: '#e69553', tag: 'Signature' },
    ],
  },
  island_hut: {
    name: 'Button Island Tea Room',
    items: [
      { id: 'toasted_tea', name: '42 Toasted Rice Tea', price: 6, color: '#c2985d', tag: 'Drink' },
      { id: 'sesame_cookies', name: '44 Sleepy Seal Sesame Cookies', price: 8, color: '#d8c3a5', tag: 'Snack' },
      { id: 'calico_mochi', name: '43 Calico Paw Mochi', price: 9, color: '#f7b2be', tag: 'Snack' },
      { id: 'terrace_dango', name: '46 Tea Terrace Dango', price: 11, color: '#a2c794', tag: 'Evening Treat' },
      { id: 'island_picnic', name: '50 Island Postcard Picnic', price: 28, color: '#e87b64', tag: 'Keepsake Set' },
    ],
  },
};

export const CROP_TYPES: CropType[] = [
  { id: 'radish', name: 'Harbor Radish', seedCost: 5, sellValue: 16, color: '#e86c7a' },
  { id: 'cucumber', name: 'Crisp Cucumber', seedCost: 8, sellValue: 24, color: '#67a872' },
  { id: 'corn', name: 'Sweet Farm Corn', seedCost: 12, sellValue: 34, color: '#f4c94e' },
];

export const VILLAGE_PROJECTS: VillageProject[] = [
  {
    id: 'greenhouse',
    name: 'Glass Greenhouse',
    price: 150,
    desc: 'Builds a sunny glasshouse on Cottage Lane so crops grow in any season and earn +10 bonus shells.',
    reward: 'All-season farming & +10 bonus shells per harvest',
  },
  {
    id: 'market_stall',
    name: 'Harbor Market Stall',
    price: 120,
    desc: 'Opens a striped produce stall in Clock Square staffed by Miso the Tabby.',
    reward: '+25 shells passive income every morning',
  },
  {
    id: 'lantern_arch',
    name: 'Lantern Pier Archway',
    price: 80,
    desc: 'Strings warm golden lanterns across Clock Square Pier for evening Lantern Line sailings.',
    reward: '+12 shells tip bonus on Harbor Freight boat runs',
  },
  {
    id: 'driftwood_tree',
    name: 'Festival Driftwood Tree',
    price: 110,
    desc: 'Raises the town’s decorated driftwood Christmas tree topped with a glowing star in Clock Square!',
    reward: '+15 shells bonus on Story Letters',
  },
];

export const POSTER_LEASES: PosterLease[] = [
  {
    id: 'lease_bath',
    title: 'Bath Lane Rainy-Day Poster',
    location: 'Sea Pool & Bath Lane Stop',
    days: 3,
    payout: 30,
    desc: 'Promotes Whisker Noodle House to rainy-day commuters.',
  },
  {
    id: 'lease_rail',
    title: 'Bell Loop Platform Banner',
    location: 'Post Office Central Platform',
    days: 3,
    payout: 45,
    desc: 'Invites train riders to hop off at Seabreeze Park.',
  },
  {
    id: 'lease_island',
    title: 'Button Island Tea Placard',
    location: 'Water Bus Pier Board',
    days: 2,
    payout: 35,
    desc: 'Promotes evening Lantern Line trips to Button Island Tea Room.',
  },
];

export const BOARD_JOB_TEMPLATES: BoardJobTemplate[] = [
  {
    kind: 'freight',
    badge: 'Harbor Freight · Courier',
    title: 'Corn Crates: Farm Gate → Bath Lane',
    desc: 'Sail the 3-slot Puddle Post boat to Farm Gate Dock to load 2 corn crates, then berth at Bath Lane Dock.',
    pickup: 'farm_gate',
    dropoff: 'bath_lane',
    cargo: '2× Farm Corn Crates',
    slots: 2,
    reward: 50,
  },
  {
    kind: 'freight',
    badge: 'Harbor Freight · Barter',
    title: 'Tea Barter: Clock Pier → Button Island',
    desc: 'Load 1 Tailor Trim Crate at Clock Square Pier and sail across the bay to Button Island Tea Room.',
    pickup: 'clock_pier',
    dropoff: 'button_island',
    cargo: '1× Tailor Trim Crate',
    slots: 1,
    reward: 65,
  },
  {
    kind: 'freight',
    badge: 'Harbor Freight · Express',
    title: 'Popcorn Run: Bath Lane → Cinema Dock',
    desc: 'Pick up 2 Seaweed Popcorn crates at Bath Lane Dock and sail to the Floating Cinema Dock.',
    pickup: 'bath_lane',
    dropoff: 'cinema_dock',
    cargo: '2× Seaweed Popcorn',
    slots: 2,
    reward: 55,
  },
  {
    kind: 'mail',
    badge: 'Mail Run',
    title: 'Express Parcel to Seabreeze Park',
    desc: 'Pick up a ribbon-tied prize box at Post Office Central and deliver it (on foot or by Bell Loop Train!) to Seabreeze Park.',
    pickup: 'post_office',
    dropoff: 'seabreeze_park',
    cargo: 'Prize Booth Parcel',
    reward: 45,
  },
  {
    kind: 'mail',
    badge: 'Snow Peak Express',
    title: 'Hot Broth to Snow Peak Summit',
    desc: 'Carry a hot broth thermos from Whisker Noodle House up Snow Peak to the Hot Spring Inn, then ski back down!',
    pickup: 'noodle_house',
    dropoff: 'hot_spring',
    cargo: 'Hot Broth Thermos',
    reward: 70,
  },
  {
    kind: 'sushi',
    badge: 'Sushi Shift',
    title: 'Flipper Sushi Counter Rush (3 Plates)',
    desc: 'Step inside Flipper Sushi Counter, nose-balance 3 plates from the Spotted Seal Chef, and bark (E) at the booth!',
    pickup: 'sushi_counter',
    dropoff: 'sushi_counter',
    cargo: '3× Sushi Plates',
    targetCount: 3,
    reward: 55,
  },
  {
    kind: 'farm',
    badge: 'Produce Order',
    title: 'Fresh Harvest for Market Street',
    desc: 'Harvest any 2 ripe crops on Cottage Lane and bring them to Flipper Sushi Counter.',
    pickup: 'farm_beds',
    dropoff: 'sushi_counter',
    cargo: '2× Fresh Produce',
    reward: 50,
  },
];
