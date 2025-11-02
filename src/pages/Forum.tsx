import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MessageSquare, ArrowUp, Plus, MessageCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDistanceToNow } from "date-fns";

interface ForumPost {
  id: string;
  title: string;
  content: string;
  tags: string[];
  upvotes_count: number;
  replies_count: number;
  is_solved: boolean;
  created_at: string;
  profiles: { full_name: string } | null;
}

const Forum = () => {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [newPost, setNewPost] = useState({
    title: "",
    content: "",
    tags: ""
  });

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    try {
      const { data: postsData, error } = await supabase
        .from("forum_posts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch profiles separately
      const userIds = [...new Set(postsData?.map(p => p.user_id))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);

      const profilesMap = new Map(profilesData?.map(p => [p.user_id, p]) || []);
      
      const postsWithProfiles = postsData?.map(p => ({
        ...p,
        profiles: profilesMap.get(p.user_id) || null
      })) || [];

      setPosts(postsWithProfiles);
    } catch (error) {
      console.error("Error loading posts:", error);
      toast.error("Failed to load forum posts");
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const tags = newPost.tags.split(",").map(t => t.trim()).filter(Boolean);

      const { error } = await supabase.from("forum_posts").insert([
        {
          title: newPost.title,
          content: newPost.content,
          tags,
          user_id: user.id
        }
      ]);

      if (error) throw error;

      toast.success("Post created successfully!");
      setOpen(false);
      setNewPost({ title: "", content: "", tags: "" });
      loadPosts();
    } catch (error) {
      console.error("Error creating post:", error);
      toast.error("Failed to create post");
    }
  };

  const handleUpvote = async (postId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Check if already upvoted
      const { data: existingVote } = await supabase
        .from("forum_upvotes")
        .select("id")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .single();

      if (existingVote) {
        // Remove upvote
        await supabase.from("forum_upvotes").delete().eq("id", existingVote.id);
        const { data: post } = await supabase
          .from("forum_posts")
          .select("upvotes_count")
          .eq("id", postId)
          .single();
        
        await supabase
          .from("forum_posts")
          .update({ upvotes_count: Math.max(0, (post?.upvotes_count || 0) - 1) })
          .eq("id", postId);
      } else {
        // Add upvote
        await supabase.from("forum_upvotes").insert([{ post_id: postId, user_id: user.id }]);
        const { data: post } = await supabase
          .from("forum_posts")
          .select("upvotes_count")
          .eq("id", postId)
          .single();
        
        await supabase
          .from("forum_posts")
          .update({ upvotes_count: (post?.upvotes_count || 0) + 1 })
          .eq("id", postId);
      }

      loadPosts();
    } catch (error) {
      console.error("Error toggling upvote:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold">Community Forum</h1>
          <p className="text-muted-foreground mt-2">
            Ask questions and share knowledge with your peers
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Question
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Ask a Question</DialogTitle>
              <DialogDescription>
                Get help from the community
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreatePost} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={newPost.title}
                  onChange={(e) => setNewPost({...newPost, title: e.target.value})}
                  placeholder="What's your question?"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Details</Label>
                <Textarea
                  id="content"
                  value={newPost.content}
                  onChange={(e) => setNewPost({...newPost, content: e.target.value})}
                  placeholder="Provide more context..."
                  rows={5}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tags">Tags (comma-separated)</Label>
                <Input
                  id="tags"
                  value={newPost.tags}
                  onChange={(e) => setNewPost({...newPost, tags: e.target.value})}
                  placeholder="e.g., calculus, physics, programming"
                />
              </div>
              <Button type="submit" className="w-full">Post Question</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {posts.map((post) => (
          <Card key={post.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex gap-4">
                <div className="flex flex-col items-center gap-2">
                  <button
                    onClick={() => handleUpvote(post.id)}
                    className="p-2 rounded-full hover:bg-accent transition-colors"
                  >
                    <ArrowUp className="w-5 h-5" />
                  </button>
                  <span className="font-bold text-lg">{post.upvotes_count}</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <CardTitle className="text-xl">{post.title}</CardTitle>
                    {post.is_solved && (
                      <Badge variant="secondary" className="bg-secondary text-secondary-foreground">
                        Solved
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    Asked by {post.profiles?.full_name || "Anonymous"} · {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">{post.content}</p>
              <div className="flex items-center justify-between">
                <div className="flex flex-wrap gap-2">
                  {post.tags?.map((tag, i) => (
                    <Badge key={i} variant="outline">{tag}</Badge>
                  ))}
                </div>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <MessageCircle className="w-4 h-4" />
                  <span>{post.replies_count} replies</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {posts.length === 0 && (
        <Card className="p-12 text-center">
          <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No posts yet</h3>
          <p className="text-muted-foreground mb-4">
            Be the first to ask a question!
          </p>
        </Card>
      )}
    </div>
  );
};

export default Forum;
