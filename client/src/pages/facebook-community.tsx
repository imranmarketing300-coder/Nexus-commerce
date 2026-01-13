import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, ThumbsUp, MessageCircle, Share2, Eye, TrendingUp } from "lucide-react";
import { SiFacebook } from "react-icons/si";

type FacebookCommunity = {
  pageInfo: {
    name: string;
    followers: number;
    likes: number;
  };
  recentPosts: {
    id: string;
    message: string;
    likes: number;
    comments: number;
    shares: number;
    createdAt: string;
  }[];
  insights: {
    reach: number;
    engagement: number;
    impressions: number;
  };
};

export default function FacebookCommunity() {
  const { data, isLoading } = useQuery<FacebookCommunity>({
    queryKey: ["/api/facebook/community"],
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
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <SiFacebook className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold font-display tracking-tight text-foreground">Facebook Community</h1>
            <p className="text-muted-foreground mt-1">Manage your Facebook Page and track engagement.</p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading Facebook data...</div>
      ) : data ? (
        <>
          <Card className="border-blue-200 dark:border-blue-800">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-600 rounded-xl">
                  <SiFacebook className="w-8 h-8 text-white" />
                </div>
                <div>
                  <CardTitle className="text-xl">{data.pageInfo.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">Facebook Business Page</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3 mt-4">
                <div className="text-center p-4 bg-secondary/50 rounded-lg">
                  <Users className="w-6 h-6 mx-auto text-blue-500 mb-2" />
                  <div className="text-2xl font-bold" data-testid="text-followers">{formatNumber(data.pageInfo.followers)}</div>
                  <div className="text-sm text-muted-foreground">Followers</div>
                </div>
                <div className="text-center p-4 bg-secondary/50 rounded-lg">
                  <ThumbsUp className="w-6 h-6 mx-auto text-blue-500 mb-2" />
                  <div className="text-2xl font-bold" data-testid="text-likes">{formatNumber(data.pageInfo.likes)}</div>
                  <div className="text-sm text-muted-foreground">Page Likes</div>
                </div>
                <div className="text-center p-4 bg-secondary/50 rounded-lg">
                  <TrendingUp className="w-6 h-6 mx-auto text-green-500 mb-2" />
                  <div className="text-2xl font-bold" data-testid="text-engagement">{data.insights.engagement}%</div>
                  <div className="text-sm text-muted-foreground">Engagement Rate</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Reach</CardTitle>
                <Eye className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-reach">{formatNumber(data.insights.reach)}</div>
                <p className="text-xs text-muted-foreground">People who saw your content</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Impressions</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-impressions">{formatNumber(data.insights.impressions)}</div>
                <p className="text-xs text-muted-foreground">Total content views</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Posts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.recentPosts.map((post) => (
                  <div 
                    key={post.id} 
                    className="p-4 border rounded-lg hover:bg-secondary/30 transition-colors"
                    data-testid={`post-${post.id}`}
                  >
                    <p className="text-sm mb-3">{post.message}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <ThumbsUp className="w-4 h-4" /> {post.likes}
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageCircle className="w-4 h-4" /> {post.comments}
                        </span>
                        <span className="flex items-center gap-1">
                          <Share2 className="w-4 h-4" /> {post.shares}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card className="p-8 text-center">
          <SiFacebook className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
          <h3 className="text-lg font-semibold text-muted-foreground">Facebook Not Connected</h3>
          <p className="text-sm text-muted-foreground/80">Connect your Facebook Page to view community insights.</p>
        </Card>
      )}
    </div>
  );
}
