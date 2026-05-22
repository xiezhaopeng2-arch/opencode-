import { config } from '../config'

/**
 * 统一的 LLM 调用封装（兼容 DeepSeek / OpenAI / 兼容端点）
 */
export async function callLLM(
  prompt: string,
  system: string,
  timeoutMs = 30000,
): Promise<string> {
  const { apiKey, baseUrl, model } = config.llm

  if (!apiKey) {
    console.warn('[LLM] 未配置 API Key')
    return ''
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
        temperature: 0.8,
        max_tokens: 4096,
      }),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!resp.ok) {
      console.warn(`[LLM] API ${resp.status} ${resp.statusText}`)
      return ''
    }

    const data = (await resp.json()) as any
    return data.choices?.[0]?.message?.content || ''
  } catch (err: any) {
    clearTimeout(timeoutId)
    if (err.name === 'AbortError') {
      console.warn('[LLM] 请求超时')
      return ''
    }
    console.warn(`[LLM] 请求失败: ${err.message}`)
    return ''
  }
}
