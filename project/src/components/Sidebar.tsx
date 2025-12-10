import React from 'react';
import { RefreshCw, BookOpen, Clock, Menu, X, User, LogOut, History } from 'lucide-react';
import { Logo } from './Logo';

interface SidebarProps {
  activeTab: 'translate' | 'learn' | 'history';
  onTabChange: (tab: 'translate' | 'learn' | 'history') => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  user: any;
  onShowAuth: () => void;
  onLogout: () => void;
  onShowHistory: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  collapsed,
  onToggleCollapse,
  user,
  onShowAuth,
  onLogout,
  onShowHistory
}) => {
  const navigationItems = [
    {
      id: 'translate' as const,
      label: 'Translate',
      icon: RefreshCw,
      description: 'Convert text to sign language'
    },
    {
      id: 'learn' as const,
      label: 'Learn',
      icon: BookOpen,
      description: 'Practice with interactive lessons'
    },
    {
      id: 'history' as const,
      label: 'History',
      icon: Clock,
      description: 'View past translations'
    }
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {!collapsed && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onToggleCollapse}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed left-0 top-0 h-full bg-white border-r border-blue-100 shadow-lg z-50 transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-64'
      }`}>
        {/* Header */}
        <div className="p-4 border-b border-blue-100">
          <div className="flex items-center justify-between">
            {!collapsed && <Logo size="medium" />}
            <button
              onClick={onToggleCollapse}
              className="p-2 rounded-lg hover:bg-blue-50 transition-colors"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <Menu className="w-5 h-5 text-gray-600" /> : <X className="w-5 h-5 text-gray-600" />}
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2" role="navigation" aria-label="Main navigation">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
                  isActive
                    ? 'bg-blue-100 text-blue-700 shadow-sm'
                    : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600'
                }`}
                aria-label={`${item.label} - ${item.description}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-blue-600' : 'text-gray-500 group-hover:text-blue-500'}`} />
                {!collapsed && (
                  <div className="flex-1 text-left">
                    <div className="font-medium">{item.label}</div>
                    <div className="text-xs text-gray-500 group-hover:text-blue-500">
                      {item.description}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Section */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-blue-100 bg-white">
          {user ? (
            <div className="space-y-3">
              {!collapsed && (
                <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-bold">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
              )}
              
              <div className="flex space-x-2">
                {user && (
                  <button
                    onClick={onShowHistory}
                    className={`flex-1 flex items-center justify-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                      collapsed ? 'p-2' : 'space-x-2'
                    } bg-gray-100 text-gray-700 hover:bg-gray-200`}
                    aria-label="Show translation history"
                  >
                    <History className="w-4 h-4" />
                    {!collapsed && <span>History</span>}
                  </button>
                )}
                
                <button
                  onClick={onLogout}
                  className={`flex-1 flex items-center justify-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    collapsed ? 'p-2' : 'space-x-2'
                  } text-red-600 bg-red-50 hover:bg-red-100`}
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                  {!collapsed && <span>Sign Out</span>}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={onShowAuth}
              className={`w-full flex items-center justify-center px-4 py-3 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors ${
                collapsed ? 'p-3' : 'space-x-2'
              }`}
              aria-label="Sign in to your account"
            >
              <User className="w-4 h-4" />
              {!collapsed && <span>Sign In</span>}
            </button>
          )}
        </div>
      </div>
    </>
  );
};