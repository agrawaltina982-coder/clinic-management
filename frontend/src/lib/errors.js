// Converts any Axios/API error into a short, user-friendly message.
export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data?.error;
  if (data?.message) return data.message;
  if (!err?.response) return 'Cannot reach the server. Check your connection and try again.';
  return fallback;
}

export function getErrorCode(err) {
  return err?.response?.data?.error?.code;
}
