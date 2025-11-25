// 导出类型
export * from './types'

// 导出核心工具
export { exceptionRegistry } from './exception-registry'
export { exceptionLogger, defaultErrorProtectionConfig } from './exception-logger'
export { exceptionInterceptor } from './exception-interceptor'
export { safeAccessor } from './safe-accessor'
export { safeFetch } from './safe-fetch'
export { ErrorBoundary, withErrorBoundary } from './error-boundary'
export { resourceGuard } from './resource-guard'

// 初始化函数
export function initializeErrorProtection(): void {
  exceptionInterceptor.initialize()
  resourceGuard.initialize()
}

// 销毁函数
export function destroyErrorProtection(): void {
  exceptionInterceptor.destroy()
  resourceGuard.destroy()
}
