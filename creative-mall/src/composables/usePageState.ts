import { ref, computed, type Ref, type ComputedRef } from 'vue'

export type PageState = 'loading' | 'empty' | 'error' | 'success' | 'content'

export interface UsePageStateOptions<T> {
  immediate?: boolean
  initialData?: T
}

export interface UsePageStateReturn<T> {
  state: Ref<PageState>
  loading: ComputedRef<boolean>
  error: ComputedRef<boolean>
  empty: ComputedRef<boolean>
  success: ComputedRef<boolean>
  content: ComputedRef<boolean>
  data: Ref<T | null>
  errorMessage: Ref<string>
  setLoading: () => void
  setSuccess: (data?: T) => void
  setError: (message?: string) => void
  setEmpty: () => void
  reset: () => void
}

export function usePageState<T = unknown>(
  options: UsePageStateOptions<T> = {}
): UsePageStateReturn<T> {
  const { immediate = true, initialData = null } = options

  const state = ref<PageState>('loading')
  const data = ref<T | null>(initialData) as Ref<T | null>
  const errorMessage = ref('')

  const loading = computed(() => state.value === 'loading')
  const error = computed(() => state.value === 'error')
  const empty = computed(() => state.value === 'empty')
  const success = computed(() => state.value === 'success' || state.value === 'content')
  const content = computed(() => state.value === 'success' || state.value === 'content')

  function setLoading() {
    state.value = 'loading'
    errorMessage.value = ''
  }

  function setSuccess(newData?: T) {
    state.value = 'success'
    if (newData !== undefined) {
      data.value = newData
    }
    errorMessage.value = ''
  }

  function setError(message = '加载失败') {
    state.value = 'error'
    errorMessage.value = message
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

  if (immediate) {
    setLoading()
  }

  return {
    state,
    loading,
    error,
    empty,
    success,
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
  immediate?: boolean
}

export interface UseAsyncDataReturn<T> extends UsePageStateReturn<T> {
  execute: (force?: boolean) => Promise<void>
}

export function useAsyncData<T = unknown>(
  options: UseAsyncDataOptions<T>
): UseAsyncDataReturn<T> {
  const { fetchFn, immediate = true, initialData = null } = options

  const pageState = usePageState<T>({ initialData })

  async function execute(force = false) {
    if (pageState.loading.value && !force) return

    pageState.setLoading()
    try {
      const result = await fetchFn()
      if (result === null || result === undefined ||
          (Array.isArray(result) && result.length === 0) ||
          (typeof result === 'object' && Object.keys(result).length === 0)) {
        pageState.setEmpty()
      } else {
        pageState.setSuccess(result)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知错误'
      pageState.setError(message)
    }
  }

  if (immediate) {
    execute()
  }

  return {
    ...pageState,
    execute
  }
}