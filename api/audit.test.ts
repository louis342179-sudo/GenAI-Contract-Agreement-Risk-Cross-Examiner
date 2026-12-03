import { describe, expect, it, afterEach, vi } from 'vitest';
import type { Request, Response } from 'express';
import auditHandler from './audit.ts';

interface MockResponseState {
  statusCode: number;
  body: unknown;
  headers: Record<string, string>;
}

function createMockReqRes(options: {
  method?: string;
  body?: unknown;
  ip?: string;
  headers?: Record<string, string>;
}): { req: Request; res: Response; state: MockResponseState } {
  const state: MockResponseState = {
    statusCode: 200,
    body: undefined,
    headers: {},
  };

  const req = {
    method: options.method ?? 'POST',
    body: options.body ?? {},
    ip: options.ip ?? `127.0.0.${Math.floor(Math.random() * 200) + 10}`,
    headers: options.headers ?? {},
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as Request;

  const mockRes = {
    writableEnded: false,
    writableFinished: false,
    setHeader(name: string, value: string) {
      state.headers[name.toLowerCase()] = value;
      return mockRes;
    },
    status(code: number) {
      state.statusCode = code;
      return mockRes;
    },
    json(payload: unknown) {
      state.body = payload;
      mockRes.writableEnded = true;
      mockRes.writableFinished = true;
      return mockRes;
    },
  };

  return { req, res: mockRes as unknown as Response, state };
}

describe('api/audit handler — validation, auth, and method guards', () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
    vi.restoreAllMocks();
  });

  it('returns 405 METHOD_NOT_ALLOWED for GET requests', async () => {
    const { req, res, state } = createMockReqRes({ method: 'GET' });
    await auditHandler(req, res);

    expect(state.statusCode).toBe(405);
    expect(state.headers['cache-control']).toBe('private, no-store');
    expect((state.body as { errorCode: string }).errorCode).toBe('METHOD_NOT_ALLOWED');
  });

  it('returns 400 INVALID_PAYLOAD when request schema validation fails', async () => {
    const { req, res, state } = createMockReqRes({
      method: 'POST',
      body: { maskedText: 12345 },
    });
    await auditHandler(req, res);

    expect(state.statusCode).toBe(400);
    expect((state.body as { errorCode: string }).errorCode).toBe('INVALID_PAYLOAD');
  });

  it('returns 400 EMPTY_INPUT when both maskedText and imageBase64 are empty', async () => {
    const { req, res, state } = createMockReqRes({
      method: 'POST',
      body: { maskedText: '   ' },
    });
    await auditHandler(req, res);

    expect(state.statusCode).toBe(400);
    expect((state.body as { errorCode: string }).errorCode).toBe('EMPTY_INPUT');
  });

  it('returns 503 MISSING_API_KEY when GEMINI_API_KEY is unset or placeholder', async () => {
    process.env.GEMINI_API_KEY = '';
    const { req, res, state } = createMockReqRes({
      method: 'POST',
      body: { maskedText: 'Monthly rent ₹25,000, security deposit ₹2,50,000.' },
    });
    await auditHandler(req, res);

    expect(state.statusCode).toBe(503);
    expect((state.body as { errorCode: string }).errorCode).toBe('MISSING_API_KEY');
  });
});
