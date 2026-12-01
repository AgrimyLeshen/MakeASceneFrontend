"use client";

import MaskIcon from "@/components/shared/MaskIcon";
import { useSubscription } from "@/lib/useSubscripion";
import type { SubscriptionKind } from "@/lib/subscriptions";


/**subscribe / unsubscribe (POST / DELETE /users/me/<kind>/{id})*/
export function FavoriteButton({
  kind,
  id,
  initial,
  label,
  className = "h-7 w-7",
  iconClassName,
}: {
  kind: SubscriptionKind; // "events" | "site_accounts" | "tags"
  id: number;
  initial: boolean;
  label: string;
  className?: string;
  iconClassName?: string;
}) {
  const { subscribed, toggle } = useSubscription(kind, id, initial);

  return (
    <button
      type="button"
      aria-pressed={subscribed}
      aria-label={subscribed ? `Remove ${label} from favorites` : `Add ${label} to favorites`}
      onClick={toggle}
      className={`relative z-10 flex cursor-pointer items-center justify-center ${className} ${
        subscribed ? "text-notification" : "text-event-header-icons hover:text-icons-dark"
      }`}
    >
      <MaskIcon src={subscribed ? "/heartFilled.svg" : "/heartOutline.svg"} className={iconClassName} />
    </button>
  );
}

export function MoreButton({
  label,
  className = "h-7 w-7 text-[18px]",
}: {
  label: string;
  /** size of the button + font size of the dots */
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={`More options for ${label}`}
      className={`relative z-10 flex cursor-pointer items-center justify-center leading-none text-event-header-icons hover:text-icons-dark ${className}`}
    >
      ⋯
    </button>
  );
}