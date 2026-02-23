export type SongStatus = "drafting" | "mastering" | "ready" | "delivered" | "scheduled"

export interface Song {
  id: string
  title: string
  recipient: string
  occasion: string
  genre: string
  status: SongStatus
  createdAt: string
  deliveryDate: string | null
  duration: string
  coverHue: number
}

export interface Recipient {
  id: string
  name: string
  relationship: string
  songCount: number
  initials: string
  nextOccasion: string | null
  nextOccasionDate: string | null
}

export interface Activity {
  id: string
  type: "created" | "delivered" | "opened" | "edited" | "scheduled" | "first_play"
  songTitle: string
  recipient: string
  timestamp: string
  description: string
}

export interface UpcomingOccasion {
  id: string
  recipientName: string
  occasion: string
  date: string
  daysUntil: number
  hasSong: boolean
}

export const songs: Song[] = [
  {
    id: "1",
    title: "Parking Lot Lessons",
    recipient: "Dad",
    occasion: "60th Birthday",
    genre: "Soul",
    status: "delivered",
    createdAt: "2026-01-15",
    deliveryDate: "2026-02-01",
    duration: "3:24",
    coverHue: 35,
  },
  {
    id: "2",
    title: "Sunday Morning Puns",
    recipient: "Mom",
    occasion: "Mother's Day",
    genre: "R&B",
    status: "mastering",
    createdAt: "2026-02-10",
    deliveryDate: "2026-05-10",
    duration: "2:58",
    coverHue: 340,
  },
  {
    id: "3",
    title: "Blue Honda Memories",
    recipient: "Sarah",
    occasion: "Anniversary",
    genre: "Afrobeat",
    status: "drafting",
    createdAt: "2026-02-18",
    deliveryDate: null,
    duration: "3:12",
    coverHue: 200,
  },
  {
    id: "4",
    title: "6AM Wake-Up Call",
    recipient: "Best Friend Jake",
    occasion: "Wedding",
    genre: "Rap",
    status: "scheduled",
    createdAt: "2026-02-05",
    deliveryDate: "2026-03-15",
    duration: "3:45",
    coverHue: 150,
  },
  {
    id: "5",
    title: "Golden Years",
    recipient: "Grandma Rose",
    occasion: "85th Birthday",
    genre: "Soul",
    status: "ready",
    createdAt: "2026-02-12",
    deliveryDate: "2026-02-28",
    duration: "2:42",
    coverHue: 55,
  },
  {
    id: "6",
    title: "Through Every Storm",
    recipient: "Sister Emma",
    occasion: "Graduation",
    genre: "R&B",
    status: "delivered",
    createdAt: "2025-12-20",
    deliveryDate: "2026-01-05",
    duration: "3:08",
    coverHue: 280,
  },
]

export const recipients: Recipient[] = [
  {
    id: "1",
    name: "Dad",
    relationship: "Father",
    songCount: 2,
    initials: "D",
    nextOccasion: "Father's Day",
    nextOccasionDate: "2026-06-21",
  },
  {
    id: "2",
    name: "Mom",
    relationship: "Mother",
    songCount: 1,
    initials: "M",
    nextOccasion: "Mother's Day",
    nextOccasionDate: "2026-05-10",
  },
  {
    id: "3",
    name: "Sarah",
    relationship: "Partner",
    songCount: 1,
    initials: "S",
    nextOccasion: "Anniversary",
    nextOccasionDate: "2026-04-15",
  },
  {
    id: "4",
    name: "Jake",
    relationship: "Best Friend",
    songCount: 1,
    initials: "J",
    nextOccasion: "Wedding",
    nextOccasionDate: "2026-03-15",
  },
  {
    id: "5",
    name: "Grandma Rose",
    relationship: "Grandmother",
    songCount: 1,
    initials: "GR",
    nextOccasion: "85th Birthday",
    nextOccasionDate: "2026-02-28",
  },
  {
    id: "6",
    name: "Sister Emma",
    relationship: "Sister",
    songCount: 1,
    initials: "SE",
    nextOccasion: null,
    nextOccasionDate: null,
  },
]

export const activities: Activity[] = [
  {
    id: "0",
    type: "first_play",
    songTitle: "Parking Lot Lessons",
    recipient: "Dad",
    timestamp: "2 hours ago",
    description: "Dad heard his song for the first time and played it 3 times in a row",
  },
  {
    id: "2",
    type: "edited",
    songTitle: "Sunday Morning Puns",
    recipient: "Mom",
    timestamp: "5 hours ago",
    description: "You edited verse 2 lyrics",
  },
  {
    id: "3",
    type: "created",
    songTitle: "Blue Honda Memories",
    recipient: "Sarah",
    timestamp: "1 day ago",
    description: "Started biographer session for Sarah",
  },
  {
    id: "4",
    type: "scheduled",
    songTitle: "6AM Wake-Up Call",
    recipient: "Jake",
    timestamp: "2 days ago",
    description: "Scheduled delivery for March 15, 2026",
  },
  {
    id: "5",
    type: "delivered",
    songTitle: "Through Every Storm",
    recipient: "Sister Emma",
    timestamp: "6 weeks ago",
    description: "Song delivered and opened on January 5th",
  },
]

export const upcomingOccasions: UpcomingOccasion[] = [
  {
    id: "1",
    recipientName: "Grandma Rose",
    occasion: "85th Birthday",
    date: "Feb 28, 2026",
    daysUntil: 9,
    hasSong: true,
  },
  {
    id: "2",
    recipientName: "Jake",
    occasion: "Wedding",
    date: "Mar 15, 2026",
    daysUntil: 24,
    hasSong: true,
  },
  {
    id: "3",
    recipientName: "Sarah",
    occasion: "Anniversary",
    date: "Apr 15, 2026",
    daysUntil: 55,
    hasSong: false,
  },
  {
    id: "4",
    recipientName: "Mom",
    occasion: "Mother's Day",
    date: "May 10, 2026",
    daysUntil: 80,
    hasSong: true,
  },
]

export const stats = {
  totalSongs: 6,
  songsDelivered: 2,
  upcomingDrops: 3,
  totalPlays: 47,
  creditsRemaining: 4,
}
