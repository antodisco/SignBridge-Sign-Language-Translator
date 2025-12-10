import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Mic, MicOff, User, LogOut, RefreshCw, BookOpen, RotateCcw, CheckCircle, Menu, X, Search, Filter, Download, Heart, Folder, Play, Pause, SkipBack, SkipForward, Settings } from 'lucide-react';
import { SignAnimation } from './components/SignAnimation';
import { Sidebar } from './components/Sidebar';
import { AudioRecorder } from './components/AudioRecorder';
import { TranslationDisplay } from './components/TranslationDisplay';
import { HistorySidebar } from './components/HistorySidebar';
import { Logo } from './components/Logo';
import { apiService } from './services/api';

// Define interfaces locally to avoid import issues
interface User {
  id: number;
  email: string;
  name: string;
  preferences: {
    animationSpeed: number;
    highContrast: boolean;
    reducedMotion: boolean;
  };
}

interface TranslationResult {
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

interface SignInstruction {
  step: number;
  instruction: string;
  duration: number;
  handShape: string;
  movement: string;
  timing: string;
}

interface LearnedWord {
  word: string;
  category?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  learnedAt: string;
}

interface LearningWord {
  word: string;
  category: string;
  signDescription: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  instructions: SignInstruction[];
}

interface HistoryItem extends TranslationResult {
  folderId?: string;
  isFavorite: boolean;
  practiceCount: number;
  timestamp: Date; // Add timestamp field for compatibility
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [activeTab, setActiveTab] = useState<'translate' | 'learn' | 'history'>('translate');
  const [inputText, setInputText] = useState('');
  const [translation, setTranslation] = useState<TranslationResult | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentLearningWord, setCurrentLearningWord] = useState<LearningWord | null>(null);
  const [learnedWords, setLearnedWords] = useState<string[]>([]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showHistorySidebar, setShowHistorySidebar] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [currentInstructionStep, setCurrentInstructionStep] = useState(0);
  const [isAnimationPlaying, setIsAnimationPlaying] = useState(false);
  const [recentWords, setRecentWords] = useState<string[]>([]);

  // Check for existing user session and load data from API
  useEffect(() => {
    const loadUserData = async () => {
      if (apiService.isAuthenticated()) {
        try {
          const userProfile = await apiService.getProfile();
          setUser(userProfile);
          
          // Load learned words from API
          const learnedWordsData = await apiService.getLearnedWords();
          setLearnedWords(learnedWordsData.map(word => word.word));
          
          // Load translation history from API
          const historyData = await apiService.getTranslations({ limit: 50 });
          setHistory(historyData.translations.map(translation => ({
            ...translation,
            timestamp: new Date(translation.createdAt),
            folderId: translation.folderId,
            isFavorite: translation.isFavorite,
            practiceCount: translation.practiceCount
          })));
        } catch (error) {
          console.error('Failed to load user data:', error);
          // If API fails, clear authentication
          apiService.clearToken();
          setUser(null);
        }
      }
    };

    loadUserData();
  }, []);

