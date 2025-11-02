import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Search, Star, Calendar, Video } from "lucide-react";
import { toast } from "sonner";
import { useGlobalSearch } from "@/hooks/useGlobalSearch";

interface Mentor {
  id: string;
  user_id: string;
  expertise: string[];
  rating: number;
  bio: string;
  department: string;
  experience_years: number;
  profiles?: {
    full_name: string;
    avatar_url: string;
  };
}

const Mentorship = () => {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [filterDepartment, setFilterDepartment] = useState<string>("all");
  const { searchTerm } = useGlobalSearch();
  const [selectedMentor, setSelectedMentor] = useState<Mentor | null>(null);
  const [sessionDate, setSessionDate] = useState("");
  const [sessionTime, setSessionTime] = useState("");
  const [sessionType, setSessionType] = useState("career");
  const [loading, setLoading] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);

  useEffect(() => {
    fetchMentors();
  }, []);

  const fetchMentors = async () => {
    const { data: mentorData, error } = await supabase
      .from("mentors")
      .select("*")
      .order("rating", { ascending: false });

    if (error) {
      toast.error("Failed to load mentors");
      return;
    }

    // Fetch profiles separately
    const userIds = mentorData.map(m => m.user_id);
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("user_id, full_name, avatar_url")
      .in("user_id", userIds);

    // Merge profiles with mentors
    const mentorsWithProfiles = mentorData.map(mentor => ({
      ...mentor,
      profiles: profilesData?.find(p => p.user_id === mentor.user_id)
    }));

    setMentors(mentorsWithProfiles as Mentor[]);
  };

  const generateAvailableSlots = (date: string) => {
    // Generate available time slots for the selected date
    const slots = [];
    for (let hour = 9; hour <= 17; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(timeString);
      }
    }
    setAvailableSlots(slots);
  };

  const bookSession = async () => {
    if (!selectedMentor || !sessionDate || !sessionTime) {
      toast.error("Please fill all fields");
      return;
    }

    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from("mentor_sessions").insert({
      student_id: user?.id,
      mentor_id: selectedMentor.id,
      session_date: sessionDate,
      session_time: sessionTime,
      session_type: sessionType,
      status: "pending",
      meeting_link: `https://meet.google.com/new` // Generate meeting link
    });

    setLoading(false);

    if (error) {
      toast.error("Failed to book session");
      return;
    }

    toast.success("Session booked successfully! You'll receive a confirmation email.");
    setSelectedMentor(null);
    setSessionDate("");
    setSessionTime("");
  };

  const filteredMentors = mentors.filter(mentor => {
    const matchesSearch = mentor.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         mentor.expertise.some(e => e.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesDept = filterDepartment === "all" || mentor.department === filterDepartment;
    return matchesSearch && matchesDept;
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Find a Mentor</h1>
          <p className="text-muted-foreground">Connect with experienced mentors for guidance</p>
        </div>
      </div>

      <div className="flex justify-end">
        <Select value={filterDepartment} onValueChange={setFilterDepartment}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            <SelectItem value="Computer Science">Computer Science</SelectItem>
            <SelectItem value="Engineering">Engineering</SelectItem>
            <SelectItem value="Business">Business</SelectItem>
            <SelectItem value="Design">Design</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMentors.map((mentor) => (
          <Card key={mentor.id} className="hover:shadow-elegant transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
                  {mentor.profiles?.full_name?.charAt(0) || "M"}
                </div>
                <div className="flex-1">
                  <CardTitle className="text-lg">{mentor.profiles?.full_name || "Anonymous Mentor"}</CardTitle>
                  <CardDescription>{mentor.department}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 fill-amber text-amber" />
                <span className="font-semibold">{mentor.rating || 0}/5</span>
                <span className="text-muted-foreground text-sm">({mentor.experience_years}y exp)</span>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">{mentor.bio}</p>
              <div className="flex flex-wrap gap-2">
                {mentor.expertise.slice(0, 3).map((skill, idx) => (
                  <Badge key={idx} variant="secondary">{skill}</Badge>
                ))}
              </div>
            </CardContent>
            <CardFooter>
              <Dialog>
                <DialogTrigger asChild>
                  <Button 
                    className="w-full"
                    onClick={() => setSelectedMentor(mentor)}
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Book Session
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Book a Session with {mentor.profiles?.full_name}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div>
                      <Label htmlFor="date">Session Date</Label>
                      <Input
                        id="date"
                        type="date"
                        value={sessionDate}
                        onChange={(e) => {
                          setSessionDate(e.target.value);
                          generateAvailableSlots(e.target.value);
                        }}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                    <div>
                      <Label htmlFor="time">Available Time Slots</Label>
                      {sessionDate ? (
                        <Select value={sessionTime} onValueChange={setSessionTime}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a time slot" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableSlots.map((slot) => (
                              <SelectItem key={slot} value={slot}>
                                {slot}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <p className="text-sm text-muted-foreground p-2 border rounded">Please select a date first</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="type">Session Type</Label>
                      <Select value={sessionType} onValueChange={setSessionType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="career">Career Guidance</SelectItem>
                          <SelectItem value="technical">Technical Help</SelectItem>
                          <SelectItem value="project">Project Guidance</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button 
                      onClick={bookSession} 
                      disabled={loading}
                      className="w-full"
                    >
                      <Video className="w-4 h-4 mr-2" />
                      {loading ? "Booking..." : "Confirm Booking"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardFooter>
          </Card>
        ))}
      </div>

      {filteredMentors.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          No mentors found matching your criteria
        </div>
      )}
    </div>
  );
};

export default Mentorship;