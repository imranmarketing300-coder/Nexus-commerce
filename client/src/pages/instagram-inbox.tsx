import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Send, Search, MoreHorizontal, Heart, MessageSquare } from "lucide-react";
import { SiInstagram } from "react-icons/si";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

interface InstagramDM {
  id: string;
  userName: string;
  userHandle: string;
  userAvatar?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  isVerified: boolean;
}

interface InstagramMessage {
  id: string;
  content: string;
  senderType: "user" | "business";
  timestamp: string;
  isLiked?: boolean;
}

export default function InstagramInbox() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");

  const { data: conversations, isLoading } = useQuery<InstagramDM[]>({
    queryKey: ["/api/instagram/dm/conversations"],
  });

  const { data: messages } = useQuery<InstagramMessage[]>({
    queryKey: ["/api/instagram/dm/messages", selectedId],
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
      <div className="flex items-center justify-center h-64" data-testid="loading-instagram-inbox">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="page-instagram-inbox">
      <div className="flex items-center gap-3">
        <SiInstagram className="w-6 h-6 text-pink-500" />
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Instagram DMs</h1>
          <p className="text-muted-foreground">Manage Instagram Direct Message conversations</p>
        </div>
      </div>

      <div className="flex h-[calc(100vh-14rem)] rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="w-80 border-r border-border flex flex-col">
          <div className="p-4 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search DMs..." 
                className="pl-9 bg-secondary/50 border-0" 
                data-testid="input-search-dm"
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
                    "flex items-start gap-3 p-4 text-left transition-all hover:bg-pink-50 dark:hover:bg-pink-900/20",
                    selectedId === conv.id ? "bg-pink-100 dark:bg-pink-900/30 border-l-4 border-l-pink-500" : "border-l-4 border-l-transparent"
                  )}
                  data-testid={`dm-${conv.id}`}
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500 p-0.5">
                    <div className="w-full h-full rounded-full bg-card flex items-center justify-center text-pink-600 font-bold text-sm">
                      {conv.userName.charAt(0)}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-sm truncate">{conv.userName}</span>
                      {conv.isVerified && (
                        <svg className="w-3 h-3 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                        </svg>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">@{conv.userHandle}</div>
                    <div className="text-xs text-muted-foreground truncate mt-1">{conv.lastMessage}</div>
                  </div>
                  {conv.unreadCount > 0 && (
                    <Badge className="bg-pink-500 text-white text-xs">{conv.unreadCount}</Badge>
                  )}
                </button>
              ))}
              {(!conversations || conversations.length === 0) && (
                <div className="p-8 text-center text-muted-foreground text-sm" data-testid="text-no-dms">
                  <MessageSquare className="w-12 h-12 mx-auto opacity-20 mb-2" />
                  No Instagram DMs
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {selectedId && selectedConversation ? (
          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500 p-0.5">
                  <div className="w-full h-full rounded-full bg-card flex items-center justify-center text-pink-600 font-bold text-sm">
                    {selectedConversation.userName.charAt(0)}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <h3 className="font-semibold">{selectedConversation.userName}</h3>
                    {selectedConversation.isVerified && (
                      <svg className="w-4 h-4 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                      </svg>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">@{selectedConversation.userHandle}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
              </div>
            </div>

            <ScrollArea className="flex-1 p-4 bg-secondary/10">
              <div className="space-y-4">
                {messages?.map((msg) => {
                  const isMe = msg.senderType === "business";
                  return (
                    <div key={msg.id} className="flex flex-col">
                      <div
                        className={cn(
                          "flex w-max max-w-[75%] flex-col gap-2 rounded-2xl px-4 py-3 text-sm shadow-sm",
                          isMe
                            ? "ml-auto bg-gradient-to-r from-pink-500 to-purple-500 text-white rounded-br-none"
                            : "bg-card border border-border rounded-bl-none"
                        )}
                      >
                        {msg.content}
                        <div className="flex items-center gap-2">
                          <span className={cn("text-[10px] opacity-70", isMe ? "text-white" : "text-muted-foreground")}>
                            {msg.timestamp}
                          </span>
                          {msg.isLiked && <Heart className="w-3 h-3 text-red-500 fill-red-500" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Input
                  placeholder="Message..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyPress}
                  className="flex-1"
                  data-testid="input-message"
                />
                <Button 
                  onClick={handleSend} 
                  disabled={!inputText.trim()} 
                  className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
                  data-testid="button-send"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground" data-testid="text-select-dm">
            <div className="text-center">
              <SiInstagram className="w-16 h-16 mx-auto opacity-20 mb-4" />
              <p>Select a conversation to view messages</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