  // Enhanced learning words database with detailed instructions
  const learningWords: LearningWord[] = [
    { 
      word: 'WHO', 
      category: 'Questions', 
      signDescription: 'Index finger circles near chin, brows down', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Place index finger near chin', duration: 0.4, handShape: 'Index extended', movement: 'To chin area', timing: '0.4s' },
        { step: 2, instruction: 'Make small circles near chin', duration: 0.8, handShape: 'Index extended', movement: 'Small clockwise circles', timing: '0.8s' },
        { step: 3, instruction: 'Lower brows to indicate question', duration: 0.2, handShape: 'Facial grammar', movement: 'Brows down', timing: '0.2s' }
      ]
    },
    { 
      word: 'WHAT', 
      category: 'Questions', 
      signDescription: 'Palms up, hands side-to-side with brows down', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Raise both hands palm-up at waist level', duration: 0.4, handShape: 'Open palms up', movement: 'Lift to waist', timing: '0.4s' },
        { step: 2, instruction: 'Gently move hands side to side', duration: 0.8, handShape: 'Open palms up', movement: 'Short side motions', timing: '0.8s' },
        { step: 3, instruction: 'Lower brows for question', duration: 0.2, handShape: 'Facial grammar', movement: 'Brows down', timing: '0.2s' }
      ]
    },
    { 
      word: 'WHERE', 
      category: 'Questions', 
      signDescription: 'Index finger wag side-to-side with brows down', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Raise index finger in front of you', duration: 0.3, handShape: 'Index extended', movement: 'Lift to chest level', timing: '0.3s' },
        { step: 2, instruction: 'Wag index side to side', duration: 0.7, handShape: 'Index extended', movement: 'Short side motions', timing: '0.7s' },
        { step: 3, instruction: 'Lower brows for question', duration: 0.2, handShape: 'Facial grammar', movement: 'Brows down', timing: '0.2s' }
      ]
    },
    { 
      word: 'WHEN', 
      category: 'Questions', 
      signDescription: 'Index fingers circle and touch', 
      difficulty: 'intermediate',
      instructions: [
        { step: 1, instruction: 'Hold non-dominant index pointing up', duration: 0.3, handShape: 'Index up (non-dominant)', movement: 'Hold steady', timing: '0.3s' },
        { step: 2, instruction: 'Circle dominant index around it', duration: 0.8, handShape: 'Index extended (dominant)', movement: 'Circle around once', timing: '0.8s' },
        { step: 3, instruction: 'Touch index tips briefly', duration: 0.2, handShape: 'Index tips touch', movement: 'Brief contact', timing: '0.2s' }
      ]
    },
    { 
      word: 'WHY', 
      category: 'Questions', 
      signDescription: 'Touch temple, move out to Y-hand', 
      difficulty: 'intermediate',
      instructions: [
        { step: 1, instruction: 'Touch temple with fingertips', duration: 0.3, handShape: 'Flat fingertips', movement: 'To temple', timing: '0.3s' },
        { step: 2, instruction: 'Move hand out while forming Y-hand', duration: 0.7, handShape: 'Y handshape (thumb/pinky out)', movement: 'Outward motion', timing: '0.7s' },
        { step: 3, instruction: 'Hold Y near shoulder', duration: 0.3, handShape: 'Y handshape', movement: 'Hold position', timing: '0.3s' }
      ]
    },
    { 
      word: 'HOW', 
      category: 'Questions', 
      signDescription: 'Bent hands meet, rotate outward', 
      difficulty: 'intermediate',
      instructions: [
        { step: 1, instruction: 'Form both hands curved, knuckles touching', duration: 0.4, handShape: 'Bent hands', movement: 'Bring together', timing: '0.4s' },
        { step: 2, instruction: 'Rotate both hands outward', duration: 0.6, handShape: 'Bent hands', movement: 'Outward rotation', timing: '0.6s' },
        { step: 3, instruction: 'Lower brows for question', duration: 0.2, handShape: 'Facial grammar', movement: 'Brows down', timing: '0.2s' }
      ]
    },
    { 
      word: 'YOU', 
      category: 'Pronouns', 
      signDescription: 'Point at person', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Extend index finger forward', duration: 0.2, handShape: 'Index extended', movement: 'Extend forward', timing: '0.2s' },
        { step: 2, instruction: 'Point towards the person', duration: 0.4, handShape: 'Index extended', movement: 'Direct forward', timing: '0.4s' }
      ]
    },
    { 
      word: 'ME', 
      category: 'Pronouns', 
      signDescription: 'Point to self', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Extend index finger', duration: 0.2, handShape: 'Index extended', movement: 'Prepare', timing: '0.2s' },
        { step: 2, instruction: 'Point to your chest', duration: 0.4, handShape: 'Index extended', movement: 'Tap chest lightly', timing: '0.4s' }
      ]
    },
    { 
      word: 'I', 
      category: 'Pronouns', 
      signDescription: 'Point to self (same as ME)', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Extend index finger', duration: 0.2, handShape: 'Index extended', movement: 'Prepare', timing: '0.2s' },
        { step: 2, instruction: 'Point to your chest', duration: 0.4, handShape: 'Index extended', movement: 'Tap chest lightly', timing: '0.4s' }
      ]
    },
    { 
      word: 'HI', 
      category: 'Greetings', 
      signDescription: 'Short wave near head', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Raise dominant hand near head', duration: 0.3, handShape: 'Open hand', movement: 'Lift to head', timing: '0.3s' },
        { step: 2, instruction: 'Give a short wave', duration: 0.5, handShape: 'Open hand', movement: 'Small side wave', timing: '0.5s' }
      ]
    },
    { 
      word: 'GOOD', 
      category: 'Qualities', 
      signDescription: 'Hand from chin to palm', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Place fingertips at chin', duration: 0.3, handShape: 'Flat hand, fingertips', movement: 'To chin', timing: '0.3s' },
        { step: 2, instruction: 'Move hand down into other palm', duration: 0.6, handShape: 'Flat into flat palm', movement: 'Downward to palm', timing: '0.6s' }
      ]
    },
    { 
      word: 'BAD', 
      category: 'Qualities', 
      signDescription: 'Hand from chin to palm with twist', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Fingertips at chin', duration: 0.3, handShape: 'Flat hand, fingertips', movement: 'To chin', timing: '0.3s' },
        { step: 2, instruction: 'Move to palm with wrist twist', duration: 0.6, handShape: 'Flat into palm, twist', movement: 'Down + twist', timing: '0.6s' }
      ]
    },
    { 
      word: 'HELLO', 
      category: 'Greetings', 
      signDescription: 'Wave hand near forehead, then move forward', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Raise your dominant hand to forehead level', duration: 0.5, handShape: 'Open hand, fingers together', movement: 'Upward to forehead', timing: '0.5s' },
        { step: 2, instruction: 'Touch fingertips lightly to forehead', duration: 0.3, handShape: 'Fingertips touching', movement: 'Gentle contact', timing: '0.3s' },
        { step: 3, instruction: 'Move hand forward in small arc', duration: 0.8, handShape: 'Open hand', movement: 'Forward arc motion', timing: '0.8s' },
        { step: 4, instruction: 'End with palm facing person', duration: 0.4, handShape: 'Open palm forward', movement: 'Hold position', timing: '0.4s' }
      ]
    },
    { 
      word: 'THANK YOU', 
      category: 'Greetings', 
      signDescription: 'Touch chin with fingertips, then move hand forward', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Bring fingertips to chin', duration: 0.4, handShape: 'Flat hand, fingertips together', movement: 'To chin', timing: '0.4s' },
        { step: 2, instruction: 'Touch chin gently', duration: 0.2, handShape: 'Fingertips on chin', movement: 'Light contact', timing: '0.2s' },
        { step: 3, instruction: 'Move hand forward toward person', duration: 0.6, handShape: 'Flat hand', movement: 'Forward motion', timing: '0.6s' },
        { step: 4, instruction: 'End with slight bow of head', duration: 0.3, handShape: 'Open hand forward', movement: 'Slight nod', timing: '0.3s' }
      ]
    },
    { 
      word: 'PLEASE', 
      category: 'Greetings', 
      signDescription: 'Flat hand on chest, move in circular motion', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Place flat hand on chest', duration: 0.3, handShape: 'Flat hand, palm down', movement: 'To chest center', timing: '0.3s' },
        { step: 2, instruction: 'Make circular motion clockwise', duration: 1.0, handShape: 'Flat hand on chest', movement: 'Circular clockwise', timing: '1.0s' },
        { step: 3, instruction: 'Complete 2-3 circles', duration: 0.5, handShape: 'Flat hand', movement: 'Continue circles', timing: '0.5s' },
        { step: 4, instruction: 'End with hand at rest', duration: 0.2, handShape: 'Relaxed hand', movement: 'Return to neutral', timing: '0.2s' }
      ]
    },
    { 
      word: 'WATER', 
      category: 'Basic Needs', 
      signDescription: 'W handshape, tap chin twice', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Form W with three fingers', duration: 0.4, handShape: 'W handshape (index, middle, ring up)', movement: 'Form handshape', timing: '0.4s' },
        { step: 2, instruction: 'Bring W to chin level', duration: 0.3, handShape: 'W handshape', movement: 'To chin', timing: '0.3s' },
        { step: 3, instruction: 'Tap chin twice gently', duration: 0.6, handShape: 'W handshape', movement: 'Two taps', timing: '0.6s' },
        { step: 4, instruction: 'Lower hand to neutral', duration: 0.3, handShape: 'Relaxed hand', movement: 'Down to side', timing: '0.3s' }
      ]
    },
    { 
      word: 'HELP', 
      category: 'Basic Needs', 
      signDescription: 'Flat hand on top of fist, lift both up', 
      difficulty: 'beginner',
      instructions: [
        { step: 1, instruction: 'Make fist with non-dominant hand', duration: 0.3, handShape: 'Closed fist', movement: 'Form fist', timing: '0.3s' },
        { step: 2, instruction: 'Place flat hand on top of fist', duration: 0.4, handShape: 'Flat hand on fist', movement: 'Place on top', timing: '0.4s' },
        { step: 3, instruction: 'Lift both hands upward together', duration: 0.8, handShape: 'Both hands together', movement: 'Upward lift', timing: '0.8s' },
        { step: 4, instruction: 'Hold elevated position', duration: 0.5, handShape: 'Maintained position', movement: 'Hold steady', timing: '0.5s' }
      ]
    },
    { 
      word: 'FAMILY', 
      category: 'People', 
      signDescription: 'F handshapes, form circle with both hands', 
      difficulty: 'intermediate',
      instructions: [
        { step: 1, instruction: 'Form F handshape with both hands', duration: 0.5, handShape: 'F handshape (thumb and index touching)', movement: 'Form handshapes', timing: '0.5s' },
        { step: 2, instruction: 'Start with hands together', duration: 0.3, handShape: 'F handshapes touching', movement: 'Hands together', timing: '0.3s' },
        { step: 3, instruction: 'Move hands in circle motion', duration: 1.2, handShape: 'F handshapes', movement: 'Circular motion', timing: '1.2s' },
        { step: 4, instruction: 'Complete circle and return to start', duration: 0.4, handShape: 'F handshapes', movement: 'Return to center', timing: '0.4s' }
      ]
    },
    { 
      word: 'LOVE', 
      category: 'Emotions', 
      signDescription: 'Cross arms over chest, hug yourself', 
      difficulty: 'intermediate',
      instructions: [
        { step: 1, instruction: 'Cross both arms over chest', duration: 0.6, handShape: 'Flat hands', movement: 'Cross over chest', timing: '0.6s' },
        { step: 2, instruction: 'Hug yourself gently', duration: 0.8, handShape: 'Hands on shoulders', movement: 'Hugging motion', timing: '0.8s' },
        { step: 3, instruction: 'Hold embrace position', duration: 1.0, handShape: 'Arms crossed', movement: 'Hold steady', timing: '1.0s' },
        { step: 4, instruction: 'Release to neutral position', duration: 0.4, handShape: 'Relaxed hands', movement: 'Return to sides', timing: '0.4s' }
      ]
    },
    { 
      word: 'UNDERSTAND', 
      category: 'Communication', 
      signDescription: 'Index finger to forehead, then flick up', 
      difficulty: 'advanced',
      instructions: [
        { step: 1, instruction: 'Point index finger to forehead', duration: 0.4, handShape: 'Index finger extended', movement: 'To forehead', timing: '0.4s' },
        { step: 2, instruction: 'Touch forehead lightly', duration: 0.2, handShape: 'Index finger on forehead', movement: 'Light contact', timing: '0.2s' },
        { step: 3, instruction: 'Flick finger upward quickly', duration: 0.3, handShape: 'Index finger', movement: 'Quick upward flick', timing: '0.3s' },
        { step: 4, instruction: 'End with finger pointing up', duration: 0.3, handShape: 'Index finger up', movement: 'Hold position', timing: '0.3s' }
      ]
    }
  ];

  const getRandomWord = () => {
    // Avoid repeats: filter out learned and recently shown words
    const pool = learningWords.filter(w => !learnedWords.includes(w.word) && !recentWords.includes(w.word));
    const source = pool.length > 0 ? pool : learningWords.filter(w => !recentWords.includes(w.word));
    const choice = source[Math.floor(Math.random() * source.length)];
    // Track recent words (cap last 5)
    setRecentWords(prev => {
      const updated = [choice.word, ...prev.filter(w => w !== choice.word)];
      return updated.slice(0, 5);
    });
    return choice;
  };

  const startLearning = () => {
    const word = getRandomWord();
    setCurrentLearningWord(word);
    setShowAnswer(false);
    setCurrentInstructionStep(0);
  };

  const markAsLearned = async () => {
    if (currentLearningWord) {
      try {
        await apiService.markWordAsLearned(
          currentLearningWord.word,
          currentLearningWord.category,
          currentLearningWord.difficulty
        );
        const newLearnedWords = [...learnedWords, currentLearningWord.word];
        setLearnedWords(newLearnedWords);
      } catch (error) {
        console.error('Failed to mark word as learned:', error);
        // Still update local state for better UX
        const newLearnedWords = [...learnedWords, currentLearningWord.word];
        setLearnedWords(newLearnedWords);
      }
    }
  };

  // Enhanced translation function with detailed instructions
  const translateToSignLanguage = (text: string): TranslationResult => {
    const cleaned = text
      .toLowerCase()
      .replace(/[^a-z\s']/g, ' ') // strip punctuation
      .replace(/\s+/g, ' ')
      .trim();
    const words = cleaned.split(' ');
    const mapWord = (w: string) => {
      if (w === 'i' || w === 'me') return 'ME';
      if (w === 'you' || w === 'u') return 'YOU';
      if (w === 'hello') return 'HELLO';
      if (w === 'hi') return 'HI';
      if (w === 'good') return 'GOOD';
      if (w === 'bad') return 'BAD';
      if (w === 'who') return 'WHO';
      if (w === 'what') return 'WHAT';
      if (w === 'where') return 'WHERE';
      if (w === 'when') return 'WHEN';
      if (w === 'why') return 'WHY';
      if (w === 'how') return 'HOW';
      if (w === 'am' || w === 'is' || w === 'are' || w === 'the' || w === 'a' || w === 'an') return '';
      return w.toUpperCase();
    };
    const signLanguageWords = words.map(mapWord).filter(Boolean);

    // Generate detailed instructions for each word
    const instructions: SignInstruction[] = [];
    let stepCounter = 1;

    signLanguageWords.forEach(word => {
      const learningWord = learningWords.find(lw => lw.word === word);
      if (learningWord) {
        learningWord.instructions.forEach(inst => {
          instructions.push({ ...inst, step: stepCounter++ });
        });
      } else {
        // Default to fingerspelling but keep per-letter timing short and smoother
        const duration = Math.max(0.2, Math.min(1.5, word.length * 0.25));
        instructions.push({
          step: stepCounter++,
          instruction: `Fingerspell "${word}" letter by letter`,
          duration,
          handShape: 'Fingerspelling handshapes',
          movement: 'Sequential letter formation',
          timing: `${duration}s`
        });
      }
    });

    const result: TranslationResult = {
      id: Math.floor(Math.random() * 1000000), // Use number instead of string
      originalText: text,
      signLanguageText: signLanguageWords.join(' '),
      instructions,
      audioUrl: undefined,
      isFavorite: false,
      practiceCount: 0,
      folderId: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    return result;
  };

  const handleTranslate = async () => {
    if (inputText.trim()) {
      const result = translateToSignLanguage(inputText);
      setTranslation(result);
      setCurrentInstructionStep(0);
      
      // Save to API if user is signed in
      if (user) {
        try {
          const savedTranslation = await apiService.saveTranslation({
            originalText: result.originalText,
            signLanguageText: result.signLanguageText,
            instructions: result.instructions,
            audioUrl: result.audioUrl
          });
          
          const historyItem: HistoryItem = {
            ...savedTranslation,
            timestamp: new Date(savedTranslation.createdAt),
            folderId: savedTranslation.folderId,
            isFavorite: savedTranslation.isFavorite,
            practiceCount: savedTranslation.practiceCount
          };
          const newHistory = [historyItem, ...history];
          setHistory(newHistory);
        } catch (error) {
          console.error('Failed to save translation:', error);
          // Still add to local history for better UX
          const historyItem: HistoryItem = {
            ...result,
            timestamp: new Date(),
            isFavorite: false,
            practiceCount: 0
          };
          const newHistory = [historyItem, ...history];
          setHistory(newHistory);
        }
      }
    }
  };

  const handleAudioTranscription = async (transcript: string) => {
    setInputText(transcript);
    // Auto-translate if transcript is received
    if (transcript.trim()) {
      const result = translateToSignLanguage(transcript);
      setTranslation(result);
      setCurrentInstructionStep(0);
      
      // Save to API if user is signed in
      if (user) {
        try {
          const savedTranslation = await apiService.saveTranslation({
            originalText: result.originalText,
            signLanguageText: result.signLanguageText,
            instructions: result.instructions,
            audioUrl: result.audioUrl
          });
          
          const historyItem: HistoryItem = {
            ...savedTranslation,
            timestamp: new Date(savedTranslation.createdAt),
            folderId: savedTranslation.folderId,
            isFavorite: savedTranslation.isFavorite,
            practiceCount: savedTranslation.practiceCount
          };
          const newHistory = [historyItem, ...history];
          setHistory(newHistory);
        } catch (error) {
          console.error('Failed to save translation:', error);
          // Still add to local history for better UX
          const historyItem: HistoryItem = {
            ...result,
            timestamp: new Date(),
            isFavorite: false,
            practiceCount: 0
          };
          const newHistory = [historyItem, ...history];
          setHistory(newHistory);
        }
      }
    }
  };

  const handleTextToSpeech = (text: string) => {
    if ('speechSynthesis' in window) {
      setIsPlaying(true);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.8;
      utterance.onend = () => setIsPlaying(false);
      speechSynthesis.speak(utterance);
    }
  };

  const handleLogin = async (email: string, password: string, name?: string) => {
    try {
      let loginResponse;
      
      if (name) {
        // Registration
        loginResponse = await apiService.register(email, password, name);
      } else {
        // Login
        loginResponse = await apiService.login(email, password);
      }
      
      setUser(loginResponse.user);
      setShowAuth(false);
      
      // Load user data after successful login
      const learnedWordsData = await apiService.getLearnedWords();
      setLearnedWords(learnedWordsData.map(word => word.word));
      
      const historyData = await apiService.getTranslations({ limit: 50 });
      setHistory(historyData.translations.map(translation => ({
        ...translation,
        timestamp: new Date(translation.createdAt),
        folderId: translation.folderId,
        isFavorite: translation.isFavorite,
        practiceCount: translation.practiceCount
      })));
      
    } catch (error) {
      console.error('Authentication failed:', error);
      throw error; // Re-throw to show error in UI
    }
  };

  const handleLogout = () => {
    setUser(null);
    apiService.clearToken();
    setLearnedWords([]);
    setHistory([]);
    setShowHistorySidebar(false);
  };

  const playInstructionSequence = () => {
    if (!translation?.instructions.length) return;
    
    setIsAnimationPlaying(true);
    setCurrentInstructionStep(0);
    
    let currentStep = 0;
    const playNextStep = () => {
      if (currentStep < translation.instructions.length) {
        setCurrentInstructionStep(currentStep);
        const duration = translation.instructions[currentStep].duration * 1000 / animationSpeed;
        
        setTimeout(() => {
          currentStep++;
          playNextStep();
        }, duration);
      } else {
        setIsAnimationPlaying(false);
        setCurrentInstructionStep(0);
      }
    };
    
    playNextStep();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Main Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab}
        onTabChange={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        user={user}
        onShowAuth={() => setShowAuth(true)}
        onLogout={handleLogout}
        onShowHistory={() => setShowHistorySidebar(true)}
      />

      {/* History Sidebar */}
      {user && (
        <HistorySidebar 
          isOpen={showHistorySidebar}
          onClose={() => setShowHistorySidebar(false)}
          history={history}
          onSelectTranslation={(item) => {
            setTranslation(item);
            setInputText(item.originalText);
            setActiveTab('translate');
            setShowHistorySidebar(false);
          }}
        />
      )}

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? 'ml-16' : 'ml-64'} ${showHistorySidebar ? 'mr-80' : ''}`}>
        <div className="max-w-6xl mx-auto px-6 py-8">
          {activeTab === 'translate' ? (
            <>
              <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-gray-900 mb-4">
                  Sign Language Translator
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  Translate text to sign language with detailed visual instructions and audio support
                </p>
              </div>

              {/* Translation Interface */}
              <div className="bg-white rounded-2xl shadow-lg border border-blue-100 overflow-hidden mb-8">
                {/* Input Section */}
                <div className="p-8 border-b border-blue-100">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-gray-900">Enter Text</h2>
                    <div className="flex items-center space-x-4">
                      <AudioRecorder 
                        onTranscription={handleAudioTranscription}
                        isRecording={isRecording}
                        onRecordingChange={setIsRecording}
                      />
                      {translation && (
                        <button
                          onClick={() => handleTextToSpeech(translation.originalText)}
                          disabled={isPlaying}
                          className="p-3 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50"
                          title="Play original text"
                          aria-label="Play original text as audio"
                        >
                          <Volume2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                  
                  <div className="mb-6">
                    <textarea
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder="Type your message here or use voice input..."
                      className="w-full h-32 p-4 text-lg border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      aria-label="Text input for translation"
                    />
                  </div>

                  <div className="flex justify-center">
                    <button
                      onClick={handleTranslate}
                      disabled={!inputText.trim()}
                      className="inline-flex items-center px-8 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                      aria-label="Translate text to sign language"
                    >
                      <RefreshCw className="w-5 h-5 mr-2" />
                      Translate
                    </button>
                  </div>
                </div>

                {/* Translation Results */}
                {translation && (
                  <TranslationDisplay 
                    translation={translation}
                    currentStep={currentInstructionStep}
                    onStepChange={setCurrentInstructionStep}
                    animationSpeed={animationSpeed}
                    onSpeedChange={setAnimationSpeed}
                    isPlaying={isAnimationPlaying}
                    onPlay={playInstructionSequence}
                    onPause={() => setIsAnimationPlaying(false)}
                    onTextToSpeech={handleTextToSpeech}
                  />
                )}
              </div>
            </>
          ) : activeTab === 'learn' ? (
            <>
              <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-gray-900 mb-4">
                  Learn Sign Language{user ? `, ${user.name}` : ''}
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  {user 
                    ? `Welcome back! You've mastered ${learnedWords.length} words. Keep practicing to expand your vocabulary!`
                    : 'Practice sign language with interactive lessons and build your vocabulary step by step'
                  }
                </p>
              </div>

              {/* Learning Interface */}
              <div className="bg-white rounded-2xl shadow-lg border border-blue-100 overflow-hidden">
                {!currentLearningWord ? (
                  <div className="p-12 text-center">
                    <BookOpen className="w-20 h-20 text-blue-300 mx-auto mb-6" />
                    <h2 className="text-3xl font-bold text-gray-900 mb-4">Ready to Learn?</h2>
                    <p className="text-gray-600 mb-8 max-w-md mx-auto">
                      Start your sign language journey with interactive lessons from different categories
                    </p>
                    <button
                      onClick={startLearning}
                      className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                      aria-label="Start learning sign language"
                    >
                      <BookOpen className="w-6 h-6 mr-2" />
                      Start Learning
                    </button>
                  </div>
                ) : (
                  <div className="p-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                      {/* Word Display */}
                      <div className="space-y-6">
                        <div className="text-center">
                          <div className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-blue-100 text-blue-800 mb-4">
                            {currentLearningWord.category} • {currentLearningWord.difficulty}
                          </div>
                          <h2 className="text-5xl font-bold text-gray-900 mb-6">
                            {currentLearningWord.word}
                          </h2>
                        </div>

                        <div className="bg-blue-50 rounded-xl p-8 min-h-[300px] flex items-center justify-center">
                          <SignAnimation 
                            word={currentLearningWord.word} 
                            size="large" 
                            showInstruction={true}
                            instructions={currentLearningWord.instructions}
                            currentStep={currentInstructionStep}
                            speed={animationSpeed}
                          />
                        </div>

                        <div className="flex justify-center space-x-4">
                          <button
                            onClick={() => handleTextToSpeech(currentLearningWord.word)}
                            disabled={isPlaying}
                            className="p-3 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50"
                            title="Play pronunciation"
                            aria-label="Play word pronunciation"
                          >
                            <Volume2 className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => setShowAnswer(!showAnswer)}
                            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                            aria-label={showAnswer ? 'Hide instructions' : 'Show instructions'}
                          >
                            {showAnswer ? 'Hide' : 'Show'} Instructions
                          </button>
                        </div>
                      </div>

                      {/* Instructions and Controls */}
                      <div className="space-y-6">
                        <div>
                          <h3 className="text-xl font-semibold text-gray-900 mb-4">Step-by-Step Instructions</h3>
                          <div className={`space-y-3 transition-all duration-300 ${
                            showAnswer ? 'opacity-100' : 'opacity-30 blur-sm'
                          }`}>
                            {currentLearningWord.instructions.map((instruction, index) => (
                              <div 
                                key={index}
                                className={`p-4 rounded-lg border-l-4 transition-all ${
                                  currentInstructionStep === index 
                                    ? 'bg-blue-50 border-blue-500' 
                                    : 'bg-gray-50 border-gray-300'
                                }`}
                              >
                                <div className="flex items-start space-x-3">
                                  <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                                    {instruction.step}
                                  </span>
                                  <div className="flex-1">
                                    <p className="text-gray-800 font-medium mb-1">{instruction.instruction}</p>
                                    <div className="text-sm text-gray-600">
                                      <span className="font-medium">Hand Shape:</span> {instruction.handShape} • 
                                      <span className="font-medium"> Duration:</span> {instruction.timing}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Animation Controls */}
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h4 className="text-sm font-semibold text-gray-700 mb-3">Animation Controls</h4>
                          <div className="flex items-center space-x-4 mb-4">
                            <button
                              onClick={() => setCurrentInstructionStep(Math.max(0, currentInstructionStep - 1))}
                              disabled={currentInstructionStep === 0}
                              className="p-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                              aria-label="Previous step"
                            >
                              <SkipBack className="w-4 h-4" />
                            </button>
                            <button
                              onClick={playInstructionSequence}
                              disabled={isAnimationPlaying}
                              className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                              aria-label="Play animation sequence"
                            >
                              <Play className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setCurrentInstructionStep(Math.min(currentLearningWord.instructions.length - 1, currentInstructionStep + 1))}
                              disabled={currentInstructionStep === currentLearningWord.instructions.length - 1}
                              className="p-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                              aria-label="Next step"
                            >
                              <SkipForward className="w-4 h-4" />
                            </button>
                          </div>
                          
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Animation Speed</label>
                            <input
                              type="range"
                              min="0.5"
                              max="2"
                              step="0.25"
                              value={animationSpeed}
                              onChange={(e) => setAnimationSpeed(parseFloat(e.target.value))}
                              className="w-full"
                              aria-label="Animation speed control"
                            />
                            <div className="flex justify-between text-xs text-gray-500">
                              <span>0.5x</span>
                              <span>1x</span>
                              <span>2x</span>
                            </div>
                          </div>
                        </div>

                        {/* Progress and Actions */}
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                            <span className="text-sm font-medium text-blue-700">
                              Words mastered: {learnedWords.length}
                            </span>
                            <span className="text-sm text-blue-600">
                              {learningWords.length - learnedWords.length} remaining
                            </span>
                          </div>

                          <div className="flex space-x-3">
                            <button
                              onClick={() => {
                                markAsLearned();
                                startLearning();
                              }}
                              className="flex-1 inline-flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 transition-colors"
                              aria-label="Mark word as learned and continue"
                            >
                              <CheckCircle className="w-5 h-5 mr-2" />
                              Got it!
                            </button>
                            <button
                              onClick={startLearning}
                              className="flex-1 inline-flex items-center justify-center px-4 py-3 border border-gray-300 text-base font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                              aria-label="Skip to next word"
                            >
                              <RotateCcw className="w-5 h-5 mr-2" />
                              Next Word
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* History Tab */}
              <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-gray-900 mb-4">
                  Translation History
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  {user 
                    ? `Review your past translations and practice sessions, ${user.name}`
                    : 'Sign in to access your translation history and track your learning progress'
                  }
                </p>
              </div>

              {user ? (
                <div className="bg-white rounded-2xl shadow-lg border border-blue-100 p-8">
                  {history.length > 0 ? (
                    <div className="space-y-4">
                      {history.slice(0, 10).map((item) => (
                        <div key={item.id} className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">{item.originalText}</p>
                              <p className="text-sm text-blue-600 mt-1">{item.signLanguageText}</p>
                              <p className="text-xs text-gray-500 mt-2">
                                {item.timestamp.toLocaleDateString()} at {item.timestamp.toLocaleTimeString()}
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                setTranslation(item);
                                setInputText(item.originalText);
                                setActiveTab('translate');
                              }}
                              className="ml-4 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                            >
                              Review
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <RefreshCw className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">No translations yet</h3>
                      <p className="text-gray-600 mb-6">Start translating to build your history</p>
                      <button
                        onClick={() => setActiveTab('translate')}
                        className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Start Translating
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-2xl shadow-lg border border-blue-100 p-12 text-center">
                  <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Sign in to view history</h3>
                  <p className="text-gray-600 mb-6">Create an account to save your translations and track your learning progress</p>
                  <button
                    onClick={() => setShowAuth(true)}
                    className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <User className="w-5 h-5 mr-2" />
                    Sign In
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Auth Modal */}
      {showAuth && <AuthModal onLogin={handleLogin} onClose={() => setShowAuth(false)} />}
    </div>
  );
}

// Authentication Modal Component
function AuthModal({ onLogin, onClose }: { onLogin: (email: string, password: string, name?: string) => Promise<void>; onClose: () => void }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordStrength, setPasswordStrength] = useState<'weak' | 'medium' | 'strong' | ''>('');
  const [nameIssue, setNameIssue] = useState<string>('');

  const evaluatePassword = (pwd: string): 'weak' | 'medium' | 'strong' | '' => {
    if (pwd.length === 0) return '';
    const hasLower = /[a-z]/.test(pwd);
    const hasUpper = /[A-Z]/.test(pwd);
    const hasDigit = /\d/.test(pwd);
    const hasLen = pwd.length >= 6;
    return hasLower && hasUpper && hasDigit && hasLen ? 'strong' : 'weak';
  };

  const validateName = (n: string): string => {
    if (!n || n.trim().length < 2) return 'Name is too short';
    if (!/^[a-zA-Z][a-zA-Z\s\-']{1,}$/.test(n.trim())) return 'Use letters/spaces only, start with a letter';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      await onLogin(email, password, isSignUp ? name : undefined);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-8">
        <div className="text-center mb-8">
          <Logo size="medium" className="mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900">
            {isSignUp ? 'Join SignBridge' : 'Welcome Back'}
          </h2>
          <p className="text-gray-600 mt-2">
            {isSignUp ? 'Create your account to start learning' : 'Sign in to continue your journey'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
          
          {isSignUp && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameIssue(isSignUp ? validateName(e.target.value) : '');
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Enter your full name"
                aria-label="Full name"
              />
              {isSignUp && nameIssue && (
                <p className="mt-1 text-xs text-red-600">{nameIssue}</p>
              )}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder="Enter your email"
              aria-label="Email address"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPasswordStrength(evaluatePassword(e.target.value));
              }}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder="Enter your password"
              aria-label="Password"
            />
            {passwordStrength && (
              <div className="mt-2 text-xs">
                <span className={`font-semibold ${passwordStrength === 'strong' ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordStrength === 'strong' ? 'Strong password' : 'Weak password'}
                </span>
                {passwordStrength !== 'strong' && (
                  <span className="ml-2 text-gray-500">Minimum 6 characters with at least 1 uppercase, 1 lowercase, and 1 digit.</span>
                )}
              </div>
            )}
          </div>

          <div className="flex space-x-4">
            <button
              type="submit"
              disabled={isLoading || (isSignUp && (passwordStrength !== 'strong' || !!nameIssue))}
              className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Please wait...' : (isSignUp ? 'Create Account' : 'Sign In')}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;