
"use client";

import { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Folder as FolderIcon, 
  FileText, 
  ChevronRight, 
  Star, 
  MoreVertical,
  ArrowLeft,
  FolderPlus,
  Heart,
  Undo2,
  Save,
  X,
  BookOpen,
  Edit3,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Note, Folder, useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from "@/components/ui/progress";

type FilterType = 'all' | 'favorites' | 'trash' | string;

export function NotesLibrary({ notes, folders, addNote, updateNote, deleteNotePermanently, addFolder, deleteFolder }: any) {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newNote, setNewNote] = useState({ title: '', content: '', folderId: 'none' });
  const [newFolderName, setNewFolderName] = useState('');
  
  const [viewingNote, setViewingNote] = useState<Note | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editNoteData, setEditNoteData] = useState({ title: '', content: '', folderId: '' });
  const [readProgress, setReadProgress] = useState(0);

  const filteredNotes = notes.filter((n: Note) => {
    const matchesSearch = n.title.toLowerCase().includes(search.toLowerCase()) || 
                         n.content.toLowerCase().includes(search.toLowerCase());
    
    if (activeFilter === 'trash') return n.isDeleted && matchesSearch;
    if (n.isDeleted) return false;
    
    if (activeFilter === 'all') return matchesSearch;
    if (activeFilter === 'favorites') return n.isFavorite && matchesSearch;
    return n.folderId === activeFilter && matchesSearch;
  });

  const handleCreateNote = () => {
    if (newNote.title && newNote.content) {
      addNote({ 
        ...newNote, 
        folderId: activeFilter !== 'all' && activeFilter !== 'favorites' && activeFilter !== 'trash' ? activeFilter : 'none' 
      });
      setNewNote({ title: '', content: '', folderId: 'none' });
      setIsAddingNote(false);
    }
  };

  const handleCreateFolder = () => {
    if (newFolderName.trim()) {
      addFolder(newFolderName.trim());
      setNewFolderName('');
      setIsAddingFolder(false);
    }
  };

  const handleViewNote = (note: Note) => {
    setViewingNote(note);
    setEditNoteData({
      title: note.title,
      content: note.content,
      folderId: note.folderId
    });
    setIsEditing(false);
    setReadProgress(0);
  };

  const handleUpdateNote = () => {
    if (viewingNote && editNoteData.title && editNoteData.content) {
      updateNote(viewingNote.id, editNoteData);
      setIsEditing(false);
      setViewingNote({ ...viewingNote, ...editNoteData });
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const progress = (target.scrollTop / (target.scrollHeight - target.clientHeight)) * 100;
    setReadProgress(progress);
  };

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-180px)] md:h-[calc(100vh-100px)] overflow-hidden bg-background">
      <aside className="w-full md:w-72 border-b md:border-b-0 md:border-r border-border bg-sidebar/50 flex flex-col">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-black uppercase tracking-[0.15em] text-foreground">My Library</h2>
          </div>
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-primary/10 hover:text-primary transition-colors" onClick={() => setIsAddingFolder(true)}>
            <FolderPlus className="w-5 h-5" />
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-1">
            <FolderNavItem 
              icon={FileText} 
              label="All Notes" 
              active={activeFilter === 'all'} 
              onClick={() => setActiveFilter('all')} 
              count={notes.filter((n: Note) => !n.isDeleted).length}
            />
            <FolderNavItem 
              icon={Star} 
              label="Favorites" 
              active={activeFilter === 'favorites'} 
              onClick={() => setActiveFilter('favorites')} 
              count={notes.filter((n: Note) => n.isFavorite && !n.isDeleted).length}
              color="text-yellow-500"
            />
            <FolderNavItem 
              icon={Trash2} 
              label="Trash" 
              active={activeFilter === 'trash'} 
              onClick={() => setActiveFilter('trash')} 
              count={notes.filter((n: Note) => n.isDeleted).length}
            />

            <div className="pt-6 pb-2 px-4">
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Subjects</span>
            </div>

            {folders.map((folder: Folder) => (
              <FolderNavItem 
                key={folder.id}
                icon={FolderIcon} 
                label={folder.name} 
                active={activeFilter === folder.id} 
                onClick={() => setActiveFilter(folder.id)} 
                onDelete={() => deleteFolder(folder.id)}
                count={notes.filter((n: Note) => n.folderId === folder.id && !n.isDeleted).length}
              />
            ))}
          </div>
        </ScrollArea>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <div className="p-4 md:p-6 border-b border-border flex items-center gap-4 bg-background/80 backdrop-blur-md sticky top-0 z-20">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search your knowledge base..." 
              className="pl-10 h-12 bg-secondary/30 border-border focus:ring-primary rounded-2xl"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button className="rounded-2xl h-12 px-6 gap-2 shadow-lg shadow-primary/20 font-bold" onClick={() => setIsAddingNote(true)}>
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Add Note</span>
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-6 md:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredNotes.length > 0 ? (
              filteredNotes.map((note: Note) => (
                <NoteCard 
                  key={note.id} 
                  note={note} 
                  folders={folders}
                  onClick={() => handleViewNote(note)}
                  onToggleFavorite={() => updateNote(note.id, { isFavorite: !note.isFavorite })}
                  onDelete={() => updateNote(note.id, { isDeleted: true })}
                  onRestore={() => updateNote(note.id, { isDeleted: false })}
                  onDeletePermanently={() => deleteNotePermanently(note.id)}
                  onMove={(folderId: string) => updateNote(note.id, { folderId })}
                />
              ))
            ) : (
              <div className="col-span-full py-32 flex flex-col items-center justify-center text-muted-foreground space-y-6 text-center animate-in fade-in zoom-in duration-500">
                <div className="bg-secondary/20 p-8 rounded-[2.5rem] shadow-inner">
                  <FileText className="w-16 h-16 opacity-10" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-black text-foreground text-xl tracking-tight">Empty Workspace</h3>
                  <p className="text-sm max-w-xs leading-relaxed">No notes found matching your criteria. Start adding your academic findings!</p>
                </div>
                <Button variant="outline" className="rounded-xl" onClick={() => setActiveFilter('all')}>
                  View All Notes
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      <Dialog open={isAddingNote} onOpenChange={setIsAddingNote}>
        <DialogContent className="bg-card border-border sm:max-w-[600px] rounded-[2rem] p-8 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-3xl font-black tracking-tight">Capture Knowledge</DialogTitle>
            <DialogDescription className="sr-only">Add a new note to your library.</DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Title</label>
              <Input 
                placeholder="Physics Lab Notes - Week 4..." 
                value={newNote.title}
                onChange={(e) => setNewNote({...newNote, title: e.target.value})}
                className="bg-secondary/30 border-border rounded-2xl h-14 text-lg font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Subject Folder</label>
              <Select 
                value={newNote.folderId} 
                onValueChange={(v) => setNewNote({...newNote, folderId: v})}
              >
                <SelectTrigger className="bg-secondary/30 border-border rounded-2xl h-14">
                  <SelectValue placeholder="Select Subject" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="none">General (Uncategorized)</SelectItem>
                  {folders.map((f: Folder) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Content</label>
              <Textarea 
                placeholder="Deep dive into your study material..." 
                className="min-h-[300px] bg-secondary/30 border-border rounded-2xl resize-none p-6 text-base leading-relaxed"
                value={newNote.content}
                onChange={(e) => setNewNote({...newNote, content: e.target.value})}
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleCreateNote} className="w-full h-14 rounded-2xl text-lg font-black shadow-lg shadow-primary/20">
              Save to Library
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewingNote} onOpenChange={(open) => !open && setViewingNote(null)}>
        <DialogContent 
          className={cn(
            "bg-[#0c0c0e] border-none sm:max-w-[850px] p-0 h-full sm:h-[90vh] flex flex-col overflow-hidden shadow-2xl transition-all duration-300",
            "rounded-none sm:rounded-[2rem]"
          )}
        >
          <div className="absolute top-0 left-0 w-full z-50">
            {!isEditing && <Progress value={readProgress} className="h-1 rounded-none bg-transparent [&>div]:bg-primary transition-all duration-500" />}
          </div>

          <DialogHeader className="p-6 sm:p-10 pb-4 flex flex-row items-start justify-between space-y-0 bg-[#0c0c0e]">
            <div className="space-y-2 flex-1 min-w-0">
              {isEditing ? (
                <>
                  <DialogTitle className="sr-only">Editing Note: {viewingNote?.title}</DialogTitle>
                  <Input 
                    value={editNoteData.title}
                    onChange={(e) => setEditNoteData({...editNoteData, title: e.target.value})}
                    className="bg-transparent border-none p-0 text-3xl font-black h-auto focus-visible:ring-0 truncate text-white"
                  />
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  <DialogTitle className="text-3xl font-black tracking-tight truncate leading-tight text-white">
                    {viewingNote?.title.toLowerCase()}
                  </DialogTitle>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="bg-primary/20 text-primary border-none text-[10px] font-bold h-5 px-3 rounded-full">
                      {folders.find((f: any) => f.id === (isEditing ? editNoteData.folderId : viewingNote?.folderId))?.name || 'General'}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground/60 font-bold">
                      {viewingNote ? new Date(viewingNote.updatedAt).toLocaleDateString() : ''}
                    </span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-4 ml-4 shrink-0 mt-2">
              {!viewingNote?.isDeleted && (
                <Button 
                  variant="ghost"
                  size="sm"
                  onClick={() => isEditing ? handleUpdateNote() : setIsEditing(true)}
                  className="rounded-full h-10 px-4 font-bold text-sm text-white/80 hover:bg-white/10"
                >
                  {isEditing ? <Save className="w-5 h-5 mr-2" /> : <Edit3 className="w-5 h-5 mr-2" />}
                  {isEditing ? 'Save' : 'Edit'}
                </Button>
              )}
              <Button variant="ghost" size="icon" onClick={() => setViewingNote(null)} className="rounded-full h-10 w-10 text-white/80 hover:bg-white/10">
                <X className="w-6 h-6" />
              </Button>
            </div>
            <DialogDescription className="sr-only">Read and edit your study note details in a book-like interface.</DialogDescription>
          </DialogHeader>

          <div className="flex justify-center my-4 opacity-20">
            <div className="h-0.5 w-12 bg-primary/40 rounded-full" />
          </div>

          <ScrollArea onScrollCapture={handleScroll} className="flex-1 p-0">
            <div className={cn(
              "px-6 sm:px-16 py-8 sm:py-12 mx-auto",
              !isEditing ? "max-w-3xl" : "max-w-none"
            )}>
              {isEditing ? (
                <div className="space-y-6">
                  <Select 
                    value={editNoteData.folderId} 
                    onValueChange={(v) => setEditNoteData({...editNoteData, folderId: v})}
                  >
                    <SelectTrigger className="bg-secondary/30 border-border rounded-xl h-11 max-w-xs text-xs">
                      <SelectValue placeholder="Move to folder..." />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="none">General (Uncategorized)</SelectItem>
                      {folders.map((f: Folder) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Textarea 
                    className="min-h-[550px] w-full bg-transparent border-none focus-visible:ring-0 resize-none p-0 text-xl leading-relaxed font-medium text-white/90"
                    value={editNoteData.content}
                    onChange={(e) => setEditNoteData({...editNoteData, content: e.target.value})}
                  />
                </div>
              ) : (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                  <article className="space-y-12">
                    <h2 className="text-3xl font-bold text-white/95 leading-tight">
                      {viewingNote?.title}
                    </h2>
                    
                    <div className="text-xl sm:text-2xl leading-[1.8] font-medium text-white/80 whitespace-pre-wrap selection:bg-primary/30 tracking-tight text-left">
                      {viewingNote?.content}
                    </div>

                    <div className="flex flex-col items-center pt-24 pb-12 opacity-10 gap-6">
                      <div className="h-[1px] w-24 bg-white rounded-full" />
                      <span className="text-[11px] font-bold tracking-[0.6em] uppercase text-white">The End</span>
                    </div>
                  </article>
                </div>
              )}
            </div>
          </ScrollArea>

          {viewingNote?.isDeleted && (
            <div className="p-6 border-t border-white/5 bg-destructive/10 flex items-center justify-between backdrop-blur-md">
              <p className="text-xs font-bold text-destructive flex items-center gap-2">
                <Trash2 className="w-4 h-4" /> REMOVED TO TRASH
              </p>
              <div className="flex gap-3">
                <Button variant="outline" size="sm" onClick={() => { updateNote(viewingNote.id, { isDeleted: false }); setViewingNote(null); }} className="rounded-full border-destructive/30 text-destructive hover:bg-destructive/20 h-10 px-6 text-xs font-bold">
                  <Undo2 className="w-4 h-4 mr-2" /> Restore Note
                </Button>
                <Button variant="destructive" size="sm" onClick={() => { deleteNotePermanently(viewingNote.id); setViewingNote(null); }} className="rounded-full h-10 px-6 text-xs font-bold shadow-lg shadow-destructive/20">
                  Delete Forever
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isAddingFolder} onOpenChange={setIsAddingFolder}>
        <DialogContent className="bg-card border-border sm:max-w-[400px] rounded-[2rem] p-8 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">Add Subject</DialogTitle>
            <DialogDescription className="sr-only">Create a new subject folder for your syllabus.</DialogDescription>
          </DialogHeader>
          <div className="py-6">
            <Input 
              placeholder="e.g. Quantum Physics..." 
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="bg-secondary/30 border-border rounded-2xl h-14 font-bold"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
            />
          </div>
          <DialogFooter>
            <Button onClick={handleCreateFolder} className="w-full h-14 rounded-2xl font-black text-lg">
              Create Folder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FolderNavItem({ icon: Icon, label, active, onClick, count, color, onDelete }: any) {
  return (
    <div className="group flex items-center pr-2">
      <button
        onClick={onClick}
        className={cn(
          "flex-1 flex items-center justify-between px-4 py-3 rounded-2xl transition-all text-sm font-bold",
          active 
            ? "bg-primary text-white shadow-xl shadow-primary/30 scale-[1.02]" 
            : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
        )}
      >
        <div className="flex items-center gap-3">
          <Icon className={cn("w-4 h-4", active ? "text-white" : color || "text-muted-foreground/60")} />
          <span className="tracking-tight">{label}</span>
        </div>
        <span className={cn(
          "text-[9px] font-black px-1.5 py-0.5 rounded-lg border",
          active ? "bg-white/20 border-white/20" : "bg-secondary border-border text-muted-foreground"
        )}>
          {count}
        </span>
      </button>
      {onDelete && (
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-8 w-8 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 rounded-xl ml-2 transition-all"
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}

function NoteCard({ note, folders, onClick, onToggleFavorite, onDelete, onRestore, onDeletePermanently, onMove }: any) {
  const currentFolder = folders.find((f: any) => f.id === note.folderId);

  return (
    <Card 
      onClick={onClick}
      className="group bg-card border-border hover:border-primary/50 transition-all cursor-pointer relative flex flex-col h-72 shadow-sm hover:shadow-2xl hover:-translate-y-1.5 duration-500 rounded-[2rem] overflow-hidden"
    >
      <div className="absolute top-0 right-0 p-4 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full bg-background/50 backdrop-blur-md border border-border opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-card border-border rounded-2xl p-2 shadow-2xl">
            {note.isDeleted ? (
              <>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onRestore(); }} className="rounded-xl h-11 px-4 gap-3 font-bold">
                  <Undo2 className="w-4 h-4" /> Restore Note
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDeletePermanently(); }} className="rounded-xl h-11 px-4 gap-3 text-destructive font-black">
                  <Trash2 className="w-4 h-4" /> Delete Permanently
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }} className="rounded-xl h-11 px-4 gap-3 font-bold">
                  <Star className={cn("w-4 h-4", note.isFavorite && "fill-yellow-500 text-yellow-500")} />
                  {note.isFavorite ? 'Remove from Favs' : 'Add to Favorites'}
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-border my-2" />
                <div className="px-4 py-2">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Move Subject</span>
                </div>
                {folders.map((f: Folder) => (
                  <DropdownMenuItem key={f.id} onClick={(e) => { e.stopPropagation(); onMove(f.id); }} className="rounded-xl h-10 px-4">
                    <FolderIcon className="w-4 h-4 mr-3 opacity-60" /> {f.name}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onMove('none'); }} className="rounded-xl h-10 px-4">
                   Uncategorized
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-border my-2" />
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDelete(); }} className="rounded-xl h-11 px-4 gap-3 text-destructive font-black">
                  <Trash2 className="w-4 h-4" /> Move to Trash
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      
      <CardHeader className="p-7 pb-3 space-y-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-primary/10 shadow-inner">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <CardTitle className="text-xl font-black tracking-tight truncate leading-none">
              {note.title}
            </CardTitle>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="text-[9px] uppercase font-black px-2.5 py-0.5 h-5 border-border bg-secondary/50 text-muted-foreground tracking-widest">
              {currentFolder ? currentFolder.name : 'General'}
            </Badge>
            {note.isFavorite && (
              <Badge className="bg-yellow-500 text-white border-none px-2.5 py-0.5 h-5 text-[9px] uppercase font-black tracking-widest">
                <Star className="w-2.5 h-2.5 mr-1 fill-current" /> Favorite
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-7 pt-2 flex flex-col flex-1">
        <div className="flex-1 overflow-hidden relative">
          <p className="text-sm text-muted-foreground/80 leading-relaxed line-clamp-4">
            {note.content}
          </p>
          <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-card to-transparent" />
        </div>
        <div className="pt-6 flex justify-between items-center mt-auto border-t border-border/40">
          <span className="text-[10px] text-muted-foreground/60 font-black uppercase tracking-widest">
            {new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
          <div className="flex items-center text-primary font-black text-[10px] uppercase tracking-widest group-hover:gap-2 transition-all">
            Read Note <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
