import wrappedGift from "../assets/gifts/wrapped-gift.webp";
import books from "../assets/gifts/books.webp";
import coffee from "../assets/gifts/coffee.webp";
import candle from "../assets/gifts/candle.webp";
import headphones from "../assets/gifts/headphones.webp";
import spaSet from "../assets/gifts/spa-set.webp";
import artKit from "../assets/gifts/art-kit.webp";
import plantCare from "../assets/gifts/plant-care.webp";
import chocolates from "../assets/gifts/chocolates.webp";

const anyRelationship = ["family", "friend", "colleague", "client", "partner"];
const everydayOccasions = ["birthday", "thank-you", "celebration", "festival", "just because"];

export const giftCatalog = [
  { id: "gift-001", title: "The Little Book Escape", category: "Books", estPrice: 699, imageUrl: books, description: "A beautiful read for a curious mind and a quiet afternoon.", tags: ["books", "reading", "bookworm", "journaling"], occasions: ["birthday", "thank-you", "just because"], relationships: anyRelationship },
  { id: "gift-002", title: "Slow Morning Coffee Set", category: "Food & drink", estPrice: 1199, imageUrl: coffee, description: "A pour-over ritual for someone who loves their coffee moments.", tags: ["coffee", "food", "slow living", "home"], occasions: everydayOccasions, relationships: anyRelationship },
  { id: "gift-003", title: "Golden Hour Candle", category: "Home", estPrice: 549, imageUrl: candle, description: "A soft, warm glow for cosy evenings at home.", tags: ["home", "decor", "self care", "relaxation"], occasions: everydayOccasions, relationships: anyRelationship },
  { id: "gift-004", title: "Everyday Sound Companion", category: "Tech", estPrice: 2499, imageUrl: headphones, description: "A useful audio upgrade for music, podcasts and focus time.", tags: ["tech", "music", "travel", "gaming"], occasions: ["birthday", "graduation", "celebration"], relationships: ["family", "friend", "partner"] },
  { id: "gift-005", title: "A Moment to Unwind", category: "Wellness", estPrice: 899, imageUrl: spaSet, description: "A gentle self-care bundle for someone who deserves a pause.", tags: ["self care", "wellness", "relaxation", "skincare"], occasions: ["birthday", "thank-you", "anniversary", "just because"], relationships: ["family", "friend", "partner"] },
  { id: "gift-006", title: "The Creative Afternoon", category: "Creative", estPrice: 799, imageUrl: artKit, description: "Colour, paper and room to make something entirely their own.", tags: ["art", "creative", "painting", "drawing", "craft"], occasions: ["birthday", "graduation", "celebration"], relationships: anyRelationship },
  { id: "gift-007", title: "A Little Green Corner", category: "Home", estPrice: 649, imageUrl: plantCare, description: "A plant-loving starter gift for a fresh corner at home.", tags: ["plants", "gardening", "home", "nature"], occasions: ["housewarming", "birthday", "thank-you"], relationships: anyRelationship },
  { id: "gift-008", title: "Chocolate Appreciation Box", category: "Food & drink", estPrice: 999, imageUrl: chocolates, description: "A small box of something sweet to make their day.", tags: ["chocolate", "food", "sweet tooth", "treats"], occasions: everydayOccasions, relationships: anyRelationship },
  { id: "gift-009", title: "Wrapped With Care", category: "Personal", estPrice: 499, imageUrl: wrappedGift, description: "A ready-to-personalise gift bundle with a thoughtful note.", tags: ["personalised", "handmade", "surprise", "stationery"], occasions: everydayOccasions, relationships: anyRelationship },
  { id: "gift-010", title: "Reader's Desk Companion", category: "Books", estPrice: 899, imageUrl: books, description: "A notebook and reading companion for the list-maker.", tags: ["books", "reading", "stationery", "journaling"], occasions: ["birthday", "graduation", "thank-you"], relationships: anyRelationship },
  { id: "gift-011", title: "Coffee & Conversation", category: "Food & drink", estPrice: 799, imageUrl: coffee, description: "A thoughtful coffee pick for catch-ups and slow weekends.", tags: ["coffee", "food", "conversation", "home"], occasions: ["birthday", "thank-you", "just because"], relationships: ["friend", "colleague", "partner"] },
  { id: "gift-012", title: "The Comfort Edit", category: "Home", estPrice: 1499, imageUrl: candle, description: "A calm little home set for someone who loves cosy spaces.", tags: ["home", "decor", "self care", "relaxation"], occasions: ["housewarming", "anniversary", "birthday"], relationships: ["family", "friend", "partner"] },
  { id: "gift-013", title: "Playlist & Podcast Pair", category: "Tech", estPrice: 1899, imageUrl: headphones, description: "A practical pick for the person always sharing a new song.", tags: ["tech", "music", "podcasts", "travel"], occasions: ["birthday", "graduation"], relationships: ["friend", "partner", "family"] },
  { id: "gift-014", title: "Sunday Reset Basket", category: "Wellness", estPrice: 1299, imageUrl: spaSet, description: "A few comforting essentials for a slow Sunday reset.", tags: ["wellness", "self care", "skincare", "relaxation"], occasions: ["birthday", "anniversary", "just because"], relationships: ["family", "friend", "partner"] },
  { id: "gift-015", title: "Make Something Kit", category: "Creative", estPrice: 1099, imageUrl: artKit, description: "An easy way to turn an afternoon into a creative one.", tags: ["art", "creative", "craft", "drawing"], occasions: ["birthday", "graduation", "celebration"], relationships: anyRelationship },
  { id: "gift-016", title: "Plant Parent Starter", category: "Home", estPrice: 999, imageUrl: plantCare, description: "A useful starter bundle for a new or growing plant shelf.", tags: ["plants", "gardening", "nature", "home"], occasions: ["housewarming", "birthday", "festival"], relationships: anyRelationship },
  { id: "gift-017", title: "A Sweet Thank You", category: "Food & drink", estPrice: 599, imageUrl: chocolates, description: "A neat little thank-you for someone who made a difference.", tags: ["chocolate", "food", "thank you", "sweet tooth"], occasions: ["thank-you", "celebration", "festival"], relationships: ["colleague", "client", "friend", "family"] },
  { id: "gift-018", title: "The Birthday Keepsake", category: "Personal", estPrice: 1299, imageUrl: wrappedGift, description: "A simple, personal gift made more meaningful with a note.", tags: ["personalised", "keepsake", "handmade", "surprise"], occasions: ["birthday", "anniversary", "celebration"], relationships: anyRelationship },
  { id: "gift-019", title: "Desk Day Upgrade", category: "Tech", estPrice: 1599, imageUrl: headphones, description: "A small upgrade for study sessions and workdays.", tags: ["tech", "study", "work", "music"], occasions: ["graduation", "birthday", "thank-you"], relationships: ["colleague", "friend", "family"] },
  { id: "gift-020", title: "A Homegrown Hello", category: "Home", estPrice: 749, imageUrl: plantCare, description: "A green welcome for a new home or a new beginning.", tags: ["plants", "gardening", "housewarming", "nature"], occasions: ["housewarming", "wedding", "celebration"], relationships: anyRelationship },
  { id: "gift-021", title: "The Little Celebration Box", category: "Food & drink", estPrice: 1499, imageUrl: chocolates, description: "A ready-to-share treat for a milestone or a happy surprise.", tags: ["chocolate", "food", "celebration", "sharing"], occasions: ["wedding", "anniversary", "festival", "birthday"], relationships: anyRelationship },
  { id: "gift-022", title: "Notes for Later", category: "Books", estPrice: 499, imageUrl: books, description: "A lovely notebook for thoughts, plans and future ideas.", tags: ["journaling", "stationery", "books", "writing"], occasions: everydayOccasions, relationships: anyRelationship },
  { id: "gift-023", title: "Warm Wishes Bundle", category: "Personal", estPrice: 899, imageUrl: wrappedGift, description: "A thoughtful little bundle for the person who is always there.", tags: ["personalised", "handmade", "surprise", "family"], occasions: ["birthday", "festival", "thank-you"], relationships: ["family", "friend", "partner"] },
  { id: "gift-024", title: "The Creative Corner", category: "Creative", estPrice: 1599, imageUrl: artKit, description: "A colourful set for sketching, painting and experimenting.", tags: ["art", "painting", "creative", "craft"], occasions: ["birthday", "graduation", "celebration"], relationships: anyRelationship },
];

export const catalogCategories = ["All ideas", "Books", "Tech", "Home", "Food & drink", "Wellness", "Creative", "Personal"];

export function scoreCatalogGift(gift, person, occasion, budget) {
  const interests = (person?.interests || []).map((item) => item.toLowerCase());
  const tags = (gift.tags || []).map((item) => item.toLowerCase());
  const relationship = (person?.relationship || "").toLowerCase();
  const occasionType = (occasion?.title || "").toLowerCase();
  let score = 0;
  const interestMatch = tags.some((tag) => interests.some((interest) => tag.includes(interest) || interest.includes(tag)));
  const relationshipMatch = !gift.relationships?.length || gift.relationships.includes(relationship);
  const occasionMatch = !occasion || gift.occasions?.some((type) => occasionType.includes(type) || type.includes(occasionType));

  if (interestMatch) score += 3;
  if (relationshipMatch) score += 2;
  if (budget > 0 && gift.estPrice <= budget * 0.7) score += 2;
  if (occasionMatch) score += 1;

  return { score, interestMatch, relationshipMatch, occasionMatch };
}

export function getCatalogProductSearchUrl(title) {
  return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(title)}`;
}
