export type CharacterPool = 'suspect' | 'detective';

export interface MysteryCharacter {
  id: string;
  number: string;
  title: string;
  epithet: string;
  pool: CharacterPool;
  department: string;
  publicBio: string;
  supperClubRumor: string;
  outfitTips: string[];
  accentPiece: string;
  emblem: string;
}

const PRIME_SUSPECTS: MysteryCharacter[] = [
  {
    id: 'district-superintendent',
    number: '01',
    title: 'District Superintendent',
    epithet: 'The Polished Politician',
    pool: 'suspect',
    department: 'Central Administration',
    publicBio:
      'Commanding, silver-tongued, and never photographed without a fresh pocket square. The Superintendent personally approved the $50,000 Golden Apple Grant—yet quietly postponed the signature ceremony twice this semester.',
    supperClubRumor:
      'Seen whispering to a private auditor near the velvet booths before cocktails were even poured.',
    outfitTips: [
      'Tailored charcoal, navy, or deep emerald blazer with crisp ivory dress shirt',
      'Marigold silk pocket square or mustard knit tie',
      'Vintage gold watch chain or tortoiseshell reading glasses',
    ],
    accentPiece: 'Mustard Silk Pocket Square',
    emblem: 'gavel',
  },
  {
    id: 'school-board-treasurer',
    number: '02',
    title: 'School Board Treasurer "S.B.T."',
    epithet: 'Keeper of the Ledger',
    pool: 'suspect',
    department: 'District Finance',
    publicBio:
      'Known across the district simply as "S.B.T.", this meticulous numbers hawk signs every check over five hundred dollars. Tonight they insist the $50,000 Grant freeze is merely a "clerical timing discrepancy."',
    supperClubRumor:
      'Carries a monogrammed brass pen and flinches whenever anyone mentions the spring endowment.',
    outfitTips: [
      'Pinstripe vest, tweed cardigan, or structured houndstooth jacket',
      'Warm butter-yellow silk blouse, bow tie, or lapel pin',
      'Horn-rimmed spectacles and classic leather loafers',
    ],
    accentPiece: 'Gold-Rimmed Ledger Glasses',
    emblem: 'ledger',
  },
  {
    id: 'head-principal',
    number: '03',
    title: 'Head Principal',
    epithet: 'The Campus Sovereign',
    pool: 'suspect',
    department: 'Office of the Principal',
    publicBio:
      'Twelve years ago, the Head Principal hired Whitney White on the spot. Publicly, they beam over her MVP milestone; privately, faculty have noticed the Principal grows tense whenever Whitney receives district-wide press.',
    supperClubRumor:
      'Arrived twenty minutes early to rearrange the seating chart near the head table.',
    outfitTips: [
      'Dark forest-green velvet jacket or pleated midi dress with vintage tailoring',
      'Saffron yellow scarf, tie, or enamel apple brooch',
      'Polished brass cufflinks or pearl drop earrings',
    ],
    accentPiece: 'Antique Gold Lapel Crest',
    emblem: 'crest',
  },
  {
    id: 'vice-principal',
    number: '04',
    title: 'Vice Principal',
    epithet: 'The Quiet Enforcer',
    pool: 'suspect',
    department: 'Campus Operations',
    publicBio:
      'Sharp-eyed, punctual to the second, and keeper of every disciplinary file on campus. The Vice Principal runs the building like a Swiss watch and remembers every favor ever owed.',
    supperClubRumor:
      'Was the last person spotted locking the faculty lounge where the $50,000 grant folder vanished.',
    outfitTips: [
      'Structured camel or espresso blazer over a crisp cream turtleneck',
      'Marigold silk necktie, headband, or vintage belt buckle',
      'Classic brogues or low block heels suitable for dinner mingling',
    ],
    accentPiece: 'Mustard Repp-Stripe Tie',
    emblem: 'keys',
  },
  {
    id: 'theater-director',
    number: '05',
    title: 'Theater Director',
    epithet: 'The Dramatic Visionary',
    pool: 'suspect',
    department: 'Fine & Performing Arts',
    publicBio:
      'Magnetic, theatrical, and convinced the auditorium roof deserves the $50,000 funding far more than another academic showcase. The Theater Director turns every faculty meeting into a three-act play.',
    supperClubRumor:
      'Rehearsed a mysteriously pointed birthday toast in the Ida Claire courtyard.',
    outfitTips: [
      '1970s supper-club velvet blazer, ascot, or flowing jewel-toned midi dress',
      'Bold sunshine-yellow silk scarf, statement earrings, or velvet bow tie',
      'Dramatic cat-eye frames or gilded cocktail ring',
    ],
    accentPiece: 'Marigold Velvet Ascot or Scarf',
    emblem: 'mask',
  },
  {
    id: 'athletic-director-coach',
    number: '06',
    title: 'Athletic Director / Coach',
    epithet: 'The Varsity Strategist',
    pool: 'suspect',
    department: 'Athletics Department',
    publicBio:
      'Charismatic, fiercely competitive, and proud of three district banners. Coach believes championship programs build school spirit—and has been lobbying hard for the new fieldhouse budget.',
    supperClubRumor:
      'Swears they were watching game film at 5:00 PM, though their playbook had dinner receipts tucked inside.',
    outfitTips: [
      'Ivy-league knit cardigan or tailored navy blazer with brass buttons',
      'Goldenrod knit tie, varsity-stripe ribbon, or yellow pocket trim',
      'Polished leather loafers or suede derbies—dressed up for supper club',
    ],
    accentPiece: 'Brass-Button Prep Blazer',
    emblem: 'whistle',
  },
  {
    id: 'science-dept-chair',
    number: '07',
    title: 'Science Dept. Chair',
    epithet: 'The Methodical Theorist',
    pool: 'suspect',
    department: 'STEM & Laboratory Wing',
    publicBio:
      'Brilliant, dryly humorous, and utterly allergic to sloppy evidence. The Science Chair had submitted a rival proposal for the $50,000 Grant—complete with a 42-page appendix.',
    supperClubRumor:
      'Noticed an unusual ink smudge on the banquet program and refuses to say whose pen matches it.',
    outfitTips: [
      'Herringbone tweed blazer or fine-gauge merino cardigan over crisp Oxford',
      'Ochre yellow bow tie, collar pin, or geometric vintage scarf',
      'Round gold wire-frame glasses and understated leather watch',
    ],
    accentPiece: 'Ochre Bow Tie & Wire Frames',
    emblem: 'flask',
  },
  {
    id: 'pta-president',
    number: '08',
    title: 'PTA President',
    epithet: 'The Velvet Networker',
    pool: 'suspect',
    department: 'Parent-Teacher Association',
    publicBio:
      'Effortlessly charming and plugged into every neighborhood whisper in San Antonio. The PTA President orchestrated half the gala centerpieces and knows everyone’s dietary restriction—and secret ambition.',
    supperClubRumor:
      'Overheard telling the maître d’ to keep the champagne chilled until "the real announcement drops."',
    outfitTips: [
      'Vintage Southern cocktail dress, tailored skirt suit, or pastel cardigan set',
      'Lemon-gold clutch, yellow satin ribbon, or statement floral brooch',
      'Classic pearls paired with warm metallic gold jewelry',
    ],
    accentPiece: 'Sunlit Gold Silk Ribbon or Clutch',
    emblem: 'ribbon',
  },
  {
    id: 'culinary-arts-director',
    number: '09',
    title: 'Culinary Arts Director',
    epithet: 'The Supper Club Connoisseur',
    pool: 'suspect',
    department: 'Hospitality & Culinary Arts',
    publicBio:
      'Impeccable palate, razor-sharp timing, and famous for running the district’s coveted banquet showcase. Naturally at home at Ida Claire, they notice every plate—and every nervous hand reaching for a glass.',
    supperClubRumor:
      'Insisted on inspecting the birthday cake box personally before dinner service began.',
    outfitTips: [
      'Crisp cream double-breasted jacket, silk blouse, or tailored dark trousers',
      'Saffron neckerchief, mustard suspender clip, or golden enamel pin',
      'Refined supper-club attire—no chef whites needed, pure vintage polish',
    ],
    accentPiece: 'Saffron Silk Neckerchief',
    emblem: 'cloche',
  },
  {
    id: 'guidance-counselor',
    number: '10',
    title: 'Guidance Counselor',
    epithet: 'The Keeper of Confidences',
    pool: 'suspect',
    department: 'Student & Faculty Advising',
    publicBio:
      'Warm, perceptive, and the person half the faculty vents to behind closed doors. The Guidance Counselor never breaks confidentiality—yet tonight their notebook looks remarkably thick.',
    supperClubRumor:
      'Calmly offered three different suspects peppermint tea before appetizers arrived.',
    outfitTips: [
      'Soft vintage cardigan, pleated trousers, or 1970s A-line midi dress',
      'Warm honey-yellow knit shell, silk scarf, or beaded bracelet',
      'Amber earrings or subtle tortoiseshell hair clip',
    ],
    accentPiece: 'Honey-Gold Knit Accent',
    emblem: 'compass',
  },
  {
    id: 'yearbook-press-editor',
    number: '11',
    title: 'Yearbook & Press Editor',
    epithet: 'The Flashbulb Archivist',
    pool: 'suspect',
    department: 'Campus Publications',
    publicBio:
      'Always chasing the candid shot nobody expected to see in print. The Yearbook & Press Editor has twelve years of archival photos documenting Whitney’s rise—and a few frames that were quietly pulled from last year’s edition.',
    supperClubRumor:
      'Was caught snapping photos of the $50,000 grant envelope minutes before the lights flickered.',
    outfitTips: [
      'Corduroy or suede vintage blazer over patterned 1970s collared shirt',
      'Marigold knit tie, beret, or yellow-tinted vintage sunglasses',
      'Optional pocket notebook or vintage lapel pin—lightweight for dining',
    ],
    accentPiece: 'Amber-Tinted Vintage Frames',
    emblem: 'camera',
  },
  {
    id: 'wealthy-booster-club-donor',
    number: '12',
    title: 'Wealthy Booster Club Donor',
    epithet: 'The Gilded Benefactor',
    pool: 'suspect',
    department: 'Endowment & Patron Circle',
    publicBio:
      'Old-money San Antonio polish with a taste for bourbon cocktails and naming rights. The Donor funded half of the $50,000 Golden Apple Grant—and expects their generosity to be honored precisely as promised.',
    supperClubRumor:
      'Casually asked the valet to keep their sedan idling out front "just in case the evening turns gauche."',
    outfitTips: [
      'Opulent 1970s supper-club attire: emerald or black velvet, silk wrap, or dinner jacket',
      'Rich antique gold jewelry, marigold pocket square, or yellow statement cuff',
      'Vintage cocktail watch or silk evening scarf',
    ],
    accentPiece: 'Antique Gold Statement Jewelry',
    emblem: 'diamond',
  },
  {
    id: 'teacher-of-the-year-runner-up',
    number: '13',
    title: 'Teacher of the Year Runner-Up',
    epithet: 'The Silver Medalist',
    pool: 'suspect',
    department: 'Honors Faculty',
    publicBio:
      'Beloved by students, decorated with plaques, and finished just two votes behind Whitney for the 12-Year Teaching MVP honor. They insist there are "zero hard feelings"—while wearing a smile sharp enough to cut glass.',
    supperClubRumor:
      'Accidentally dropped a crumpled draft of an acceptance speech near the bar.',
    outfitTips: [
      'Tailored faculty blazer, argyle sweater vest, or pleated midi skirt',
      'Bright marigold cardigan, bow tie, or sunny silk blouse',
      'Classic loafers or vintage heels with gold buckle trim',
    ],
    accentPiece: 'Sunshine Marigold Cardigan or Bow Tie',
    emblem: 'trophy',
  },
  {
    id: 'school-health-director',
    number: '14',
    title: 'School Health Director',
    epithet: 'The Cool Diagnostician',
    pool: 'suspect',
    department: 'Campus Wellness & Health',
    publicBio:
      'Unflappable under pressure and trained to spot a racing pulse across a crowded dining room. The Health Director keeps meticulous logs of every late-night visitor to the clinic wing.',
    supperClubRumor:
      'Quietly noticed which suspect had chalk dust—and gilded confetti—on their cuff.',
    outfitTips: [
      'Ivory silk blouse or tailored cream blazer paired with deep emerald slacks',
      'Warm buttercup-yellow scarf, enamel pin, or vintage watch strap',
      'Clean, understated vintage prep polish (no scrubs—supper club chic!)',
    ],
    accentPiece: 'Ivory & Buttercup Silk Trim',
    emblem: 'caduceus',
  },
  {
    id: 'facilities-security-director',
    number: '15',
    title: 'Facilities & Security Director',
    epithet: 'The Master of Keys',
    pool: 'suspect',
    department: 'Campus Grounds & Security',
    publicBio:
      'Knows every hallway shortcut, flickering fuse box, and locked cabinet in the building. Nothing happens after 4:00 PM without the Facilities & Security Director hearing the echo.',
    supperClubRumor:
      'Mentioned that the alarm keypad in the admin hall was disarmed using a code only four people know.',
    outfitTips: [
      'Dark charcoal or olive wool blazer over a crisp button-down or turtleneck',
      'Brass-gold tie bar, mustard pocket handkerchief, or vintage leather belt',
      'Sturdy polished boots or classic dress oxfords',
    ],
    accentPiece: 'Antique Brass Tie Bar or Keychain',
    emblem: 'lantern',
  },
];

