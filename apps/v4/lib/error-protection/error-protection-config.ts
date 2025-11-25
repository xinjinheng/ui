/**
 * 异常防护配置类，用于管理异常防护体系的配置
 */

import { ExceptionLoggerConfig } from './exception-logger';
import { ExceptionInterceptorConfig } from './exception-interceptor';
import { SafeFetchConfig } from './safe-fetch';
import { MemoryGuardConfig } from './memory-guard';

/**
 * 异常防护级别
 */
export type ErrorProtectionLevel = 'development' | 'production' | 'strict';

/**
 * 完整的异常防护配置
 */
export interface ErrorProtectionConfig {
  // 防护级别
  level: ErrorProtectionLevel;
  // 异常日志配置
  logger: ExceptionLoggerConfig;
  // 异常拦截器配置
  interceptor: ExceptionInterceptorConfig;
  // 安全请求配置
  safeFetch: SafeFetchConfig;
  // 内存监控配置
  memoryGuard: MemoryGuardConfig;
  // 是否启用错误中心
  enableErrorCenter: boolean;
  // 是否启用性能基准看板
  enablePerformanceDashboard: boolean;
}

/**
 * 异常防护配置类
 */
export class ErrorProtectionConfigManager {
  private config: ErrorProtectionConfig;
  private static instance: ErrorProtectionConfigManager;

  private constructor() {
    // 默认配置
    this.config = this.getDefaultConfig('production');
  }

  /**
   * 获取单例实例
   * @returns 异常防护配置类实例
   */
  public static getInstance(): ErrorProtectionConfigManager {
    if (!ErrorProtectionConfigManager.instance) {
      ErrorProtectionConfigManager.instance = new ErrorProtectionConfigManager();
    }
    return ErrorProtectionConfigManager.instance;
  }

  /**
   * 获取默认配置
   * @param level 防护级别
   * @returns 默认配置
   */
  private getDefaultConfig(level: ErrorProtectionLevel): ErrorProtectionConfig {
    const baseConfig: Omit<ErrorProtectionConfig, 'level'> = {
      logger: {
        enabled: true,
        recordStackTrace: true,
        sendToServer: false,
        level: 'error',
      },
      interceptor: {
        enabled: true,
        catchGlobalRejections: true,
        catchGlobalErrors: true,
        defaultHandler: () => {},
        customHandlers: new Map(),
      },
      safeFetch: {
        timeout: 10000,
        retryCount: 3,
        retryDelay: 1000,
        exponentialBackoff: true,
        enableFallback: false,
        cacheResponse: true,
        cacheExpiration: 300000,
      },
      memoryGuard: {
        enabled: true,
        taskListThreshold: 500,
        domNodeThreshold: 10000,
        memoryThreshold: 500,
        monitoringInterval: 5000,
      },
      enableErrorCenter: true,
      enablePerformanceDashboard: true,
    };

    switch (level) {
      case 'development':
        return {
          ...baseConfig,
          level: 'development',
          logger: {
            ...baseConfig.logger,
            level: 'debug',
            sendToServer: false,
          },
          interceptor: {
            ...baseConfig.interceptor,
          },
        };

      case 'production':
        return {
          ...baseConfig,
          level: 'production',
          logger: {
            ...baseConfig.logger,
            level: 'error',
            sendToServer: true,
          },
          interceptor: {
            ...baseConfig.interceptor,
          },
        };

      case 'strict':
        return {
          ...baseConfig,
          level: 'strict',
          logger: {
            ...baseConfig.logger,
            level: 'info',
            sendToServer: true,
          },
          interceptor: {
            ...baseConfig.interceptor,
          },
          safeFetch: {
            ...baseConfig.safeFetch,
            retryCount: 5,
            retryDelay: 2000,
            enableFallback: true,
          },
          memoryGuard: {
            ...baseConfig.memoryGuard,
            taskListThreshold: 300,
            domNodeThreshold: 8000,
            memoryThreshold: 400,
            monitoringInterval: 3000,
          },
        };

      default:
        return {
          ...baseConfig,
          level: 'production',
        };
    }
  }

  /**
   * 获取当前配置
   * @returns 当前配置
   */
  public getConfig(): ErrorProtectionConfig {
    return this.config;
  }

  /**
   * 更新配置
   * @param config 新配置
   */
  public updateConfig(config: Partial<ErrorProtectionConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 设置防护级别
   * @param level 防护级别
   */
  public setProtectionLevel(level: ErrorProtectionLevel): void {
    const defaultConfig = this.getDefaultConfig(level);
    this.config = { ...this.config, ...defaultConfig, level };
  }

  /**
   * 获取防护级别
   * @returns 防护级别
   */
  public getProtectionLevel(): ErrorProtectionLevel {
    return this.config.level;
  }

  /**
   * 启用错误中心
   */
  public enableErrorCenter(): void {
    this.config.enableErrorCenter = true;
  }

  /**
   * 禁用错误中心
   */
  public disableErrorCenter(): void {
    this.config.enableErrorCenter = false;
  }

  /**
   * 启用性能基准看板
   */
  public enablePerformanceDashboard(): void {
    this.config.enablePerformanceDashboard = true;
  }

  /**
   * 禁用性能基准看板
   */
  public disablePerformanceDashboard(): void {
    this.config.enablePerformanceDashboard = false;
  }
}

/**
 * 异常防护配置实例
 */
export const errorProtectionConfig = ErrorProtectionConfigManager.getInstance();
