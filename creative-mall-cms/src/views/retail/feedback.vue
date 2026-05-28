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
import { ref, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { chatWithAI, getChatHistory } from '@/api/modules/retail';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const messagesRef = ref<HTMLElement>();
const messages = ref<ChatMessage[]>([]);
const inputText = ref('');
const loading = ref(false);

function renderMarkdown(text: string): string {
  return text
    .replace(/\n/g, '<br>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.*?)`/g, '<code>$1</code>');
}

async function loadHistory() {
  try {
    const res = await getChatHistory(50);
    if (res.data && res.data.length > 0) {
      messages.value = res.data;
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
    console.log('[Chat] raw response:', JSON.stringify(res));
    const reply = typeof res === 'string' ? res : (res?.reply ?? '');
    if (reply && typeof reply === 'string' && reply.length > 0) {
      messages.value.push({ role: 'assistant', content: reply });
    } else {
      ElMessage.error('AI 无响应，reply=' + JSON.stringify(res));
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

.chat-input-area { padding: 12px 16px; border-top: 1px solid #ebeef5; display: flex; gap: 8px; align-items: flex-end; }
.chat-input-area :deep(.el-textarea__inner) { resize: none; }
.send-btn { flex-shrink: 0; }
</style>