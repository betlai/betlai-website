/**
 * All copy on the site lives here so it can be reviewed and edited in one place.
 * BETLAI is presented as an operating business with launched products: no stage / status wording is used anywhere.
 */

// ───────────────────────────────────────────────────────────── brand
export const HERO = {
  eyebrow: "Powered by Betel",
  line1: "Rooted in Tradition.",
  line2: "Growing Through Innovation.",
  lead: "Transforming agricultural heritage into modern, affordable and innovative consumer products.",
};

export const VISION =
  "To build a modern betel-leaf-based product company that creates lasting value through agricultural sourcing, innovation and manufacturing.";
export const MISSION =
  "To turn betel leaf into distinctive consumer products, create steady demand for farmers and manufacture with consistent quality.";

// ───────────────────────────────────────────────────────────── the integrated model (home)
export const PILLARS = [
  {
    icon: "sprout", title: "Agriculture",
    text: "Farm-linked leaf supply anchored by BETLAI's own 18-acre betel farm in Sivagangai and sourcing networks across India.",
  },
  {
    icon: "gears", title: "Processing",
    text: "Careful, hygienic handling and processing that turn fresh leaf into a dependable, consistent raw material.",
  },
  {
    icon: "flask", title: "Innovation",
    text: "Modern formulation and product development, including collaboration with MABIF Madurai.",
  },
  {
    icon: "candy", title: "Consumer products",
    text: "Betel Candy, Betel Brew and Betel Mukwas: everyday products made with real betel leaf.",
  },
];

export const VALUE_JOURNEY = [
  { icon: "leaf", label: "Betel leaf", title: "Traditional Betel Leaf" },
  { icon: "flask", label: "Innovation", title: "Modern Product Innovation" },
  { icon: "candy", label: "BETLAI products", title: "Affordable Everyday Products" },
  { icon: "people", label: "Consumers", title: "Sustainable Market Demand" },
  { icon: "tractor", label: "Farmer value", title: "Farmer Livelihoods and Agricultural Heritage" },
];

// ───────────────────────────────────────────────────────────── products
export interface Product {
  id: string;
  name: string;
  packName: string;
  category: string;
  tagline: string;
  description: string;
  features: { icon: string; title: string; text: string }[];
  images: { name: string; alt: string }[];
  accent: string;
}

export const PRODUCTS: Product[] = [
  {
    id: "betel-candy",
    name: "Betel Candy",
    packName: "Paan Mithai",
    category: "Confectionery",
    tagline: "Betel-leaf-inspired confectionery",
    description:
      "A modern, affordable alternative to conventional confectionery and tobacco-associated paan. Sold as Paan Mithai, it is made with real betel leaf and priced for everyday purchase.",
    features: [
      { icon: "tag", title: "Affordable everyday choice", text: "Accessible pricing designed to encourage everyday purchase and repeat consumption." },
      { icon: "heart", title: "Familiar Indian taste", text: "A familiar taste profile inspired by India's cultural connection with betel leaf." },
      { icon: "leaf", title: "A modern alternative", text: "A betel-leaf-inspired alternative to conventional synthetic confectionery and tobacco-associated paan products." },
    ],
    images: [
      { name: "pack-candy-jar", alt: "Paan Mithai candy jar" },
      { name: "pack-candy-pouch", alt: "Paan Mithai pouch" },
    ],
    accent: "var(--lime)",
  },
  {
    id: "betel-brew",
    name: "Betel Brew",
    packName: "Betlai Betel Brew",
    category: "Beverage",
    tagline: "Herbal betel leaf infusion, in four flavours",
    description:
      "A herbal betel leaf infusion for everyday routines, packed as 20 tea bags. Choose from four flavours: Raw Blend, Clove Blend, Cinnamon Blend and an Assorted Spice Blend.",
    features: [
      { icon: "leaf", title: "Betel leaf at the centre", text: "Every blend starts with natural betel leaf, paired with fennel and warming spices." },
      { icon: "gift", title: "Four flavours", text: "Raw, Clove, Cinnamon and Assorted: one infusion, four ways to enjoy it." },
      { icon: "phone-mobile", title: "Made for modern routines", text: "20 tea bags per pack, 1 g each, for a simple cup at any time of day." },
    ],
    images: [
      { name: "brew-assorted", alt: "Betlai Betel Brew Assorted Spice Blend pack" },
      { name: "brew-raw", alt: "Betlai Betel Brew Raw Blend pack" },
    ],
    accent: "var(--mist)",
  },
  {
    id: "betel-mukwas",
    name: "Betel Mukwas",
    packName: "Betlai Betel Mukwas",
    category: "Food",
    tagline: "Betel-leaf mouth freshener",
    description:
      "A familiar after-meal refreshment, reimagined with betel leaf. Betel Mukwas takes a traditional Indian habit and gives it a modern, contemporary pack.",
    features: [
      { icon: "heart", title: "Familiar ritual", text: "A familiar after-meal refreshment rooted in India's connection with betel leaf." },
      { icon: "sprout", title: "Reimagined with betel leaf", text: "Betel leaf and selected herbal ingredients in a modern, shelf-ready format." },
      { icon: "gift", title: "Premium modern branding", text: "Contemporary packaging and branding inspired by traditional Indian botanicals." },
    ],
    images: [{ name: "pack-mukwas", alt: "Betlai Betel Mukwas pack, 100 g" }],
    accent: "var(--sand)",
  },
];

