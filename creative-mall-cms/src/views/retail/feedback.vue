<template>
  <div class="chat-panel">
    <el-card shadow="hover" class="chat-card">
      <template #header>
        <div class="chat-header">
          <span>AI 零售顾问</span>
          <span class="chat-tip">零售数据驱动的智能店长助手</span>
        </div>
      </template>

      <div class="chat-messages" ref="messagesRef">
        <div
          v-for="(msg, idx) in messages"
          :key="idx"
          :class="['message-row', msg.role]"
        >
          <div class="message-avatar">
            <el-avatar v-if="msg.role === 'user'" :size="28" icon="User" />
            <el-avatar v-else :size="28" class="ai-avatar" icon="ChatDotRound" />
          </div>
          <div class="message-bubble">
            <div class="message-text" v-html="renderMarkdown(msg.content)" />
            <!-- 只有 AI 回复含图表数据（即销售分析）时显示下载按钮 -->
            <div v-if="msg.role === 'assistant' && msg.content.includes('{chartType')" class="chart-download-bar">
              <el-button size="small" type="success" :icon="Download" @click="downloadVisualReport(msg)">
                📊 下载深度分析报告
              </el-button>
            </div>
          </div>
        </div>
        <div v-if="messages.length === 0" class="chat-empty">
          <el-empty description="开始对话吧，AI 店长随时待命" :image-size="60" />
        </div>
      </div>

      <div class="chat-input-area">
        <el-input
          v-model="inputText"
          type="textarea"
          :rows="2"
          placeholder="输入问题，例如：最近哪些商品退货率偏高？"
          :disabled="loading"
          @keydown.enter.ctrl="onSend"
        />
        <el-button type="primary" :loading="loading" @click="onSend" class="send-btn">
          发送
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { Download } from '@element-plus/icons-vue';
import { chatWithAI, getChatHistory, exportChatReport } from '@/api/modules/retail';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChartDirective {
  chartType: string;
  title: string;
  data: any[];
}

const messagesRef = ref<HTMLElement>();
const messages = ref<ChatMessage[]>([]);
const inputText = ref('');
const loading = ref(false);

// sessionStorage key — 标签页关闭自动清除，SPA 内导航不丢
const CHAT_KEY = 'retail_chat_messages';

function saveToStorage() {
  try { sessionStorage.setItem(CHAT_KEY, JSON.stringify(messages.value)); } catch { /* quota exceeded */ }
}

// 监听 messages 变化自动保存
watch(messages, () => saveToStorage(), { deep: true });

// 括号计数：从 start 位置找到匹配的 }，返回 {start, end}
function findClosingBrace(text: string, start: number): number {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) return i + 1; // 含右括号
    }
  }
  return text.length;
}

// 去掉字符串首尾空白和逗号后，修复单引号 JSON → 合法 JSON
function parseChartData(rawData: string): any[] | null {
  try {
    let s = rawData.trim();
    // 去掉尾部可能多余的逗号或空白
    if (s.endsWith(',')) s = s.slice(0, -1);
    // 单引号 → 双引号
    s = s.replace(/'/g, '"');
    // 只给对象 key 加引号：{key: 或 ,key: 后面跟冒号的
    s = s.replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":');
    return JSON.parse(s);
  } catch {
    return null;
  }
}

// 从文本中提取图表指令（括号计数法，不依赖正则）
function extractCharts(text: string): ChartDirective[] {
  const charts: ChartDirective[] = [];
  let i = 0;
  const prefix = '{chartType';
  while ((i = text.indexOf(prefix, i)) !== -1) {
    const end = findClosingBrace(text, i);
    const raw = text.slice(i, end);
    i = end;

    // 解析 chartType, title, data 三个字段
    const ctMatch = raw.match(/chartType\s*:\s*'([^']*)'/);
    const tiMatch = raw.match(/title\s*:\s*'([^']*)'/);
    const daMatch = raw.match(/data\s*:\s*(\[.*\])/);
    if (!ctMatch || !tiMatch || !daMatch) continue;

    const data = parseChartData(daMatch[1]);
    if (!data) continue;

    charts.push({ chartType: ctMatch[1], title: tiMatch[1], data });
  }
  return charts;
}

