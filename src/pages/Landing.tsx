import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BookOpen, Users, TrendingUp, MessageSquare, FileText, Calendar } from "lucide-react";
import { Link } from "react-router-dom";

const Landing = () => {
  const features = [
    {
      icon: FileText,
      title: "Smart Resource Library",
      description: "Upload, organize, and share study materials with AI-powered categorization and search",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: TrendingUp,
      title: "Progress Analytics",
      description: "Visual dashboards and insights to track your learning journey and identify improvement areas",
      color: "from-green-500 to-emerald-500"
    },
    {
      icon: MessageSquare,
      title: "AI Study Assistant",
      description: "Get instant help, explanations, and study guidance from our advanced AI chatbot",
      color: "from-purple-500 to-pink-500"
    },
    {
      icon: Users,
      title: "Expert Mentorship",
      description: "Connect with industry professionals and senior students for personalized guidance",
      color: "from-orange-500 to-red-500"
    },
    {
      icon: Calendar,
      title: "Mock Interviews",
      description: "Practice with AI-powered interviews and get feedback to ace your job applications",
      color: "from-indigo-500 to-blue-500"
    },
    {
      icon: BookOpen,
      title: "Collaborative Learning",
      description: "Join study groups, participate in forums, and learn together with your peers",
      color: "from-teal-500 to-green-500"
    }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <header className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-secondary py-20 px-6 min-h-[80vh] flex items-center">
        <div className="max-w-6xl mx-auto text-center relative z-10 w-full">
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 mb-6">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              <span className="text-sm text-primary-foreground/90">AI-Powered Learning Platform</span>
            </div>
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-primary-foreground mb-6 leading-tight">
            Student Resource
            <span className="block bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
              Hub
            </span>
          </h1>
          <p className="text-lg md:text-xl lg:text-2xl text-primary-foreground/90 mb-8 max-w-4xl mx-auto leading-relaxed">
            Transform your learning journey with AI-powered study assistance, collaborative resources, 
            expert mentorship, and comprehensive progress tracking
          </p>
          <div className="flex gap-4 justify-center flex-wrap mb-8">
            <Link to="/auth">
              <Button size="lg" variant="secondary" className="text-lg px-8 py-3 shadow-lg hover:shadow-xl transition-all">
                Start Learning Free
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="text-lg px-8 py-3 bg-white/10 text-primary-foreground border-primary-foreground/20 hover:bg-white/20 backdrop-blur-sm">
              Watch Demo
            </Button>
          </div>
          <div className="flex items-center justify-center gap-8 text-primary-foreground/70 text-sm">
            <div className="flex items-center gap-2">
              <span className="w-1 h-1 bg-primary-foreground/70 rounded-full"></span>
              <span>10,000+ Students</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1 h-1 bg-primary-foreground/70 rounded-full"></span>
              <span>AI-Powered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1 h-1 bg-primary-foreground/70 rounded-full"></span>
              <span>Free to Use</span>
            </div>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-background/20 to-transparent"></div>
        <div className="absolute top-20 left-10 w-20 h-20 bg-white/5 rounded-full blur-xl"></div>
        <div className="absolute bottom-20 right-10 w-32 h-32 bg-white/5 rounded-full blur-xl"></div>
      </header>

      {/* Features Section */}
      <section className="py-20 px-6 bg-background">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-4">Everything You Need to Succeed</h2>
          <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
            A comprehensive platform designed for modern students to collaborate, learn, and excel together
          </p>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card 
                key={index} 
                className="group p-6 hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border-0 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-5 transition-opacity duration-500" style={{ backgroundImage: `linear-gradient(135deg, ${feature.color.split(' ')[1]}, ${feature.color.split(' ')[3]})` }}></div>
                <div className="relative z-10">
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                    <feature.icon className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-gradient-to-br from-primary/5 to-secondary/5">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to Transform Your Learning?</h2>
          <p className="text-xl text-muted-foreground mb-8">
            Join thousands of students already collaborating on the Student Resource Hub
          </p>
          <Link to="/auth">
            <Button size="lg" className="text-lg px-8">
              Start Learning Today
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t bg-card">
        <div className="max-w-6xl mx-auto text-center text-muted-foreground">
          <p>&copy; 2025 Student Resource Hub. Empowering collaborative learning.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
