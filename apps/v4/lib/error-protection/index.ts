/**
 * 异常防护体系入口文件
 * 统一导出所有异常防护组件和工具
 */

// 安全访问工具
export { SafeAccessor, safeGet, safeSet, safeDelete } from './safe-accessor';

// 异常日志记录器
export { ExceptionLogger, exceptionLogger, ExceptionLog, ExceptionLoggerConfig } from './exception-logger';

// 异常拦截器
export { ExceptionInterceptor, exceptionInterceptor, ExceptionHandler, ExceptionInterceptorConfig } from './exception-interceptor';

// 安全请求工具
export { SafeFetch, safeFetch, fetchSafe, SafeFetchConfig } from './safe-fetch';

// 错误边界高阶组件
export { withErrorBoundary, ErrorBoundary, ErrorBoundaryConfig } from './with-error-boundary';

// 内存监控模块
export { MemoryGuard, memoryGuard, MemoryGuardConfig } from './memory-guard';

// 错误中心组件
export { ErrorCenter } from './error-center';

// 异常防护配置
export { ErrorProtectionConfigManager, errorProtectionConfig, ErrorProtectionConfig, ErrorProtectionLevel } from './error-protection-config';

/**
 * 初始化异常防护体系
 * @param config 异常防护配置
 */
export const initErrorProtection = (config?: Partial<ErrorProtectionConfig>): void => {
  if (config) {
    errorProtectionConfig.updateConfig(config);
  }

  // 启动内存监控
  memoryGuard.startMonitoring();

  console.log('Error protection system initialized with level:', errorProtectionConfig.getProtectionLevel());
};
