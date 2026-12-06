/** Re-mounts on every navigation, so each app page enters like a cut (see .page-enter). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
