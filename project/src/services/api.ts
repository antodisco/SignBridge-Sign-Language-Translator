import { User, TranslationResult, SignInstruction, LearnedWord, LoginResponse, ApiResponse } from '../types';

const API_BASE_URL = 'http://localhost:5000/api';

class ApiService {
  private token: string | null = null;

  constructor() {
    // Load token from localStorage on initialization
    this.token = localStorage.getItem('signBridgeToken');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, { ...options, headers });

      // Be resilient to non-JSON or empty responses
      let data: any = null;
      const contentType = response.headers.get('content-type') || '';
      try {
        if (contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const text = await response.text();
          try { data = JSON.parse(text); } catch { data = { success: response.ok, message: text || 'No content' }; }
        }
      } catch {
        data = { success: response.ok, message: 'Invalid response format' };
      }

      if (!response.ok) {
        throw new Error((data && data.message) || `Request failed (${response.status})`);
      }

      return data;
    } catch (error) {
      // Normalize network errors
      const message = error instanceof Error ? error.message : 'Network error';
      console.error('API request failed:', message);
      throw new Error(message);
    }
  }

  private normalizeTranslation(raw: any): TranslationResult {
    // Accept snake_case or camelCase from backend
    const createdAt = raw.createdAt || raw.created_at;
    const updatedAt = raw.updatedAt || raw.updated_at;
    const folderId = raw.folderId ?? raw.folder_id ?? undefined;
    const isFavorite = raw.isFavorite ?? raw.is_favorite ?? false;
    const practiceCount = raw.practiceCount ?? raw.practice_count ?? 0;
    const audioUrl = raw.audioUrl ?? raw.audio_url ?? undefined;
    const instructions = Array.isArray(raw.instructions)
      ? raw.instructions
      : (typeof raw.instructions === 'string'
          ? (() => { try { return JSON.parse(raw.instructions); } catch { return []; } })()
          : []);

    return {
      id: typeof raw.id === 'string' ? parseInt(raw.id as string, 10) : raw.id,
      originalText: raw.originalText ?? raw.original_text ?? '',
      signLanguageText: raw.signLanguageText ?? raw.sign_language_text ?? '',
      instructions,
      audioUrl,
      isFavorite,
      practiceCount,
      folderId,
      createdAt: createdAt ? new Date(createdAt).toISOString() : new Date().toISOString(),
      updatedAt: updatedAt ? new Date(updatedAt).toISOString() : new Date().toISOString(),
    } as TranslationResult;
  }

  // Authentication methods
  async register(email: string, password: string, name: string): Promise<LoginResponse> {
    const response = await this.request<LoginResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });

    if (response.success && response.data) {
      this.setToken(response.data.token);
      return response.data;
    }

    throw new Error(response.message || 'Registration failed');
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await this.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (response.success && response.data) {
      this.setToken(response.data.token);
      return response.data;
    }

    throw new Error(response.message || 'Login failed');
  }

  async getProfile(): Promise<User> {
    const response = await this.request<{ user: User }>('/auth/profile');
    
    if (response.success && response.data) {
      return response.data.user;
    }

    throw new Error(response.message || 'Failed to get profile');
  }

  async updateProfile(updates: Partial<User>): Promise<User> {
    const response = await this.request<{ user: User }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });

    if (response.success && response.data) {
      return response.data.user;
    }

    throw new Error(response.message || 'Failed to update profile');
  }

  // Translation methods
  async getTranslations(params?: {
    page?: number;
    limit?: number;
    folderId?: string;
    isFavorite?: boolean;
  }): Promise<{
    translations: TranslationResult[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.folderId) queryParams.append('folder_id', params.folderId);
    if (params?.isFavorite !== undefined) queryParams.append('is_favorite', params.isFavorite.toString());

    const endpoint = `/translations${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response = await this.request<{
      translations: TranslationResult[];
      pagination: any;
    }>(endpoint);

    if (response.success && response.data) {
      const translations = (response.data.translations || []).map((t: any) => this.normalizeTranslation(t));
      return {
        translations,
        pagination: response.data.pagination,
      };
    }

    throw new Error(response.message || 'Failed to get translations');
  }

  async saveTranslation(translation: {
    originalText: string;
    signLanguageText: string;
    instructions: SignInstruction[];
    audioUrl?: string;
    folderId?: string;
  }): Promise<TranslationResult> {
    const response = await this.request<{ translation: any }>('/translations', {
      method: 'POST',
      body: JSON.stringify(translation),
    });

    if (response.success && response.data) {
      return this.normalizeTranslation(response.data.translation);
    }

    throw new Error(response.message || 'Failed to save translation');
  }

  async updateTranslation(
    id: number,
    updates: {
      isFavorite?: boolean;
      practiceCount?: number;
      folderId?: string;
    }
  ): Promise<TranslationResult> {
    const response = await this.request<{ translation: any }>(`/translations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });

    if (response.success && response.data) {
      return this.normalizeTranslation(response.data.translation);
    }

    throw new Error(response.message || 'Failed to update translation');
  }

  async deleteTranslation(id: number): Promise<void> {
    const response = await this.request(`/translations/${id}`, {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.message || 'Failed to delete translation');
    }
  }

  async getTranslationStats(): Promise<any> {
    const response = await this.request('/translations/stats');
    
    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.message || 'Failed to get translation stats');
  }

  // Learning methods
  async getLearnedWords(): Promise<LearnedWord[]> {
    const response = await this.request<{ learnedWords: LearnedWord[] }>('/learning/learned-words');
    
    if (response.success && response.data) {
      return response.data.learnedWords;
    }

    throw new Error(response.message || 'Failed to get learned words');
  }

  async markWordAsLearned(word: string, category?: string, difficulty?: string): Promise<void> {
    const response = await this.request('/learning/learned-words', {
      method: 'POST',
      body: JSON.stringify({ word, category, difficulty }),
    });

    if (!response.success) {
      throw new Error(response.message || 'Failed to mark word as learned');
    }
  }

  async removeLearnedWord(word: string): Promise<void> {
    const response = await this.request(`/learning/learned-words/${encodeURIComponent(word)}`, {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.message || 'Failed to remove learned word');
    }
  }

  async getLearningProgress(): Promise<any> {
    const response = await this.request('/learning/progress');
    
    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.message || 'Failed to get learning progress');
  }

  async getAvailableWords(params?: {
    category?: string;
    difficulty?: string;
    limit?: number;
  }): Promise<{ words: any[]; total: number }> {
    const queryParams = new URLSearchParams();
    if (params?.category) queryParams.append('category', params.category);
    if (params?.difficulty) queryParams.append('difficulty', params.difficulty);
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const endpoint = `/learning/available-words${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response = await this.request<{ words: any[]; total: number }>(endpoint);

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.message || 'Failed to get available words');
  }

  // Token management
  setToken(token: string): void {
    this.token = token;
    localStorage.setItem('signBridgeToken', token);
  }

  clearToken(): void {
    this.token = null;
    localStorage.removeItem('signBridgeToken');
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }
}

export const apiService = new ApiService();
