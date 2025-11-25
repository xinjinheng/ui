/**
 * 异常拦截器基类，用于统一捕获异步异常
 */

import { exceptionLogger } from './exception-logger';

/**
 * 异常处理函数类型
 */
export type ExceptionHandler = (error: Error, context?: string) => void;

/**
 * 异常拦截器配置
 */
export interface ExceptionInterceptorConfig {
  // 是否启用拦截器
  enabled: boolean;
  // 是否捕获全局 Promise 拒绝
  catchGlobalRejections: boolean;
  // 是否捕获全局错误
  catchGlobalErrors: boolean;
  // 默认异常处理函数
  defaultHandler: ExceptionHandler;
  // 自定义异常处理函数映射
  customHandlers: Map<new (...args: any[]) => Error, ExceptionHandler>;
}

/**
 * 异常拦截器类
 */
export class ExceptionInterceptor {
  private config: ExceptionInterceptorConfig;
  private static instance: ExceptionInterceptor;

  private constructor(config: Partial<ExceptionInterceptorConfig> = {}) {
    this.config = {
      enabled: true,
      catchGlobalRejections: true,
      catchGlobalErrors: true,
      defaultHandler: (error, context) => {
        exceptionLogger.error(error, context);
      },
      customHandlers: new Map(),
      ...config,
    };

    this.init();
  }

  /**
   * 获取单例实例
   * @param config 配置
   * @returns 异常拦截器实例
   */
  public static getInstance(config: Partial<ExceptionInterceptorConfig> = {}): ExceptionInterceptor {
    if (!ExceptionInterceptor.instance) {
      ExceptionInterceptor.instance = new ExceptionInterceptor(config);
    }
    return ExceptionInterceptor.instance;
  }

  /**
   * 更新配置
   * @param config 配置
   */
  public updateConfig(config: Partial<ExceptionInterceptorConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 初始化拦截器
   */
  private init(): void {
    if (this.config.catchGlobalErrors) {
      this.setupGlobalErrorHandler();
    }

    if (this.config.catchGlobalRejections) {
      this.setupGlobalRejectionHandler();
    }
  }

  /**
   * 设置全局错误处理
   */
  private setupGlobalErrorHandler(): void {
    window.addEventListener('error', (event) => {
      if (!this.config.enabled) return;

      event.preventDefault();
      const error = event.error as Error;
      this.handleException(error, 'Global Error');
    });
  }

  /**
   * 设置全局 Promise 拒绝处理
   */
  private setupGlobalRejectionHandler(): void {
    window.addEventListener('unhandledrejection', (event) => {
      if (!this.config.enabled) return;

      event.preventDefault();
      const error = event.reason as Error;
      this.handleException(error, 'Unhandled Promise Rejection');
    });
  }

  /**
   * 处理异常
   * @param error 错误对象
   * @param context 触发场景
   */
  public handleException(error: Error, context?: string): void {
    if (!this.config.enabled) return;

    // 查找自定义异常处理函数
    const handler = this.config.customHandlers.get(error.constructor as new (...args: any[]) => Error);
    if (handler) {
      try {
        handler(error, context);
      } catch (err) {
        // 如果自定义处理函数出错，使用默认处理函数
        this.config.defaultHandler(err as Error, `Custom handler failed for ${context}`);
      }
    } else {
      // 使用默认处理函数
      this.config.defaultHandler(error, context);
    }
  }

  /**
   * 注册自定义异常处理函数
   * @param errorType 异常类型
   * @param handler 处理函数
   */
  public registerExceptionHandler<T extends Error>(
    errorType: new (...args: any[]) => T,
    handler: (error: T, context?: string) => void
  ): void {
    this.config.customHandlers.set(errorType as new (...args: any[]) => Error, handler as ExceptionHandler);
  }

  /**
   * 移除自定义异常处理函数
   * @param errorType 异常类型
   */
  public unregisterExceptionHandler<T extends Error>(errorType: new (...args: any[]) => T): void {
    this.config.customHandlers.delete(errorType as new (...args: any[]) => Error);
  }

  /**
   * 包装函数，捕获其中的异常
   * @param fn 要包装的函数
   * @param context 触发场景
   * @returns 包装后的函数
   */
  public wrap<T extends (...args: any[]) => any>(fn: T, context?: string): (...args: Parameters<T>) => ReturnType<T> {
    return (...args: Parameters<T>) => {
      try {
        const result = fn(...args);

        // 如果是 Promise，捕获其拒绝并重新抛出
        if (result instanceof Promise) {
          return result.catch((error) => {
            this.handleException(error, context);
            throw error;
          }) as ReturnType<T>;
        }

        return result;
      } catch (error) {
        this.handleException(error as Error, context);
        throw error;
      }
    };
  }

  /**
   * 包装异步函数，捕获其中的异常
   * @param fn 要包装的异步函数
   * @param context 触发场景
   * @returns 包装后的异步函数
   */
  public wrapAsync<T extends (...args: any[]) => Promise<any>>(
    fn: T,
    context?: string
  ): (...args: Parameters<T>) => ReturnType<T> {
    return async (...args: Parameters<T>) => {
      try {
        return await fn(...args);
      } catch (error) {
        this.handleException(error as Error, context);
        throw error;
      }
    };
  }
}

/**
 * 异常拦截器实例
 */
export const exceptionInterceptor = ExceptionInterceptor.getInstance();
