import type { RawPost, SourceAdapter } from "./types";

// Fictional demo posts, used when DEMO_MODE=true or when every real source fails.
// All people, handles and links are made up (handles end in .example, links go to example.com).
// Some posts are deliberate noise ("baby shark", "my car is my baby") so the AI filter has
// something to reject in Phase 5.
type SamplePost = {
  id: string;
  handle: string;
  name: string;
  hoursAgo: number;
  text: string;
};

export const SAMPLE_POSTS: SamplePost[] = [
  // New baby / expecting
  {
    id: "s01",
    handle: "lena-okafor.example",
    name: "Lena Okafor",
    hoursAgo: 2,
    text: "We're expecting our first baby in March! Still can't believe it. Already reorganizing the spare room into a nursery #expecting",
  },
  {
    id: "s02",
    handle: "tom.hartley.example",
    name: "Tom Hartley",
    hoursAgo: 5,
    text: "Our daughter Ava arrived at 4:12am, 3.4kg of pure perfection. Mum and baby both doing great. Running on zero sleep and so much love. #newbaby",
  },
  {
    id: "s03",
    handle: "priya-designs.example",
    name: "Priya Nair",
    hoursAgo: 9,
    text: "Baby number two is on the way! Big brother is very confused about why he has to share his room. #pregnant",
  },
  {
    id: "s04",
    handle: "jmorales.example",
    name: "Javier Morales",
    hoursAgo: 30,
    text: "First week as a dad. Nobody tells you how much you'll google 'is this normal baby sound' at 3am. Worth every minute.",
  },

  // New home
  {
    id: "s05",
    handle: "sam-and-jo.example",
    name: "Sam Whitfield",
    hoursAgo: 3,
    text: "We got the keys today! Our first house. Ten years of renting and saving and it finally happened. #newhomeowner",
  },
  {
    id: "s06",
    handle: "kat.builds.example",
    name: "Katarina Novak",
    hoursAgo: 14,
    text: "Closed on our new home this morning. Three bedrooms, a garden for the kids and a mortgage that scares me a little. #firsthome",
  },
  {
    id: "s07",
    handle: "derek-lin.example",
    name: "Derek Lin",
    hoursAgo: 40,
    text: "Moving day! Just bought a house with my partner and the boxes are winning. Any tips for unpacking a kitchen?",
  },

  // Loss of a parent (sensitive)
  {
    id: "s08",
    handle: "maria.costa.example",
    name: "Maria Costa",
    hoursAgo: 6,
    text: "My dad passed away last night after a long fight with cancer. He taught me to ride a bike, to be stubborn and to be kind. I miss him already.",
  },
  {
    id: "s09",
    handle: "owen-price.example",
    name: "Owen Price",
    hoursAgo: 20,
    text: "Lost my mum on Sunday. Planning a funeral while grieving is something nobody prepares you for. Thank you to everyone who reached out.",
  },
  {
    id: "s10",
    handle: "aisha-k.example",
    name: "Aisha Khan",
    hoursAgo: 55,
    text: "One month since we lost my father. Sorting through his papers and realising how much he quietly took care of for all of us.",
  },

  // New business
  {
    id: "s11",
    handle: "brightloaf.example",
    name: "Nina Brandt",
    hoursAgo: 4,
    text: "After 12 years in an office I quit my job and opened my own bakery! Doors open Saturday. Terrified and thrilled. #smallbusiness",
  },
  {
    id: "s12",
    handle: "ravi-codes.example",
    name: "Ravi Menon",
    hoursAgo: 18,
    text: "Officially registered my company today. Going full-time freelance as a developer. First invoice sent! #startup",
  },
  {
    id: "s13",
    handle: "greenthumb-ella.example",
    name: "Ella Fischer",
    hoursAgo: 72,
    text: "Launched my own landscaping business this week. Bought the van, got the insurance quotes, now I just need clients. #newbusiness",
  },

  // Marriage
  {
    id: "s14",
    handle: "chris-and-dana.example",
    name: "Dana Reyes",
    hoursAgo: 7,
    text: "We got married on Saturday! Small ceremony, big hearts, terrible dancing. Best day of my life. #justmarried",
  },
  {
    id: "s15",
    handle: "liam.oconnor.example",
    name: "Liam O'Connor",
    hoursAgo: 26,
    text: "She said yes! Engaged to my best friend of eight years. Wedding planning starts... after we stop smiling. #engaged",
  },
  {
    id: "s16",
    handle: "noor-h.example",
    name: "Noor Haddad",
    hoursAgo: 60,
    text: "Three weeks married today. Still figuring out whose turn it is to do the dishes, but we're figuring it out together.",
  },

  // Other life events
  {
    id: "s17",
    handle: "frank-retires.example",
    name: "Frank Delgado",
    hoursAgo: 12,
    text: "Last day at work after 38 years. Retirement starts Monday and I have no idea what to do with my mornings.",
  },
  {
    id: "s18",
    handle: "jules-b.example",
    name: "Jules Bernard",
    hoursAgo: 33,
    text: "Our son leaves for university next week. The house is going to be so quiet. Proud and a little heartbroken.",
  },
  // A happy event that is still sensitive: a hospital stay and a request for money.
  {
    id: "s19",
    handle: "amira-k.example",
    name: "Amira Khan",
    hoursAgo: 16,
    text: "Our son arrived 7 weeks early and he's in the NICU. I'm recovering from an emergency C-section and we're short on money for the hospital parking and petrol. If anyone can chip in, the link is in my bio. #newbaby #nicu",
  },

  // Noise: figurative, jokes, fiction, news, ads
  {
    id: "n01",
    handle: "toddler-tunes.example",
    name: "Toddler Tunes",
    hoursAgo: 1,
    text: "Baby shark doo doo doo doo doo doo. If you know, you know. Day 400 of this song on repeat.",
  },
  {
    id: "n02",
    handle: "petrolhead-mike.example",
    name: "Mike Turner",
    hoursAgo: 8,
    text: "Washed and waxed my car today. Don't judge me, she's my baby. #carlife",
  },
  {
    id: "n03",
    handle: "dragonwatch.example",
    name: "Dragon Watch",
    hoursAgo: 10,
    text: "House of the Dragon season finale theories thread. Who's taking the throne? #HouseOfTheDragon",
  },
  {
    id: "n04",
    handle: "dreamhomes-realty.example",
    name: "Dream Homes Realty",
    hoursAgo: 11,
    text: "Buy your new home with 0% down! Limited time offer for first-time buyers. Call today! #newhomeowner #realestate",
  },
  {
    id: "n05",
    handle: "citynews-daily.example",
    name: "City News Daily",
    hoursAgo: 15,
    text: "Housing market report: new home sales rose 4% this quarter as mortgage rates eased slightly.",
  },
  {
    id: "n06",
    handle: "inkwell-writes.example",
    name: "Inkwell Writes",
    hoursAgo: 22,
    text: "Chapter 12 of my novel is done: the heroine finally learns why her father passed away all those years ago.",
  },
  {
    id: "n07",
    handle: "sourdough-sam.example",
    name: "Sam Baker",
    hoursAgo: 28,
    text: "My sourdough starter turned one today. Happy birthday to my firstborn. Yes I made it a tiny cake.",
  },
  {
    id: "n08",
    handle: "gadget-gripes.example",
    name: "Gadget Gripes",
    hoursAgo: 35,
    text: "RIP my phone. Dropped it in the bath. Funeral is at 5, bring rice.",
  },
  {
    id: "n09",
    handle: "hustle-quotes.example",
    name: "Hustle Quotes",
    hoursAgo: 45,
    text: "Start your business today! 10 secrets the millionaires don't want you to know. Link in bio. #startup #entrepreneur",
  },
  {
    id: "n10",
    handle: "workaholic-wes.example",
    name: "Wes Grant",
    hoursAgo: 50,
    text: "At this point I'm basically married to my job. 70 hour week again.",
  },
  {
    id: "n11",
    handle: "plant-parent.example",
    name: "Ivy Moss",
    hoursAgo: 66,
    text: "Moved my monstera to a new home by the window and she's already thriving. Plant mom life. #plantbaby",
  },
  {
    id: "n12",
    handle: "gamer-gabe.example",
    name: "Gabe Ruiz",
    hoursAgo: 80,
    text: "Just bought a house in the new expansion! Took 40 hours of grinding but my character finally has a home.",
  },
];

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "the",
  "our",
  "my",
  "of",
  "to",
  "in",
  "is",
  "for",
  "on",
]);