/** The four Betel Brew flavours. Pack artwork is the supplied packaging; each pack is 20 tea bags, 20 g net (1 g × 20). */
export interface Flavour {
  id: string;
  short: string;
  name: string;
  tagline: string;
  headline: string;
  description: string;
  ingredients: string[];
  highlights: string[];
  taste: string[];
  image: string;
  alt: string;
  accent: string;
  tint: string;
}

export const FLAVOURS: Flavour[] = [
  {
    id: "raw", short: "Raw", name: "Betel Raw – Raw Blend",
    tagline: "FRESH • HERBAL • AROMATIC",
    headline: "Pure Tradition in Every Sip.",
    description:
      "The purest expression of Betel Brew. Natural betel leaf is blended with dry ginger, fennel and cardamom for a fresh, herbal infusion with a gentle aroma.",
    ingredients: ["Betel Leaf", "Dry Ginger", "Fennel", "Cardamom"],
    highlights: ["Made from natural betel leaves", "Warming ginger blend", "Naturally aromatic", "20 tea bags · 20 g net (1 g × 20)"],
    taste: ["Fresh", "Herbal", "Aromatic"],
    image: "brew-raw", alt: "Betlai Betel Brew Raw Blend pack, 20 tea bags",
    accent: "#8CC63F", tint: "#EAF4C9",
  },
  {
    id: "clove", short: "Cloves", name: "Betel Cloves – Clove Blend",
    tagline: "BOLD • WARM • REFRESHING",
    headline: "A Bold Touch of Nature.",
    description:
      "Natural betel leaf meets fennel and cloves in a bolder cup. Rich clove aroma, warm spice and refreshing fennel notes come together in a confident herbal infusion.",
    ingredients: ["Betel Leaf", "Fennel", "Cloves"],
    highlights: ["Made from natural betel leaves", "Rich clove aroma", "Naturally warming", "Refreshing fennel notes"],
    taste: ["Bold", "Warm", "Refreshing"],
    image: "brew-clove", alt: "Betlai Betel Brew Clove Blend pack, 20 tea bags",
    accent: "#8A2D1D", tint: "#F3DFCF",
  },
  {
    id: "cinnamon", short: "Cinnamon", name: "Betel Cinnamon – Cinnamon Blend",
    tagline: "SMOOTH • SWEET-SPICED • COMFORTING",
    headline: "Warmth Inspired by Nature.",
    description:
      "A gentle, comforting blend of natural betel leaf, cinnamon and fennel. Sweet cinnamon aroma and a smooth herbal finish make it an easy cup to return to.",
    ingredients: ["Betel Leaf", "Cinnamon", "Fennel"],
    highlights: ["Made from natural betel leaves", "Naturally warming", "Sweet cinnamon aroma", "Smooth herbal finish"],
    taste: ["Smooth", "Sweet-spiced", "Comforting"],
    image: "brew-cinnamon", alt: "Betlai Betel Brew Cinnamon Blend pack, 20 tea bags",
    accent: "#D2691E", tint: "#F8E2CB",
  },
  {
    id: "assorted", short: "Assorted", name: "Betel Assorted – Assorted Spice Blend",
    tagline: "RICH • COMPLEX • BALANCED",
    headline: "Six Botanicals. One Beautiful Harmony.",
    description:
      "Our most complete blend. Natural betel leaf is brought together with fennel, cloves, cardamom, dry ginger and cinnamon for a rich, layered and balanced infusion.",
    ingredients: ["Betel Leaf", "Fennel", "Cloves", "Cardamom", "Dry Ginger", "Cinnamon"],
    highlights: ["Six-ingredient herbal blend", "Rich aromatic spices", "Warm & refreshing taste", "Made from natural betel leaves"],
    taste: ["Rich", "Complex", "Balanced"],
    image: "brew-assorted", alt: "Betlai Betel Brew Assorted Spice Blend pack, 20 tea bags",
    accent: "#B8893A", tint: "#F4E9CF",
  },
];

