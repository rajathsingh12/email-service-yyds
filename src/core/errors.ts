export class ApiError extends Error {
  status: number;
  error: string;
  errorCode?: string;
  retryAfter?: number;
  payload?: unknown;

  constructor(args: {
    status: number;
    error: string;
    errorCode?: string;
    retryAfter?: number;
    payload?: unknown;
  }) {
    super(args.error);
    this.name = "ApiError";
    this.status = args.status;
    this.error = args.error;
    this.errorCode = args.errorCode;
    this.retryAfter = args.retryAfter;
    this.payload = args.payload;
  }
}
