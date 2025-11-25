/**
 * 异常日志记录器，用于标准化异常日志记录
 */

/**
 * 异常日志配置
 */
export interface ExceptionLoggerConfig {
  // 是否启用日志记录
  enabled: boolean;
  // 是否记录堆栈轨迹
  recordStackTrace: boolean;
  // 是否将日志发送到服务器
  sendToServer: boolean;
  // 服务器日志接口 URL
  serverUrl?: string;
  // 日志级别
  level: 'debug' | 'info' | 'warn' | 'error';
}

/**
 * 异常日志数据结构
 */
export interface ExceptionLog {
  // 异常 ID
  id: string;
  // 异常类型
  type: string;
  // 异常消息
  message: string;
  // 堆栈轨迹
  stack?: string;
  // 触发场景
  context?: string;
  // 环境信息
  environment: {
    // 浏览器名称
    browser: string;
    // 浏览器版本
    browserVersion: string;
    // 操作系统
    os: string;
    // 操作系统版本
    osVersion: string;
    // 设备类型
    deviceType: 'desktop' | 'mobile' | 'tablet';
    // 网络类型
    networkType?: string;
    // 用户代理字符串
    userAgent: string;
  };
  // 时间戳
  timestamp: number;
  // 页面 URL
  url: string;
  // 用户 ID（如果有）
  userId?: string;
  // 额外数据
  extra?: any;
}

/**
 * 异常日志记录器类
 */
export class ExceptionLogger {
  private config: ExceptionLoggerConfig;
  private static instance: ExceptionLogger;

  private constructor(config: Partial<ExceptionLoggerConfig> = {}) {
    this.config = {
      enabled: true,
      recordStackTrace: true,
      sendToServer: false,
      level: 'error',
      ...config,
    };
  }

  /**
   * 获取单例实例
   * @param config 配置
   * @returns 异常日志记录器实例
   */
  public static getInstance(config: Partial<ExceptionLoggerConfig> = {}): ExceptionLogger {
    if (!ExceptionLogger.instance) {
      ExceptionLogger.instance = new ExceptionLogger(config);
    }
    return ExceptionLogger.instance;
  }

  /**
   * 更新配置
   * @param config 配置
   */
  public updateConfig(config: Partial<ExceptionLoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 记录调试日志
   * @param message 日志消息
   * @param extra 额外数据
   */
  public debug(message: string, extra?: any): void {
    if (this.config.enabled && this.config.level === 'debug') {
      this.log('debug', message, extra);
    }
  }

  /**
   * 记录信息日志
   * @param message 日志消息
   * @param extra 额外数据
   */
  public info(message: string, extra?: any): void {
    if (this.config.enabled && ['debug', 'info'].includes(this.config.level)) {
      this.log('info', message, extra);
    }
  }

  /**
   * 记录警告日志
   * @param message 日志消息
   * @param extra 额外数据
   */
  public warn(message: string, extra?: any): void {
    if (this.config.enabled && ['debug', 'info', 'warn'].includes(this.config.level)) {
      this.log('warn', message, extra);
    }
  }

  /**
   * 记录错误日志
   * @param error 错误对象
   * @param context 触发场景
   * @param extra 额外数据
   */
  public error(error: Error, context?: string, extra?: any): void {
    if (this.config.enabled && ['debug', 'info', 'warn', 'error'].includes(this.config.level)) {
      const log = this.createLog(error, context, extra);
      this.outputLog(log);
      if (this.config.sendToServer && this.config.serverUrl) {
        this.sendToServer(log);
      }
    }
  }

  /**
   * 创建异常日志
   * @param error 错误对象
   * @param context 触发场景
   * @param extra 额外数据
   * @returns 异常日志
   */
  private createLog(error: Error, context?: string, extra?: any): ExceptionLog {
    return {
      id: this.generateId(),
      type: error.constructor.name,
      message: error.message,
      stack: this.config.recordStackTrace ? error.stack : undefined,
      context,
      environment: this.getEnvironmentInfo(),
      timestamp: Date.now(),
      url: window.location.href,
      extra,
    };
  }

  /**
   * 输出日志到控制台
   * @param log 异常日志
   */
  private outputLog(log: ExceptionLog): void {
    const { type, message, context, timestamp, stack } = log;
    const time = new Date(timestamp).toISOString();
    const prefix = `[ExceptionLogger] ${time} ${type}: ${message}`;
    const contextInfo = context ? ` (Context: ${context})` : '';

    switch (this.config.level) {
      case 'debug':
        console.debug(prefix + contextInfo);
        break;
      case 'info':
        console.info(prefix + contextInfo);
        break;
      case 'warn':
        console.warn(prefix + contextInfo);
        break;
      case 'error':
        console.error(prefix + contextInfo);
        break;
    }

    if (stack) {
      console.error(stack);
    }

    if (log.extra) {
      console.debug('Extra data:', log.extra);
    }
  }

  /**
   * 将日志发送到服务器
   * @param log 异常日志
   */
  private sendToServer(log: ExceptionLog): void {
    try {
      fetch(this.config.serverUrl!, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(log),
      }).catch((err) => {
        console.error('Failed to send exception log to server:', err);
      });
    } catch (err) {
      console.error('Failed to send exception log to server:', err);
    }
  }

