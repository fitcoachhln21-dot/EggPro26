
import React, { useState } from 'react';
import { chatWithScheduler } from '../ai/gemini';
import { DailySchedule } from '../database/models';

interface ChatAssistantProps {
  schedule: DailySchedule[];
}

export const ChatAssistant: React.FC<ChatAssistantProps> = ({ schedule }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ sender: 'user' | 'bot'; text: string }[]>([
    { sender: 'bot', text: 'Hi! I am your Schedule Assistant.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input;
    setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setInput('');
    setLoading(true);
    const response = await chatWithScheduler(userMsg, schedule);
    setMessages(prev => [...prev, { sender: 'bot', text: response }]);
    setLoading(false);
  };

  return (
    <>
      <button onClick={() => setIsOpen(!isOpen)} className="fixed bottom-6 right-6 w-16 h-16 bg-indigo-600 text-white rounded-2xl shadow-2xl flex items-center justify-center hover:bg-indigo-700 transition-all z-50">
        {isOpen ? <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg> : "💬"}
      </button>

      {isOpen && (
        <div className="fixed bottom-28 right-6 w-80 md:w-96 bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col z-50 animate-fade-in-up h-[500px]">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 p-5 text-white"><h3 className="font-bold text-lg">AI Assistant</h3></div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-5 py-3 text-sm font-medium shadow-sm ${msg.sender === 'user' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>{msg.text}</div>
              </div>
            ))}
            {loading && <div className="text-xs text-slate-400">Thinking...</div>}
          </div>
          <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder="Ask about the schedule..." className="flex-1 px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" />
            <button onClick={handleSend} disabled={!input.trim()} className="bg-indigo-600 text-white p-3 rounded-xl shadow-md">Send</button>
          </div>
        </div>
      )}
    </>
  );
};