// 从文本中移除所有图表指令（括号计数法）
function stripChartDirectives(text: string): string {
  let result = '';
  let i = 0;
  const prefix = '{chartType';
  while (i < text.length) {
    const next = text.indexOf(prefix, i);
    if (next === -1) {
      result += text.slice(i);
      break;
    }
    result += text.slice(i, next);
    i = findClosingBrace(text, next);
  }
  return result;
}

// 纯文本 Markdown 渲染（隐藏图表指令）
function renderMarkdown(text: string): string {
  return stripChartDirectives(text)
    .replace(/\n/g, '<br>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.*?)`/g, '<code>$1</code>');
}

// 调用后端 /retail/chat/export 生成深度分析 HTML 并下载
async function downloadVisualReport(msg: ChatMessage) {
  // 找到此 AI 回复对应的用户问题（上一条 user 消息）
  const idx = messages.value.indexOf(msg);
  const userMsg = idx > 0 ? messages.value[idx - 1] : null;
  const question = userMsg?.role === 'user' ? userMsg.content : '';

  try {
    const html = await exportChatReport({
      message: question,
      reply: msg.content,
    }) as unknown as string;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report_${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    ElMessage.success('深度分析报告已下载');
  } catch (e: any) {
    ElMessage.error('导出失败：' + (e.message || '未知错误'));
  }
}

async function loadHistory() {
  // 优先从 sessionStorage 恢复（跨模块导航不丢）
  try {
    const cached = sessionStorage.getItem(CHAT_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        messages.value = parsed;
        scrollToBottom();
        return;
      }
    }
  } catch { /* corrupt data, fall through */ }

  // 无缓存时从后端加载
  try {
    const res = await getChatHistory(50);
    if (res.data && res.data.length > 0) {
      messages.value = res.data;
      saveToStorage();
      scrollToBottom();
    }
  } catch {
    // silently ignore
  }
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesRef.value) {
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight;
    }
  });
}

async function onSend() {
  const text = inputText.value.trim();
  if (!text || loading.value) return;

  messages.value.push({ role: 'user', content: text });
  inputText.value = '';
  loading.value = true;
  scrollToBottom();

  try {
    const res = await chatWithAI({ message: text }) as any;
    const reply = typeof res === 'string' ? res : (res?.reply ?? '');
    if (reply && typeof reply === 'string' && reply.length > 0) {
      messages.value.push({ role: 'assistant', content: reply });
    } else {
      ElMessage.error('AI 无响应');
    }
  } catch (e: any) {
    ElMessage.error(e.message || '发送失败');
    messages.value.pop();
  } finally {
    loading.value = false;
    scrollToBottom();
  }
}

loadHistory();
</script>

<style scoped>
.chat-panel { padding: 16px; height: 100%; display: flex; flex-direction: column; }
.chat-card { display: flex; flex-direction: column; height: calc(100vh - 120px); }
.chat-card :deep(.el-card__body) { display: flex; flex-direction: column; flex: 1; overflow: hidden; padding: 0; }

.chat-header { display: flex; align-items: center; gap: 12px; font-weight: 600; font-size: 14px; }
.chat-tip { font-size: 11px; color: #909399; font-weight: 400; }

.chat-messages { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.chat-empty { flex: 1; display: flex; align-items: center; justify-content: center; }

.message-row { display: flex; gap: 8px; align-items: flex-start; }
.message-row.user { flex-direction: row-reverse; }
.message-avatar { flex-shrink: 0; }
.ai-avatar { background: #409eff; }

.message-bubble { max-width: 75%; background: #f5f7fa; border-radius: 8px; padding: 8px 12px; font-size: 13px; line-height: 1.6; }
.message-row.user .message-bubble { background: #409eff; color: #fff; }
.message-text { word-break: break-word; }
.message-text :deep(code) { background: #e8e8e8; padding: 1px 4px; border-radius: 3px; font-size: 12px; }
.message-row.user .message-text :deep(code) { background: #2a70b8; }

/* 图表下载栏 */
.chart-download-bar { margin-top: 10px; padding-top: 8px; border-top: 1px dashed #dcdfe6; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.chart-hint { font-size: 11px; color: #909399; }

.chat-input-area { padding: 12px 16px; border-top: 1px solid #ebeef5; display: flex; gap: 8px; align-items: flex-end; }
.chat-input-area :deep(.el-textarea__inner) { resize: none; }
.send-btn { flex-shrink: 0; }
</style>
