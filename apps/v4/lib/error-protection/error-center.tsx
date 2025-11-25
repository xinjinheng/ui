/**
 * 错误中心组件，用于展示异常统计信息
 */

import React, { useState, useEffect, useCallback } from 'react';
import { exceptionLogger } from './exception-logger';
import { ExceptionLog } from './exception-logger';

/**
 * 错误统计数据
 */
interface ErrorStats {
  // 今日异常总数
  totalErrors: number;
  // Top3 异常类型
  topErrors: Array<{ type: string; count: number }>;
  // 异常成功率（实际上是失败率的反面）
  successRate: number;
  // 最近的异常列表
  recentErrors: ExceptionLog[];
}

/**
 * 错误中心组件
 */
export const ErrorCenter: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [errorStats, setErrorStats] = useState<ErrorStats>({
    totalErrors: 0,
    topErrors: [],
    successRate: 100,
    recentErrors: [],
  });
  const [isAlerting, setIsAlerting] = useState(false);

  // 模拟获取错误统计数据
  const fetchErrorStats = useCallback(() => {
    // 这里应该从实际的日志存储中获取数据
    // 目前使用模拟数据
    const mockStats: ErrorStats = {
      totalErrors: Math.floor(Math.random() * 100),
      topErrors: [
        { type: 'TypeError', count: Math.floor(Math.random() * 50) },
        { type: 'ReferenceError', count: Math.floor(Math.random() * 30) },
        { type: 'RangeError', count: Math.floor(Math.random() * 20) },
      ],
      successRate: Math.floor(Math.random() * 10) + 90, // 90-99%
      recentErrors: [],
    };

    setErrorStats(mockStats);

    // 如果成功率低于 95%，触发告警
    if (mockStats.successRate < 95) {
      setIsAlerting(true);
    } else {
      setIsAlerting(false);
    }
  }, []);

  // 定期更新错误统计数据
  useEffect(() => {
    fetchErrorStats();
    const intervalId = setInterval(fetchErrorStats, 30000); // 每 30 秒更新一次

    return () => clearInterval(intervalId);
  }, [fetchErrorStats]);

  // 切换错误中心的显示状态
  const toggleErrorCenter = () => {
    setIsOpen(!isOpen);
  };

  // 关闭错误中心
  const closeErrorCenter = () => {
    setIsOpen(false);
  };

  // 清除所有错误
  const clearAllErrors = () => {
    // 这里应该实际清除日志存储中的数据
    setErrorStats({
      totalErrors: 0,
      topErrors: [],
      successRate: 100,
      recentErrors: [],
    });
    setIsAlerting(false);
    exceptionLogger.info('All errors cleared from ErrorCenter');
  };

  return (
    <div className="error-center" style={{
      position: 'fixed',
      bottom: '2rem',
      right: '2rem',
      zIndex: 1000,
    }}>
      {/* 错误中心按钮 */}
      <button
        onClick={toggleErrorCenter}
        style={{
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          backgroundColor: isAlerting ? '#ef4444' : '#6b7280',
          color: 'white',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.5rem',
          fontWeight: 'bold',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          transition: 'all 0.3s ease',
          animation: isAlerting ? 'pulse 2s infinite' : 'none',
        }}
      >
        {errorStats.totalErrors}
      </button>

      {/* 错误中心面板 */}
      {isOpen && (
        <div style={{
          position: 'absolute',
          bottom: '70px',
          right: '0',
          width: '350px',
          backgroundColor: 'white',
          borderRadius: '0.5rem',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
          padding: '1.5rem',
          border: '1px solid #e5e7eb',
        }}>
          {/* 面板头部 */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
            borderBottom: '1px solid #e5e7eb',
            paddingBottom: '0.75rem',
          }}>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600', color: '#111827' }}>
              Error Center
            </h3>
            <button
              onClick={closeErrorCenter}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                fontSize: '1.5rem',
                cursor: 'pointer',
                color: '#6b7280',
              }}
            >
              ×
            </button>
          </div>

          {/* 统计信息 */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>今日异常数</span>
                <span style={{ color: '#ef4444', fontSize: '1.125rem', fontWeight: '600' }}>
                  {errorStats.totalErrors}
                </span>
              </div>
              <div style={{ height: '4px', backgroundColor: '#e5e7eb', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ 
                  height: '100%', 
                  backgroundColor: '#ef4444', 
                  width: `${Math.min((errorStats.totalErrors / 100) * 100, 100)}%` 
                }}></div>
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>成功率</span>
                <span style={{ color: errorStats.successRate < 95 ? '#ef4444' : '#10b981', fontSize: '1.125rem', fontWeight: '600' }}>
                  {errorStats.successRate}%
                </span>
              </div>
              <div style={{ height: '4px', backgroundColor: '#e5e7eb', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ 
                  height: '100%', 
                  backgroundColor: errorStats.successRate < 95 ? '#ef4444' : '#10b981', 
                  width: `${errorStats.successRate}%` 
                }}></div>
              </div>
            </div>
          </div>

          {/* Top3 异常类型 */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem', fontWeight: '600', color: '#111827' }}>
              Top 3 异常类型
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {errorStats.topErrors.map((error, index) => (
                <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ 
                      width: '8px', 
                      height: '8px', 
                      borderRadius: '50%', 
                      backgroundColor: index === 0 ? '#ef4444' : index === 1 ? '#f59e0b' : '#3b82f6' 
                    }}></div>
                    <span style={{ fontSize: '0.875rem', color: '#374151' }}>{error.type}</span>
                  </div>
                  <span style={{ fontSize: '0.875rem', color: '#6b7280', fontWeight: '500' }}>
                    {error.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 操作按钮 */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={clearAllErrors}
              style={{
                flex: 1,
                padding: '0.5rem 1rem',
                backgroundColor: '#f3f4f6',
                color: '#374151',
                border: '1px solid #d1d5db',
                borderRadius: '0.25rem',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '500',
                transition: 'background-color 0.15s ease',
              }}
            >
              清除所有
            </button>
            <button
              onClick={() => window.open('/error-logs', '_blank')}
              style={{
                flex: 1,
                padding: '0.5rem 1rem',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '0.25rem',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '500',
                transition: 'background-color 0.15s ease',
              }}
            >
              查看详情
            </button>
          </div>
        </div>
      )}

      {/* 动画样式 */}
      <style jsx>{`
        @keyframes pulse {
          0% {
            box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
          }
          70% {
            box-shadow: 0 0 0 10px rgba(239, 68, 68, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(239, 68, 68, 0);
          }
        }
      `}</style>
    </div>
  );
};
