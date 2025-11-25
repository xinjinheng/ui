/**
 * 错误边界高阶组件，用于保护 React 组件免受渲染异常影响
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { exceptionLogger } from './exception-logger';

/**
 * 错误边界配置
 */
export interface ErrorBoundaryConfig {
  // 备用 UI 组件
  fallbackComponent?: React.ComponentType<{ error: Error; resetErrorBoundary: () => void }>;
  // 错误处理函数
  onError?: (error: Error, errorInfo: ErrorInfo, componentName: string) => void;
  // 是否在开发环境重新抛出错误
  rethrowErrorInDevelopment?: boolean;
}

/**
 * 错误边界组件属性
 */
interface ErrorBoundaryProps {
  // 子组件
  children: ReactNode;
  // 组件名称（用于日志）
  componentName?: string;
  // 错误边界配置
  config?: ErrorBoundaryConfig;
}

/**
 * 错误边界组件状态
 */
interface ErrorBoundaryState {
  // 是否发生错误
  hasError: boolean;
  // 错误对象
  error: Error | null;
  // 错误信息
  errorInfo: ErrorInfo | null;
}

/**
 * 错误边界组件
 */
class ErrorBoundaryComponent extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  /**
   * 捕获组件渲染过程中的错误
   * @param error 错误对象
   * @param errorInfo 错误信息
   */
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  /**
   * 错误发生后的处理
   * @param error 错误对象
   * @param errorInfo 错误信息
   */
  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const { componentName = 'Unknown Component', config } = this.props;
    const { onError, rethrowErrorInDevelopment = true } = config || {};

    // 记录错误日志
    exceptionLogger.error(error, `Component rendering failed: ${componentName}`);

    // 更新错误信息状态
    this.setState({ errorInfo });

    // 调用自定义错误处理函数
    if (onError) {
      onError(error, errorInfo, componentName);
    }

    // 在开发环境重新抛出错误，以便 React DevTools 显示
    if (process.env.NODE_ENV === 'development' && rethrowErrorInDevelopment) {
      setTimeout(() => {
        throw error;
      }, 0);
    }
  }

  /**
   * 重置错误边界
   */
  private resetErrorBoundary = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  /**
   * 渲染组件
   */
  render(): ReactNode {
    const { hasError, error, errorInfo } = this.state;
    const { children, config } = this.props;
    const { fallbackComponent: FallbackComponent } = config || {};

    if (hasError) {
      // 如果提供了备用 UI 组件，渲染备用 UI
      if (FallbackComponent) {
        return <FallbackComponent error={error!} resetErrorBoundary={this.resetErrorBoundary} />;
      }

      // 默认备用 UI
      return (
        <div className="error-boundary-fallback" style={{
          padding: '2rem',
          textAlign: 'center',
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '0.5rem',
          color: '#991b1b',
        }}>
          <h2 style={{ marginBottom: '1rem', fontSize: '1.5rem', fontWeight: '600' }}>Oops! Something went wrong.</h2>
          <p style={{ marginBottom: '1rem' }}>An unexpected error occurred while rendering this component.</p>
          <button
            onClick={this.resetErrorBoundary}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#ef4444',
              color: 'white',
              border: 'none',
              borderRadius: '0.25rem',
              cursor: 'pointer',
            }}
          >
            Try Again
          </button>
          {process.env.NODE_ENV === 'development' && errorInfo && (
            <div style={{
              marginTop: '2rem',
              textAlign: 'left',
              backgroundColor: '#1f2937',
              color: '#f3f4f6',
              padding: '1rem',
              borderRadius: '0.5rem',
              overflowX: 'auto',
            }}>
              <h3 style={{ marginBottom: '0.5rem', fontSize: '1.25rem' }}>Error Details:</h3>
              <p style={{ marginBottom: '0.5rem', color: '#fca5a5' }}>{error?.message}</p>
              <pre style={{ margin: 0, fontSize: '0.875rem', lineHeight: '1.5' }}>
                <code>{errorInfo.componentStack}</code>
              </pre>
            </div>
          )}
        </div>
      );
    }

    // 没有错误时渲染子组件
    return children;
  }
}

/**
 * 错误边界高阶组件
 * @param WrappedComponent 要包装的组件
 * @param config 错误边界配置
 * @returns 包装后的组件
 */
export const withErrorBoundary = <P extends object>(
  WrappedComponent: React.ComponentType<P>,
  config?: ErrorBoundaryConfig
) => {
  const componentName = WrappedComponent.displayName || WrappedComponent.name || 'Unknown Component';

  const ErrorBoundaryWrapper = (props: P) => (
    <ErrorBoundaryComponent componentName={componentName} config={config}>
      <WrappedComponent {...props} />
    </ErrorBoundaryComponent>
  );

  ErrorBoundaryWrapper.displayName = `withErrorBoundary(${componentName})`;

  return ErrorBoundaryWrapper;
};

/**
 * 错误边界组件（函数式）
 * @param props 组件属性
 * @returns 错误边界组件
 */
export const ErrorBoundary: React.FC<ErrorBoundaryProps> = (props) => {
  return <ErrorBoundaryComponent {...props} />;
};
