import { useState } from "react";
import { useConversations, useMessages, useSendMessage } from "@/hooks/use-conversations";
import { useUser } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow } from "date-fns";
import { Send, Search, MoreHorizontal, MessageSquare, Check, Plus, Paperclip, Smile, Image, Mic, Tag, User, Package, CreditCard, Star, TrendingUp, Clock, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { SiWhatsapp, SiInstagram, SiMessenger } from "react-icons/si";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const channelIcons: Record<string, any> = {
  whatsapp: SiWhatsapp,
  instagram: SiInstagram,
  messenger: SiMessenger,
  live_chat: MessageSquare,
};

const channelColors: Record<string, string> = {
  whatsapp: "#25D366",
  instagram: "#E4405F",
  messenger: "#0084FF",
  live_chat: "#00916E",
};

export default function Inbox() {
  const { data: user } = useUser();
  const { data: conversations, isLoading } = useConversations();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data: messages } = useMessages(selectedId || 0);
  const { mutate: sendMessage, isPending: isSending } = useSendMessage();
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [replyMode, setReplyMode] = useState<"reply" | "note">("reply");

  const selectedConversation = conversations?.find(c => c.id === selectedId);

  const filteredConversations = conversations?.filter(conv => 
    conv.customerName.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center space-y-2">
          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto"></div>
          <p className="text-muted-foreground">Loading inbox...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-background overflow-hidden animate-enter" data-testid="page-inbox">
      {/* LEFT: Tickets Panel */}
      <div className="w-72 border-r border-border flex flex-col bg-secondary/30" data-testid="panel-tickets">
        <div className="p-3 border-b border-border bg-card">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-secondary/50 text-sm cursor-pointer hover:bg-secondary">
              <span className="font-medium">My Tickets</span>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
            <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 text-xs px-2">
              {conversations?.length || 0}
            </Badge>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input 
              placeholder="Search conversations..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-8 text-xs bg-secondary/50 border-border rounded-full"
              data-testid="input-search-conversations"
            />
          </div>
        </div>
        
        <ScrollArea className="flex-1">
          <div className="py-1">
            {filteredConversations?.map((conv) => {
              const ChannelIcon = channelIcons[conv.channel] || MessageSquare;
              const isActive = selectedId === conv.id;
              return (
                <button
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-all border-l-3",
                    isActive 
                      ? "bg-blue-50 dark:bg-blue-900/20 border-l-blue-500" 
                      : "hover:bg-secondary/50 border-l-transparent"
                  )}
                  data-testid={`ticket-${conv.id}`}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center text-white text-xs font-semibold shrink-0">
                    {conv.customerName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="font-semibold text-xs truncate">{conv.customerName}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {conv.createdAt ? formatDistanceToNow(new Date(conv.createdAt), { addSuffix: false }) : ""}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      Hi, I want to see my last order.
                    </p>
                  </div>
                  <ChannelIcon className="w-3.5 h-3.5 shrink-0" style={{ color: channelColors[conv.channel] }} />
                </button>
              );
            })}
            {filteredConversations?.length === 0 && (
              <div className="p-8 text-center text-muted-foreground text-xs">
                No conversations found
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* MIDDLE: Chat Panel */}
      {selectedId && selectedConversation ? (
        <div className="flex-1 flex flex-col min-w-0 border-r border-border" data-testid="panel-chat">
          {/* Chat Header */}
          <div className="px-4 py-2.5 border-b border-border bg-card flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-[10px] px-2 py-0.5 font-medium">
                {selectedConversation.status === "open" ? "Open" : selectedConversation.status}
              </Badge>
              <div className="flex items-center gap-1.5">
                <Badge variant="secondary" className="text-[10px] px-2 py-0.5">Payment</Badge>
                <Badge variant="secondary" className="text-[10px] px-2 py-0.5">VIP</Badge>
                <button className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground px-2 py-0.5 rounded border border-dashed border-border">
                  <Plus className="w-2.5 h-2.5" /> Add
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select defaultValue="you">
                <SelectTrigger className="h-7 text-xs w-24 rounded-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="you">You</SelectItem>
                  <SelectItem value="agent1">Agent 1</SelectItem>
                  <SelectItem value="agent2">Agent 2</SelectItem>
                </SelectContent>
              </Select>
              <Button size="sm" className="h-7 text-xs rounded-full bg-green-500 hover:bg-green-600 text-white px-4" data-testid="button-resolve">
                <Check className="w-3 h-3 mr-1" /> Resolve
              </Button>
            </div>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4 bg-secondary/20">
            <div className="space-y-3 max-w-2xl mx-auto">
              {messages?.length === 0 && (
                <div className="text-center py-8">
                  <MessageSquare className="w-10 h-10 mx-auto text-muted-foreground/30 mb-2" />
                  <p className="text-xs text-muted-foreground">No messages yet</p>
                </div>
              )}
              {messages?.map((msg) => {
                const isCustomer = msg.senderType === "customer";
                const isBot = msg.senderType === "bot";
                const isAgent = msg.senderType === "agent";
                return (
                  <div
                    key={msg.id}
                    className={cn("flex", isCustomer ? "justify-end" : "justify-start")}
                    data-testid={`message-${msg.id}`}
                  >
                    <div
                      className={cn(
                        "max-w-[70%] px-3.5 py-2 text-[13px] leading-relaxed",
                        isCustomer 
                          ? "bg-blue-500 text-white rounded-2xl rounded-br-sm" 
                          : isBot
                            ? "bg-card border border-border rounded-2xl rounded-bl-sm"
                            : "bg-green-200 dark:bg-green-900/40 text-green-900 dark:text-green-100 rounded-2xl rounded-bl-sm"
                      )}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          {/* Chat Footer */}
          <div className="border-t border-border bg-card p-3">
            <div className="flex gap-3 mb-2 text-xs">
              <button 
                onClick={() => setReplyMode("reply")}
                className={cn("font-medium", replyMode === "reply" ? "text-foreground" : "text-muted-foreground")}
              >
                Reply
              </button>
              <button 
                onClick={() => setReplyMode("note")}
                className={cn("font-medium", replyMode === "note" ? "text-foreground" : "text-muted-foreground")}
              >
                Internal note
              </button>
            </div>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Type # for canned responses or write a new message..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyPress}
                className="flex-1 h-9 text-sm rounded-full px-4 border-border"
                data-testid="input-message"
              />
              <div className="flex items-center gap-1 text-muted-foreground">
                <button className="p-1.5 hover:bg-secondary rounded-full"><Paperclip className="w-4 h-4" /></button>
                <button className="p-1.5 hover:bg-secondary rounded-full"><Image className="w-4 h-4" /></button>
                <button className="p-1.5 hover:bg-secondary rounded-full"><Smile className="w-4 h-4" /></button>
                <button className="p-1.5 hover:bg-secondary rounded-full"><Mic className="w-4 h-4" /></button>
              </div>
              <Button 
                onClick={handleSend} 
                disabled={isSending || !inputText.trim()}
                className="h-9 px-5 rounded-full bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold"
                data-testid="button-send"
              >
                Send
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-muted-foreground border-r border-border">
          <div className="text-center space-y-2">
            <MessageSquare className="w-12 h-12 mx-auto opacity-20" />
            <p className="text-sm">Select a conversation to start messaging</p>
          </div>
        </div>
      )}

      {/* RIGHT: Customer Details Panel */}
      <div className="w-80 bg-card flex flex-col" data-testid="panel-details">
        {selectedConversation ? (
          <>
            <div className="p-4 border-b border-border flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-sm font-semibold">
                {selectedConversation.customerName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="font-semibold text-sm">{selectedConversation.customerName}</div>
                <div className="text-[11px] text-muted-foreground">Customer ID #{selectedConversation.id}</div>
              </div>
            </div>

            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {/* Order History */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" /> Order History
                  </h4>
                  <div className="bg-secondary/50 rounded-lg p-3 border border-border/50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs">Order #58</span>
                      <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-[10px] px-1.5">
                        Paid
                      </Badge>
                    </div>
                    <div className="text-[11px] text-muted-foreground mb-2">
                      Jan 12, 2026 - $159.99 - VISA
                    </div>
                    <div className="flex gap-2 text-[11px]">
                      <button className="text-blue-500 hover:underline">Update</button>
                      <button className="text-blue-500 hover:underline">Refund</button>
                      <button className="text-blue-500 hover:underline">Cancel</button>
                    </div>
                  </div>
                </div>

                {/* Customer Summary */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> Customer Summary
                  </h4>
                  <div className="bg-secondary/50 rounded-lg p-3 border border-border/50 space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Total Orders</span>
                      <span className="font-medium">7</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Lifetime Value</span>
                      <span className="font-medium">$862.40</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Cancellation Rate</span>
                      <span className="font-medium">4%</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Return Rate</span>
                      <span className="font-medium">6%</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Avg CSAT</span>
                      <span className="font-medium flex items-center gap-0.5">4.6 <Star className="w-3 h-3 fill-amber-400 text-amber-400" /></span>
                    </div>
                  </div>
                </div>

                {/* Product Interaction */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5" /> Product Interaction
                  </h4>
                  <div className="bg-secondary/50 rounded-lg p-3 border border-border/50 space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Last Viewed</span>
                      <span className="font-medium">Suave Leather Bag</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Source</span>
                      <span className="font-medium">Instagram DM</span>
                    </div>
                  </div>
                </div>

                {/* Tags */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" /> Tags
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="text-[10px]">VIP</Badge>
                    <Badge variant="secondary" className="text-[10px]">Returning</Badge>
                    <Badge variant="secondary" className="text-[10px]">High Value</Badge>
                    <button className="text-[10px] text-muted-foreground hover:text-foreground px-2 py-0.5 rounded border border-dashed border-border">
                      + Add tag
                    </button>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <User className="w-10 h-10 mx-auto opacity-20 mb-2" />
              <p className="text-xs">Select a conversation<br />to view customer details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
