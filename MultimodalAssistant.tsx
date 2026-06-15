"use client";

import { useState } from 'react';
import { FileUp, Send, Sparkles, Loader2, X, FileText, AlertCircle, WifiOff } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { contentSummaryAndQA } from '@/ai/flows/content-summary-and-qa';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

type Message = {
  role: 'user' | 'ai';
  content: string;
};

type UploadedFile = {
  data: string;
  name: string;
};

export function MultimodalAssistant() {
  const { isOffline, addMessage } = useAppStore();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isOffline) {
      setError("AI analysis requires an internet connection.");
      return;
    }
    const uploadedFiles = Array.from(e.target.files || []);
    if (uploadedFiles.length === 0) return;

    uploadedFiles.forEach(fileObj => {
      if (fileObj.size > 10 * 1024 * 1024) {
        setError(`File ${fileObj.name} is too large. Max size is 10MB.`);
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setFiles(prev => [...prev, { data: reader.result as string, name: fileObj.name }]);
        setError(null);
      };
      reader.onerror = () => {
        setError(`Failed to read ${fileObj.name}. Please try again.`);
      };
      reader.readAsDataURL(fileObj);
    });
  };

  const handleProcess = async () => {
    if (isOffline) {
      setError("You are currently offline. AI analysis requires internet.");
      return;
    }
    if ((files.length === 0 && !question) || isLoading) return;
    
    const currentQuestion = question || "Solve all questions and identify key concepts across these materials.";
    setQuestion('');
    setError(null);
    setIsLoading(true);

    const historyForContext: Message[] = [...messages];
    setMessages(prev => [...prev, { role: 'user', content: currentQuestion }]);
    addMessage('user', currentQuestion, 'analysis');

    try {
      const result = await contentSummaryAndQA({
        visualContentDataUris: files.length > 0 ? files.map(f => f.data) : undefined,
        question: currentQuestion,
        history: historyForContext,
      });
      
      addMessage('ai', result, 'analysis');
      setMessages(prev => [...prev, { role: 'ai', content: result }]);
      
      // Keep files if user might want to ask more, or clear if they asked for everything
      if (currentQuestion.toLowerCase().includes('all') || currentQuestion.toLowerCase().includes('everything')) {
        setFiles([]);
      }
    } catch (err: any) {
      console.error("AI Processing Error:", err);
      setError("Saarthi is working extra hard on your documents. Please try clicking 'Ask Saarthi AI' again to prioritize this request.");
    } finally {
      setIsLoading(false);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    if (files.length <= 1) setError(null);
  };

  return (
    <div className="p-4 space-y-6 max-w-2xl mx-auto pb-24">
      <div className="text-center space-y-2 mb-8">
        <h2 className="text-3xl font-black tracking-tight flex items-center justify-center gap-3">
          <Sparkles className="w-8 h-8 text-primary" /> Assistant
        </h2>
        <p className="text-[10px] text-muted-foreground uppercase font-black tracking-[0.2em]">Exhaustive Academic Analysis</p>
      </div>

      {isOffline && (
        <Alert variant="destructive" className="rounded-2xl border-destructive/20 bg-destructive/5">
          <WifiOff className="h-5 w-5" />
          <AlertTitle className="font-bold">Offline Mode</AlertTitle>
          <AlertDescription className="text-xs">
            Document analysis is paused until you're back online.
          </AlertDescription>
        </Alert>
      )}

      <div className={cn(
        "bg-card border border-border rounded-[2.5rem] p-8 space-y-8 shadow-2xl transition-all",
        isOffline ? "opacity-60 pointer-events-none" : "opacity-100"
      )}>
        <div className="flex flex-col items-center justify-center border-2 border-dashed border-primary/20 rounded-[2rem] p-10 transition-all hover:bg-primary/5 relative overflow-hidden min-h-[180px] bg-secondary/10 group">
          <div className="bg-primary/10 p-5 rounded-full mb-4 group-hover:scale-110 transition-transform">
            <FileUp className="w-10 h-10 text-primary" />
          </div>
          <h3 className="font-bold text-center text-sm">Upload Study Materials</h3>
          <p className="text-[10px] text-muted-foreground mt-2 text-center uppercase tracking-widest font-black">All images & scans supported</p>
          <input 
            type="file" 
            multiple
            className="absolute inset-0 opacity-0 cursor-pointer" 
            onChange={handleFileUpload}
            accept="image/*,application/pdf"
            disabled={isOffline || isLoading}
          />
        </div>

        {files.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Attached Files ({files.length})</label>
              <button onClick={() => setFiles([])} className="text-[10px] font-black uppercase tracking-widest text-destructive hover:underline">Clear All</button>
            </div>
            <ScrollArea className="max-h-40 border border-border rounded-2xl bg-secondary/20 p-3 shadow-inner">
              <div className="flex flex-wrap gap-2">
                {files.map((file, idx) => (
                  <Badge 
                    key={idx} 
                    variant="secondary" 
                    className="flex items-center gap-2 pl-3 pr-1 py-2 h-9 bg-card border border-border rounded-xl group animate-in zoom-in duration-300"
                  >
                    <FileText className="w-3.5 h-3.5 text-primary" />
                    <span className="text-[10px] font-bold truncate max-w-[150px]">{file.name}</span>
                    <button 
                      onClick={() => removeFile(idx)} 
                      className="p-1.5 hover:bg-destructive/10 hover:text-destructive rounded-lg transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </Badge>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}

        <div className="space-y-3">
          <label className="text-[10px] font-black flex items-center gap-2 text-muted-foreground uppercase tracking-widest ml-1">
            <Sparkles className="w-4 h-4 text-accent" />
            Mission Briefing
          </label>
          <Textarea 
            placeholder="E.g. 'Solve every question on these pages step-by-step'..."
            className="bg-secondary/40 border-border focus:ring-primary min-h-[120px] text-base rounded-[1.5rem] p-5 placeholder:text-muted-foreground/50"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={isOffline || isLoading}
          />
        </div>

        <Button 
          className="w-full h-16 text-sm font-black rounded-[1.5rem] shadow-xl shadow-primary/20 transition-all active:scale-95 group overflow-hidden" 
          onClick={handleProcess}
          disabled={isLoading || (files.length === 0 && !question) || isOffline}
        >
          {isLoading ? (
            <span className="flex items-center gap-3 text-primary animate-pulse">
              <Loader2 className="w-6 h-6 animate-spin" /> PERFORMING DEEP SCAN...
            </span>
          ) : (
            <span className="flex items-center gap-3">
              <Send className="w-6 h-6 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" /> ASK SAARTHI AI
            </span>
          )}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="rounded-2xl border-destructive/50 bg-destructive/5 animate-in slide-in-from-top-4 duration-500">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle className="font-black text-xs uppercase tracking-widest">Notice</AlertTitle>
          <AlertDescription className="text-xs font-medium leading-relaxed">{error}</AlertDescription>
        </Alert>
      )}

      {messages.length > 0 && (
        <div className="space-y-8 mt-12">
          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-border" />
            <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] whitespace-nowrap">Academic Report</h4>
            <div className="h-px flex-1 bg-border" />
          </div>
          {messages.map((msg, i) => (
            <Card key={i} className={cn(
              "animate-in fade-in slide-in-from-bottom-8 duration-700 rounded-[2.5rem] overflow-hidden border-2 transition-all hover:shadow-2xl",
              msg.role === 'ai' ? 'bg-card border-primary/20 shadow-primary/5' : 'bg-muted/10 border-border'
            )}>
              <CardHeader className="p-6 pb-0">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black flex items-center gap-2 text-muted-foreground uppercase tracking-widest">
                    {msg.role === 'ai' ? (
                      <><Sparkles className="w-4 h-4 text-accent" /> Saarthi Expert Insights</>
                    ) : (
                      <>Your Query</>
                    )}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-8">
                <div className="text-base leading-[1.8] text-foreground/90 whitespace-pre-wrap break-words selection:bg-primary/20">
                  {msg.content}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
