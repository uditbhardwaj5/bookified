import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import BookSegment from '../models/book-segment.model';
import { voiceOptions, DEFAULT_VOICE, VOICE_SETTINGS } from '../config/constants';
import { escapeRegex } from '../utils/slug';
import mongoose from 'mongoose';

export const getVapiConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const vapiApiKey = process.env.VAPI_API_KEY || '';
    const assistantId = process.env.ASSISTANT_ID || '';

    res.status(200).json({
      success: true,
      data: {
        apiKey: vapiApiKey,
        assistantId,
        voiceOptions,
        defaultVoice: DEFAULT_VOICE,
        voiceSettings: VOICE_SETTINGS,
      },
    });
  } catch (error: any) {
    console.error('Get Vapi config error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch Vapi configuration',
    });
  }
};

// Helper function to process book search logic for Vapi tool call
async function processBookSearch(bookId: unknown, query: unknown) {
  if (bookId == null || query == null || query === '') {
    return { result: 'Missing bookId or query' };
  }

  const bookIdStr = String(bookId).trim();
  const queryStr = String(query).trim();

  if (!bookIdStr || bookIdStr === 'null' || bookIdStr === 'undefined' || !queryStr) {
    return { result: 'Missing bookId or query' };
  }

  try {
    const bookObjectId = new mongoose.Types.ObjectId(bookIdStr);

    let segments: any[] = [];
    try {
      segments = await BookSegment.find({
        bookId: bookObjectId,
        $text: { $search: queryStr },
      })
        .select('_id bookId content segmentIndex pageNumber wordCount')
        .sort({ score: { $meta: 'textScore' } })
        .limit(3)
        .lean();
    } catch {
      segments = [];
    }

    if (segments.length === 0) {
      const keywords = queryStr.split(/\s+/).filter((k) => k.length > 2);
      const pattern = keywords.map(escapeRegex).join('|');

      segments = await BookSegment.find({
        bookId: bookObjectId,
        content: { $regex: pattern || escapeRegex(queryStr), $options: 'i' },
      })
        .select('_id bookId content segmentIndex pageNumber wordCount')
        .sort({ segmentIndex: 1 })
        .limit(3)
        .lean();
    }

    if (!segments || segments.length === 0) {
      return { result: 'No information found about this topic in the book.' };
    }

    const combinedText = segments.map((seg) => seg.content).join('\n\n');
    return { result: combinedText };
  } catch (err: any) {
    console.error('Error in processBookSearch:', err);
    return { result: 'Error searching book content.' };
  }
}

function parseArgs(args: unknown): Record<string, unknown> {
  if (!args) return {};
  if (typeof args === 'string') {
    try {
      return JSON.parse(args);
    } catch {
      return {};
    }
  }
  return args as Record<string, unknown>;
}

export const searchBookWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body;
    console.log('Vapi search-book webhook payload:', JSON.stringify(body, null, 2));

    const functionCall = body?.message?.functionCall;
    const toolCallList = body?.message?.toolCallList || body?.message?.toolCalls;

    // Handle single functionCall format
    if (functionCall) {
      const { name, parameters } = functionCall;
      const parsed = parseArgs(parameters);

      if (name === 'searchBook') {
        const result = await processBookSearch(parsed.bookId, parsed.query);
        res.status(200).json(result);
        return;
      }

      res.status(200).json({ result: `Unknown function: ${name}` });
      return;
    }

    // Handle toolCallList format (array of calls)
    if (!toolCallList || toolCallList.length === 0) {
      res.status(200).json({
        results: [{ result: 'No tool calls found' }],
      });
      return;
    }

    const results = [];

    for (const toolCall of toolCallList) {
      const { id, function: func } = toolCall;
      const name = func?.name;
      const args = parseArgs(func?.arguments);

      if (name === 'searchBook') {
        const searchResult = await processBookSearch(args.bookId, args.query);
        results.push({ toolCallId: id, ...searchResult });
      } else {
        results.push({ toolCallId: id, result: `Unknown function: ${name}` });
      }
    }

    res.status(200).json({ results });
  } catch (error: any) {
    console.error('Vapi search-book webhook error:', error);
    res.status(500).json({
      results: [{ result: 'Error processing search request' }],
    });
  }
};
