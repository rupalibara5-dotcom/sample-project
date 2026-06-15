
"use client";

import { useState } from 'react';
import { Send, Sparkles, Loader2, WifiOff } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { generalKnowledgeQA } from '@/ai/flows/general-knowledge-qa';
import { useAppStore } from '@/lib/store';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function KnowledgeEngine() {
  const { isOffline, chatHistory, addMessage } = useAppStore();
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || isLoading || isOffline) return;
    
    const userMsg = input;
    setInput('');
    addMessage('user', userMsg, 'chat');
    setIsLoading(true);

    try {
      // Use Firestore-synced history for context
      const history = chatHistory.map(m => ({ role: m.role, content: m.content }));
      const result = await generalKnowledgeQA({ 
        question: userMsg,
        history: history
      });
      addMessage('ai', result.answer, 'chat');
    } catch (error) {
      addMessage('ai', 'Apologies, I encountered an error. Please try again.', 'chat');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] md:h-[calc(100vh-100px)]">
      {isOffline && (
        <div className="px-4 pt-4">
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 rounded-xl py-2">
            <div className="flex items-center gap-2">
              <WifiOff className="h-4 w-4" />
              <AlertDescription className="text-xs font-bold uppercase tracking-wider">
                Offline: You can still read past conversations.
              </AlertDescription>
            </div>
          </Alert>
        </div>
      )}
      
      <ScrollArea className="flex-1 p-4 space-y-4">
        <div className="max-w-2xl mx-auto space-y-4 pb-20">
          {chatHistory.length === 0 && (
            <div className="flex justify-start">
              <div className="bg-card border border-border rounded-2xl rounded-bl-none p-4 shadow-sm">
                <Sparkles className="w-3 h-3 mb-2 text-accent" />
                <p className="text-sm leading-relaxed">Namaste! I am your Saarthi. Ask me anything about any subject, and I will help you understand.</p>
              </div>
            </div>
          )}
          {chatHistory.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-4 shadow-sm ${
                m.role === 'user' 
                  ? 'bg-primary text-white rounded-br-none' 
                  : 'bg-card border border-border text-foreground rounded-bl-none'
              }`}>
                {m.role === 'ai' && <Sparkles className="w-3 h-3 mb-2 text-accent" />}
                <p className="text-sm leading-relaxed">{m.content}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-card border border-border rounded-2xl rounded-bl-none p-4 flex items-center gap-3">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground italic">Saarthi is thinking...</span>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 bg-background border-t border-border">
        <div className="max-w-2xl mx-auto relative">
          <Input 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={isOffline || isLoading}
            placeholder={isOffline ? "Connect to ask new questions..." : "Ask anything..."}
            className={`pr-12 h-12 bg-secondary/50 border-border focus:ring-primary ${isLoading ? 'animate-ai-input' : ''}`}
          />
          <Button 
            onClick={handleSend}
            disabled={isLoading || !input.trim() || isOffline}
            size="icon" 
            className="absolute right-1.5 top-1.5 h-9 w-9 rounded-lg"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
