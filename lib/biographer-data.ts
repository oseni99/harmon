export interface ChatMessage {
  id: string
  role: "harmony" | "user"
  content: string
  timestamp: string
}

export interface CapturedMemory {
  id: string
  text: string
  tags: string[]
}

export interface StoryProfile {
  recipientName: string
  occasion: string
  relationship: string
  memories: CapturedMemory[]
  traits: string[]
}

export const initialMessages: ChatMessage[] = [
  {
    id: "1",
    role: "harmony",
    content:
      "Hey there. I'm Harmony, and I'm here to help you create something really special. Before we make any music, I want to hear the story. Let's start simple -- who is this song for?",
    timestamp: "2 min ago",
  },
  {
    id: "2",
    role: "user",
    content: "It's for my dad. His 60th birthday is coming up and I want to give him something he'll never forget.",
    timestamp: "2 min ago",
  },
  {
    id: "3",
    role: "harmony",
    content:
      "A 60th birthday -- that's a big one. I can already tell this matters a lot to you. Tell me, what's a small moment with your dad that you'd never want to forget? It doesn't have to be grand. Sometimes the quietest moments say the most.",
    timestamp: "1 min ago",
  },
  {
    id: "4",
    role: "user",
    content:
      "He used to wait up every time I came home late, no matter what time it was. Never said anything, just made sure I was home. I'd see the living room light on and know he was there.",
    timestamp: "1 min ago",
  },
  {
    id: "5",
    role: "harmony",
    content:
      "The living room light left on... that's beautiful. That's the kind of love that doesn't need words. I can feel the weight of that. What did that make you feel -- knowing he was always there, waiting?",
    timestamp: "just now",
  },
]

export const currentQuestion: ChatMessage = {
  id: "6",
  role: "harmony",
  content:
    "Was there a place where you two spent a lot of time together? A car, a backyard, a kitchen? Sometimes a place holds more memories than we realize.",
  timestamp: "just now",
}

export const storyProfile: StoryProfile = {
  recipientName: "Dad",
  occasion: "60th Birthday",
  relationship: "Father",
  memories: [
    {
      id: "m1",
      text: "Waited up every night with the living room light on, no matter how late",
      tags: ["devotion", "quiet love", "protection"],
    },
    {
      id: "m2",
      text: "Never said anything about staying up -- just needed to know his kid was home safe",
      tags: ["unspoken love", "safety"],
    },
    {
      id: "m3",
      text: "The living room light was always the signal that someone cared",
      tags: ["symbol", "warmth", "home"],
    },
  ],
  traits: ["Quiet strength", "Protective", "Patient", "Dependable", "Unspoken love"],
}
