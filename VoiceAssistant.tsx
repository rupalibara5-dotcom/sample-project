
"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, Square, Loader2, Volume2, Sparkles, AlertCircle, WifiOff } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { voiceAssistant } from '@/ai/flows/voice-assistant-flow';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useAppStore } from '@/lib/store';

type SpeechState = 'idle' | 'listening' | 'processing' | 'speaking';

export function VoiceAssistant() {
  const { isOffline, voiceHistory, addMessage } = useAppStore();
  const [state, setState] = useState<SpeechState>('idle');
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const isStartedRef = useRef<boolean>(false);
  const stateRef = useRef<SpeechState>('idle');

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const handleProcess = useCallback(async (text: string) => {
    if (isOffline) {
      setError("AI voice response requires internet.");
      setState('idle');
      return;
    }
    if (!text.trim()) {
      setState('idle');
      return;
    }
    
    setState('processing');
    setError(null);
    addMessage('user', text, 'voice');

    try {
      const history = voiceHistory.map(m => ({ role: m.role, content: m.content }));
      const result = await voiceAssistant({ 
        question: text,
        history: history
      });
      
      if (result.error) {
        setError(result.error);
        addMessage('ai', result.error || "Sorry, I couldn't process your request.", 'voice');
        setState('idle');
        return;
      }

      if (result.answer) {
        addMessage('ai', result.answer, 'voice');
      }
      
      if (result.audioDataUri && audioRef.current) {
        audioRef.current.src = result.audioDataUri;
        audioRef.current.play().catch(e => {
          console.error("Audio play failed:", e);
          setState('idle');
        });
        setState('speaking');
      } else {
        setState('idle');
      }
    } catch (error: any) {
      console.error(error);
      setError("I encountered a connection issue. Please try again.");
      setState('idle');
    }
  }, [isOffline, voiceHistory, addMessage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (!SpeechRecognition) {
        setError("Your browser does not support Speech Recognition. Please try Chrome or Safari.");
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        isStartedRef.current = true;
      };

      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        handleProcess(text);
      };

      recognition.onend = () => {
        isStartedRef.current = false;
        if (stateRef.current === 'listening') {
          setState('idle');
        }
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, [handleProcess]);

  const startListening = () => {
    if (isOffline) {
      setError("Voice Assistant is offline. Please connect to internet.");
      return;
    }
    if (recognitionRef.current) {
      if (isStartedRef.current) return;
      setError(null);
      setState('listening');
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error("Failed to start recognition:", e);
        setState('idle');
        isStartedRef.current = false;
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isStartedRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      setState('idle');
      isStartedRef.current = false;
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] md:h-[calc(100vh-100px)] p-4 max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold flex items-center justify-center gap-2 text-primary">
          <Volume2 className="w-6 h-6" /> Voice Assistant
        </h2>
        <p className="text-xs text-muted-foreground uppercase font-black tracking-widest">Speak to Saarthi AI</p>
      </div>

      {isOffline && (
        <Alert variant="destructive" className="rounded-2xl border-destructive/20 bg-destructive/5">
          <WifiOff className="w-4 h-4" />
          <AlertTitle className="text-[10px] font-black uppercase tracking-widest">Offline</AlertTitle>
          <AlertDescription className="text-xs">
            Voice AI generation is paused, but you can read past answers.
          </AlertDescription>
        </Alert>
      )}

      {error && !isOffline && (
        <Alert variant="destructive" className="rounded-2xl border-destructive/20 bg-destructive/5">
          <AlertCircle className="w-4 h-4" />
          <AlertDescription className="text-xs font-bold">{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex-1 bg-card border border-border rounded-3xl overflow-hidden shadow-2xl relative group">
        <ScrollArea className="h-full p-6">
          <div className="space-y-6 pb-20">
            {voiceHistory.length === 0 && !error && (
              <div className="h-[40vh] flex flex-col items-center justify-center text-center opacity-40">
                <Sparkles className="w-12 h-12 mb-4 text-primary" />
                <p className="text-sm font-medium">"What are prime numbers?"<br/>"Explain the water cycle"</p>
              </div>
            )}
            {voiceHistory.map((msg) => (
              <div key={msg.id} className={cn(
                "flex flex-col gap-2",
                msg.role === 'user' ? "items-end" : "items-start"
              )}>
                <div className={cn(
                  "p-4 rounded-2xl max-w-[90%] text-sm leading-relaxed whitespace-pre-wrap break-words",
                  msg.role === 'user' 
                    ? "bg-primary text-white rounded-br-none shadow-lg shadow-primary/10" 
                    : "bg-secondary/50 border border-border rounded-bl-none"
                )}>
                  {msg.content}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {(state !== 'idle') && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-md flex flex-col items-center justify-center transition-all animate-in fade-in duration-300 z-20">
            <div className="relative">
              <div className={cn(
                "w-32 h-32 rounded-full border-4 border-primary/20 flex items-center justify-center transition-all duration-700",
                (state === 'listening' || state === 'speaking') && "scale-125 opacity-10 blur-sm"
              )} />
              <div className="absolute inset-0 flex items-center justify-center">
                {state === 'listening' && <Mic className="w-12 h-12 text-primary animate-pulse" />}
                {state === 'processing' && <Loader2 className="w-12 h-12 text-primary animate-spin" />}
                {state === 'speaking' && <Volume2 className="w-12 h-12 text-primary animate-bounce" />}
              </div>
            </div>
            <p className="mt-8 text-sm font-black uppercase tracking-[0.2em] text-primary animate-pulse">
              {state === 'listening' ? 'Listening...' : state === 'processing' ? 'Thinking...' : 'Saarthi Speaking...'}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-4">
        <audio ref={audioRef} onEnded={() => setState('idle')} hidden />
        <div className="flex items-center gap-4">
          {state === 'listening' ? (
            <Button 
              size="icon" variant="destructive" 
              className="h-20 w-20 rounded-full shadow-2xl animate-ai-input border-4 border-background"
              onClick={stopListening}
            >
              <Square className="w-8 h-8 fill-current" />
            </Button>
          ) : (
            <Button 
              size="icon" 
              disabled={state !== 'idle' || isOffline}
              className="h-20 w-20 rounded-full shadow-2xl bg-primary hover:bg-primary/90 border-4 border-background disabled:opacity-20"
              onClick={startListening}
            >
              <Mic className="w-8 h-8 text-white" />
            </Button>
          )}
        </div>
        <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">
          {isOffline ? 'Offline' : state === 'idle' ? 'Tap mic to ask Saarthi' : 'Speak clearly now'}
        </p>
      </div>
    </div>
  );
}
