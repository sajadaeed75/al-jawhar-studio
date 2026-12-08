import React from 'react';
import type { ErrorBus } from '../core/errors/ErrorBus';

interface Props {
  errorBus: ErrorBus;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected UI error' };
  }

  public componentDidCatch(error: Error): void {
    this.props.errorBus.capture({
      code: 'ERR_UI_RENDER',
      source: 'ErrorBoundary',
      severity: 'critical',
      message: error.message,
      context: { stack: error.stack },
    });
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 24 }}>
          <div className="card">
            <div className="card-title">Studio UI Recovery</div>
            <p className="card-subtitle">{this.state.message}</p>
            <div>
              <button
                className="btn btn-primary"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                Recover Interface
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
