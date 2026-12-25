/**
 * Typed access to public client-safe environment variables.
 * Next.js only exposes variables prefixed with NEXT_PUBLIC_ to the browser.
 */
export const env = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? 'Tomato',
  apiUrl: (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, ''),
  trackingUrl: (process.env.NEXT_PUBLIC_TRACKING_URL ?? '').replace(/\/$/, ''),
  useMockApi: process.env.NEXT_PUBLIC_USE_MOCK_API !== 'false',
} as const;
