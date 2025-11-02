# DeepSeek AI Integration Test

## Setup Instructions

1. **Add your DeepSeek API key to Supabase**:
   - Go to your Supabase project dashboard
   - Navigate to Settings > Edge Functions > Environment Variables
   - Add: `DEEPSEEK_API_KEY` = `your-actual-deepseek-api-key`

2. **Deploy the Edge Function**:
   ```bash
   npx supabase functions deploy mock-interview-ai
   ```

3. **Test the Integration**:
   - Go to `/mock-interview` in the app
   - Start an AI interview
   - Answer a question
   - You should get AI-powered scoring and feedback

## How It Works

- **Question Generation**: Uses DeepSeek to generate domain-specific questions
- **Answer Evaluation**: DeepSeek analyzes answers for:
  - Technical accuracy
  - Completeness  
  - Communication clarity
  - Depth of understanding
- **Dynamic Scoring**: 1-10 scale with detailed feedback
- **Fallback**: Local evaluation if AI service unavailable

## Expected Behavior

✅ **With DeepSeek API**: Intelligent, contextual feedback
✅ **Without API**: Basic local evaluation as fallback
✅ **Error Handling**: Graceful degradation in all scenarios

The system now uses your DeepSeek API key for professional-grade interview evaluation!