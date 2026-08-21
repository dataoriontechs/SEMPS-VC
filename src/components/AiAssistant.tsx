import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../types';
import { MessageSquare, Send, Sparkles, AlertCircle, Bot, User } from 'lucide-react';

export default function AiAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'msg-welcome',
      sender: 'assistant',
      text: 'Olá! Meu nome é Vera, sou a sua Assistente Virtual da SEMPS Vera Cruz/BA. Estou aqui para tirar suas dúvidas sobre assistência social, notícias da plataforma, benefícios municipais e programas disponíveis. Como posso lhe ajudar hoje?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const chatEndRef = useRef<HTMLDivElement>(null);

  const suggestionQuestions = [
    'Como posso agendar o CadÚnico?',
    'Quais documentos preciso levar para o CRAS?',
    'Como funciona o Bolsa Família Municipal?',
    'Como me inscrevo nas oficinas de capacitação?'
  ];

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Client-side fallback responder in case of network disruptions
  const getClientFallbackResponse = (userText: string): string => {
    const text = userText.toLowerCase();

    if (text.includes('cadunico') || text.includes('cadúnico') || text.includes('agendar') || text.includes('agendamento')) {
      return "Para agendar seu atendimento no CadÚnico, acesse o menu 'Agendar CadÚnico' aqui na plataforma, escolha o CRAS mais próximo (Mar Grande ou Barra do Gil) e selecione o melhor dia e horário. Não se esqueça de levar RG, CPF, Carteira de Trabalho, Comprovante de Residência recente e Certidão de Nascimento dos filhos.";
    }

    if (text.includes('documento') || text.includes('documentos') || text.includes('levar')) {
      return "Documentos necessários para o CRAS e CadÚnico:\n• RG e CPF de todos da casa;\n• Carteira de Trabalho e Título de Eleitor;\n• Comprovante de Residência recente (Coelba ou Embasa);\n• Certidão de Nascimento das crianças e Declaração Escolar.";
    }

    if (text.includes('bolsa familia') || text.includes('bolsa família') || text.includes('beneficio') || text.includes('benefício') || text.includes('auxilio') || text.includes('auxílio')) {
      return "A SEMPS Vera Cruz atua na gestão do Bolsa Família e em programas municipais como o Auxílio Vera Cruz, Cesta Social e Benefícios Eventuais. Você pode consultar seu status na aba 'Consultar Benefício' digitando seu CPF.";
    }

    if (text.includes('cras') || text.includes('unidade') || text.includes('endereco') || text.includes('endereço') || text.includes('mar grande') || text.includes('barra do gil')) {
      return "Unidades da SEMPS Vera Cruz:\n• CRAS Mar Grande: Av. ACM s/n (próx. ao Posto de Saúde), seg a sex das 08h às 17h.\n• CRAS Barra do Gil: Rua da Bica nº 45, seg a sex das 08h às 17h.\n• Sede SEMPS: Praça da Matriz, Centro, das 08h às 14h.";
    }

    if (text.includes('curso') || text.includes('oficina') || text.includes('vaga') || text.includes('emprego') || text.includes('contrata')) {
      return "Você pode se inscrever gratuitamente em nossos cursos de capacitação na aba 'Cursos' ou verificar vagas de emprego abertas no comércio e serviços da ilha na aba 'Contrata Vera Cruz'.";
    }

    return "Olá! Sou a Vera, assistente da SEMPS Vera Cruz. Posso te orientar sobre agendamentos do CadÚnico, CRAS Mar Grande e Barra do Gil, Bolsa Família, cursos de capacitação e vagas de emprego. Como posso ajudar?";
  };

  // Helper function to safely extract and parse JSON even if preceded by text or wrapped in markdown
  const safeParseJSON = (rawText: string): { reply?: string; error?: string } | null => {
    if (!rawText || typeof rawText !== 'string') return null;
    const trimmed = rawText.trim();

    // 1. Direct JSON parse
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed;
      }
    } catch {
      // Continue to search for valid JSON block
    }

    // 2. Search for Markdown code blocks ```json { ... } ``` or ``` { ... } ```
    const codeBlockMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (codeBlockMatch && codeBlockMatch[1]) {
      try {
        const parsed = JSON.parse(codeBlockMatch[1].trim());
        if (typeof parsed === 'object' && parsed !== null) {
          return parsed;
        }
      } catch {
        // Continue
      }
    }

    // 3. Search for JSON object between outermost '{' and '}'
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = trimmed.substring(firstBrace, lastBrace + 1);
      try {
        const parsed = JSON.parse(candidate);
        if (typeof parsed === 'object' && parsed !== null) {
          return parsed;
        }
      } catch {
        // Continue
      }
    }

    return null;
  };

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    setError('');
    const userMessage: Message = {
      id: 'msg-' + Math.random().toString(36).substr(2, 9),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Send chat history to backend proxy
      const history = [...messages, userMessage];

      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ messages: history })
      });

      let replyText = "";
      
      // Read as raw text first to avoid 'Unexpected token' crashes
      const rawText = await response.text().catch(() => "");
      const parsedData = safeParseJSON(rawText);

      if (parsedData && parsedData.reply) {
        replyText = parsedData.reply;
      } else if (parsedData && parsedData.error) {
        console.warn("[Vera Assistant] Servidor retornou mensagem de erro:", parsedData.error);
        replyText = getClientFallbackResponse(textToSend);
      } else if (response.ok && rawText && !rawText.includes("<html") && !rawText.includes("<!DOCTYPE") && !rawText.startsWith("The page")) {
        // In case the API returned a plain text response without JSON wrapping
        replyText = rawText.trim();
      } else {
        console.warn("[Vera Assistant] Resposta recebida não é JSON válido, utilizando resposta institucional segura.");
        replyText = getClientFallbackResponse(textToSend);
      }

      if (!replyText) {
        replyText = getClientFallbackResponse(textToSend);
      }

      const replyMessage: Message = {
        id: 'msg-' + Math.random().toString(36).substr(2, 9),
        sender: 'assistant',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, replyMessage]);
    } catch (err: any) {
      console.warn("[Vera Assistant] Erro na requisição do assistente:", err);
      const fallbackText = getClientFallbackResponse(textToSend);
      setMessages((prev) => [
        ...prev,
        {
          id: 'msg-' + Math.random().toString(36).substr(2, 9),
          sender: 'assistant',
          text: fallbackText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-[32px] border border-brand-green-light shadow-xl flex flex-col h-[600px] overflow-hidden animate-fade-in">
      {/* Chat Header */}
      <div className="bg-brand-green-dark p-4 text-white flex items-center justify-between border-b border-brand-green-light">
        <div className="flex items-center gap-3">
          <div className="bg-white/10 p-2 rounded-xl text-yellow-300">
            <Sparkles className="w-5 h-5 fill-yellow-300" />
          </div>
          <div>
            <h2 className="font-display font-semibold italic text-sm">Vera • Assistente da SEMPS</h2>
            <p className="text-[10px] text-brand-cream-dark font-light">Disponível 24h • Dúvidas Institucionais</p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-brand-green/30 border border-brand-green-light/20 px-2 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider">
          <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-pulse mr-1"></span> Ativo
        </div>
      </div>

      {/* Messages List Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-brand-cream/30">
        {messages.map((msg) => {
          const isAssistant = msg.sender === 'assistant';
          return (
            <div 
              key={msg.id} 
              className={`flex gap-3 max-w-[85%] ${isAssistant ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
            >
              {/* Icon */}
              <div className={`p-2 rounded-full h-8 w-8 flex items-center justify-center shrink-0 ${isAssistant ? 'bg-brand-green-light text-brand-green-dark border border-brand-green-light' : 'bg-brand-cream text-brand-green-dark border border-brand-green-light'}`}>
                {isAssistant ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>

              {/* Balloon */}
              <div className="space-y-1">
                <div className={`p-4 rounded-2xl text-xs leading-relaxed ${isAssistant ? 'bg-white border border-brand-green-light text-brand-green-dark rounded-tl-xs shadow-xs' : 'bg-brand-green text-white rounded-tr-xs shadow-sm'}`}>
                  {msg.text}
                </div>
                <p className={`text-[9px] text-[#5a5a40]/70 font-mono ${isAssistant ? 'text-left' : 'text-right'}`}>
                  {msg.timestamp}
                </p>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex gap-3 max-w-[80%] mr-auto">
            <div className="p-2 rounded-full h-8 w-8 bg-brand-green-light text-brand-green-dark flex items-center justify-center animate-pulse border border-brand-green-light">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-brand-green-light p-4 rounded-2xl rounded-tl-xs flex items-center gap-1.5 text-xs text-[#5a5a40] font-light">
              <span>Digitando resposta</span>
              <span className="flex gap-0.5 mt-1">
                <span className="w-1 h-1 bg-brand-green rounded-full animate-bounce delay-100"></span>
                <span className="w-1 h-1 bg-brand-green rounded-full animate-bounce delay-200"></span>
                <span className="w-1 h-1 bg-brand-green rounded-full animate-bounce delay-300"></span>
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-150 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div ref={chatEndRef}></div>
      </div>

      {/* Sugeridos & Input Row */}
      <div className="p-4 bg-white border-t border-brand-green-light/40 space-y-3">
        {/* Helper suggestions questions */}
        {messages.length === 1 && (
          <div className="space-y-1">
            <p className="text-[10px] text-brand-green-dark font-bold uppercase tracking-wider">Perguntas Frequentes:</p>
            <div className="flex flex-wrap gap-1.5">
              {suggestionQuestions.map((question, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(question)}
                  className="bg-brand-cream hover:bg-brand-green-light/30 text-[10px] text-brand-green-dark border border-brand-green-light px-3 py-1.5 rounded-full transition"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Digite sua dúvida sobre os serviços da SEMPS..."
            disabled={loading}
            className="flex-1 border border-brand-green-light px-4 py-3 rounded-xl focus:outline-none focus:border-brand-green text-xs bg-brand-cream/10"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-brand-green hover:bg-brand-green-dark disabled:opacity-40 text-white p-3.5 rounded-full transition shadow-md shrink-0 flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
