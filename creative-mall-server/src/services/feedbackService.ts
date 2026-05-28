import * as fs from 'fs';
import * as path from 'path';

const FEEDBACK_LOG_DIR = path.resolve(process.cwd(), 'logs');
const FEEDBACK_LOG_FILE = path.join(FEEDBACK_LOG_DIR, 'feedback.log');

export interface FeedbackEntry {
  date: string;
  role: string;
  text: string;
  decisionId?: string;
}

function ensureLogDir() {
  if (!fs.existsSync(FEEDBACK_LOG_DIR)) {
    fs.mkdirSync(FEEDBACK_LOG_DIR, { recursive: true });
  }
}

export function appendFeedback(entry: FeedbackEntry): void {
  ensureLogDir();
  const line = JSON.stringify(entry) + '\n';
  fs.appendFileSync(FEEDBACK_LOG_FILE, line, 'utf-8');
}

export function getFeedbackHistory(limit = 20): FeedbackEntry[] {
  ensureLogDir();
  if (!fs.existsSync(FEEDBACK_LOG_FILE)) return [];
  const raw = fs.readFileSync(FEEDBACK_LOG_FILE, 'utf-8');
  const lines = raw.split('\n').filter(Boolean).slice(-limit);
  return lines.map(line => JSON.parse(line) as FeedbackEntry);
}