import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
    if (!DEEPSEEK_API_KEY) {
      throw new Error('DEEPSEEK_API_KEY not configured');
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      throw new Error('Unauthorized');
    }

    const body = await req.json();
    const { action, interviewId, answer, domain, question, difficulty } = body;

    if (action === 'start') {
      // Generate interview questions based on domain
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{
            role: 'user',
            content: `Generate 5 interview questions for a ${domain} position. Format as JSON array: [{"question": "...", "difficulty": "easy|medium|hard"}]`
          }],
        }),
      });

      const data = await response.json();
      const questionsText = data.choices[0].message.content;
      const questions = JSON.parse(questionsText.match(/\[[\s\S]*\]/)?.[0] || '[]');

      // Create interview record
      const { data: interview } = await supabaseClient
        .from('mock_interviews')
        .insert({
          user_id: user.id,
          interview_type: 'AI',
          questions: questions,
          transcript: []
        })
        .select()
        .single();

      return new Response(
        JSON.stringify({ interviewId: interview.id, questions }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'submit') {
      if (!DEEPSEEK_API_KEY) {
        return new Response(
          JSON.stringify({ error: 'DEEPSEEK_API_KEY not configured' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Evaluate answer with DeepSeek AI
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{
            role: 'user',
            content: `Question: "${question}" (${difficulty})\n\nAnswer: "${answer}"\n\nScore 1-10 and give feedback. Return JSON: {"score": number, "feedback": "string"}`
          }],
          temperature: 0.3,
          max_tokens: 200
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('DeepSeek API error:', response.status, errorText);
        return new Response(
          JSON.stringify({ error: `DeepSeek API error: ${response.status}` }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // Extract JSON from response
      let evaluation;
      try {
        const jsonMatch = content.match(/\{.*"score".*\}/s);
        if (jsonMatch) {
          evaluation = JSON.parse(jsonMatch[0]);
        } else {
          evaluation = { score: 7, feedback: "Good technical answer with room for improvement." };
        }
      } catch (parseError) {
        evaluation = { score: 7, feedback: "Good technical answer with room for improvement." };
      }

      // Ensure valid score
      evaluation.score = Math.max(1, Math.min(10, Math.round(evaluation.score || 7)));
      evaluation.feedback = evaluation.feedback || "Good attempt!";

      return new Response(
        JSON.stringify(evaluation),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    throw new Error('Invalid action');

  } catch (error) {
    console.error('Mock interview error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});