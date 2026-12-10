import "server-only";

export interface Tag {
    id: number;
    name: string;
    parent: number;
}
const API = (
    process.env.API_URL ?? "https://api.makeascene.social/v1"
).replace(/\/$/, "");

export async function getTags(tagIds: number[]): Promise<string[]> {
    return Promise.all(
        tagIds.map(async (id) => {
            const response = await fetch(`${API}/tags/${id}`, {
                cache: "no-store",
            });

            if (!response.ok) {
                const details = await response.text();

                throw new Error(
                    `Tag ${id} failed: HTTP ${response.status} - ${details}`
                );
            }

            const tag: Tag = await response.json();
            return tag.name;
        })
    );
}