import { Component, type ReactNode } from "react";

import { recoverWithUpdate } from "../appUpdate.js";

export interface ShellErrorBoundaryProps {
  readonly children: ReactNode;
  readonly resetKey: unknown;
  readonly fallbackTitle?: ReactNode;
  readonly fallbackMessage?: ReactNode;
  readonly fallbackClassName?: string;
}

interface ShellErrorBoundaryState {
  readonly failed: boolean;
  readonly resetKey: unknown;
}

export class ShellErrorBoundary extends Component<
  ShellErrorBoundaryProps,
  ShellErrorBoundaryState
> {
  override state: ShellErrorBoundaryState = {
    failed: false,
    resetKey: this.props.resetKey,
  };

  static getDerivedStateFromError(): Partial<ShellErrorBoundaryState> {
    return { failed: true };
  }

  static getDerivedStateFromProps(
    props: ShellErrorBoundaryProps,
    state: ShellErrorBoundaryState,
  ): Partial<ShellErrorBoundaryState> | null {
    return props.resetKey === state.resetKey
      ? null
      : { failed: false, resetKey: props.resetKey };
  }

  override componentDidCatch(): void {
    // A host telemetry adapter can record a value-free failure class here.
    // A page file of the old build is gone after a deployment.
    void recoverWithUpdate();
  }

  override render() {
    if (this.state.failed) {
      return (
        <main
          className={this.props.fallbackClassName ?? "od-error-shell"}
          role="alert"
        >
          <h1>
            {this.props.fallbackTitle ?? "This interface is not available"}
          </h1>
          <p>
            {this.props.fallbackMessage ??
              "Reload the page. No change was sent."}
          </p>
        </main>
      );
    }
    return this.props.children;
  }
}
