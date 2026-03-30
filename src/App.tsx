import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sun, Moon, Menu, X, Plus, MessageSquare,
  Paperclip, Send, ChevronRight, FileText,
  User, Bot, CheckCircle, Clock,
  Zap, Calendar, ArrowRight,
  Search, Bell
} from 'lucide-react';

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
type Theme = 'light' | 'dark';

interface TaskCard {
  type: 'task';
  title: string;
  priority: 'High' | 'Medium' | 'Low';
  assignee: string;
  dueDate: string;
  site: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  taskCard?: TaskCard;
  isTyping?: boolean;
}

interface Conversation {
  id: string;
  title: string;
  preview: string;
  timestamp: Date;
  unread?: boolean;
}

// ─────────────────────────────────────────────
// MOCK DATA
// ─────────────────────────────────────────────
const CONVERSATIONS_TODAY: Conversation[] = [
  { id: '1', title: 'Analisi Bolletta Cliente Rossi', preview: 'Ho trovato 3 anomalie di consumo...', timestamp: new Date(), unread: true },
  { id: '2', title: 'Stato cantiere Alpha', preview: 'I lavori procedono secondo...', timestamp: new Date() },
];

const CONVERSATIONS_LAST_MONTH: Conversation[] = [
  { id: '3', title: 'Preventivo 100kWp', preview: 'Il preventivo include 240 pannelli...', timestamp: new Date() },
  { id: '4', title: 'Report Manutenzione Q3', preview: 'Efficienza media impianti: 94%...', timestamp: new Date() },
  { id: '5', title: 'Analisi Producibilità Sito B', preview: 'Stima annua: 180 MWh...', timestamp: new Date() },
];

const DEMO_MESSAGES: Message[] = [
  {
    id: 'm1',
    role: 'user',
    content: "Analizza l'email del cliente Rossi e crea un task di sopralluogo.",
    timestamp: new Date(Date.now() - 120000),
  },
  {
    id: 'm2',
    role: 'assistant',
    content: "Ho analizzato l'email del cliente Rossi. L'impianto da 20kWp mostra una riduzione di produzione del 18% rispetto alla baseline. Ho identificato la necessità di un sopralluogo urgente. Ecco il task suggerito:",
    timestamp: new Date(Date.now() - 90000),
    taskCard: {
      type: 'task',
      title: 'Sopralluogo Impianto Rossi',
      priority: 'High',
      assignee: 'Filippo Marini',
      dueDate: '2 Apr 2026',
      site: 'Via Roma 14, Milano',
    },
  },
  {
    id: 'm3',
    role: 'user',
    content: 'Perfetto, quali sono le possibili cause della riduzione?',
    timestamp: new Date(Date.now() - 60000),
  },
  {
    id: 'm4',
    role: 'assistant',
    content: 'Basandomi sui dati di monitoraggio, ho individuato **3 cause probabili**:\n\n1. **Ombreggiamento parziale** — Possibile crescita di vegetazione sul lato Sud-Est (mese di marzo)\n2. **Degrado moduli** — 2 stringhe mostrano Voc inferiore del 6% rispetto ai valori nominali\n3. **Malfunzionamento inverter** — L\'inverter #2 ha registrato 14 fault nelle ultime 48h\n\nTi consiglio di prioritizzare il controllo dell\'inverter, essendo la causa più critica.',
    timestamp: new Date(Date.now() - 30000),
  },
];

const QUICK_ACTIONS = [
  { icon: '📄', label: 'Analizza bolletta', sublabel: 'Carica un PDF', color: 'blue' },
  { icon: '👷', label: 'Task di Filippo', sublabel: 'Mostra lista attività', color: 'purple' },
  { icon: '📝', label: 'Genera preventivo', sublabel: '50kW impianto', color: 'green' },
  { icon: '📊', label: 'Report producibilità', sublabel: 'Analisi mensile', color: 'orange' },
];

// ─────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────