export const LEAF_TO_VALUE = [
  { icon: "leaf", title: "Betel leaf", text: "Grown by farming communities in India" },
  { icon: "candy", title: "Betel Candy", text: "Confectionery · Paan Mithai" },
  { icon: "flask", title: "Betel Brew", text: "Beverage · four flavours" },
  { icon: "gift", title: "Betel Mukwas", text: "Food · mouth freshener" },
];
export const MORE_COMING = "More BETLAI products are coming soon.";

export const CONSUMER_REASONS = [
  { icon: "leaf", title: "A Modern Alternative", text: "A betel-leaf-inspired alternative to conventional synthetic confectionery and tobacco-associated paan products." },
  { icon: "tag", title: "Affordable Everyday Choice", text: "Accessible pricing designed to encourage everyday purchase and repeat consumption." },
  { icon: "gift", title: "Premium Modern Branding", text: "Contemporary packaging and branding inspired by traditional Indian botanicals." },
  { icon: "heart", title: "Familiar Indian Taste", text: "A familiar taste profile inspired by India's cultural connection with betel leaf." },
  { icon: "sprout", title: "Refreshing Herbal Ingredients", text: "Betel leaf and selected herbal ingredients." },
  { icon: "phone-mobile", title: "Made for Modern Consumers", text: "An engaging, social-media-friendly identity connecting traditional ingredients with modern preferences." },
];

