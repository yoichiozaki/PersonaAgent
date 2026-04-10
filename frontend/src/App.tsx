import { Link, Outlet, useLocation } from "react-router-dom";
import { MessageSquare, BarChart3, Info, Settings } from "lucide-react";
import OnboardingTour from "./components/OnboardingTour";

export default function App() {
  const location = useLocation();

  const nav = [
    { to: "/chat", label: "チャット", icon: MessageSquare },
    { to: "/evaluation", label: "評価ダッシュボード", icon: BarChart3 },
    { to: "/about", label: "しくみ解説", icon: Info },
    { to: "/admin", label: "管理画面", icon: Settings },
  ];

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <aside
        data-tour="sidebar"
        aria-label="ナビゲーション"
        className="group w-14 hover:w-48 bg-gray-900 text-white flex flex-col py-4 gap-1 transition-all duration-300"
      >
        <div className="mb-3 h-10 flex items-center mx-2">
          <div className="w-10 flex items-center justify-center flex-shrink-0">
            <img
              src="/logo.png"
              alt="PersonaAgent"
              className="w-7 h-7 rounded"
            />
          </div>
          <span className="text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            PersonaAgent
          </span>
        </div>
        {nav.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            aria-label={label}
            className={`flex items-center h-10 rounded-lg transition-colors whitespace-nowrap overflow-hidden mx-2 ${
              location.pathname.startsWith(to)
                ? "bg-blue-600"
                : "hover:bg-gray-700"
            }`}
          >
            <div className="w-10 flex items-center justify-center flex-shrink-0">
              <Icon size={20} />
            </div>
            <span className="text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              {label}
            </span>
          </Link>
        ))}
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
      <OnboardingTour />
    </div>
  );
}
