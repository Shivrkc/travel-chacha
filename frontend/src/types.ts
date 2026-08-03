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
  itinerary: {
    day: number;
    title: string;
    schedule: {
      time: string;
      activity: string;
      type: 'sightseeing' | 'food' | 'travel' | 'rest';
      cost?: number;
    }[];
  }[];
  hotelSuggestions: { name: string; price: number; type: string }[];
  foodSuggestions: { name: string; cuisine: string; rating: number }[];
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
 
