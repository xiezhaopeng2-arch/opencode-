import { Context } from 'koa';
import { appendFeedback, getFeedbackHistory } from '../services/feedbackService';
import { chatWithRetailAI, getChatHistory } from '../services/retailDiagnosisService';
import { success } from '../utils/response';

export async function submitFeedback(ctx: Context) {
  try {
    const { role, text, decisionId } = ctx.request.body as any;
    if (!text || !text.trim()) {
      return ctx.throw(400, '反馈内容不能为空');
    }
    appendFeedback({
      date: new Date().toISOString().slice(0, 10),
      role: role || '店长',
      text: text.trim(),
      decisionId,
    });
    return success(ctx, { ok: true });
  } catch (err: any) {
    return ctx.throw(err.status || 500, err.message || '提交反馈失败');
  }
}

export async function listFeedback(ctx: Context) {
  try {
    const limit = Math.min(parseInt(String(ctx.query.limit || '20'), 10), 50);
    const history = getFeedbackHistory(limit);
    return success(ctx, history);
  } catch (err: any) {
    return ctx.throw(500, '读取反馈历史失败');
  }
}

export async function chatWithAI(ctx: Context) {
  try {
    const { message } = ctx.request.body as any;
    if (!message || !message.trim()) {
      return ctx.throw(400, '消息不能为空');
    }
    const reply = await chatWithRetailAI(message.trim());
    return success(ctx, { reply });
  } catch (err: any) {
    return ctx.throw(500, err.message || 'AI 对话失败');
  }
}

export async function getChatMessages(ctx: Context) {
  try {
    const limit = Math.min(parseInt(String(ctx.query.limit || '50'), 10), 100);
    const history = getChatHistory(limit);
    return success(ctx, history);
  } catch (err: any) {
    return ctx.throw(500, '读取对话历史失败');
  }
}