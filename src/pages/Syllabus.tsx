import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, BookOpen } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Subject {
  id: string;
  name: string;
  code: string;
  color: string;
  units: Unit[];
}

interface Unit {
  id: string;
  title: string;
  description: string;
  is_completed: boolean;
}

const Syllabus = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [newSubject, setNewSubject] = useState({ name: "", code: "", color: "#3b82f6" });

  useEffect(() => {
    loadSyllabus();
  }, []);

  const loadSyllabus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: subjectsData, error } = await supabase
        .from("subjects")
        .select(`
          *,
          syllabus_units(*)
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const formattedSubjects = subjectsData?.map(s => ({
        id: s.id,
        name: s.name,
        code: s.code || "",
        color: s.color || "#3b82f6",
        units: (s.syllabus_units || []).sort((a: any, b: any) => a.order_index - b.order_index)
      })) || [];

      setSubjects(formattedSubjects);
    } catch (error) {
      console.error("Error loading syllabus:", error);
      toast.error("Failed to load syllabus");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from("subjects").insert([
        {
          ...newSubject,
          user_id: user.id
        }
      ]);

      if (error) throw error;

      toast.success("Subject added successfully!");
      setOpen(false);
      setNewSubject({ name: "", code: "", color: "#3b82f6" });
      loadSyllabus();
    } catch (error) {
      console.error("Error creating subject:", error);
      toast.error("Failed to add subject");
    }
  };

  const toggleUnit = async (unitId: string, currentState: boolean) => {
    try {
      const { error } = await supabase
        .from("syllabus_units")
        .update({ 
          is_completed: !currentState,
          completed_at: !currentState ? new Date().toISOString() : null
        })
        .eq("id", unitId);

      if (error) throw error;
      loadSyllabus();
    } catch (error) {
      console.error("Error toggling unit:", error);
      toast.error("Failed to update progress");
    }
  };

  const calculateProgress = (units: Unit[]) => {
    if (units.length === 0) return 0;
    const completed = units.filter(u => u.is_completed).length;
    return Math.round((completed / units.length) * 100);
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
          <h1 className="text-4xl font-bold">Syllabus Tracker</h1>
          <p className="text-muted-foreground mt-2">
            Track your academic progress across all subjects
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Subject
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Subject</DialogTitle>
              <DialogDescription>
                Create a new subject to track your syllabus
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateSubject} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Subject Name</Label>
                <Input
                  id="name"
                  value={newSubject.name}
                  onChange={(e) => setNewSubject({...newSubject, name: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="code">Subject Code</Label>
                <Input
                  id="code"
                  value={newSubject.code}
                  onChange={(e) => setNewSubject({...newSubject, code: e.target.value})}
                  placeholder="e.g., CS101"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">Color</Label>
                <Input
                  id="color"
                  type="color"
                  value={newSubject.color}
                  onChange={(e) => setNewSubject({...newSubject, color: e.target.value})}
                />
              </div>
              <Button type="submit" className="w-full">Add Subject</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6">
        {subjects.map((subject) => {
          const progress = calculateProgress(subject.units);
          return (
            <Card key={subject.id}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: subject.color }}
                  />
                  <div className="flex-1">
                    <CardTitle>{subject.name}</CardTitle>
                    <CardDescription>{subject.code}</CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">{progress}%</div>
                    <div className="text-xs text-muted-foreground">Complete</div>
                  </div>
                </div>
                <Progress value={progress} className="mt-4" />
              </CardHeader>
              <CardContent>
                {subject.units.length > 0 ? (
                  <div className="space-y-3">
                    {subject.units.map((unit) => (
                      <div 
                        key={unit.id}
                        className="flex items-start gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                      >
                        <Checkbox
                          checked={unit.is_completed}
                          onCheckedChange={() => toggleUnit(unit.id, unit.is_completed)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <h4 className={`font-medium ${unit.is_completed ? 'line-through text-muted-foreground' : ''}`}>
                            {unit.title}
                          </h4>
                          {unit.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {unit.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No units added yet. Add units to track your progress.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {subjects.length === 0 && (
        <Card className="p-12 text-center">
          <BookOpen className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No subjects yet</h3>
          <p className="text-muted-foreground mb-4">
            Start tracking your syllabus by adding your first subject
          </p>
        </Card>
      )}
    </div>
  );
};

export default Syllabus;