function normalize(text: string) {
  return text.toLowerCase().replace(/[#@]/g, "");
}

// A post matches a keyword if it contains the whole phrase, or every meaningful word of it.
// "#newhomeowner" matches the hashtag; "expecting our first" matches "expecting ... first".
export function matchesKeyword(text: string, keyword: string) {
  const haystack = normalize(text);
  const phrase = normalize(keyword).trim();
  if (phrase === "") return false;
  if (haystack.includes(phrase)) return true;

  const words = phrase.split(/\s+/).filter((word) => !STOP_WORDS.has(word));
  return words.length > 0 && words.every((word) => haystack.includes(word));
}

export function toRawPost(post: SamplePost, now = Date.now()): RawPost {
  return {
    source: "sample",
    externalId: post.id,
    url: `https://example.com/sample-posts/${post.id}`,
    authorHandle: post.handle,
    authorName: post.name,
    text: post.text,
    postedAt: new Date(now - post.hoursAgo * 60 * 60 * 1000),
  };
}

export const sampleAdapter: SourceAdapter = {
  name: "sample",

  async search(keywords, { limit }) {
    const matches = SAMPLE_POSTS.filter((post) =>
      keywords.some((keyword) => matchesKeyword(post.text, keyword)),
    );
    return matches.slice(0, limit * keywords.length).map((post) => toRawPost(post));
  },
};
