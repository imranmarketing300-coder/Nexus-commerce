import { useState } from "react";
import { useConversations, useMessages, useSendMessage } from "@/hooks/use-conversations";
import { useUser } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Send, Search, User, MoreHorizontal, Phone, Video, MessageSquare } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

export default function Inbox() {
  const { data: user } = useUser();
  const { data: conversations, isLoading } = useConversations();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data: messages } = useMessages(selectedId || 0);
  const { mutate: sendMessage, isPending: isSending } = useSendMessage();
  const [inputText, setInputText] = useState("");

  const selectedConversation = conversations?.find(c => c.id === selectedId);

  const handleSend = () => {
    if (!selectedId || !inputText.trim()) return;
    sendMessage({ conversationId: selectedId, content: inputText });
    setInputText("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (isLoading) return <div>Loading inbox...</div>;

  return (
    <div className="flex h-[calc(100vh-8rem)] rounded-xl border border-border bg-card overflow-hidden shadow-sm animate-enter">
      {/* List */}
      <div className="w-80 border-r border-border flex flex-col">
        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search messages..." className="pl-9 bg-secondary/50 border-0" />
          </div>
        </div>
        <ScrollArea className="flex-1">
          <div className="flex flex-col">
            {conversations?.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setSelectedId(conv.id)}
                className={cn(
                  "flex flex-col items-start gap-2 p-4 text-left transition-all hover:bg-secondary/50",
                  selectedId === conv.id ? "bg-secondary border-l-4 border-l-primary" : "border-l-4 border-l-transparent"
                )}
              >
                <div className="flex w-full flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <div className="font-semibold text-sm">{conv.customerName}</div>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {conv.createdAt && format(new Date(conv.createdAt), "h:mm a")}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground line-clamp-2">
                    {conv.status} • {conv.channel}
                  </div>
                </div>
              </button>
            ))}
            {conversations?.length === 0 && (
              <div className="p-8 text-center text-muted-foreground text-sm">
                No active conversations
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Chat */}
      {selectedId && selectedConversation ? (
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                {selectedConversation.customerName.charAt(0)}
              </div>
              <div>
                <h3 className="font-semibold">{selectedConversation.customerName}</h3>
                <p className="text-xs text-muted-foreground capitalize">{selectedConversation.channel}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon"><Phone className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon"><Video className="h-4 w-4" /></Button>
              <Separator orientation="vertical" className="h-6 mx-2" />
              <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
            </div>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4 bg-secondary/10">
            <div className="space-y-4">
              {messages?.map((msg) => {
                const isMe = msg.senderType === "agent";
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex w-max max-w-[75%] flex-col gap-2 rounded-2xl px-4 py-3 text-sm shadow-sm",
                      isMe
                        ? "ml-auto bg-primary text-primary-foreground rounded-br-none"
                        : "bg-card border border-border rounded-bl-none"
                    )}
                  >
                    {msg.content}
                    <span className={cn("text-[10px] opacity-70", isMe ? "text-primary-foreground" : "text-muted-foreground")}>
                      {msg.createdAt && format(new Date(msg.createdAt), "h:mm a")}
                    </span>
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          {/* Input */}
          <div className="p-4 border-t border-border bg-card">
            <div className="flex gap-2">
              <Input
                placeholder="Type your message..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyPress}
                className="flex-1 rounded-full px-4 border-border focus:ring-primary/20"
              />
              <Button 
                onClick={handleSend} 
                disabled={isSending || !inputText.trim()}
                className="rounded-full w-10 h-10 p-0 bg-primary shadow-lg shadow-primary/25 hover:shadow-primary/40"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <div className="text-center space-y-2">
            <MessageSquare className="w-12 h-12 mx-auto opacity-20" />
            <p>Select a conversation to start messaging</p>
          </div>
        </div>
      )}
    </div>
  );
}
