import { ExceptionType, ExceptionContext } from './types'
import { exceptionLogger } from './exception-logger'

class ExceptionInterceptor {
  private isInitialized = false

  /**
   * 初始化异常拦截器
   */
  initialize(): void {
    if (this.isInitialized) return

    // 捕获全局未处理的Promise拒绝
    window.addEventListener('unhandledrejection', this.handleUnhandledRejection)

    // 捕获全局未处理的错误
    window.addEventListener('error', this.handleGlobalError)

    // 捕获资源加载错误
    window.addEventListener('load', this.handleLoadError)

    this.isInitialized = true
  }

  /**
   * 销毁异常拦截器
   */
  destroy(): void {
    if (!this.isInitialized) return

    window.removeEventListener('unhandledrejection', this.handleUnhandledRejection)
    window.removeEventListener('error', this.handleGlobalError)
    window.removeEventListener('load', this.handleLoadError)

    this.isInitialized = false
  }

  /**
   * 处理未处理的Promise拒绝
   */
  private handleUnhandledRejection = (event: PromiseRejectionEvent): void => {
    const context: ExceptionContext = {
      type: ExceptionType.NETWORK_ERROR,
      message: event.reason?.message || 'Unhandled Promise rejection',
      stack: event.reason?.stack,
      timestamp: Date.now(),
    }

    exceptionLogger.log(context)
  }

  /**
   * 处理全局错误
   */
  private handleGlobalError = (event: ErrorEvent): void => {
    // 忽略资源加载错误，因为它们会在load事件中处理
    if (event.target instanceof HTMLScriptElement || event.target instanceof HTMLLinkElement) {
      return
    }

    const context: ExceptionContext = {
      type: this.determineExceptionType(event.error),
      message: event.error?.message || 'Global error',
      stack: event.error?.stack,
      timestamp: Date.now(),
    }

    exceptionLogger.log(context)
  }

  /**
   * 处理资源加载错误
   */
  private handleLoadError = (): void => {
    // 检查所有资源是否加载成功
    const scripts = document.querySelectorAll('script')
    scripts.forEach(script => {
      if (!script.src) return

      // 简单的资源加载检查
      try {
        // 这里只是一个示例，实际资源加载错误检测可能需要更复杂的逻辑
        const xhr = new XMLHttpRequest()
        xhr.open('HEAD', script.src, false)
        xhr.send()
        if (xhr.status !== 200) {
          throw new Error(`Resource load failed: ${script.src}`)
        }
      } catch (error) {
        const context: ExceptionContext = {
          type: ExceptionType.RESOURCE_ERROR,
          message: error instanceof Error ? error.message : 'Resource load failed',
          timestamp: Date.now(),
        }

        exceptionLogger.log(context)
      }
    })
  }

  /**
   * 根据错误对象确定异常类型
   */
  private determineExceptionType(error: any): ExceptionType {
    if (!error) return ExceptionType.UNKNOWN

    const errorMessage = error.message.toLowerCase()

    if (errorMessage.includes('null') || errorMessage.includes('undefined')) {
      return ExceptionType.NULL_POINTER
    } else if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('xhr')) {
      return ExceptionType.NETWORK_ERROR
    } else if (errorMessage.includes('json') || errorMessage.includes('parse') || errorMessage.includes('type') || errorMessage.includes('array')) {
      return ExceptionType.DATA_ERROR
    } else if (errorMessage.includes('memory') || errorMessage.includes('dom') || errorMessage.includes('node')) {
      return ExceptionType.RESOURCE_ERROR
    }

    return ExceptionType.UNKNOWN
  }
}

// 创建全局异常拦截器实例
export const exceptionInterceptor = new ExceptionInterceptor()
