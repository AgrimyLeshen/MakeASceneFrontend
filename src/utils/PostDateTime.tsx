
export function formatDate(from: string, till?: string | null) {
    const start = new Date(from);
    
    const format = (date: Date) => ({
        day: date.getDate(),
        month: date.getMonth() + 1,
        year: date.getFullYear(),
    });

    const a = format(start);

    if (!till) {
        return `${String(a.day).padStart(2, "0")}.${String(a.month).padStart(2, "0")}.${a.year}`;
    }

    const b = format(new Date(till));

    if (a.month === b.month && a.year === b.year) {
        return `${a.day}. - ${String(b.day).padStart(2, "0")}.${String(b.month).padStart(2, "0")}.${b.year}`;
    }

    if (a.year === b.year) {
        return `${String(a.day).padStart(2, "0")}.${String(a.month).padStart(2, "0")}. - ${String(b.day).padStart(2, "0")}.${String(b.month).padStart(2, "0")}.${b.year}`;
    }

    return `${String(a.day).padStart(2, "0")}.${String(a.month).padStart(2, "0")}.${a.year} - ${String(b.day).padStart(2, "0")}.${String(b.month).padStart(2, "0")}.${b.year}`;
}

export function formatTime(from: string, till?: string | null) {
    const format = (value: string) => {
        const date = new Date(value);
        return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
    };

    if (!till) return format(from);

    return `${format(from)} – ${format(till)}`;
}
