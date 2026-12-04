import { getHealthPayload } from '../server/aiHandlers.ts';

interface VercelReq {
  method?: string;
}

interface VercelRes {
  status(code: number): VercelRes;
  json(data: unknown): void;
}

export default function handler(req: VercelReq, res: VercelRes) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const result = getHealthPayload();
  res.status(result.status).json(result.body);
}
