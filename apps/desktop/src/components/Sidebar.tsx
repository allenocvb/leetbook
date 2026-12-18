import { LogoMark } from "./ui/LogoMark.js";
import "./Sidebar.css";

export type ViewId = "all-problems" | "due-today" | "system-design" | "files" | "settings";

export interface NavItem {
  id: ViewId;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: "due-today", label: "Today" },
  { id: "all-problems", label: "Problems" },
  { id: "system-design", label: "System Design" },
  { id: "files", label: "Files & Notes" },
  { id: "settings", label: "Settings" },
];

export interface CategoryCount {
  name: string;
  count: number;
}

export interface ListenerSummary {
  state: "checking" | "listening" | "offline";
  port: number | null;
}

export interface SidebarProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  counts?: Partial<Record<ViewId, number>>;
  categories?: CategoryCount[];
  activeCategory?: string | null;
  onPickCategory?: (category: string) => void;
}

export function Sidebar({
  activeView,
  onNavigate,
  counts = {},
  categories = [],
  activeCategory = null,
  onPickCategory,
}: SidebarProps) {
  return (
    <nav className="sidebar" aria-label="Main navigation">
      <header className="sidebar__header">
        <LogoMark size={22} />
        <span className="sidebar__brand">LeetBook</span>
      </header>

      <ul className="sidebar__nav-list">
        {NAV_ITEMS.filter((item) => item.id !== "settings").map((item) => {
          const active = item.id === activeView;
          const count = counts[item.id];
          return (
            <li key={item.id}>
              <button
                type="button"
                className="sidebar__nav-item"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? "page" : undefined}
              >
                <span className="sidebar__nav-bullet" aria-hidden="true" />
                <span>{item.label}</span>
                {count !== undefined && (
                  <span
                    className={
                      item.id === "due-today"
                        ? "sidebar__nav-count sidebar__nav-count--due"
                        : "sidebar__nav-count"
                    }
                  >
                    {count}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {categories.length > 0 && (
        <section className="sidebar__categories" aria-labelledby="category-heading">
          <h2 id="category-heading">Categories</h2>
          <ul>
            {categories.map((category) => {
              const active = activeCategory === category.name;
              return (
                <li key={category.name}>
                  <button
                    type="button"
                    className="sidebar__category"
                    aria-pressed={active}
                    onClick={() => onPickCategory?.(category.name)}
                  >
                    <span>{category.name}</span>
                    <span className="sidebar__category-count">{category.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <button
        type="button"
        className="sidebar__nav-item sidebar__settings"
        aria-current={activeView === "settings" ? "page" : undefined}
        onClick={() => onNavigate("settings")}
      >
        <span className="sidebar__nav-bullet" aria-hidden="true" />
        Settings
      </button>
    </nav>
  );
}
