import React from 'react';
import { ReflectionEntry } from '../types';
import { XIcon, SparklesIcon } from './Icons';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: ReflectionEntry[];
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({ isOpen, onClose, history }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className="relative w-full max-w-md bg-white/95 h-full shadow-2xl p-6 overflow-y-auto animate-fade-in border-l border-white/20">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-hand text-mystic-800">心路历程</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-mystic-600">
            <XIcon className="w-6 h-6" />
          </button>
        </div>

        {history.length === 0 ? (
          <div className="text-center text-mystic-400 mt-20 font-serif">
            <p className="mb-4">暂无记录</p>
            <p className="text-sm">从“随机聊聊杯”抽取一张卡片开始吧。</p>
          </div>
        ) : (
          <div className="space-y-6">
            {history.slice().reverse().map((entry) => (
              <div key={entry.id} className="bg-white p-5 rounded-xl shadow-sm border border-mystic-100">
                <div className="text-xs font-bold text-soul uppercase tracking-wider mb-2">
                  {new Date(entry.timestamp).toLocaleDateString()}
                </div>
                <h3 className="text-lg font-serif text-mystic-800 mb-3">{entry.question.text}</h3>
                
                <div className="bg-mystic-50 p-3 rounded-lg text-mystic-700 text-sm mb-3 italic font-serif">
                  "{entry.userReflection}"
                </div>

                {entry.aiInsight && (
                  <div className="flex gap-3 items-start mt-4 pt-4 border-t border-dashed border-mystic-200">
                    <SparklesIcon className="w-5 h-5 text-soul flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-mystic-600 leading-relaxed font-serif">
                      {entry.aiInsight}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};