function PriorityBadge({ priority }: { priority: TaskCard['priority'] }) {
  const map = {
    High: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
    Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
    Low: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',
  };
  const dotMap = {
    High: 'bg-red-500',
    Medium: 'bg-amber-500',
    Low: 'bg-green-500',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${map[priority]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotMap[priority]}`} />
      {priority}
    </span>
  );
}

function TaskCardComponent({ card, isDark }: { card: TaskCard; isDark: boolean }) {
  const [approved, setApproved] = useState(false);
  return (
    <div className={`mt-3 rounded-2xl border overflow-hidden ${
      isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
    } shadow-sm`}>
      <div className="h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wider mb-1 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
              Task Suggerito
            </p>
            <h4 className={`font-semibold text-base leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {card.title}
            </h4>
          </div>
          <PriorityBadge priority={card.priority} />
        </div>

        <div className={`space-y-2 text-sm mb-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          <div className="flex items-center gap-2">
            <User size={13} className={isDark ? 'text-slate-500' : 'text-slate-400'} />
            <span>{card.assignee}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar size={13} className={isDark ? 'text-slate-500' : 'text-slate-400'} />
            <span>Scadenza: {card.dueDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={13} className={isDark ? 'text-slate-500' : 'text-slate-400'} />
            <span>{card.site}</span>
          </div>
        </div>

        <button
          onClick={() => setApproved(true)}
          className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
            approved
              ? 'bg-green-500 text-white cursor-default'
              : 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white shadow-sm'
          }`}
        >
          <CheckCircle size={16} />
          {approved ? `Assegnato a ${card.assignee}` : 'Approva e Assegna'}
        </button>
      </div>
    </div>
  );
}

function MessageContent({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (!line.trim()) return <br key={i} />;
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} className="leading-relaxed">
            {parts.map((part, j) =>
              part.startsWith('**') && part.endsWith('**')
                ? <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>
                : <span key={j}>{part}</span>
            )}
          </p>
        );
      })}
    </div>
  );
}

function TypingIndicator({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex items-end gap-3 animate-slide-in-left">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
        <Bot size={16} className={isDark ? 'text-blue-400' : 'text-blue-600'} />
      </div>
      <div className={`px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm ${isDark ? 'bg-slate-800' : 'bg-white border border-slate-200'}`}>
        <div className="flex items-center gap-1">
          <span className="typing-dot w-2 h-2 rounded-full block bg-slate-400" />
          <span className="typing-dot w-2 h-2 rounded-full block bg-slate-400" />
          <span className="typing-dot w-2 h-2 rounded-full block bg-slate-400" />
        </div>
      </div>
    </div>
  );
}

