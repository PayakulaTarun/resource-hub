import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Brain, Users, Trophy, ArrowRight, TestTube } from "lucide-react";
import { toast } from "sonner";
import { testDeepSeekIntegration } from "@/utils/testDeepSeek";
import { evaluateAnswerWithAI } from "@/utils/deepseekAPI";

interface Question {
  question: string;
  difficulty: string;
}

const MockInterview = () => {
  const [mode, setMode] = useState<"select" | "ai" | "mentor">("select");
  const [domain, setDomain] = useState("software-engineering");
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");

  const generateQuestions = (domain: string): Question[] => {
    const questionSets = {
      "software-engineering": [
        { question: "Explain the difference between synchronous and asynchronous programming.", difficulty: "medium" },
        { question: "What is the time complexity of binary search and why?", difficulty: "easy" },
        { question: "Design a system to handle 1 million concurrent users.", difficulty: "hard" },
        { question: "Explain the concept of closures in JavaScript.", difficulty: "medium" },
        { question: "What are the SOLID principles in software engineering?", difficulty: "medium" }
      ],
      "data-science": [
        { question: "Explain the bias-variance tradeoff in machine learning.", difficulty: "medium" },
        { question: "What is the difference between supervised and unsupervised learning?", difficulty: "easy" },
        { question: "How would you handle missing data in a dataset?", difficulty: "medium" },
        { question: "Explain overfitting and how to prevent it.", difficulty: "medium" },
        { question: "Design an A/B testing framework for a recommendation system.", difficulty: "hard" }
      ],
      "product-management": [
        { question: "How would you prioritize features for a new product?", difficulty: "medium" },
        { question: "Describe your approach to gathering user requirements.", difficulty: "easy" },
        { question: "How do you measure product success?", difficulty: "medium" },
        { question: "Walk me through launching a product in a new market.", difficulty: "hard" },
        { question: "How would you handle conflicting stakeholder requirements?", difficulty: "medium" }
      ],
      "business-analyst": [
        { question: "How do you identify and document business requirements?", difficulty: "easy" },
        { question: "Explain the difference between functional and non-functional requirements.", difficulty: "medium" },
        { question: "How would you analyze the ROI of a new business process?", difficulty: "medium" },
        { question: "Describe your approach to stakeholder management.", difficulty: "medium" },
        { question: "How do you ensure data quality in business reporting?", difficulty: "hard" }
      ]
    };
    return questionSets[domain as keyof typeof questionSets] || questionSets["software-engineering"];
  };

  const startAIInterview = async () => {
    setLoading(true);
    try {
      // Try AI question generation first
      try {
        const { data, error } = await supabase.functions.invoke("mock-interview-ai", {
          body: { action: "start", domain }
        });

        if (!error && data) {
          setInterviewId(data.interviewId);
          setQuestions(data.questions);
          setMode("ai");
          setCurrentQuestion(0);
          toast.success("AI Interview started!");
          return;
        }
      } catch (aiError) {
        console.warn('AI service unavailable:', aiError);
      }

      // Fallback to local questions
      const generatedQuestions = generateQuestions(domain);
      const mockInterviewId = crypto.randomUUID();
      
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from('mock_interviews').insert({
            id: mockInterviewId,
            user_id: user.id,
            interview_type: 'AI',
            questions: generatedQuestions,
            transcript: []
          });
        }
      } catch (dbError) {
        console.warn('Could not save to database:', dbError);
      }

      setInterviewId(mockInterviewId);
      setQuestions(generatedQuestions);
      setMode("ai");
      setCurrentQuestion(0);
      toast.success("Interview started (offline mode)!");
    } catch (error) {
      toast.error("Failed to start interview");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const evaluateAnswer = (answer: string, question: Question) => {
    // Simple local evaluation logic
    const wordCount = answer.trim().split(/\s+/).length;
    const hasKeywords = {
      "software-engineering": ["algorithm", "complexity", "data structure", "design", "pattern", "scalable", "performance"],
      "data-science": ["model", "data", "analysis", "statistical", "machine learning", "feature", "validation"],
      "product-management": ["user", "requirement", "stakeholder", "priority", "metric", "strategy", "roadmap"],
      "business-analyst": ["requirement", "process", "stakeholder", "analysis", "documentation", "workflow"]
    };
    
    const domainKeywords = hasKeywords[domain as keyof typeof hasKeywords] || [];
    const keywordMatches = domainKeywords.filter(keyword => 
      answer.toLowerCase().includes(keyword.toLowerCase())
    ).length;
    
    let baseScore = Math.min(10, Math.max(3, Math.floor(wordCount / 10)));
    const keywordBonus = Math.min(3, keywordMatches);
    const difficultyMultiplier = question.difficulty === "hard" ? 0.8 : question.difficulty === "medium" ? 0.9 : 1.0;
    
    const finalScore = Math.min(10, Math.round((baseScore + keywordBonus) * difficultyMultiplier));
    
    const feedbacks = [
      "Good structure and relevant points covered.",
      "Consider adding more specific examples.",
      "Strong technical understanding demonstrated.",
      "Could benefit from more detailed explanation.",
      "Excellent comprehensive answer.",
      "Try to be more concise while covering key points."
    ];
    
    return {
      score: finalScore,
      feedback: feedbacks[Math.floor(Math.random() * feedbacks.length)]
    };
  };

  const submitAnswer = async () => {
    if (!answer.trim()) {
      toast.error("Please provide an answer");
      return;
    }

    setLoading(true);
    try {
      console.log('Attempting AI evaluation...');
      
      // Direct DeepSeek API call
      const evaluation = await evaluateAnswerWithAI(
        questions[currentQuestion].question,
        answer,
        questions[currentQuestion].difficulty
      );

      console.log('AI Evaluation:', evaluation);

      // Use AI evaluation
      setScore(evaluation.score);
      setFeedback(evaluation.feedback);
      setAnswer("");
      toast.success("✅ AI evaluation complete!");

      if (currentQuestion < questions.length - 1) {
        setTimeout(() => {
          setCurrentQuestion(currentQuestion + 1);
          setScore(null);
          setFeedback("");
        }, 3000);
      } else {
        toast.success("Interview completed!");
        setTimeout(() => {
          setMode("select");
          setCurrentQuestion(0);
          setQuestions([]);
          setInterviewId(null);
        }, 2000);
      }
    } catch (error) {
      console.error('AI evaluation failed, using fallback:', error);
      // Fallback to local evaluation
      const evaluation = evaluateAnswer(answer, questions[currentQuestion]);
      setScore(evaluation.score);
      setFeedback(evaluation.feedback);
      setAnswer("");
      toast.warning("Using offline evaluation - AI service unavailable");

      if (currentQuestion < questions.length - 1) {
        setTimeout(() => {
          setCurrentQuestion(currentQuestion + 1);
          setScore(null);
          setFeedback("");
        }, 3000);
      } else {
        toast.success("Interview completed!");
        setTimeout(() => {
          setMode("select");
          setCurrentQuestion(0);
          setQuestions([]);
          setInterviewId(null);
        }, 2000);
      }
    } finally {
      setLoading(false);
    }
  };

  if (mode === "select") {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Mock Interview Platform</h1>
          <p className="text-muted-foreground">Practice and improve your interview skills</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="hover:shadow-elegant transition-all cursor-pointer border-2 hover:border-primary">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-lg bg-primary/10">
                  <Brain className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <CardTitle>AI Interview Simulator</CardTitle>
                  <CardDescription>Practice with AI-generated questions</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Get instant feedback on your answers with our AI-powered interview simulator.
              </p>
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Domain</label>
                <Select value={domain} onValueChange={setDomain}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="software-engineering">Software Engineering</SelectItem>
                    <SelectItem value="data-science">Data Science</SelectItem>
                    <SelectItem value="product-management">Product Management</SelectItem>
                    <SelectItem value="business-analyst">Business Analyst</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Button 
                  onClick={startAIInterview} 
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? "Starting..." : "Start AI Interview"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <Button 
                  variant="outline"
                  onClick={async () => {
                    try {
                      const result = await evaluateAnswerWithAI(
                        "What is a binary tree?",
                        "A binary tree is a data structure where each node has at most two children.",
                        "easy"
                      );
                      toast.success(`✅ DeepSeek AI working! Score: ${result.score}/10`);
                    } catch (error) {
                      toast.error(`❌ DeepSeek AI failed: ${error.message}`);
                    }
                  }}
                  className="w-full text-xs"
                >
                  <TestTube className="w-3 h-3 mr-1" />
                  Test AI Integration
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-elegant transition-all cursor-pointer border-2 hover:border-accent">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-lg bg-accent/10">
                  <Users className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <CardTitle>Live Mentor Mock Interview</CardTitle>
                  <CardDescription>Schedule with a human mentor</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Book a session with experienced professionals for realistic interview practice.
              </p>
              <Button 
                variant="outline"
                onClick={() => window.location.href = '/mentorship'}
                className="w-full"
              >
                Find a Mentor
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">AI Mock Interview</h1>
          <p className="text-muted-foreground">Question {currentQuestion + 1} of {questions.length}</p>
        </div>
        <Button variant="outline" onClick={() => setMode("select")}>
          Exit Interview
        </Button>
      </div>

      <Progress value={questions.length > 0 ? ((currentQuestion + 1) / questions.length) * 100 : 0} className="h-2" />

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl">
              {questions[currentQuestion]?.question}
            </CardTitle>
            <Badge variant={
              questions[currentQuestion]?.difficulty === "hard" ? "destructive" :
              questions[currentQuestion]?.difficulty === "medium" ? "default" : "secondary"
            }>
              {questions[currentQuestion]?.difficulty}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Type your answer here..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={8}
            disabled={loading || score !== null}
          />

          {score !== null && (
            <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-3 mb-2">
                <Trophy className="w-5 h-5 text-amber" />
                <span className="font-semibold">Score: {score}/10</span>
              </div>
              <p className="text-sm text-muted-foreground">{feedback}</p>
            </div>
          )}

          <Button 
            onClick={submitAnswer}
            disabled={loading || score !== null}
            className="w-full"
          >
            {loading ? "Evaluating..." : "Submit Answer"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default MockInterview;