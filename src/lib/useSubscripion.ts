"use client";

import { useRef, useState, useEffect} from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Route } from "next";
import { setSubscription, type SubscriptionKind } from "@/lib/subscriptions";

const LOGIN_ROUTE = "/login";

/**
 * State + toggle for a heart button.
 *
 *   const { subscribed, toggle } = useSubscription("events", Number(post.id), post.isFavorite);
 *
 * The heart flips immediately. If the server refuses, it flips back;
 * if the user is logged out, they are sent to the login page.
 */

export function useSubscription(kind: SubscriptionKind, id: number, initial: boolean) {
    const router = useRouter();
    const pathname = usePathname();
    const [subscribed, setSubscribed] = useState(initial);
    const busy = useRef(false); // ignore clicks while a request is running (keeps POST/DELETE in order)


    useEffect(() => {
        if (!busy.current) {
            setSubscribed(initial);
        }
    }, [initial]);
    
    const toggle = async () => {
        if (busy.current) return;

        const next = !subscribed;
        setSubscribed(next);

        busy.current = true;
        try {
            const result = await setSubscription(kind, id, next);

            if (!result.ok) {
                console.error("[subscription] Failed:", result.reason);
                setSubscribed(!next); 

                if (result.reason === "unauthenticated") {
                    router.push(`${LOGIN_ROUTE}?next=${encodeURIComponent(pathname)}` as Route);
                }
            }
            else {
                console.log("[subscription] SUCCESS", {
                    kind,
                    id,
                    subscribed: next,
                });
            }
        } 
        catch {
            setSubscribed(!next); 
        } 
        finally {
            busy.current = false;
        }
    };

    return { subscribed, toggle };
}