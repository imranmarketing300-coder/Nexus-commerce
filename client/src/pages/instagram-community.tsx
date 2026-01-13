import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Heart, MessageCircle, Eye, Image, Film, Layers } from "lucide-react";
import { SiInstagram } from "react-icons/si";

type InstagramCommunity = {
  profileInfo: {
    username: string;
    followers: number;
    following: number;
    posts: number;
  };
  recentPosts: {
    id: string;
    caption: string;
    likes: number;
    comments: number;
    mediaType: 'image' | 'video' | 'carousel';
    createdAt: string;
  }[];
  insights: {
    reach: number;
    impressions: number;
    profileViews: number;
  };
};

const mediaTypeConfig = {
  image: { icon: Image, label: "Photo", color: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400" },
  video: { icon: Film, label: "Reel", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
  carousel: { icon: Layers, label: "Carousel", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
};

export default function InstagramCommunity() {
  const { data, isLoading } = useQuery<InstagramCommunity>({
    queryKey: ["/api/instagram/community"],
  });

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  return (
    <div className="space-y-8 animate-enter">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 rounded-lg">
            <SiInstagram className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold font-display tracking-tight text-foreground">Instagram Community</h1>
            <p className="text-muted-foreground mt-1">Manage your Instagram Business account and analytics.</p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading Instagram data...</div>
      ) : data ? (
        <>
          <Card className="border-pink-200 dark:border-pink-800 overflow-hidden">
            <div className="h-2 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400" />
            <CardHeader className="pb-2">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 rounded-xl">
                  <SiInstagram className="w-8 h-8 text-white" />
                </div>
                <div>
                  <CardTitle className="text-xl">{data.profileInfo.username}</CardTitle>
                  <p className="text-sm text-muted-foreground">Instagram Business</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4 mt-4">
                <div className="text-center p-4 bg-secondary/50 rounded-lg">
                  <Users className="w-6 h-6 mx-auto text-pink-500 mb-2" />
                  <div className="text-2xl font-bold" data-testid="text-followers">{formatNumber(data.profileInfo.followers)}</div>
                  <div className="text-sm text-muted-foreground">Followers</div>
                </div>
                <div className="text-center p-4 bg-secondary/50 rounded-lg">
                  <Users className="w-6 h-6 mx-auto text-purple-500 mb-2" />
                  <div className="text-2xl font-bold" data-testid="text-following">{formatNumber(data.profileInfo.following)}</div>
                  <div className="text-sm text-muted-foreground">Following</div>
                </div>
                <div className="text-center p-4 bg-secondary/50 rounded-lg">
                  <Image className="w-6 h-6 mx-auto text-orange-500 mb-2" />
                  <div className="text-2xl font-bold" data-testid="text-posts">{data.profileInfo.posts}</div>
                  <div className="text-sm text-muted-foreground">Posts</div>
                </div>
                <div className="text-center p-4 bg-secondary/50 rounded-lg">
                  <Eye className="w-6 h-6 mx-auto text-blue-500 mb-2" />
                  <div className="text-2xl font-bold" data-testid="text-profile-views">{formatNumber(data.insights.profileViews)}</div>
                  <div className="text-sm text-muted-foreground">Profile Views</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Accounts Reached</CardTitle>
                <Eye className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-reach">{formatNumber(data.insights.reach)}</div>
                <p className="text-xs text-muted-foreground">Unique accounts that saw your content</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Content Impressions</CardTitle>
                <Layers className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-impressions">{formatNumber(data.insights.impressions)}</div>
                <p className="text-xs text-muted-foreground">Total times your content was displayed</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Content</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.recentPosts.map((post) => {
                  const MediaIcon = mediaTypeConfig[post.mediaType].icon;
                  return (
                    <div 
                      key={post.id} 
                      className="p-4 border rounded-lg hover:bg-secondary/30 transition-colors"
                      data-testid={`post-${post.id}`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <p className="text-sm flex-1">{post.caption}</p>
                        <Badge className={mediaTypeConfig[post.mediaType].color} variant="secondary">
                          <MediaIcon className="w-3 h-3 mr-1" />
                          {mediaTypeConfig[post.mediaType].label}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Heart className="w-4 h-4 text-red-500" /> {formatNumber(post.likes)}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="w-4 h-4" /> {post.comments}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(post.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card className="p-8 text-center">
          <SiInstagram className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
          <h3 className="text-lg font-semibold text-muted-foreground">Instagram Not Connected</h3>
          <p className="text-sm text-muted-foreground/80">Connect your Instagram Business account to view analytics.</p>
        </Card>
      )}
    </div>
  );
}
