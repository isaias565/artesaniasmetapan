import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F5F1] px-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-8 text-center">
            <h1 className="font-display text-3xl font-semibold text-[#2A2B28]">
              No pudimos cargar la página
            </h1>
            <p className="mt-2 text-sm text-[#66645E]">
              Intenta recargar el navegador o verifica tu conexión a internet.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-10 items-center rounded-lg bg-[#53685A] px-5 text-sm font-medium text-[#FBFAF7] hover:bg-[#435449]"
            >
              Recargar tienda
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
