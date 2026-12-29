const paths = {
  arrowUpRight: "M5 19 19 5M5 5h14v14",
  arrowDown: "M12 3v18m-7-7 7 7 7-7",
  download: "M12 3v12M7 10l5 5 5-5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3",
  mail: "M4 4.5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Zm-1 2 9 7 9-7",
  map: "m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17",
  box: "M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 10v10M3 7l9 5 9-5M7.5 4.5l9 5",
  pause: "M8.6 5.5v13M15.4 5.5v13",
  play: "M7 4.5v15l12-7.5-12-7.5Z",
  next: "M9 5l7 7-7 7",
  previous: "M15 5l-7 7 7 7",
};

export default function Icon({ name, size = 20, stroke = 2 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