const INVESTIGATOR_EPITHETS = [
  'Honors Faculty Sleuth',
  'Alumni Association Envoy',
  'Library Archives Specialist',
  'Music & Choir Faculty',
  'Booster Club Patron',
  'History Dept. Fellow',
  'Art Studio Instructor',
  'Debate Team Advisor',
  'Language Arts Faculty',
  'District Gala Correspondent',
  'Mathematics Faculty',
  'Campus Ethics Committee',
  'Parent Endowment Member',
  'Honor Roll Mentor',
  'Southern Prep Alumnus',
  'Faculty Lounge Regular',
  'Grant Review Observer',
  'Senior Class Sponsor',
  'Civic Arts Benefactor',
  'Special Guest Detective',
] as const;

const INVESTIGATORS: MysteryCharacter[] = INVESTIGATOR_EPITHETS.map((epithet, idx) => {
  const n = idx + 1;
  const number = String(15 + n).padStart(2, '0');
  const code = String(n).padStart(2, '0');

  return {
    id: `investigator-${code}`,
    number,
    title: `Faculty & Booster Investigator #${code}`,
    epithet,
    pool: 'detective',
    department: 'Investigator Pool',
    publicBio: `Assigned as a ${epithet} for Whitney's Golden Apple celebration. You aren't on the primary suspect dossier—making you uniquely positioned to question the 15 Prime Suspects, compare alibis over supper, and crack the Cold Case before dessert.`,
    supperClubRumor:
      'Armed with sharp ears, a sharp outfit, and full voting power to unmask the saboteur.',
    outfitTips: [
      'Vintage Southern Prep & Faculty Chic: tweed or emerald blazer, knit cardigan, or classic cocktail dress',
      'Signature yellow accent: mustard bow tie, marigold scarf, golden brooch, or butter-yellow blouse',
      'Supper-club comfortable shoes for mingling around Ida Claire',
    ],
    accentPiece: 'Marigold Yellow Supper-Club Accent',
    emblem: 'magnifier',
  };
});

export const MYSTERY_CHARACTERS: MysteryCharacter[] = [
  ...PRIME_SUSPECTS,
  ...INVESTIGATORS,
];

export function findMysteryCharacter(id?: string | null): MysteryCharacter | undefined {
  if (!id) return undefined;
  return MYSTERY_CHARACTERS.find((character) => character.id === id);
}
