/**
 * A template (unlike a layout) remounts on every navigation, so each console page eases in.
 * The motion says "you moved to a new place" without delaying the content.
 */
export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
