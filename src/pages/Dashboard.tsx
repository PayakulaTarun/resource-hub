import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, FileText, MessageSquare, TrendingUp, UserCheck, Briefcase, Brain } from "lucide-react";

const Dashboard = () => {
  const [stats, setStats] = useState({
    resources: 0,
    subjects: 0,
    forumPosts: 0,
    progress: 0,
    upcomingSessions: 0,
    lastInterviewScore: null as number | null,
  });
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .single();

      if (profile) setUserName(profile.full_name || "Student");

      const [resourcesRes, subjectsRes, postsRes, unitsRes, sessionsRes, interviewRes] = await Promise.all([
        supabase.from("resources").select("id", { count: "exact" }).eq("user_id", user.id),
        supabase.from("subjects").select("id", { count: "exact" }).eq("user_id", user.id),
        supabase.from("forum_posts").select("id", { count: "exact" }).eq("user_id", user.id),
        supabase.from("syllabus_units").select("is_completed", { count: "exact" }),
        supabase.from("mentor_sessions").select("id", { count: "exact" }).eq("student_id", user.id).eq("status", "pending"),
        supabase.from("mock_interviews").select("score").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
      ]);

      const totalUnits = unitsRes.count || 0;
      const completedUnits = unitsRes.data?.filter(u => u.is_completed).length || 0;
      const progressPercent = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

      setStats({
        resources: resourcesRes.count || 0,
        subjects: subjectsRes.count || 0,
        forumPosts: postsRes.count || 0,
        progress: progressPercent,
        upcomingSessions: sessionsRes.count || 0,
        lastInterviewScore: interviewRes.data?.score || null,
      });
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: "Study Resources",
      value: stats.resources,
      icon: FileText,
      description: "Materials shared"
    },
    {
      title: "Active Subjects",
      value: stats.subjects,
      icon: BookOpen,
      description: "Courses tracked"
    },
    {
      title: "Forum Posts",
      value: stats.forumPosts,
      icon: MessageSquare,
      description: "Questions asked"
    },
    {
      title: "Overall Progress",
      value: `${stats.progress}%`,
      icon: TrendingUp,
      description: "Syllabus completion"
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          Welcome back, {userName}!
        </h1>
        <p className="text-muted-foreground mt-2">
          Here's an overview of your learning journey
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <stat.icon className="w-4 h-4 text-primary-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Get started with your daily learning tasks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 cursor-pointer transition-colors">
            <div>
              <h4 className="font-medium">Upload Study Material</h4>
              <p className="text-sm text-muted-foreground">Share notes with your peers</p>
            </div>
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 cursor-pointer transition-colors">
            <div>
              <h4 className="font-medium">Update Syllabus Progress</h4>
              <p className="text-sm text-muted-foreground">Mark completed topics</p>
            </div>
            <TrendingUp className="w-5 h-5 text-secondary" />
          </div>
          <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 cursor-pointer transition-colors">
            <div>
              <h4 className="font-medium">Ask a Question</h4>
              <p className="text-sm text-muted-foreground">Get help from the community</p>
            </div>
            <MessageSquare className="w-5 h-5 text-accent" />
          </div>
        </CardContent>
      </Card>

      {stats.progress > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Learning Progress</CardTitle>
            <CardDescription>You're making great progress!</CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={stats.progress} className="h-3" />
            <p className="text-sm text-muted-foreground mt-2">
              {stats.progress}% of your syllabus completed
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <UserCheck className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-lg">Upcoming Mentor Sessions</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-3">{stats.upcomingSessions}</div>
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => window.location.href = '/mentorship'}
            >
              View Sessions
            </Button>
          </CardContent>
        </Card>

        <Card className="border-accent/20 bg-accent/5">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-accent/10">
                <Briefcase className="h-5 w-5 text-accent" />
              </div>
              <CardTitle className="text-lg">Last Interview Score</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-3">
              {stats.lastInterviewScore ? `${stats.lastInterviewScore}/10` : "N/A"}
            </div>
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => window.location.href = '/mock-interview'}
            >
              Practice Interview
            </Button>
          </CardContent>
        </Card>

        <Card className="border-amber/20 bg-amber/5">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber/10">
                <Brain className="h-5 w-5 text-amber" />
              </div>
              <CardTitle className="text-lg">AI Study Assistant</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Get instant help with your studies
            </p>
            <Button 
              variant="outline" 
              className="w-full"
            >
              Chat with AI
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;