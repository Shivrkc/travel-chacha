export interface User {
  id: string;
  email: string;
  name: string;
  username?: string;
  avatar: string;
  bio: string;
  gender?: string;
  phone?: string;
  visitedCount: number;
  badges: string[];
  isAdmin?: boolean;
  isPrivate?: boolean;
  preferences: {
    travelStyle: string;
    budgetLevel: string;
    interests: string[];
  };
}

export interface Destination {
  id: string;
  name: string;
  tagline: string;
  overview: string;
  bestTime: string;
  budgetRange: string;
  rating: number;
  image: string;
  tags: string[];
  attractions: string[];
  hiddenGems: string[];
  localTips: string[];
  weatherInfo: {
    temp: string;
    condition: string;
  };
  food: string[];
  emergencyContacts: {
    police: string;
    medical: string;
  };
  lat?: number;
  lng?: number;
}

export interface TripSummary {
  days?: number;
  nights?: number;
  destination?: string;
  startingCity?: string;
  travelStyle?: string;
  groupType?: string;
}

export interface TransportDetails {
  from?: string;
  to?: string;
  mode?: string;
  travelTime?: string;
  estimatedCost?: number;
  available?: boolean;
  [key: string]: unknown;
}

export interface HotelSuggestion {
  name: string;
  price: number;
  type: string;
  category?: string;
  rating?: number;
  amenities?: string;
  address?: string;
  [key: string]: unknown;
}

export interface ActivitySuggestion {
  id?: string;
  name: string;
  category?: string;
  price?: number;
  duration?: number;
  rating?: number;
  description?: string;
  [key: string]: unknown;
}

export interface FoodSuggestion {
  name: string;
  cuisine: string;
  rating: number;
  avgCostPerPerson?: number;
  mustTry?: string;
  address?: string;
  [key: string]: unknown;
}

export interface LocalFoodItem {
  foodName: string;
  type?: string;
  where?: string;
  description?: string;
  estimatedCost?: number;
  [key: string]: unknown;
}

export interface HiddenGem {
  name: string;
  description?: string;
  bestTime?: string;
  approximateCost?: string | number;
  [key: string]: unknown;
}

export interface ShoppingGuide {
  recommended?: {
    name: string;
    type?: string;
    day?: string;
    timings?: string;
    bestFor?: string;
    [key: string]: unknown;
  }[];
  bestBuys?: string[];
  estimatedBudget?: number;
  [key: string]: unknown;
}

export interface FestivalInfo {
  name: string;
  month?: string;
  duration?: string;
  description?: string;
  isPublicHoliday?: boolean;
  touristImpact?: string;
  [key: string]: unknown;
}

export interface TravelTip {
  question: string;
  answer: string;
  [key: string]: unknown;
}

export interface CostSummary {
  transport?: number;
  hotel?: number;
  food?: number;
  activities?: number;
  attractions?: number;
  localTransport?: number;
  shoppingOptional?: number;
  essentialTotal?: number;
  totalWithOptionalShopping?: number;
  budgetLimit?: number;
  remainingBudget?: number;
  budgetStatus?: 'within_budget' | 'near_budget' | 'over_budget' | string;
  [key: string]: unknown;
}

export interface Trip {
  id: string;
  userId: string;
  destinationId: string;
  destinationName: string;
  startDate: string;
  endDate: string;
  startingCity: string;
  budget: number;
  spent: number;
  travelStyle: string;
  groupType: string;
  interests: string[];
  transport: string;
  transportDetails?: TransportDetails | null;
  tripSummary?: TripSummary | null;
  itinerary: {
    day: number;
    title: string;
    schedule: {
      time: string;
      activity: string;
      type: 'sightseeing' | 'food' | 'travel' | 'activity' | 'rest';
      cost?: number;
    }[];
  }[];
  hotelSuggestions: HotelSuggestion[];
  foodSuggestions: FoodSuggestion[];
  activitySuggestions?: ActivitySuggestion[];
  localFood?: LocalFoodItem[];
  hiddenGems?: HiddenGem[];
  shoppingGuide?: ShoppingGuide | null;
  festivalInfo?: FestivalInfo[];
  travelTips?: TravelTip[];
  costSummary?: CostSummary | null;
  packingChecklist: { id: string; item: string; category: string; checked: boolean }[];
  saved: boolean;
  status: 'upcoming' | 'completed' | 'draft';
}

export interface BudgetCategory {
  category: 'Hotel' | 'Transport' | 'Food' | 'Shopping' | 'Emergency' | 'Other';
  allocated: number;
  spent: number;
}

export interface Expense {
  id: string;
  tripId: string;
  amount: number;
  category: BudgetCategory['category'];
  description: string;
  date: string;
}

export interface CommunityPost {
  id: string;
  destinationId: string;
  destinationName: string;
  userId: string;
  userName: string;
  userUsername?: string;
  userAvatar?: string;
  userBadge?: string;
  title: string;
  content: string;
  likes: number;
  upvotes: number;
  commentsCount: number;
  tags: string[];
  createdAt: string;
  isLikedByUser?: boolean;
  isBookmarkedByUser?: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  userUsername?: string;
  userAvatar?: string;
  content: string;
  createdAt: string;
}

export interface TravelBuddy {
  id: string;
  name: string;
  avatar: string;
  bio: string;
  homeCity: string;
  currentLocation?: string;
  isLocal: boolean;
  interests: string[];
  visitingDates?: string;
  status: 'online' | 'offline';
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  buddyId: string;
  buddyName: string;
  buddyAvatar: string;
  buddyIsLocal: boolean;
  lastMessage?: string;
  lastTimestamp?: string;
}

export interface PublicProfile {
  id: string;
  username: string;
  name: string;
  avatar: string;
  bio: string;
  badges: string[];
  memberSince: string;
  totalTrips: number;
  communityPosts: number;
  city?: string;
  isPrivate?: boolean;
  followersCount?: number;
  followingCount?: number;
}

export interface UserSearchResult {
  id: string;
  username: string | null;
  name: string;
  avatar: string;
  bio: string;
  city?: string;
  travelerLevel?: string | null;
  followersCount?: number;
}

export type FollowStatus = "none" | "pending" | "accepted" | "self";

export interface FollowUser {
  id: string;
  name: string;
  username: string | null;
  avatar: string;
  city?: string;
}

export interface PendingFollowRequest extends FollowUser {
  requestId: string;
}
