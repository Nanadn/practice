import Link from "next/link";
import { useRouter } from "next/router";
import { useSocket } from "../context/SocketContext";

/**
 * Layout component - shared navigation and page structure.
 * Displays connection status indicator in the navbar.
 */
export default function Layout({ children }) {
  const router = useRouter();
  const { connectionStatus } = useSocket();

  const statusLabels = {
    connected: "Live",
    disconnected: "Offline",
    connecting: "Connecting...",
  };

  return (
    <div className="layout">
      <nav className="navbar">
        <div className="navbar-inner">
          <Link href="/" className="navbar-brand">
            <div className="navbar-brand-icon">⚡</div>
            <span>CoachFeed</span>
          </Link>

          <div className="navbar-links">
            <Link
              href="/"
              className={`nav-link ${router.pathname === "/" ? "active" : ""}`}
            >
              🏠 Home
            </Link>
            <Link
              href="/admin"
              className={`nav-link ${router.pathname === "/admin" ? "active" : ""}`}
            >
              ⚙️ Admin
            </Link>

            <div className={`connection-status ${connectionStatus}`}>
              <span className="status-dot"></span>
              <span>{statusLabels[connectionStatus]}</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
