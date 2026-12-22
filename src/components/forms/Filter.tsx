"use client";

import { filterStateFromProps } from "./filterState";
import type { FilterState, Mark, Selection } from "./filterState";
export type { FilterState, Mark, Selection } from "./filterState";
import { useState, useRef } from "react";
import { createPortal } from "react-dom";

export type FilterData = {
  id: string;
  name: string;
  selection?: Selection;
  mark?: Mark;
};

type FilterProps = FilterData & {
  onChange?: (id: string, state: FilterState) => void;
};

// Row state is controlled by FilterContent; blocked rows always resolve to excluded.




/* ------------------------------------------------------------------ */
/* Styles – every color comes from global.css (--filter-* / --color-*) */
/* ------------------------------------------------------------------ */
 

// Row background per selection
const containerBg: Record<Selection, string> = {
  none: "bg-filter-default-bg",
  include: "bg-filter-include-bg",
  exclude: "bg-filter-exclude-bg",
};
 
// Row border, only used for subscribed / blocked
const containerBorder: Record<Mark, string> = {
  none: "border-transparent",
  subscribed: "border-icons-light",
  blocked: "border-filter-exclude-x-border",
};
 
// Include (check) button.
const includeBtn: Record<Selection, string> = {
  include:
    "bg-filter-include-check-bg text-filter-include-check shadow-[0_0_0_8px_var(--filter-include-check-border)]",
  exclude:
    "bg-filter-exclude-check-bg text-filter-exclude-check",
  none: "bg-filter-button-bg text-filter-default-check",
};
 
// Exclude (x) button
const excludeBtn: Record<Selection, string> = {
  exclude:
    "bg-filter-exclude-x-bg text-filter-exclude-x shadow-[0_0_0_8px_var(--filter-exclude-x-border)]",
  include:
    "bg-filter-include-x-bg text-filter-include-x",
  none: "bg-filter-button-bg text-filter-default-x",
};
 
const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60";
 
 
// subscribe / block button
const sideButton =
  `relative z-0 -ml-4 flex h-full w-12 shrink-0 cursor-pointer items-center justify-center rounded-r-xl pl-3 transition-colors duration-200 ${focusRing}`;
 
// icon colors for the subscribe / block buttons
const subscribedIcon = "text-icons-dark";
const blockedIcon = "text-filter-exclude-x-bg";
 
 
// include / exclude button
const mainButton =
  `flex h-[115%] w-12 shrink-0 cursor-pointer items-center justify-center transition-[background-color,color,box-shadow] duration-200 disabled:cursor-not-allowed ${focusRing}`;
 
/* ------------------------------------------------------------------ */



export function Filter({ id, name, selection, mark, onChange }: FilterProps) {

  const state = filterStateFromProps(selection, mark);

  const update = (next: FilterState) => {
    onChange?.(id, next);
  };

  const isBlocked = state.mark === "blocked";
  const isSubscribed = state.mark === "subscribed";

  // Include / exclude toggle. Blocked filters are locked to exclude
  const toggleSelection = (target: "include" | "exclude") => {
    if (isBlocked) return;
    update({ ...state, selection: state.selection === target ? "none" : target });
  };

  // Subscribe / block toggle. Subscribing leaves the selection alone
  // Blocking forces exclude, and unblocking resets the selection to none
  const toggleMark = (target: "subscribed" | "blocked") => {
    if (state.mark === target) {
      update({ mark: "none", selection: target === "blocked" ? "none" : state.selection });
    }
    else {
      const selection: Selection =
        target === "blocked" ? "exclude" : isBlocked ? "none" : state.selection;
      update({ mark: target, selection });
    }
  };
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const moreOptionsRef = useRef<HTMLButtonElement | null>(null);


  return (
    <div
      className={`relative flex h-[38px] w-full min-w-0 items-center`}
    >
      <div className={`w-9/10 relative z-10 flex h-full items-center overflow-hidden rounded-xl border-2 transition-colors duration-200 hover:brightness-[1.08] ${containerBg[state.selection]} ${containerBorder[state.mark]}`}>
        <button
          type="button"
          aria-label={`Include ${name}`}
          aria-pressed={state.selection === "include"}
          disabled={isBlocked}
          onClick={() => toggleSelection("include")}
          className={`${mainButton} -ml-3 rounded-r-[18px] pl-3 ${includeBtn[state.selection]}`}
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8.5l3.5 3.5L13 4.5" />
          </svg>
        </button>


        <div className="flex h-full min-w-0 flex-1 items-center justify-center px-1">
          <span
            className="line-clamp-2 text-center text-[11px] leading-tight tracking-[0.2px] text-text"
            title={name}
          >
            {name}
          </span>
        </div>


        <button
          type="button"
          aria-label={`Exclude ${name}`}
          aria-pressed={state.selection === "exclude"}
          disabled={isBlocked}
          onClick={() => toggleSelection("exclude")}
          className={`${mainButton} -mr-3 rounded-l-[18px] pr-3 ${excludeBtn[state.selection]}`}
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
      
      {isBlocked || isSubscribed ? (
        <button
          type="button"
          aria-label={isBlocked ? `Unblock ${name}` : `Unsubscribe from ${name}`}
          aria-pressed={true}
          onClick={() => toggleMark(state.mark as "blocked" | "subscribed")}
          className={`${sideButton} ${
            isBlocked
              ? "bg-filter-exclude-x-border"
              : "bg-icons-light"
          }`}
        >
          {isBlocked ? (
            <svg
              viewBox="0 0 24 24"
              className={`h-5 w-5 ${blockedIcon}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M5.6 5.6l12.8 12.8" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              className={`h-5 w-5 ${subscribedIcon}`}
              fill="currentColor"
            >
              <path d="M6 3h12v18l-6-4.5L6 21z" />
            </svg>
          )}
        </button>
      ) : (
        <div className="relative inline-block">
          <button
            ref={moreOptionsRef}
            type="button"
            aria-label="More options"
            aria-expanded={showMoreOptions}
            onClick={() => setShowMoreOptions(prev => !prev)}
            className="bg-transparent border-none p-2 text-text"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <circle cx="12" cy="5" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="12" cy="19" r="1.8" />
            </svg>
          </button>

          {showMoreOptions && moreOptionsRef.current && createPortal(
            <div
              className="fixed w-44 bg-filter-button-bg rounded-xl py-2"
              style={{
                top: moreOptionsRef.current.getBoundingClientRect().bottom + 8,
                left: moreOptionsRef.current.getBoundingClientRect().right - 176,
                zIndex: 999999
              }}
            >
              <button
                type="button"
                onClick={() => {
                  toggleMark("subscribed");
                  setShowMoreOptions(false);
                }}
                className="w-full text-left px-4 py-2.5 text-sm text-text hover:bg-filter-default-bg"
              >
                Subscribe
              </button>

              <button
                type="button"
                onClick={() => {
                  toggleMark("blocked");
                  setShowMoreOptions(false);
                }}
                className="w-full text-left px-4 py-2.5 text-sm text-text hover:bg-filter-default-bg"
              >
                Block
              </button>
            </div>,
            document.body
          )}
        </div>
      )}

    </div>
  );
}