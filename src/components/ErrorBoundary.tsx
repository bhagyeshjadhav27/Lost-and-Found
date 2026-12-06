import React from 'react';
import { formatReadableFirestoreError } from '../lib/firestoreErrors';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const safeMsg = formatReadableFirestoreError(error);
    return {
      hasError: true,
      message:
        safeMsg && safeMsg.length < 240
          ? safeMsg
          : 'An unexpected application error occurred. Please reload the portal.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB] dark:bg-[#0F141D] px-4">
          <div className="max-w-lg w-full rounded-xl border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-8 space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#BA1A1A] dark:text-[#FFB4AB]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#44474E] dark:text-[#C4C6CF] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057]"
            >
              Reload Portal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
