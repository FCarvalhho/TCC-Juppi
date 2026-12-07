type Name = 'grid' | 'calendar' | 'court' | 'user' | 'logout' | 'search' | 'clock' | 'check' | 'pin' | 'close' | 'settings' | 'building' | 'tag' | 'eye' | 'eyeOff';
const paths: Record<Name, string> = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  calendar: 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z M7 14h2 M15 14h2 M7 18h2',
  court: 'M3 5h18v14H3z M12 5v14 M3 10h5v4H3 M21 10h-5v4h5',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 8 0 0 1 16 0v2',
  logout: 'M10 4H4v16h6 M14 8l4 4-4 4 M8 12h10',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
  check: 'M5 12l4 4L19 6',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0 M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  close: 'M6 6l12 12 M6 18L18 6',
  settings: 'M10.3 2.7h3.4l.5 2.1c.6.2 1.1.4 1.6.7l1.9-1.1 2.4 2.4L19 8.7c.3.5.5 1 .7 1.6l2.1.5v3.4l-2.1.5c-.2.6-.4 1.1-.7 1.6l1.1 1.9-2.4 2.4-1.9-1.1c-.5.3-1 .5-1.6.7l-.5 2.1h-3.4l-.5-2.1c-.6-.2-1.1-.4-1.6-.7l-1.9 1.1-2.4-2.4L5 16.3c-.3-.5-.5-1-.7-1.6l-2.1-.5v-3.4l2.1-.5c.2-.6.4-1.1.7-1.6L3.9 6.8l2.4-2.4 1.9 1.1c.5-.3 1-.5 1.6-.7l.5-2.1z M15.5 12.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  building: 'M4 21V4h16v17 M4 10h16 M9 4v17 M15 10v11 M2 21h20',
  tag: 'M3 4h9l9 9-8 8-9-9V4z M8 8h.01',
  eye: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  eyeOff: 'M3 3l18 18 M10.6 6.1A11.5 11.5 0 0 1 12 6c6.4 0 10 6 10 6a13.5 13.5 0 0 1-3.1 3.5 M6.2 6.2C3.5 8 2 12 2 12s3.6 6 10 6a10.5 10.5 0 0 0 4.3-.9 M10 10a3 3 0 0 0 4 4',
};
export function Icon({ name, size = 22 }: { name: Name; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
