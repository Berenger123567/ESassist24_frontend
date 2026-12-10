import { useCallback, useEffect, useRef, useState } from 'react'

export interface AsyncDataState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

export function useAsyncData<T>(
  load: () => Promise<T>,
  deps: readonly unknown[],
): AsyncDataState<T> & { reload: () => void } {
  const [state, setState] = useState<AsyncDataState<T>>({
    data: null,
    loading: true,
    error: null,
  })
  const [reloadToken, setReloadToken] = useState(0)
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })
  const depsKey = JSON.stringify(deps)

  useEffect(() => {
    let active = true

    Promise.resolve()
      .then(() => {
        if (active) setState((previous) => ({ ...previous, loading: true, error: null }))
        return loadRef.current()
      })
      .then((value) => {
        if (active) setState({ data: value, loading: false, error: null })
      })
      .catch((cause: unknown) => {
        if (!active) return
        const message = cause instanceof Error ? cause.message : 'La ressource n’a pas pu être chargée.'
        setState({ data: null, loading: false, error: message })
      })

    return () => {
      active = false
    }
  }, [depsKey, reloadToken])

  const reload = useCallback(() => {
    setReloadToken((value) => value + 1)
  }, [])

  return { ...state, reload }
}
