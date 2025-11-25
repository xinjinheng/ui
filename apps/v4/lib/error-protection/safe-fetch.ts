/**
 * 安全请求工具，支持阶梯重试策略和备用数据源切换
 */

import { exceptionLogger } from './exception-logger';
import { exceptionInterceptor } from './exception-interceptor';

/**
 * 安全请求配置
 */
export interface SafeFetchConfig {
  // 请求超时时间（毫秒）
  timeout?: number;
  // 重试次数
  retryCount?: number;
  // 首重试间隔（毫秒）
  retryDelay?: number;
  // 是否指数递增重试间隔
  exponentialBackoff?: boolean;
  // 备用数据源 URL
  fallbackUrl?: string;
  // 是否启用备用数据源
  enableFallback?: boolean;
  // 请求头
  headers?: Record<string, string>;
  // 请求体
  body?: any;
  // 请求方法
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  // 是否缓存响应
  cacheResponse?: boolean;
  // 缓存过期时间（毫秒）
  cacheExpiration?: number;
}

/**
 * 安全请求工具类
 */
export class SafeFetch {
  private static instance: SafeFetch;

  private constructor() {}

  /**
   * 获取单例实例
   * @returns 安全请求工具实例
   */
  public static getInstance(): SafeFetch {
    if (!SafeFetch.instance) {
      SafeFetch.instance = new SafeFetch();
    }
    return SafeFetch.instance;
  }

  /**
   * 发送安全请求
   * @param url 请求 URL
   * @param config 请求配置
   * @returns 响应数据
   */
  public async fetch<T = any>(url: string, config: SafeFetchConfig = {}): Promise<T> {
    const { 
      timeout = 10000, 
      retryCount = 3, 
      retryDelay = 1000, 
      exponentialBackoff = true, 
      fallbackUrl, 
      enableFallback = false, 
      headers = {}, 
      body, 
      method = 'GET',
      cacheResponse = false,
      cacheExpiration = 300000 // 5 minutes
    } = config;

    // 检查缓存
    const cacheKey = `${method}:${url}:${JSON.stringify(body)}`;
    const cachedData = this.getCachedData<T>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    try {
      // 主请求
      const response = await this.makeRequest<T>(url, { timeout, headers, body, method }, retryCount, retryDelay, exponentialBackoff);
      
      // 缓存响应
      if (cacheResponse) {
        this.cacheData(cacheKey, response, cacheExpiration);
      }
      
      return response;
    } catch (error) {
      exceptionLogger.error(error as Error, `SafeFetch failed for ${url}`);

      // 如果启用备用数据源，尝试备用请求
      if (enableFallback && fallbackUrl) {
        try {
          const fallbackResponse = await this.makeRequest<T>(fallbackUrl, { timeout, headers, body, method }, 1, retryDelay, exponentialBackoff);
          
          // 缓存备用响应
          if (cacheResponse) {
            this.cacheData(cacheKey, fallbackResponse, cacheExpiration);
          }
          
          return fallbackResponse;
        } catch (fallbackError) {
          exceptionLogger.error(fallbackError as Error, `SafeFetch fallback failed for ${fallbackUrl}`);
          throw fallbackError;
        }
      }

      throw error;
    }
  }

  /**
   * 发送实际请求
   * @param url 请求 URL
   * @param config 请求配置
   * @param retryCount 重试次数
   * @param retryDelay 重试间隔
   * @param exponentialBackoff 是否指数递增重试间隔
   * @returns 响应数据
   */
  private async makeRequest<T = any>(
    url: string,
    config: { timeout: number; headers: Record<string, string>; body: any; method: string },
    retryCount: number,
    retryDelay: number,
    exponentialBackoff: boolean
  ): Promise<T> {
    const { timeout, headers, body, method } = config;

    for (let i = 0; i <= retryCount; i++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        const response = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
          body: body ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data as T;
      } catch (error) {
        // 如果是最后一次重试，抛出错误
        if (i === retryCount) {
          throw error;
        }

        // 检查是否是可重试的错误
        if (this.isRetryableError(error)) {
          // 等待重试间隔
          const delay = exponentialBackoff ? retryDelay * Math.pow(2, i) : retryDelay;
          await this.wait(delay);
        } else {
          // 不可重试的错误，直接抛出
          throw error;
        }
      }
    }

    // 理论上不会到达这里，因为循环中已经处理了所有情况
    throw new Error('Request failed after all retries');
  }

  /**
   * 检查错误是否可重试
   * @param error 错误对象
   * @returns 是否可重试
   */
  private isRetryableError(error: any): boolean {
    if (error.name === 'AbortError') {
      // 超时错误可重试
      return true;
    }

    if (error.message.includes('NetworkError')) {
      // 网络错误可重试
      return true;
    }

    if (error.message.includes('Failed to fetch')) {
      //  fetch 失败可重试
      return true;
    }

    if (error.message.includes('HTTP error! status:')) {
      const status = parseInt(error.message.match(/status: (\d+)/)?.[1] || '0', 10);
      // 5xx 错误可重试
      return status >= 500 && status < 600;
    }

    return false;
  }

  /**
   * 等待指定时间
   * @param ms 等待时间（毫秒）
   * @returns Promise
   */
  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * 获取缓存数据
   * @param key 缓存键
   * @returns 缓存数据
   */
  private getCachedData<T>(key: string): T | null {
    try {
      const cachedItem = localStorage.getItem(key);
      if (!cachedItem) return null;

      const { data, expiration } = JSON.parse(cachedItem);
      if (Date.now() > expiration) {
        // 缓存过期，删除
        localStorage.removeItem(key);
        return null;
      }

      return data as T;
    } catch (error) {
      exceptionLogger.error(error as Error, `Failed to get cached data for key: ${key}`);
      return null;
    }
  }

  /**
   * 缓存数据
   * @param key 缓存键
   * @param data 缓存数据
   * @param expiration 过期时间（毫秒）
   */
  private cacheData<T>(key: string, data: T, expiration: number): void {
    try {
      const cachedItem = {
        data,
        expiration: Date.now() + expiration,
      };
      localStorage.setItem(key, JSON.stringify(cachedItem));
    } catch (error) {
      exceptionLogger.error(error as Error, `Failed to cache data for key: ${key}`);
    }
  }

  /**
   * 清除指定缓存
   * @param key 缓存键
   */
  public clearCache(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      exceptionLogger.error(error as Error, `Failed to clear cache for key: ${key}`);
    }
  }

  /**
   * 清除所有缓存
   */
  public clearAllCache(): void {
    try {
      localStorage.clear();
    } catch (error) {
      exceptionLogger.error(error as Error, 'Failed to clear all cache');
    }
  }
}

/**
 * 安全请求工具实例
 */
export const safeFetch = SafeFetch.getInstance();

/**
 * 便捷的安全请求函数
 * @param url 请求 URL
 * @param config 请求配置
 * @returns 响应数据
 */
export const fetchSafe = async <T = any>(url: string, config?: SafeFetchConfig): Promise<T> => {
  return safeFetch.fetch<T>(url, config);
};
