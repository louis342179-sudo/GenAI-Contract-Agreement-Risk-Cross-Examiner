import type { Request, Response } from 'express';

export function isGeminiKeyConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(
    apiKey &&
      apiKey !== 'MY_GEMINI_API_KEY' &&
      apiKey !== 'your_key_here'
  );
}

export default function healthHandler(req: Request, res: Response): void {
  if (req.method !== 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    res.status(405).json({ errorCode: 'METHOD_NOT_ALLOWED', message: 'Use GET /api/health.' });
    return;
  }

  res.setHeader('Cache-Control', 'private, max-age=10');
  res.status(200).json({
    status: 'ok',
    geminiConfigured: isGeminiKeyConfigured(),
  });
}
