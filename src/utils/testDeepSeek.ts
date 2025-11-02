import { supabase } from "@/integrations/supabase/client";

export const testDeepSeekIntegration = async () => {
  try {
    console.log('Testing DeepSeek integration...');
    
    const { data, error } = await supabase.functions.invoke("mock-interview-ai", {
      body: { 
        action: "submit", 
        interviewId: "test-123",
        answer: "Arrays are data structures that store elements in contiguous memory locations. They provide O(1) access time but O(n) insertion/deletion in the middle.",
        question: "Explain what arrays are and their time complexity.",
        difficulty: "medium"
      }
    });

    console.log('DeepSeek Response:', { data, error });
    
    if (error) {
      console.error('DeepSeek API Error:', error);
      return { success: false, error: error.message };
    }
    
    if (data && data.score && data.feedback) {
      console.log('✅ DeepSeek AI working correctly!');
      return { success: true, data };
    }
    
    return { success: false, error: 'Invalid response format' };
  } catch (err) {
    console.error('Test failed:', err);
    return { success: false, error: err.message };
  }
};