function ChatMessage({ message, isDark }: { message: Message; isDark: boolean }) {
  const isUser = message.role === 'user';
  const time = message.timestamp.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

  if (isUser) {
    return (
      <div className="flex justify-end animate-slide-in-right">
        <div className="max-w-[78%] md:max-w-[60%]">
          <div className="bg-blue-600 text-white px-4 py-3 rounded-2xl rounded-br-sm shadow-sm">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
          </div>
          <p className={`text-right text-xs mt-1 ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>{time}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-end gap-3 animate-slide-in-left">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mb-5 ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
        <Bot size={16} className={isDark ? 'text-blue-400' : 'text-blue-600'} />
      </div>
      <div className="max-w-[78%] md:max-w-[65%]">
        <div className={`px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm text-sm ${
          isDark ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800 border border-slate-200/80'
        }`}>
          <MessageContent content={message.content} />
          {message.taskCard && <TaskCardComponent card={message.taskCard} isDark={isDark} />}
        </div>
        <p className={`text-xs mt-1 ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>{time}</p>
      </div>
    </div>
  );
}

function ConversationItem({
  conv, active, isDark, onClick,
}: {
  conv: Conversation; active: boolean; isDark: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2.5 rounded-xl transition-all duration-150 ${
        active
          ? isDark ? 'bg-blue-600/20 text-white' : 'bg-blue-50 text-blue-900'
          : isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-50 text-slate-700'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <MessageSquare size={15} className={`mt-0.5 flex-shrink-0 ${active ? 'text-blue-500' : isDark ? 'text-slate-600' : 'text-slate-400'}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-medium truncate flex-1">{conv.title}</p>
            {conv.unread && <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />}
          </div>
          <p className={`text-xs truncate mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{conv.preview}</p>
        </div>
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────
export default function App() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isDark = theme === 'dark';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  };

  const openConversation = useCallback((id: string) => {
    setActiveConv(id);
    setSidebarOpen(false);
    if (id === '1') {
      setMessages(DEMO_MESSAGES);
    } else {
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: 'Ciao! Come posso aiutarti con questa analisi?',
        timestamp: new Date(),
      }]);
    }
  }, []);

  const startNewChat = useCallback(() => {
    setActiveConv(null);
    setMessages([]);
    setSidebarOpen(false);
    setAttachedFile(null);
    setInputValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  }, []);

  const handleSend = useCallback(() => {
    const text = inputValue.trim();
    if (!text && !attachedFile) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: attachedFile ? `${text}${text ? '\n' : ''}📎 ${attachedFile}` : text,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setAttachedFile(null);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    if (!activeConv) setActiveConv('new');

    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Sto elaborando la tua richiesta. Ho analizzato i dati disponibili e posso fornirti un'analisi dettagliata. Vuoi che proceda con la generazione del report completo?",
        timestamp: new Date(),
      }]);
    }, 1800);
  }, [inputValue, attachedFile, activeConv]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleQuickAction = (action: typeof QUICK_ACTIONS[0]) => {
    setInputValue(action.label + ': ' + action.sublabel);
    textareaRef.current?.focus();
  };

  const handleFileAttach = () => {
    setAttachedFile('planimetria_rossi.pdf');
  };

  // ─── SIDEBAR ───────────────────────────────
  const SidebarContent = () => (
    <div className={`flex flex-col h-full ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <div className={`px-4 pt-6 pb-4 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md">
              <Zap size={17} className="text-white" />
            </div>
            <div>
              <h1 className={`text-sm font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>AziendaOS AI</h1>
              <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Solar ERP Intelligence</p>
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-white text-xs font-bold shadow select-none">
            DG
          </div>
        </div>

        <button
          onClick={startNewChat}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-semibold transition-all duration-150 shadow-sm"
        >
          <Plus size={16} />
          Nuova Analisi / Chat
        </button>
      </div>

      {/* Search */}
      <div className={`px-4 py-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
        <div className={`flex items-center gap-2 px-3 py-2 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Search size={14} className={isDark ? 'text-slate-500' : 'text-slate-400'} />
          <input
            type="text"
            placeholder="Cerca conversazioni..."
            className={`flex-1 bg-transparent text-sm outline-none ${isDark ? 'text-slate-300 placeholder-slate-600' : 'text-slate-700 placeholder-slate-400'}`}
          />
        </div>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        <div>
          <p className={`text-xs font-semibold uppercase tracking-wider px-2 mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Oggi</p>
          <div className="space-y-0.5">
            {CONVERSATIONS_TODAY.map(c => (
              <ConversationItem key={c.id} conv={c} active={activeConv === c.id} isDark={isDark} onClick={() => openConversation(c.id)} />
            ))}
          </div>
        </div>
        <div>
          <p className={`text-xs font-semibold uppercase tracking-wider px-2 mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Mese Scorso</p>
          <div className="space-y-0.5">
            {CONVERSATIONS_LAST_MONTH.map(c => (
              <ConversationItem key={c.id} conv={c} active={activeConv === c.id} isDark={isDark} onClick={() => openConversation(c.id)} />
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className={`px-4 py-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
        <button
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all duration-150 text-sm font-medium ${
            isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-200' : 'hover:bg-slate-50 text-slate-500 hover:text-slate-700'
          }`}
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
          {isDark ? 'Modalità Chiara' : 'Modalità Scura'}
        </button>
      </div>
    </div>
  );

  // ─── WELCOME STATE ─────────────────────────
  const WelcomeState = () => (
    <div className="flex-1 flex flex-col items-center justify-center px-5 pb-6">
      <div className="w-full max-w-lg text-center mb-8 animate-fade-in-up">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg mx-auto mb-5">
          <Zap size={28} className="text-white" />
        </div>
        <h2 className={`text-2xl md:text-3xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Ciao Direttore,
        </h2>
        <p className={`text-lg font-light ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          come posso aiutarti oggi?
        </p>
      </div>

      <div className="w-full max-w-lg grid grid-cols-2 gap-3 animate-fade-in-up">
        {QUICK_ACTIONS.map((action, i) => (
          <button
            key={i}
            onClick={() => handleQuickAction(action)}
            className={`group flex flex-col items-start gap-2.5 p-4 rounded-2xl border text-left transition-all duration-200 active:scale-[0.97] ${
              isDark
                ? 'bg-slate-900 border-slate-800 hover:bg-slate-800 hover:border-slate-700'
                : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-sm'
            }`}
          >
            <span className="text-2xl leading-none">{action.icon}</span>
            <div className="flex-1">
              <p className={`text-sm font-semibold leading-snug ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{action.label}</p>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{action.sublabel}</p>
            </div>
            <ArrowRight size={14} className={`opacity-0 group-hover:opacity-100 transition-opacity ml-auto ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
          </button>
        ))}
      </div>
    </div>
  );

  // ─── CHAT AREA ─────────────────────────────
  const ChatArea = () => (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {messages.map(msg => (
          <ChatMessage key={msg.id} message={msg} isDark={isDark} />
        ))}
        {isTyping && <TypingIndicator isDark={isDark} />}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );

  // ─── INPUT AREA ────────────────────────────
  const InputArea = () => (
    <div className={`flex-shrink-0 border-t px-4 pt-3 pb-4 md:pb-5 ${
      isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'
    }`}>
      <div className="max-w-2xl mx-auto">
        {attachedFile && (
          <div className="mb-2">
            <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
              isDark ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30' : 'bg-blue-50 text-blue-600 border border-blue-200'
            }`}>
              <FileText size={12} />
              <span>{attachedFile}</span>
              <button onClick={() => setAttachedFile(null)} className="ml-0.5 hover:opacity-60 transition-opacity">
                <X size={11} />
              </button>
            </div>
          </div>
        )}

        <div className={`flex items-end gap-2 rounded-2xl border px-3 py-2.5 transition-all duration-200 ${
          isDark
            ? 'bg-slate-800 border-slate-700 focus-within:border-blue-500/50'
            : 'bg-slate-50 border-slate-200 focus-within:border-blue-400/50 focus-within:bg-white shadow-sm'
        }`}>
          <button
            onClick={handleFileAttach}
            className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-150 active:scale-90 ${
              isDark ? 'text-slate-500 hover:text-slate-300 hover:bg-slate-700' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-200'
            }`}
            title="Allega file"
          >
            <Paperclip size={18} />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={inputValue}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder="Scrivi un messaggio..."
            className={`flex-1 text-sm leading-relaxed py-0.5 max-h-28 bg-transparent resize-none outline-none ${
              isDark ? 'text-slate-100 placeholder-slate-500' : 'text-slate-800 placeholder-slate-400'
            }`}
          />

          <button
            onClick={handleSend}
            disabled={!inputValue.trim() && !attachedFile}
            className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-xl transition-all duration-150 active:scale-90 ${
              inputValue.trim() || attachedFile
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                : isDark ? 'bg-slate-700 text-slate-600 cursor-not-allowed' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Send size={15} />
          </button>
        </div>

        <p className={`text-center text-xs mt-2 ${isDark ? 'text-slate-700' : 'text-slate-400'}`}>
          AziendaOS AI può commettere errori. Verifica sempre le informazioni critiche.
        </p>
      </div>
    </div>
  );

  const allConvs = CONVERSATIONS_TODAY.concat(CONVERSATIONS_LAST_MONTH);
  const activeTitle = allConvs.find(c => c.id === activeConv)?.title || 'Nuova Chat';

  // ─── RENDER ────────────────────────────────
  return (
    <div className={`flex h-screen w-screen overflow-hidden ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>

      {/* Desktop sidebar */}
      <aside className={`hidden md:flex flex-col w-[260px] lg:w-[280px] flex-shrink-0 border-r ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <>
          <div
            className="md:hidden fixed inset-0 z-40 bg-black/60 overlay-enter"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="md:hidden fixed inset-y-0 left-0 z-50 w-[280px] shadow-2xl sidebar-enter">
            <SidebarContent />
          </div>
        </>
      )}

      {/* Main */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className={`flex-shrink-0 flex items-center justify-between px-4 h-14 border-b ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className={`md:hidden w-9 h-9 flex items-center justify-center rounded-xl transition-all active:scale-90 ${
                isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              <Menu size={20} />
            </button>

            {activeConv ? (
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  onClick={startNewChat}
                  className={`text-xs font-medium hidden md:block flex-shrink-0 transition-colors ${
                    isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Chat
                </button>
                <ChevronRight size={12} className={`hidden md:block flex-shrink-0 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                <span className={`text-sm font-semibold truncate max-w-[180px] md:max-w-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {activeTitle}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 md:hidden">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                  <Zap size={12} className="text-white" />
                </div>
                <span className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>AziendaOS AI</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button className={`w-9 h-9 flex items-center justify-center rounded-xl relative transition-all active:scale-90 ${
              isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'
            }`}>
              <Bell size={18} />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-500" />
            </button>

            <button
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className={`hidden md:flex w-9 h-9 items-center justify-center rounded-xl transition-all active:scale-90 ${
                isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-white text-xs font-bold cursor-pointer select-none">
              DG
            </div>
          </div>
        </header>

        {/* Body */}
        <div className={`flex-1 flex flex-col overflow-hidden ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
          {activeConv || messages.length > 0 ? <ChatArea /> : <WelcomeState />}
        </div>

        <InputArea />
      </main>
    </div>
  );
}
