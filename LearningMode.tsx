"use client";

import { useState, useMemo } from 'react';
import { 
  BrainCircuit, 
  Layers, 
  ChevronRight, 
  Loader2, 
  RotateCcw, 
  HelpCircle,
  BarChart3,
  FileText,
  CheckSquare,
  AlertCircle,
  WifiOff,
  Sparkles,
  MessageSquare,
  Mic2,
  ArrowLeft,
  Search,
  BookOpen,
  Eye
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { generateStudyAids, GenerateStudyAidsOutput } from '@/ai/flows/generate-study-aids';
import { Note, useAppStore, AIMessage, Folder } from '@/lib/store';
import { Badge } from "@/components/ui/badge";
import { StudyPlanner } from './StudyPlanner';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

type LearningView = 'hub' | 'generator' | 'flashcards' | 'quiz' | 'planner' | 'analytics' | 'material_detail';

export function LearningMode({ notes }: { notes: Note[] }) {
  const { isOffline, chatHistory, voiceHistory, folders } = useAppStore();
  const [view, setView] = useState<LearningView>('hub');
  const [mode, setMode] = useState<'flashcards' | 'quiz'>('flashcards');
  const [topic, setTopic] = useState('');
  const [noteSearch, setNoteSearch] = useState('');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [studyAids, setStudyAids] = useState<GenerateStudyAidsOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewingMaterial, setViewingMaterial] = useState<AIMessage | null>(null);

  // Flashcard State
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});

  // Quiz State
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Derived: Recent Materials from AI history
  const recentMaterials = useMemo(() => {
    return [...(chatHistory || []), ...(voiceHistory || [])]
      .filter(m => m.role === 'ai') 
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 5); 
  }, [chatHistory, voiceHistory]);

  // Filter and group notes for the selector
  const filteredNotes = useMemo(() => {
    return (notes || []).filter(n => !n.isDeleted && (
      n.title.toLowerCase().includes(noteSearch.toLowerCase()) ||
      n.content.toLowerCase().includes(noteSearch.toLowerCase())
    ));
  }, [notes, noteSearch]);

  const groupedNotes = useMemo(() => {
    const groups: Record<string, Note[]> = {};
    filteredNotes.forEach(note => {
      const folderName = folders.find(f => f.id === note.folderId)?.name || 'General';
      if (!groups[folderName]) groups[folderName] = [];
      groups[folderName].push(note);
    });
    return groups;
  }, [filteredNotes, folders]);

  const handleGenerate = async (input: { note?: Note, topic?: string }) => {
    if (isOffline) {
      setError("AI generation requires an internet connection.");
      return;
    }

    const targetNote = input.note || null;
    
    // Check if the note is too short
    if (targetNote && targetNote.content.length < 50) {
      setError("This note is too short for a high-quality quiz. Add more details to your note first!");
      return;
    }

    setSelectedNote(targetNote);
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await generateStudyAids({ 
        notesContent: targetNote?.content,
        topic: input.topic 
      });

      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        return;
      }

      if ((!result.flashcards || result.flashcards.length === 0) && (!result.quizzes || result.quizzes.length === 0)) {
        setError("I couldn't distill enough study material. Try a more detailed note or topic.");
        setIsLoading(false);
        return;
      }

      setStudyAids(result);
      setView(mode);
      setQuizFinished(false);
      setScore(0);
      setCurrentQuizIndex(0);
      setFlippedCards({});
    } catch (err: any) {
      setError("I hit a roadblock. Please try again in a few seconds.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleFlashcard = (index: number) => {
    setFlippedCards(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const handleQuizAnswer = (option: string) => {
    if (isAnswered) return;
    setSelectedOption(option);
    setIsAnswered(true);
    if (option === studyAids?.quizzes?.[currentQuizIndex].correctAnswer) {
      setScore(prev => prev + 1);
    }
  };

  const nextQuestion = () => {
    if (studyAids?.quizzes && currentQuizIndex < studyAids.quizzes.length - 1) {
      setCurrentQuizIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setQuizFinished(true);
    }
  };

  const resetQuiz = () => {
    setCurrentQuizIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setQuizFinished(false);
  };

  const handleOpenMaterial = (material: AIMessage) => {
    setViewingMaterial(material);
    setView('material_detail');
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4 p-8 text-center animate-in fade-in duration-500">
        <div className="relative">
          <BrainCircuit className="w-16 h-16 text-primary animate-pulse" />
          <Loader2 className="absolute -bottom-2 -right-2 w-6 h-6 text-accent animate-spin" />
        </div>
        <h3 className="text-xl font-bold text-foreground">Distilling Knowledge</h3>
        <p className="text-sm text-muted-foreground max-w-xs italic">Saarthi AI is reading your note and generating study aids...</p>
      </div>
    );
  }

  if (view === 'hub') {
    return (
      <div className="p-6 space-y-8 max-w-2xl mx-auto pb-24">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-black tracking-tight">Learning Hub</h2>
          <p className="text-[10px] text-muted-foreground uppercase font-black tracking-[0.2em]">Master your subjects</p>
        </div>

        {isOffline && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 rounded-2xl">
            <WifiOff className="h-5 w-5" />
            <AlertTitle className="font-bold">Offline Mode</AlertTitle>
            <AlertDescription className="text-xs">
              Study Aid generation is disabled until you're back online.
            </AlertDescription>
          </Alert>
        )}
        
        <div className="grid grid-cols-2 gap-4">
          <LearningCard 
            title="Flashcards"
            description="Spaced repetition for quick recall"
            icon={Layers}
            bgColor="bg-indigo-600/20"
            iconColor="text-indigo-500"
            onClick={() => { setMode('flashcards'); setView('generator'); }}
          />
          <LearningCard 
            title="Quiz Mode"
            description="Test your knowledge with AI"
            icon={CheckSquare}
            bgColor="bg-emerald-600/20"
            iconColor="text-emerald-500"
            onClick={() => { setMode('quiz'); setView('generator'); }}
          />
          <LearningCard 
            title="Study Plan"
            description="Personalized syllabus schedule"
            icon={BrainCircuit}
            bgColor="bg-violet-600/20"
            iconColor="text-violet-500"
            onClick={() => setView('planner')}
          />
          <LearningCard 
            title="Analytics"
            description="Visualize your mastery progress"
            icon={BarChart3}
            bgColor="bg-orange-600/20"
            iconColor="text-orange-500"
            onClick={() => setView('analytics')}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-xs uppercase tracking-widest text-muted-foreground">Recent Activity</h3>
            <Sparkles className="w-4 h-4 text-accent animate-pulse" />
          </div>
          <div className="space-y-3">
            {recentMaterials.length > 0 ? (
              recentMaterials.map((item) => {
                const isAnalysis = item.type === 'analysis';
                const isVoice = item.type === 'voice';
                const Icon = isAnalysis ? FileText : isVoice ? Mic2 : MessageSquare;
                const colorClass = isAnalysis ? "text-blue-400" : isVoice ? "text-purple-400" : "text-green-400";
                const typeLabel = isAnalysis ? "Analysis" : isVoice ? "Voice AI" : "Chat";

                return (
                  <Button 
                    key={item.id}
                    variant="ghost" 
                    onClick={() => handleOpenMaterial(item)}
                    className="w-full h-auto p-4 bg-secondary/30 hover:bg-secondary/50 border border-border rounded-2xl flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn("p-2 rounded-xl bg-background border border-border", colorClass)}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <p className="font-bold text-sm truncate max-w-[180px] md:max-w-md">{item.content.split('\n')[0]}</p>
                        <p className="text-[9px] text-muted-foreground uppercase font-black tracking-widest">{typeLabel}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                  </Button>
                );
              })
            ) : (
              <div className="py-12 text-center border-2 border-dashed border-border rounded-3xl opacity-30">
                <p className="text-[10px] font-black uppercase tracking-widest">No recent study materials found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (view === 'material_detail' && viewingMaterial) {
    return (
      <div className="p-6 space-y-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setView('hub')} className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h2 className="text-xl font-bold">Study Record</h2>
        </div>
        <Card className="p-8 border-primary/20 bg-card rounded-3xl shadow-2xl">
          <ScrollArea className="h-[50vh] pr-4">
            <div className="text-base leading-relaxed whitespace-pre-wrap">
              {viewingMaterial.content}
            </div>
          </ScrollArea>
        </Card>
      </div>
    );
  }

  if (view === 'planner' || view === 'analytics') {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => setView('hub')} className="m-4">
          <ChevronRight className="w-4 h-4 rotate-180 mr-2" /> Back to Learning Hub
        </Button>
        <StudyPlanner initialTab={view === 'planner' ? 'schedule' : 'analytics'} />
      </div>
    );
  }

  if (view === 'generator') {
    return (
      <div className="p-4 space-y-8 max-w-2xl mx-auto flex flex-col h-[calc(100vh-120px)]">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setView('hub')}>
            <ChevronRight className="w-5 h-5 rotate-180" />
          </Button>
          <h2 className="text-xl font-black uppercase tracking-tight">Select Study Source</h2>
        </div>

        {error && (
          <Alert variant="destructive" className="rounded-2xl border-destructive/50 bg-destructive/5">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="font-black text-xs uppercase tracking-widest">Notice</AlertTitle>
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        )}

        <section className="space-y-4">
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Search By Topic</h3>
          <div className="flex gap-2">
            <Input 
              placeholder="e.g. Modern Physics, Calculus..."
              className="bg-card border-border h-12 rounded-xl"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && topic.trim() && handleGenerate({ topic })}
            />
            <Button 
              className="h-12 px-6 font-bold rounded-xl" 
              disabled={!topic.trim() || isOffline || isLoading}
              onClick={() => handleGenerate({ topic })}
            >
              Generate
            </Button>
          </div>
        </section>

        <section className="space-y-4 flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Study from Library</h3>
            <div className="relative w-40">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input 
                placeholder="Find note..."
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                className="h-8 pl-8 text-[10px] bg-secondary/30 rounded-lg border-none"
              />
            </div>
          </div>

          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6">
              {Object.keys(groupedNotes).length > 0 ? (
                Object.entries(groupedNotes).map(([folderName, folderNotes]) => (
                  <div key={folderName} className="space-y-2">
                    <div className="flex items-center gap-2 px-2">
                      <BookOpen className="w-3.5 h-3.5 text-primary" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-primary/70">{folderName}</span>
                    </div>
                    <div className="grid gap-2">
                      {folderNotes.map(note => (
                        <Button 
                          key={note.id} 
                          variant="ghost" 
                          className="w-full justify-between h-auto py-3 px-4 bg-card border border-border rounded-xl hover:border-primary/50 group"
                          onClick={() => handleGenerate({ note })}
                          disabled={isOffline || isLoading}
                        >
                          <div className="flex flex-col items-start text-left gap-1">
                            <span className="font-bold text-sm text-foreground">{note.title}</span>
                            <span className="text-[9px] text-muted-foreground line-clamp-1">{note.content.substring(0, 60)}...</span>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                        </Button>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 opacity-30">
                  <FileText className="w-10 h-10 mx-auto mb-2" />
                  <p className="text-[10px] font-black uppercase tracking-widest">No notes available to study</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </section>
      </div>
    );
  }

  if (view === 'flashcards' && studyAids?.flashcards) {
    return (
      <div className="p-4 space-y-6 max-w-4xl mx-auto h-[calc(100vh-100px)] flex flex-col pb-20">
        <div className="flex items-center justify-between shrink-0">
          <Button variant="ghost" onClick={() => setView('hub')} className="text-muted-foreground">
            <ChevronRight className="w-4 h-4 rotate-180 mr-2" /> Exit
          </Button>
          <div className="text-center">
            {selectedNote && (
              <Badge variant="secondary" className="bg-primary/10 text-primary border-none mb-1 text-[9px] uppercase font-bold tracking-widest">
                Source: {selectedNote.title}
              </Badge>
            )}
            <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">Flashcards Mode</p>
          </div>
          {selectedNote && (
            <ReferenceSheet note={selectedNote} />
          )}
        </div>

        <ScrollArea className="flex-1 pr-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-10">
            {studyAids.flashcards.map((card, i) => (
              <div 
                key={i} 
                className="group h-64 perspective-1000 cursor-pointer"
                onClick={() => toggleFlashcard(i)}
              >
                <div className={cn(
                  "relative w-full h-full transition-all duration-500 preserve-3d",
                  flippedCards[i] ? "rotate-y-180" : ""
                )}>
                  <Card className="absolute inset-0 backface-hidden flex flex-col items-center justify-center p-6 text-center border-primary/20 bg-card shadow-lg rounded-[2rem]">
                    <p className="font-bold text-lg leading-relaxed">{card.front}</p>
                    <RotateCcw className="w-4 h-4 mt-8 opacity-20" />
                  </Card>
                  <Card className="absolute inset-0 backface-hidden rotate-y-180 flex flex-col items-center justify-center p-6 text-center border-accent/20 bg-accent/5 shadow-lg rounded-[2rem]">
                    <p className="text-base leading-relaxed text-foreground/90">{card.back}</p>
                  </Card>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    );
  }

  if (view === 'quiz' && studyAids?.quizzes) {
    return (
      <div className="p-4 space-y-6 max-w-2xl mx-auto h-[calc(100vh-100px)] flex flex-col pb-20">
        <div className="flex items-center justify-between shrink-0">
          <Button variant="ghost" onClick={() => setView('hub')} className="text-muted-foreground">
            <ChevronRight className="w-4 h-4 rotate-180 mr-2" /> Exit
          </Button>
          <div className="flex flex-col items-center">
            <Badge variant="secondary" className="rounded-full px-4 h-7 text-[10px] font-black uppercase tracking-widest">
              Question {currentQuizIndex + 1} / {studyAids.quizzes.length}
            </Badge>
          </div>
          {selectedNote && (
            <ReferenceSheet note={selectedNote} />
          )}
        </div>

        <ScrollArea className="flex-1">
          {quizFinished ? (
            <Card className="p-12 text-center space-y-8 border-primary/20 bg-card shadow-2xl rounded-[3rem] animate-in zoom-in duration-500">
              <h2 className="text-3xl font-black">Quiz Complete!</h2>
              <div className="w-32 h-32 rounded-full border-8 border-primary/10 flex items-center justify-center mx-auto">
                <p className="text-5xl font-black text-primary">{score}</p>
              </div>
              <div className="flex gap-3 justify-center">
                <Button onClick={resetQuiz} variant="outline" className="rounded-2xl h-12 px-6"><RotateCcw className="w-4 h-4" /> Try Again</Button>
                <Button onClick={() => setView('hub')} className="rounded-2xl h-12 px-8 font-bold">Done</Button>
              </div>
            </Card>
          ) : (
            <div className="space-y-6 pb-20">
              <Card className="p-8 border-border bg-card shadow-lg rounded-[2.5rem]">
                <h3 className="text-xl font-bold leading-relaxed mb-8">{studyAids.quizzes[currentQuizIndex].question}</h3>
                <div className="grid gap-3">
                  {studyAids.quizzes[currentQuizIndex].options.map((option, idx) => {
                    const isCorrect = option === studyAids.quizzes?.[currentQuizIndex].correctAnswer;
                    const isSelected = option === selectedOption;
                    return (
                      <Button
                        key={idx}
                        variant="outline"
                        className={cn(
                          "w-full justify-start h-auto py-5 px-6 text-left border-2 rounded-2xl whitespace-normal leading-relaxed text-sm",
                          isAnswered && isCorrect && "bg-green-500/10 border-green-500 text-green-500",
                          isAnswered && isSelected && !isCorrect && "bg-destructive/10 border-destructive text-destructive",
                          !isAnswered && "hover:border-primary/50"
                        )}
                        onClick={() => handleQuizAnswer(option)}
                        disabled={isAnswered}
                      >
                        {option}
                      </Button>
                    );
                  })}
                </div>
              </Card>

              {isAnswered && (
                <div className="animate-in fade-in slide-in-from-top-4 space-y-4">
                  <Card className="p-6 border-accent/20 bg-accent/5 rounded-2xl">
                    <h5 className="font-black text-accent uppercase text-[10px] tracking-widest mb-2">Saarthi Insights</h5>
                    <p className="text-sm leading-relaxed">{studyAids.quizzes[currentQuizIndex].explanation}</p>
                  </Card>
                  <Button className="w-full h-14 rounded-2xl text-lg font-black" onClick={nextQuestion}>
                    {currentQuizIndex === studyAids.quizzes.length - 1 ? 'Show Results' : 'Next Question'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </ScrollArea>
      </div>
    );
  }

  return null;
}

function ReferenceSheet({ note }: { note: Note }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="h-9 w-9 rounded-full border-primary/20 text-primary">
          <Eye className="w-4 h-4" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[90%] sm:max-w-md bg-[#0c0c0e] border-none p-0">
        <SheetHeader className="p-8 pb-4">
          <SheetTitle className="text-2xl font-black text-white">{note.title}</SheetTitle>
        </SheetHeader>
        <ScrollArea className="h-[calc(100vh-100px)] p-8 pt-4">
          <article className="prose prose-invert max-w-none">
            <div className="text-lg leading-relaxed text-white/80 whitespace-pre-wrap">
              {note.content}
            </div>
          </article>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

function LearningCard({ title, description, icon: Icon, bgColor, iconColor, onClick }: any) {
  return (
    <Card 
      onClick={onClick}
      className="p-6 cursor-pointer bg-card border-border hover:border-primary/50 transition-all group flex flex-col items-start gap-4 rounded-3xl"
    >
      <div className={cn("p-3 rounded-2xl transition-transform group-hover:scale-110", bgColor)}>
        <Icon className={cn("w-6 h-6", iconColor)} />
      </div>
      <div>
        <h4 className="font-bold text-lg mb-1">{title}</h4>
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{description}</p>
      </div>
    </Card>
  );
}
