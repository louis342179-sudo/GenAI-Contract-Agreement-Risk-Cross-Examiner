import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { LanguageCode } from '../types/contract.ts';

interface ErrorBoundaryProps {
  panelName: string;
  language?: LanguageCode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected rendering error.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      const isHi = this.props.language === 'hi';
      return (
        <section
          aria-label={
            isHi
              ? `${this.props.panelName} रिकवरी पैनल`
              : `${this.props.panelName} recovery panel`
          }
          className="bg-white border border-red-200 rounded-xl p-6 flex flex-col gap-3"
        >
          <div className="flex items-center gap-2 text-red-700 font-semibold">
            <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {isHi
                ? `${this.props.panelName} में तकनीकी समस्या आई`
                : `${this.props.panelName} encountered an issue`}
            </span>
          </div>
          <p className="text-sm text-slate-600">{this.state.errorMessage}</p>
          <div>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              {isHi ? 'पैनल रीलोड करें' : 'Reload Panel'}
            </button>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
