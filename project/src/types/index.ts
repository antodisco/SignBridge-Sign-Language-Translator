export interface User {
  id: number;
  email: string;
  name: string;
  preferences: {
    animationSpeed: number;
    highContrast: boolean;
    reducedMotion: boolean;
  };
}

export interface TranslationResult {
  id: number;
  originalText: string;
  signLanguageText: string;
  instructions: SignInstruction[];
  audioUrl?: string;
  isFavorite: boolean;
  practiceCount: number;
  folderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SignInstruction {
  step: number;
  instruction: string;
  duration: number;
  handShape: string;
  movement: string;
  timing: string;
}

export interface LearnedWord {
  word: string;
  category?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  learnedAt: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}
