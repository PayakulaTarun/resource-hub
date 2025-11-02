-- Create mentors table
CREATE TABLE public.mentors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expertise TEXT[] NOT NULL,
  rating DECIMAL(2,1) DEFAULT 0,
  availability JSONB DEFAULT '[]'::jsonb,
  bio TEXT,
  contact_info TEXT,
  department TEXT,
  experience_years INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create mentor_sessions table
CREATE TABLE public.mentor_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL,
  mentor_id UUID NOT NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  session_time TIME NOT NULL,
  status TEXT DEFAULT 'pending',
  feedback TEXT,
  meeting_link TEXT,
  session_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create mock_interviews table
CREATE TABLE public.mock_interviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  interview_type TEXT NOT NULL,
  interview_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  transcript JSONB DEFAULT '[]'::jsonb,
  score INTEGER,
  feedback TEXT,
  questions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create chat_messages table
CREATE TABLE public.chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  role TEXT NOT NULL,
  message TEXT NOT NULL,
  session_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create ai_sessions table
CREATE TABLE public.ai_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  context JSONB DEFAULT '{}'::jsonb,
  last_interaction TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.mentors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for mentors
CREATE POLICY "Mentors are viewable by everyone"
ON public.mentors FOR SELECT
USING (true);

CREATE POLICY "Users can create mentor profiles"
ON public.mentors FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own mentor profile"
ON public.mentors FOR UPDATE
USING (auth.uid() = user_id);

-- RLS Policies for mentor_sessions
CREATE POLICY "Users can view their own sessions"
ON public.mentor_sessions FOR SELECT
USING (
  auth.uid() = student_id OR 
  auth.uid() IN (SELECT user_id FROM mentors WHERE id = mentor_id)
);

CREATE POLICY "Students can create sessions"
ON public.mentor_sessions FOR INSERT
WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Users can update their own sessions"
ON public.mentor_sessions FOR UPDATE
USING (
  auth.uid() = student_id OR 
  auth.uid() IN (SELECT user_id FROM mentors WHERE id = mentor_id)
);

-- RLS Policies for mock_interviews
CREATE POLICY "Users can view own interviews"
ON public.mock_interviews FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create interviews"
ON public.mock_interviews FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- RLS Policies for chat_messages
CREATE POLICY "Users can view own chat messages"
ON public.chat_messages FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create chat messages"
ON public.chat_messages FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- RLS Policies for ai_sessions
CREATE POLICY "Users can view own ai sessions"
ON public.ai_sessions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create ai sessions"
ON public.ai_sessions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own ai sessions"
ON public.ai_sessions FOR UPDATE
USING (auth.uid() = user_id);

-- Add triggers for updated_at
CREATE TRIGGER update_mentors_updated_at
BEFORE UPDATE ON public.mentors
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_mentor_sessions_updated_at
BEFORE UPDATE ON public.mentor_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();