const paths = {
    home: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
    search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    folder: "M3 5h7l2 3h9v12H3z",
    file: "M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6",
    cards: "M4 5h16v14H4z M8 9h8 M8 13h5",
    layers: "m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5",
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2",
    users: "M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3 M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 5a4 4 0 0 1 0 8 M18 15a4 4 0 0 1 4 4v2",
    settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2",
    plus: "M12 5v14 M5 12h14",
    more: "M5 12h.1 M12 12h.1 M19 12h.1",
    trash: "M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7",
    link: "M10 13l4-4 M8 16l-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0 M14 8l2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0",
    edit: "m4 16 12-12 4 4L8 20H4z",
    copy: "M8 8h13v13H8z M16 8V3H3v13h5",
    chevron: "m9 6 6 6-6 6",
    moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z",
    user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    logout: "M10 3H4v18h6 M10 12h11 M17 8l4 4-4 4",
};

export default function Icon({ name }: { name: keyof typeof paths }) {
    return (
        <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={paths[name]} />
        </svg>
    );
}
