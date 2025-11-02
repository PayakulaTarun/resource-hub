const DEEPSEEK_API_KEY = 'sk-6ce250c266f54d9e820fd5d0e38f9716';

export const evaluateAnswerWithAI = async (question: string, answer: string, difficulty: string) => {
  try {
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
          content: `Question: "${question}" (${difficulty})\n\nAnswer: "${answer}"\n\nEvaluate this interview answer on a scale of 1-10 and provide constructive feedback. Return only JSON: {"score": number, "feedback": "string"}`
        }],
        temperature: 0.3,
        max_tokens: 200
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    
    // Extract JSON from response
    const jsonMatch = content.match(/\{.*"score".*\}/s);
    if (jsonMatch) {
      const evaluation = JSON.parse(jsonMatch[0]);
      return {
        score: Math.max(1, Math.min(10, Math.round(evaluation.score || 7))),
        feedback: evaluation.feedback || "Good attempt!"
      };
    }
    
    return { score: 7, feedback: "Good technical answer with room for improvement." };
  } catch (error) {
    console.error('DeepSeek API error:', error);
    throw error;
  }
};