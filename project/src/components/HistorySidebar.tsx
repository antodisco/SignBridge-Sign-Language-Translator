import React, { useState } from 'react';
import { X, Search, Filter, Download, Heart, Folder, Clock, Star } from 'lucide-react';

interface HistoryItem {
  id: string;
  originalText: string;
  signLanguageText: string;
  timestamp: Date;
  isFavorite: boolean;
  practiceCount: number;
  folderId?: string;
}

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onSelectTranslation: (item: HistoryItem) => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  isOpen,
  onClose,
  history,
  onSelectTranslation
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBy, setFilterBy] = useState<'all' | 'favorites' | 'recent'>('all');

  const filteredHistory = history.filter(item => {
    const matchesSearch = item.originalText.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.signLanguageText.toLowerCase().includes(searchQuery.toLowerCase());
    
    switch (filterBy) {
      case 'favorites':
        return matchesSearch && item.isFavorite;
      case 'recent':
        const isRecent = (Date.now() - new Date(item.timestamp).getTime()) < 7 * 24 * 60 * 60 * 1000; // 7 days
        return matchesSearch && isRecent;
      default:
        return matchesSearch;
    }
  });

  const exportHistory = () => {
    const dataStr = JSON.stringify(history, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'signbridge-history.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed right-0 top-0 h-full w-80 bg-white border-l border-gray-200 shadow-lg z-40 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Translation History</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close history sidebar"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search translations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            aria-label="Search translation history"
          />
        </div>

        {/* Filters */}
        <div className="flex space-x-2 mb-4">
          {[
            { key: 'all', label: 'All', icon: Clock },
            { key: 'favorites', label: 'Favorites', icon: Heart },
            { key: 'recent', label: 'Recent', icon: Star }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setFilterBy(key as any)}
              className={`flex-1 flex items-center justify-center px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                filterBy === key
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              aria-label={`Filter by ${label.toLowerCase()}`}
            >
              <Icon className="w-3 h-3 mr-1" />
              {label}
            </button>
          ))}
        </div>

        {/* Export Button */}
        <button
          onClick={exportHistory}
          disabled={history.length === 0}
          className="w-full flex items-center justify-center px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          aria-label="Export translation history"
        >
          <Download className="w-4 h-4 mr-2" />
          Export History
        </button>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredHistory.length > 0 ? (
          <div className="space-y-3">
            {filteredHistory.map((item) => (
              <div
                key={item.id}
                onClick={() => onSelectTranslation(item)}
                className="p-4 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 cursor-pointer transition-all group"
                role="button"
                tabIndex={0}
                aria-label={`Translation: ${item.originalText}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTranslation(item);
                  }
                }}
              >
                <div className="flex items-start justify-between mb-2">
                  <p className="font-medium text-gray-900 text-sm line-clamp-2 group-hover:text-blue-700">
                    {item.originalText}
                  </p>
                  {item.isFavorite && (
                    <Heart className="w-4 h-4 text-red-500 flex-shrink-0 ml-2" />
                  )}
                </div>
                <p className="text-xs text-blue-600 mb-2 font-medium">
                  {item.signLanguageText}
                </p>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                  <span>{item.practiceCount} practices</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">
              {searchQuery ? 'No translations match your search' : 'No translations yet'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};