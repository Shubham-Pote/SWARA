const artwork = {
  dashboard: <>
    <path d="M10 4V3h4v1M8.5 5.5h7c2.8 1.5 4.5 4 4.5 7s-1.7 5.4-4.5 7h-7C5.7 17.9 4 15.5 4 12.5s1.7-5.5 4.5-7ZM10 21h4" />
    <path className="sidebar-lantern-flame" fill="currentColor" stroke="none"
      d="M12.2 8.4c.6 2.6 2.6 3.3 2.6 5.1a2.8 2.8 0 0 1-5.6 0c0-1.5 1-2.4 1.8-3.5.2 1 .6 1.3.8 1.5.5-.9.6-1.9.4-3.1Z" />
  </>,
  reading: <>
    <path d="M12 20c-2.4-2-5.1-2.5-8.6-1.6V6.5c3.3-.9 6.3-.2 8.6 1.8V20Zm0 0c2.4-2 5.1-2.5 8.6-1.6V6.5c-3.3-.9-6.3-.2-8.6 1.8" />
    <path d="m6.4 10.8 2.8.8" />
    <path className="sidebar-reading-page" d="M15 12.4c.8-.8 1.8-1.3 2.9-1.5" />
  </>,
  notes: <>
    <path d="M5 5.5a2 2 0 0 1 2-2h10v4m0 11v2H7a2 2 0 0 1-2-2v-13Zm3-2V20" />
    <path className="sidebar-pencil" d="m12.2 15.2 1.1-3.2 5.2-5.2 2 2-5.2 5.2-3.1 1.2Z" />
    <path className="sidebar-pencil-mark" pathLength="1" d="M11.2 17.7h3.2" />
  </>,
  companion: <>
    <path d="M8 4.5h8a5 5 0 0 1 5 5v2.2a5 5 0 0 1-5 5h-4.6L6 20v-3.6a4.9 4.9 0 0 1-3-4.7V9.5a5 5 0 0 1 5-5Z" />
    <path className="sidebar-voice sidebar-voice-short" d="M8.5 9.5v3" />
    <path className="sidebar-voice" d="M12 7.8v6.4" />
    <path className="sidebar-voice sidebar-voice-short" d="M15.5 9.7v2.6" />
  </>,
  home: <>
    <path d="M3.5 13.4c1.5 0 1.4-2.8 2.8-2.8s1.5 2.8 2.6 2.8" />
    <path d="M8.9 13.4c1.4 0 1.5-7.9 3.1-7.9s1.6 13 3.4 13c1.1 0 1.3-5.1 2.5-5.1" />
    <path d="M17.9 13.4c1.1 0 1.3-3 2.6-3" />
  </>,
  signIn: <>
    <path d="M13 4h5.1A1.9 1.9 0 0 1 20 5.9v12.2a1.9 1.9 0 0 1-1.9 1.9H13" />
    <path d="M4 12h11m-3.5-3.5L15 12l-3.5 3.5" />
  </>,
  signOut: <>
    <path d="M11 4H5.9A1.9 1.9 0 0 0 4 5.9v12.2A1.9 1.9 0 0 0 5.9 20H11" />
    <path d="M9 12h11m-3.5-3.5L20 12l-3.5 3.5" />
  </>,
  menu: <path d="M4.5 6h15m-15 6h12m-12 6h15" />,
  close: <path d="m6.4 6.4 11.2 11.2m0-11.2L6.4 17.6" />,
};

export function SidebarIcon({ name }: { name: keyof typeof artwork }) {
  return <svg className="sidebar-icon" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false">
    {artwork[name]}
  </svg>;
}