// ───────────────────────────────────────────────────────────── our story (founder narrative)
export const STORY = {
  title: "Seven Generations of Heritage. One Vision for the Future.",
  tagline: "Born from the soil. Rooted in tradition. Driven by innovation.",
  intro: [
    "For seven generations, my family has lived with the betel vine. It is the crop we grew, harvested and traded, and the one that shaped how we understand land, patience and community.",
    "BETLAI is the story of what I chose to do with that inheritance.",
  ],
  risk: {
    heading: "A Heritage at Risk",
    text: [
      "Betel leaf farming is demanding work. Cultivation costs keep rising, labour is harder to find, farmland is giving way to urban growth, and fewer young people are choosing to continue the trade as experienced farmers grow older.",
      "A crop that has fed families for generations, and a farming knowledge passed down by hand, cannot be taken for granted. Left alone, it can quietly disappear.",
    ],
  },
  returning: {
    heading: "Why I Chose to Return to My Roots",
    text: [
      "I could see that the problem was not only on the farm. Betel leaf had very few modern products of its own, and so very little new reason for the next generation to value it.",
      "That is why I came back to the soil my family has worked for so long, and began asking a different question.",
    ],
    quote: "What if we could give the next generation a new reason to value betel leaves?",
  },
  innovation: {
    heading: "BETLAI – Where Heritage Meets Innovation",
    text: [
      "BETLAI brings betel leaf into everyday life through modern, affordable products. With careful, modern processing, we preserve the character of the leaf so it can be turned into new creations such as Betel Brew and Betel Candy.",
      "Every product is a bridge: it carries a tradition forward and brings demand back to the people who grow the leaf.",
    ],
    quote: "To protect our farming heritage, we must create a future for what our farmers grow.",
  },
  commitment: {
    heading: "Our Commitment Goes Beyond Products",
    lead: "A brand is only as strong as the soil beneath it. That is why BETLAI is committed to:",
    items: [
      { icon: "sprout", title: "Revive betel cultivation", text: "Encouraging betel farming so the crop continues to thrive in India." },
      { icon: "leaf", title: "Preserve traditional varieties", text: "Keeping the leaf varieties our farming heritage was built on." },
      { icon: "tractor", title: "Restore soil health", text: "Caring for the land responsibly so it can sustain the next generation." },
      { icon: "people", title: "Support farming communities", text: "Creating steady demand that brings value back to farmers." },
      { icon: "rocket", title: "Inspire the next generation", text: "Giving young people a reason to see a future in betel." },
    ],
    personal:
      "As a personal commitment, I will provide betel planting material free of cost to farmers who wish to cultivate betel leaf.",
  },
  vision: {
    heading: "Our Vision – Growing a Legacy for Generations",
    text: [
      "My vision is a Tamil Nadu where betel farming is respected, farming families are rewarded for what they grow, and a new generation inherits more than land: a living heritage with a future.",
    ],
  },
  signoff: { closing: "A promise is a promise." },
};

// ───────────────────────────────────────────────────────────── about
export const FARM_TO_BRAND = [
  { icon: "sprout", label: "Farming" },
  { icon: "hand", label: "Harvesting" },
  { icon: "handshake", label: "Procurement" },
  { icon: "arrows", label: "Trading" },
  { icon: "leaf", label: "BETLAI" },
];

export const ABOUT_VALUES = [
  { icon: "leaf", title: "A modern alternative", text: "Betel-leaf-based products as an alternative to conventional synthetic confectionery and tobacco-associated paan." },
  { icon: "tag", title: "Affordable by design", text: "Pricing and pack sizes meant for everyday purchase." },
  { icon: "tractor", title: "Built with farmers", text: "Steady demand for betel leaf growers and continuity for generations of agricultural knowledge." },
  { icon: "clipboard", title: "Consistent quality", text: "Careful sourcing, inspection and manufacturing so every pack matches the last." },
];

export const TEAM = [
  {
    name: "Shanthakumar Nagendran", role: "Founder & Managing Director", image: "team-shanthakumar",
    text: "Founder of BETLAI and leads the company, guiding its vision, values and future growth.",
  },
  {
    name: "Devibala Ramakrishnan", role: "Co-Founder & Managing Director", image: "team-devibala",
    text: "Co-founder of Betlai, sharing in the Company's vision and in the responsibility of building it for the next generation.",
  },
  {
    name: "Siva Sankar", role: "Operations Manager", image: "team-sivasankar",
    text: "Manages operations teams, resources and processes to ensure efficiency and achieve company objectives.",
  },
];

// ───────────────────────────────────────────────────────────── vision
export const VISION_FOCUS = [
  { icon: "sprout", title: "Reviving betel cultivation", text: "Making betel farming worth continuing, and worth starting, across India." },
  { icon: "tractor", title: "Supporting farmers", text: "Steady demand and fair value for the people who grow the leaf." },
  { icon: "leaf", title: "Preserving traditional varieties", text: "Protecting the leaf varieties our farming heritage was built on." },
  { icon: "globe", title: "Responsible agriculture", text: "Caring for the soil so it can sustain the next generation of growers." },
  { icon: "gears", title: "Modern processing and manufacturing", text: "Careful, consistent production that turns leaf into dependable products." },
  { icon: "candy", title: "New value for betel leaves", text: "Everyday products that give betel leaf a place in modern life." },
  { icon: "flag", title: "A sustainable brand", text: "A brand that grows only as fast as the farming behind it." },
  { icon: "people", title: "Opportunities for future generations", text: "A reason for young people to stay with, and return to, the land." },
];

