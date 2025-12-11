export interface QuestionCard {
    id: string;
    text: string;
    category: 'self' | 'relationships' | 'career' | 'past' | 'future';
    isAiGenerated?: boolean;
}

export interface ReflectionEntry {
    id: string;
    timestamp: number;
    question: QuestionCard;
    userReflection: string;
    aiInsight?: string;
}

export enum AppState {
    IDLE = 'IDLE',
    SHAKING = 'SHAKING',
    REVEALED = 'REVEALED',
    REFLECTING = 'REFLECTING',
    ANALYZING = 'ANALYZING',
    COMPLETED = 'COMPLETED'
}

export enum ViewMode {
    HOME = 'HOME',
    CARD_DRAW = 'CARD_DRAW',
    LIVE_CHAT = 'LIVE_CHAT'
}

export interface VoiceOption {
    id: string;
    name: string; // Display name (e.g., "The Healer")
    description: string;
    voiceName: string; // API voice name
}