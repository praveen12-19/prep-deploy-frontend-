import axios from 'axios';

export interface NormalizedApiError {
  status: number | null;
  code: string;
  message: string;
  isNetworkError: boolean;
  data: unknown;
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? null;
    const data = error.response?.data;

    if (!error.response) {
      return {
        status: null,
        code: error.code ?? 'NETWORK_ERROR',
        message: 'Unable to reach the backend service. Please verify the server is running.',
        isNetworkError: true,
        data: null,
      };
    }

    if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') {
      return {
        status,
        code: `HTTP_${status ?? 'ERROR'}`,
        message: data.message,
        isNetworkError: false,
        data,
      };
    }

    return {
      status,
      code: `HTTP_${status ?? 'ERROR'}`,
      message:
        status && status >= 500
          ? 'The backend service returned a server error while processing the request.'
          : 'The request could not be completed. Please try again.',
      isNetworkError: false,
      data,
    };
  }

  return {
    status: null,
    code: 'UNEXPECTED_ERROR',
    message: 'An unexpected error occurred while contacting the service.',
    isNetworkError: false,
    data: null,
  };
}
