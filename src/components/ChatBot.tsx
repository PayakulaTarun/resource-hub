import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => crypto.randomUUID());
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const generateFallbackResponse = (message: string) => {
    const responses = {
      greeting: "Hello! I'm your AI study assistant. How can I help you with your studies today?",
      dataStructures: "Data structures are ways of organizing and storing data efficiently. Common types include arrays, linked lists, stacks, queues, trees, and hash tables. Each has different time complexities for operations like insertion, deletion, and search.",
      algorithms: "Algorithms are step-by-step procedures for solving problems. Key concepts include time complexity (Big O notation), space complexity, and algorithm design paradigms like divide-and-conquer, dynamic programming, and greedy algorithms.",
      interview: "For interview preparation, focus on: 1) Practice coding problems daily, 2) Understand data structures and algorithms, 3) Practice system design, 4) Prepare behavioral questions, 5) Mock interviews with peers or mentors.",
      study: "Effective study strategies include: 1) Active recall and spaced repetition, 2) Breaking topics into smaller chunks, 3) Teaching concepts to others, 4) Regular practice and application, 5) Taking breaks and maintaining work-life balance.",
      default: "I understand you're asking about studies. While I'm having connectivity issues, I recommend checking our resource library, asking questions in the forum, or booking a session with a mentor for personalized help."
    };

    const lowerMessage = message.toLowerCase();
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) return responses.greeting;
    if (lowerMessage.includes('data structure')) return responses.dataStructures;
    if (lowerMessage.includes('algorithm')) return responses.algorithms;
    if (lowerMessage.includes('interview')) return responses.interview;
    if (lowerMessage.includes('study') || lowerMessage.includes('learn')) return responses.study;
    return responses.default;
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("chat-deepseek", {
        body: { message: userMessage, sessionId }
      });

      if (error) throw error;

      setMessages(prev => [...prev, { role: "assistant", content: data.message }]);
    } catch (error) {
      console.warn('AI service unavailable, using fallback:', error);
      // Use fallback response
      const fallbackResponse = generateFallbackResponse(userMessage);
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: fallbackResponse
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-elegant hover:scale-110 transition-transform"
        size="icon"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 w-96 h-[500px] shadow-elegant flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b">
        <CardTitle className="text-lg font-semibold">AI Study Assistant</CardTitle>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(false)}
          className="h-8 w-8"
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-muted-foreground py-8">
                <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm mb-4">Start a conversation with your AI study assistant</p>
                <div className="space-y-2 text-xs">
                  <p className="font-medium">Try asking:</p>
                  <div className="space-y-1">
                    <p>• "Explain data structures"</p>
                    <p>• "Help me prepare for interviews"</p>
                    <p>• "Summarize my notes"</p>
                    <p>• "Create a study plan"</p>
                  </div>
                </div>
              </div>
            )}
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-lg px-4 py-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        <div className="p-4 border-t">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything..."
              disabled={loading}
            />
            <Button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              size="icon"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ChatBot;