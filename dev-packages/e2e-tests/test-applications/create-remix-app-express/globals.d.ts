interface Window {
  recordedTransactions?: string[];
  capturedExceptionId?: string;
  ENV: {
    BUGTRACK_DSN: string;
  };
}
