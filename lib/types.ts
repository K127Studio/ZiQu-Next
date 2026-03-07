export interface Player {
  id: string;
  name: string;
  avatar: string; // URL or identifier
  score: number;
  joinedAt: number;
}

export interface QuizState {
  players: Player[];
  status: 'waiting' | 'starting' | 'playing' | 'ended';
  currentQuestionIndex: number;
}

export const AVAILABLE_AVATARS = [
  "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix",
  "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka",
  "https://api.dicebear.com/7.x/avataaars/svg?seed=Aiden",
  "https://api.dicebear.com/7.x/avataaars/svg?seed=Brooklynn",
  "https://api.dicebear.com/7.x/avataaars/svg?seed=Kimberly",
  "https://api.dicebear.com/7.x/avataaars/svg?seed=Lilly",
  "https://api.dicebear.com/7.x/avataaars/svg?seed=Jasper",
  "https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver"
];
