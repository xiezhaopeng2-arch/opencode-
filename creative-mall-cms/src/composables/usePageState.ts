import { ref, computed, type Ref, type ComputedRef } from 'vue'

export type PageState = 'loading' | 'empty' | 'error' | 'content'

export interface UsePageStateOptions<T> {
  initialData?: T
}

export interface UsePageStateReturn<T> {
  state: Ref<PageState>
  loading: ComputedRef<boolean>
  empty: ComputedRef<boolean>
  error: ComputedRef<boolean>
  content: ComputedRef<boolean>
  data: Ref<T | null>
  errorMessage: Ref<string>
  setLoading: () => void
  setSuccess: (_data?: T) => void
  setError: (_message?: string) => void
  setEmpty: () => void
  reset: () => void
}

export function usePageState<T = unknown>(
  options: UsePageStateOptions<T> = {}
): UsePageStateReturn<T> {
  const { initialData = null } = options

  const state = ref<PageState>('loading')
  const data = ref<T | null>(initialData) as Ref<T | null>
  const errorMessage = ref('')

  const loading = computed(() => state.value === 'loading')
  const empty = computed(() => state.value === 'empty')
  const error = computed(() => state.value === 'error')
  const content = computed(() => state.value === 'content')

  function setLoading() {
    state.value = 'loading'
    errorMessage.value = ''
  }

  function setSuccess(_newData?: T) {
    state.value = 'content'
    if (_newData !== undefined) {
      data.value = _newData
    }
    errorMessage.value = ''
  }

  function setError(_message = '加载失败') {
    state.value = 'error'
    errorMessage.value = _message
  }

  function setEmpty() {
    state.value = 'empty'
    errorMessage.value = ''
  }

  function reset() {
    state.value = 'loading'
    data.value = initialData
    errorMessage.value = ''
  }

  return {
    state,
    loading,
    empty,
    error,
    content,
    data,
    errorMessage,
    setLoading,
    setSuccess,
    setError,
    setEmpty,
    reset
  }
}

export interface UseAsyncDataOptions<T> extends UsePageStateOptions<T> {
  fetchFn: () => Promise<T>
}

export interface UseAsyncDataReturn<T> extends UsePageStateReturn<T> {
  execute: () => Promise<void>
  refresh: () => Promise<void>
}

export function useAsyncData<T = unknown>(
  options: UseAsyncDataOptions<T>
): UseAsyncDataReturn<T> {
  const { fetchFn, initialData = null } = options

  const pageState = usePageState<T>({ initialData })

  async function execute() {
    pageState.setLoading()
    try {
      const result = await fetchFn()
      if (result === null || (Array.isArray(result) && result.length === 0)) {
        pageState.setEmpty()
      } else {
        pageState.setSuccess(result)
      }
    } catch (err: any) {
      const message = err instanceof Error ? err.message : '未知错误'
      pageState.setError(message)
    }
  }

  async function refresh() {
    await execute()
  }

  return {
    ...pageState,
    execute,
    refresh
  }
}