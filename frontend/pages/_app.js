import "../styles/globals.css";
import { SocketProvider } from "../context/SocketContext";
import Layout from "../components/Layout";
import Head from "next/head";

/**
 * Custom App component - wraps all pages with:
 * - Global CSS
 * - SocketProvider for realtime connection
 * - Shared Layout with navigation
 */
export default function App({ Component, pageProps }) {
  return (
    <SocketProvider>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Realtime coaching feed application with live updates" />
        <title>CoachFeed - Realtime Coaching Feed</title>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>" />
      </Head>
      <Layout>
        <Component {...pageProps} />
      </Layout>
    </SocketProvider>
  );
}
