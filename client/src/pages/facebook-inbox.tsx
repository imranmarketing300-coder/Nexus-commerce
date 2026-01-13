import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Send, Search, MoreHorizontal, Phone, Video, MessageSquare } from "lucide-react";
import { SiFacebook } from "react-icons/si";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

interface MessengerConversation {
  id: string;
  userName: string;
  userAvatar?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  isOnline: boolean;
}

interface MessengerMessage {
  id: string;
  content: string;
  senderType: "user" | "page";
  timestamp: string;
}

export default function FacebookInbox() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");

  const { data: conversations, isLoading } = useQuery<MessengerConversation[]>({
    queryKey: ["/api/facebook/messenger/conversations"],
  });

  const { data: messages } = useQuery<MessengerMessage[]>({
    queryKey: ["/api/facebook/messenger/messages", selectedId],
    enabled: !!selectedId,
  });

  const selectedConversation = conversations?.find(c => c.id === selectedId);

  const handleSend = () => {
    if (!selectedId || !inputText.trim()) return;
    setInputText("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="loading-facebook-inbox">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="page-facebook-inbox">
      <div className="flex items-center gap-3">
        <SiFacebook className="w-6 h-6 text-blue-500" />
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Messenger Inbox</h1>
          <p className="text-muted-foreground">Manage Facebook Messenger conversations</p>
        </div>
      </div>

      <div className="flex h-[calc(100vh-14rem)] rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="w-80 border-r border-border flex flex-col">
          <div className="p-4 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search Messenger..." 
                className="pl-9 bg-secondary/50 border-0" 
                data-testid="input-search-messenger"
              />
            </div>
          </div>
          <ScrollArea className="flex-1">
            <div className="flex flex-col">
              {conversations?.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  className={cn(
                    "flex items-start gap-3 p-4 text-left transition-all hover:bg-blue-50 dark:hover:bg-blue-900/20",
                    selectedId === conv.id ? "bg-blue-100 dark:bg-blue-900/30 border-l-4 border-l-blue-500" : "border-l-4 border-l-transparent"
                  )}
                  data-testid={`conversation-${conv.id}`}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 font-bold">
                      {conv.userName.charAt(0)}
                    </div>
                    {conv.isOnline && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-card"></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm truncate">{conv.userName}</span>
                      <span className="text-xs text-muted-foreground">{conv.lastMessageTime}</span>
                    </div>
                    <div className="text-xs text-muted-foreground truncate">{conv.lastMessage}</div>
                  </div>
                  {conv.unreadCount > 0 && (
                    <Badge className="bg-blue-500 text-white text-xs">{conv.unreadCount}</Badge>
                  )}
                </button>
              ))}
              {(!conversations || conversations.length === 0) && (
                <div className="p-8 text-center text-muted-foreground text-sm" data-testid="text-no-conversations">
                  <MessageSquare className="w-12 h-12 mx-auto opacity-20 mb-2" />
                  No Messenger conversations
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {selectedId && selectedConversation ? (
          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 font-bold">
                    {selectedConversation.userName.charAt(0)}
                  </div>
                  {selectedConversation.isOnline && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-card"></div>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold">{selectedConversation.userName}</h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedConversation.isOnline ? "Active now" : "Offline"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon"><Phone className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon"><Video className="h-4 w-4" /></Button>
                <Separator orientation="vertical" className="h-6 mx-2" />
                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
              </div>
            </div>

            <ScrollArea className="flex-1 p-4 bg-secondary/10">
              <div className="space-y-4">
                {messages?.map((msg) => {
                  const isMe = msg.senderType === "page";
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex w-max max-w-[75%] flex-col gap-2 rounded-2xl px-4 py-3 text-sm shadow-sm",
                        isMe
                          ? "ml-auto bg-blue-500 text-white rounded-br-none"
                          : "bg-card border border-border rounded-bl-none"
                      )}
                    >
                      {msg.content}
                      <span className={cn("text-[10px] opacity-70", isMe ? "text-white" : "text-muted-foreground")}>
                        {msg.timestamp}
                      </span>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyPress}
                  className="flex-1"
                  data-testid="input-message"
                />
                <Button onClick={handleSend} disabled={!inputText.trim()} data-testid="button-send">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground" data-testid="text-select-conversation">
            <div className="text-center">
              <SiFacebook className="w-16 h-16 mx-auto opacity-20 mb-4" />
              <p>Select a conversation to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