  /**
   * 生成唯一 ID
   * @returns 唯一 ID
   */
  private generateId(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  /**
   * 获取环境信息
   * @returns 环境信息
   */
  private getEnvironmentInfo(): ExceptionLog['environment'] {
    const userAgent = navigator.userAgent;
    let browser = 'Unknown';
    let browserVersion = 'Unknown';
    let os = 'Unknown';
    let osVersion = 'Unknown';
    let deviceType: 'desktop' | 'mobile' | 'tablet' = 'desktop';

    // 检测浏览器
    if (userAgent.includes('Chrome')) {
      browser = 'Chrome';
      browserVersion = userAgent.match(/Chrome\/(\d+\.\d+)/)?.[1] || 'Unknown';
    } else if (userAgent.includes('Firefox')) {
      browser = 'Firefox';
      browserVersion = userAgent.match(/Firefox\/(\d+\.\d+)/)?.[1] || 'Unknown';
    } else if (userAgent.includes('Safari')) {
      browser = 'Safari';
      browserVersion = userAgent.match(/Version\/(\d+\.\d+)/)?.[1] || 'Unknown';
    } else if (userAgent.includes('Edge')) {
      browser = 'Edge';
      browserVersion = userAgent.match(/Edge\/(\d+\.\d+)/)?.[1] || 'Unknown';
    } else if (userAgent.includes('IE')) {
      browser = 'Internet Explorer';
      browserVersion = userAgent.match(/MSIE (\d+\.\d+)/)?.[1] || 'Unknown';
    }

    // 检测操作系统
    if (userAgent.includes('Windows')) {
      os = 'Windows';
      osVersion = userAgent.match(/Windows NT (\d+\.\d+)/)?.[1] || 'Unknown';
    } else if (userAgent.includes('Mac OS X')) {
      os = 'macOS';
      osVersion = userAgent.match(/Mac OS X (\d+_\d+)/)?.[1]?.replace('_', '.') || 'Unknown';
    } else if (userAgent.includes('Linux')) {
      os = 'Linux';
    } else if (userAgent.includes('Android')) {
      os = 'Android';
      osVersion = userAgent.match(/Android (\d+\.\d+)/)?.[1] || 'Unknown';
      deviceType = 'mobile';
    } else if (userAgent.includes('iOS')) {
      os = 'iOS';
      osVersion = userAgent.match(/OS (\d+_\d+)/)?.[1]?.replace('_', '.') || 'Unknown';
      deviceType = 'mobile';
    }

    // 检测设备类型
    if (window.innerWidth <= 768) {
      deviceType = 'mobile';
    } else if (window.innerWidth <= 1024) {
      deviceType = 'tablet';
    }

    return {
      browser,
      browserVersion,
      os,
      osVersion,
      deviceType,
      userAgent,
    };
  }
}

/**
 * 异常日志记录器实例
 */
export const exceptionLogger = ExceptionLogger.getInstance();