export const ECOSYSTEM = [
  { icon: "tractor", label: "Farmers" },
  { icon: "truck", label: "Suppliers" },
  { icon: "factory", label: "Manufacturing partners" },
  { icon: "warehouse", label: "Distributors" },
  { icon: "store", label: "Retailers" },
  { icon: "people", label: "Customers" },
];

// ───────────────────────────────────────────────────────────── our purpose (why BETLAI exists)
export const PURPOSE = {
  title: "Unlocking the Potential of Betel Leaf.",
  sub: "Tradition Meets Innovation.",
  text:
    "At BETLAI, we transform the potential of betel leaf into innovative, value-added products. By combining traditional knowledge with modern approaches, we explore new possibilities beyond conventional uses.",
};

// ───────────────────────────────────────────────────────────── our vision (where BETLAI is heading)
export const VISION_PAGE = {
  purpose: {
    title: "Everything we build starts with one purpose",
    text: "BETLAI exists to unlock the potential of betel leaf, turning a traditional crop into innovative, value-added products. Our long-term vision grows from that purpose.",
  },
  direction: {
    title: "Building an integrated betel leaf business",
    lead: "BETLAI's long-term direction is to bring the whole journey of the leaf together in one connected business: growing and sourcing it, processing it, creating products from it, manufacturing them with care and taking them to people everywhere.",
    points: [
      { title: "One connected journey", text: "From the farm to the finished pack, each step supports the next." },
      { title: "Farmers at the centre", text: "Steady demand and fair value for the people who grow the leaf." },
      { title: "Built to last", text: "A brand that grows only as fast as the farming behind it." },
    ],
  },
  outlook: {
    title: "A young brand with deep roots",
    lead: "BETLAI begins with seven generations of betel farming and many everyday products. The years ahead are about letting that foundation grow.",
    steps: [
      { icon: "sprout", title: "Deepen the roots", text: "Strengthen the farm and sourcing base so that supply and quality stay steady as demand grows." },
      { icon: "candy", title: "Broaden the range", text: "Bring more everyday products from the leaf, made to the same standard of care." },
      { icon: "arrows", title: "Reach further", text: "Take BETLAI to new customers, new places and new ways of buying." },
    ],
  },
  growth: {
    title: "Four places we aim to grow",
    lead: "Growth for BETLAI means a bigger range, a stronger manufacturing base, a wider network and new customers, all resting on the same leaf.",
    items: [
      { icon: "flask", title: "Product development", text: "New everyday products and flavours from betel leaf, developed with the same care as Betel Candy, Betel Brew and Betel Mukwas." },
      { icon: "factory", title: "Manufacturing capabilities", text: "Greater processing and manufacturing capability, so quality holds steady as volumes grow." },
      { icon: "truck", title: "Distribution networks", text: "A wider network of distributors, retailers and online channels, so BETLAI is easy to find." },
      { icon: "globe", title: "New market opportunities", text: "New regions and new kinds of customers for a leaf that is part of life around the world." },
    ],
  },
  brand: {
    title: "Tradition and innovation, in every pack",
    lead: "BETLAI is a brand of the leaf and of the people who grow it. We believe a traditional crop deserves modern products, and that modern products should stay true to where they come from.",
    values: [
      { icon: "leaf", title: "Heritage", text: "Seven generations of knowledge guide how we grow, source and choose our leaf." },
      { icon: "flask", title: "Innovation", text: "Modern formulation and processing open new ways to enjoy betel leaf." },
      { icon: "tag", title: "Everyday accessibility", text: "Pricing and pack sizes made for daily life, not special occasions." },
      { icon: "clipboard", title: "Consistent quality", text: "Careful sourcing, inspection and manufacturing, so every pack matches the last." },
    ],
    commitmentsTitle: "What we stand for",
  },
  closing: {
    title: "Rooted in Heritage. Growing the Future.",
    text: "From the farm to the finished product, BETLAI is building towards one outcome: the full potential of betel leaf, unlocked for farmers, for customers and for the generations to come.",
  },
};
