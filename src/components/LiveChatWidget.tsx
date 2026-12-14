import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Bot, User, Paperclip, ChevronDown, CheckCheck } from 'lucide-react';
import { ChatMessage } from '../types';

interface LiveChatWidgetProps {
  onEscalateToAdmin?: () => void;
}

export const LiveChatWidget: React.FC<LiveChatWidgetProps> = ({ onEscalateToAdmin }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg_welcome',
      sender: 'agent',
      senderName: 'USAA Virtual Assistant',
      text: 'Hello Danny! How can we assist you with your accounts or simulated transactions today?',
      timestamp: 'Just now',
      isAgent: true
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetchMessages();
      const interval = setInterval(fetchMessages, 2500);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const fetchMessages = async () => {
    try {
      const res = await fetch('/api/support/messages');
      const data = await res.json();
      if (data.messages && data.messages.length > 0) {
        setMessages(data.messages);
      }
    } catch {
      // Keep existing in-memory
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      sender: 'user',
      senderName: 'Danny Vance',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      isAgent: false
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      await fetch('/api/support/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim(), isAgent: false })
      });

      // Poll after auto-reply delay
      setTimeout(async () => {
        setIsTyping(false);
        await fetchMessages();
      }, 900);
    } catch {
      setIsTyping(false);
    }
  };

  const quickQuestions = [
    'What is my routing number?',
    'How do I lock my credit card?',
    'Check deposit status',
    'Connect to human agent'
  ];

  return (
    <div className="fixed bottom-5 right-5 z-40 select-none">
      {/* Floating Chat Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="relative group bg-[#082F53] hover:bg-[#103E6B] text-white p-3.5 rounded-full shadow-xl transition-all duration-200 hover:scale-105 flex items-center justify-center border-2 border-white/20"
          aria-label="Open USAA Member Chat"
        >
          <MessageSquare className="w-6 h-6" />
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white" />
          <span className="hidden group-hover:block absolute right-full mr-3 whitespace-nowrap bg-slate-900 text-white text-xs px-2.5 py-1 rounded shadow-md">
            Chat with USAA Support
          </span>
        </button>
      )}

      {/* Expandable Chat Window */}
      {isOpen && (
        <div className="bg-white rounded-xl shadow-2xl border border-[#E0E8F0] w-80 sm:w-96 flex flex-col h-[520px] overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="bg-[#082F53] px-4 py-3 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#164C79] flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-bold leading-tight">USAA Member Support</div>
                <div className="text-[10px] text-emerald-300 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Virtual Agent · Online
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-slate-300 hover:text-white rounded hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Support Suggestions */}
          <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 flex gap-1.5 overflow-x-auto no-scrollbar">
            {quickQuestions.map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                className="shrink-0 text-[11px] bg-white border border-slate-300 hover:border-[#1769C2] hover:text-[#1769C2] px-2 py-1 rounded-full text-slate-600 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages list */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F8FAFC]">
            {messages.map((msg) => {
              const isMe = !msg.isAgent;
              const isCustomerEmergency = isMe && (
                msg.text.toLowerCase().includes('emergency') ||
                msg.text.toLowerCase().includes('fraud') ||
                msg.text.toLowerCase().includes('urgent') ||
                msg.text.toLowerCase().includes('hacked') ||
                msg.text.toLowerCase().includes('stolen')
              );

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-0.5 px-1">
                    <span>{msg.senderName} · {msg.timestamp}</span>
                    {/* Emergency tag only applies when a customer writes to the bank */}
                    {isCustomerEmergency && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-red-100 text-red-700 uppercase tracking-wider border border-red-200">
                        Emergency Priority
                      </span>
                    )}
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      isMe
                        ? isCustomerEmergency
                          ? 'bg-red-600 text-white rounded-br-xs shadow-xs font-medium'
                          : 'bg-[#1769C2] text-white rounded-br-xs'
                        : msg.text.startsWith('🚨')
                        ? 'bg-amber-50 text-slate-800 border-2 border-amber-300 rounded-bl-xs shadow-xs'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs shadow-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-1.5 text-xs text-slate-400 p-2">
                <Bot className="w-4 h-4 text-[#164C79]" />
                <span className="animate-pulse">USAA Assistant is typing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input */}
          <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about accounts, transfers, routing..."
              className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
            />
            <button
              onClick={() => handleSend()}
              className="p-2 bg-[#082F53] text-white rounded-lg hover:bg-[#103E6B] transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
