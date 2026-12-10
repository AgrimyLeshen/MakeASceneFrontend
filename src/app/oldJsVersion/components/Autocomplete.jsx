import React, { useState, useEffect } from "react";
import "../css/Autocomplete.css";

// Legacy autocomplete shares the same-origin filter-search API as the current filter UI.

function Autocomplete({ placeholder = "Search...", onSelect }) {
    const [query, setQuery] = useState("");
    const [options, setOptions] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!query.trim()) {
            setOptions([]);
            setLoading(false);
            return;
        }

        const controller = new AbortController();

        const timeoutId = setTimeout(async () => {
            try {
                setLoading(true);

                const params = new URLSearchParams({
                    kind: "tags",
                    q: query.trim(),
                });

                const res = await fetch(
                    `/api/filter-search?${params}`,
                    { signal: controller.signal }
                );

                if (!res.ok) {
                    throw new Error(`HTTP error! status: ${res.status}`);
                }

                const tags = await res.json();
                setOptions(Array.isArray(tags) ? tags : []);
            } catch (err) {
                if (err.name !== "AbortError") {
                    console.error(err);
                    setOptions([]);
                }
            } finally {
                setLoading(false);
            }
        }, 300);

        return () => {
            clearTimeout(timeoutId);
            controller.abort();
        };
    }, [query]);

    return (
        <div className="autocomplete">
            <input
                className="text-input"
                type="text"
                value={query}
                placeholder={placeholder}
                onChange={(e) => setQuery(e.target.value)}
            />

            {(loading || options.length > 0) && (
                <div className="autocomplete-dropdown">
                    {loading && <div className="autocomplete-option">Loading...</div>}

                    {!loading &&
                        options.map((option) => (
                            <div
                                key={option.id}
                                className="autocomplete-option"
                                onClick={() => {
                                    onSelect?.(option);
                                    setQuery(option.name);
                                    setOptions([]);
                                }}
                            >
                                {option.name}
                            </div>
                        ))}
                </div>
            )}
        </div>
    );
}

export default Autocomplete;