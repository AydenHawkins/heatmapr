/**
 * Application configuration
 * Centralizes environment variable access
 */

/**
 * Get the API base URL from environment variables
 * Falls back to localhost:4000 if not set
 */
export const getApiBaseUrl = () => {
  const apiHost = process.env.NEXT_PUBLIC_API_HOST || "http://localhost:4000";
  return apiHost;
};
