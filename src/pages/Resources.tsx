import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { FileText, Download, Heart, Eye, Plus, Search, Upload, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGlobalSearch } from "@/hooks/useGlobalSearch";

interface Resource {
  id: string;
  title: string;
  description: string;
  category: string;
  likes_count: number;
  views_count: number;
  created_at: string;
  profiles: { full_name: string } | null;
}

const Resources = () => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const { searchTerm } = useGlobalSearch();
  const [newResource, setNewResource] = useState({
    title: "",
    description: "",
    category: "notes",
    file_url: ""
  });
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    loadResources();
  }, []);

  const loadResources = async () => {
    try {
      const { data: resourcesData, error } = await supabase
        .from("resources")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch profiles separately
      const userIds = [...new Set(resourcesData?.map(r => r.user_id))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);

      const profilesMap = new Map(profilesData?.map(p => [p.user_id, p]) || []);
      
      const resourcesWithProfiles = resourcesData?.map(r => ({
        ...r,
        profiles: profilesMap.get(r.user_id) || null
      })) || [];

      setResources(resourcesWithProfiles);
    } catch (error) {
      console.error("Error loading resources:", error);
      toast.error("Failed to load resources");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `resources/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('resources')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from('resources')
      .getPublicUrl(filePath);

    return data.publicUrl;
  };

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let fileUrl = newResource.file_url;
      
      if (selectedFile) {
        fileUrl = await handleFileUpload(selectedFile);
      }

      const { error } = await supabase.from("resources").insert([
        {
          ...newResource,
          file_url: fileUrl,
          file_type: selectedFile?.type || 'url',
          file_size: selectedFile?.size || 0,
          user_id: user.id
        }
      ]);

      if (error) throw error;

      toast.success("Resource uploaded successfully!");
      setOpen(false);
      setNewResource({ title: "", description: "", category: "notes", file_url: "" });
      setSelectedFile(null);
      loadResources();
    } catch (error) {
      console.error("Error creating resource:", error);
      toast.error("Failed to upload resource");
    } finally {
      setUploading(false);
    }
  };

  const handleLike = async (resourceId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Check if already liked
      const { data: existingLike } = await supabase
        .from("resource_likes")
        .select("id")
        .eq("resource_id", resourceId)
        .eq("user_id", user.id)
        .single();

      const { data: resource } = await supabase
        .from("resources")
        .select("likes_count")
        .eq("id", resourceId)
        .single();

      if (existingLike) {
        // Unlike
        await supabase.from("resource_likes").delete().eq("id", existingLike.id);
        await supabase
          .from("resources")
          .update({ likes_count: Math.max(0, (resource?.likes_count || 0) - 1) })
          .eq("id", resourceId);
      } else {
        // Like
        await supabase.from("resource_likes").insert([{ resource_id: resourceId, user_id: user.id }]);
        await supabase
          .from("resources")
          .update({ likes_count: (resource?.likes_count || 0) + 1 })
          .eq("id", resourceId);
      }

      loadResources();
    } catch (error) {
      console.error("Error toggling like:", error);
    }
  };

  const filteredResources = resources.filter(r =>
    r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <h1 className="text-4xl font-bold">Resource Library</h1>
          <p className="text-muted-foreground mt-2">
            Discover and share study materials with your peers
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Upload Resource
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload New Resource</DialogTitle>
              <DialogDescription>
                Share study materials with the community
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateResource} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={newResource.title}
                  onChange={(e) => setNewResource({...newResource, title: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newResource.description}
                  onChange={(e) => setNewResource({...newResource, description: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select value={newResource.category} onValueChange={(value) => setNewResource({...newResource, category: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="notes">Notes</SelectItem>
                    <SelectItem value="slides">Slides</SelectItem>
                    <SelectItem value="videos">Videos</SelectItem>
                    <SelectItem value="assignments">Assignments</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Upload Method</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={selectedFile ? "outline" : "default"}
                      onClick={() => {
                        setSelectedFile(null);
                        setNewResource({...newResource, file_url: ""});
                      }}
                      className="w-full"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Upload File
                    </Button>
                    <Button
                      type="button"
                      variant={!selectedFile && newResource.file_url ? "default" : "outline"}
                      onClick={() => setSelectedFile(null)}
                      className="w-full"
                    >
                      Link URL
                    </Button>
                  </div>
                </div>
                
                {!selectedFile ? (
                  <div className="space-y-2">
                    <Label htmlFor="file_upload">Select File</Label>
                    <Input
                      id="file_upload"
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setSelectedFile(file);
                          setNewResource({...newResource, file_url: ""});
                        }
                      }}
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.jpg,.png"
                    />
                    <p className="text-xs text-muted-foreground">
                      Supported: PDF, DOC, PPT, TXT, Images (max 10MB)
                    </p>
                  </div>
                ) : (
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      <span className="text-sm font-medium">{selectedFile.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedFile(null)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                )}
                
                {!selectedFile && (
                  <div className="space-y-2">
                    <Label htmlFor="file_url">Or paste URL</Label>
                    <Input
                      id="file_url"
                      type="url"
                      value={newResource.file_url}
                      onChange={(e) => setNewResource({...newResource, file_url: e.target.value})}
                      placeholder="https://example.com/file.pdf"
                    />
                  </div>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={uploading}>
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  "Upload Resource"
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>



      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredResources.map((resource) => (
          <Card key={resource.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">{resource.title}</CardTitle>
                  <CardDescription className="mt-1">
                    By {resource.profiles?.full_name || "Anonymous"}
                  </CardDescription>
                </div>
                <Badge variant="secondary">{resource.category}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground line-clamp-2">
                {resource.description}
              </p>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <button 
                  onClick={() => handleLike(resource.id)}
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <Heart className="w-4 h-4" />
                  {resource.likes_count}
                </button>
                <div className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {resource.views_count}
                </div>
              </div>
              <Button variant="outline" className="w-full" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredResources.length === 0 && (
        <Card className="p-12 text-center">
          <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No resources found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm ? "Try a different search term" : "Be the first to upload a resource!"}
          </p>
        </Card>
      )}
    </div>
  );
};

export default Resources;
