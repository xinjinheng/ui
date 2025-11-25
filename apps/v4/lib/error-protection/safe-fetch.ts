import { ExceptionType, ExceptionContext, SafeFetchConfig, RetryStrategyConfig } from './types'
import { exceptionLogger } from './exception-logger'
import { safeAccessor } from './safe-accessor'

class SafeFetch {
  private defaultRetryStrategy: RetryStrategyConfig = {
    maxRetries: 3,
    initialDelay: 1000,
    backoffFactor: 2,
  }

  private defaultTimeout: number = 10000

  /**
   * 安全请求方法
   * @param url 请求URL
   * @param options 请求选项
   * @param config 安全请求配置
   */
  async fetch<T = any>(url: string, options?: RequestInit, config?: SafeFetchConfig): Promise<T> {
    const retryStrategy = config?.retryStrategy || this.defaultRetryStrategy
    const timeout = config?.timeout || this.defaultTimeout
    const fallbackData = config?.fallbackData
    const scene = config?.scene

    let attempt = 0

    while (attempt <= retryStrategy.maxRetries) {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), timeout)

        const response = await fetch(url, {
          ...options,
          signal: controller.signal,
        })

        clearTimeout(timeoutId)

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        const data = await response.json()
        return data as T
      } catch (error) {
        attempt++

        // 如果是最后一次尝试或用户取消，抛出错误
        if (attempt > retryStrategy.maxRetries || (error as Error).name === 'AbortError') {
          const context: ExceptionContext = {
            type: this.determineExceptionType(error),
            message: error instanceof Error ? error.message : 'Fetch failed',
            scene: scene || url,
            timestamp: Date.now(),
          }

          exceptionLogger.log(context)

          // 如果有 fallback 数据，返回 fallback 数据
          if (fallbackData !== undefined) {
            return fallbackData as T
          }

          throw error
        }

        // 等待重试
        const delay = retryStrategy.initialDelay * Math.pow(retryStrategy.backoffFactor, attempt - 1)
        await this.delay(delay)
      }
    }

    // 这里应该不会到达，因为循环会在 attempt > maxRetries 时抛出错误
    throw new Error('Fetch failed after maximum retries')
  }

  /**
   * 延迟函数
   * @param ms 延迟毫秒数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 根据错误对象确定异常类型
   */
  private determineExceptionType(error: any): ExceptionType {
    if (!error) return ExceptionType.UNKNOWN

    const errorMessage = error.message.toLowerCase()

    if (errorMessage.includes('abort')) {
      return ExceptionType.NETWORK_ERROR
    } else if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('xhr')) {
      return ExceptionType.NETWORK_ERROR
    } else if (errorMessage.includes('json') || errorMessage.includes('parse')) {
      return ExceptionType.DATA_ERROR
    }

    return ExceptionType.UNKNOWN
  }

  /**
   * 安全获取本地JSON数据
   * @param path 本地JSON文件路径
   * @param fallbackData  fallback 数据
   * @param scene 触发场景
   */
  async fetchLocalJson<T = any>(path: string, fallbackData: T, scene?: string): Promise<T> {
    try {
      const response = await fetch(path)
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      return data as T
    } catch (error) {
      const context: ExceptionContext = {
        type: this.determineExceptionType(error),
        message: error instanceof Error ? error.message : 'Local JSON fetch failed',
        scene,
        timestamp: Date.now(),
      }

      exceptionLogger.log(context)
      return fallbackData
    }
  }
}

// 创建全局安全请求实例
export const safeFetch = new SafeFetch()
