import { handleObservationsRequest } from '../../server/aiHandlers.ts';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status(code: number): VercelRes;
  json(data: unknown): void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const result = await handleObservationsRequest(req.body);
  res.status(result.status).json(result.body);
}
