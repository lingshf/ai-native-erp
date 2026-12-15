import type { Language } from "../ui/index.ts";
import { maxFavorites, type NavState, navOwner } from "./nav-state.ts";
import { shellText } from "./shell-text.ts";

type FavoriteButtonProps = {
  language: Language;
  pathname: string;
  nav: NavState;
  onNav: (next: NavState) => void;
};

/**
 * The appbar's "add page to favourites" toggle (NAV-01d, D1199 §6) for pages with a menu link.
 * When the list is full it can still remove the open page, but cannot add another.
 */
export function FavoriteButton({ language, pathname, nav, onNav }: FavoriteButtonProps) {
  const t = shellText(language);
  const to = navOwner(pathname)?.to;
  if (!to) return null;
  const { favorites } = nav;
  const pressed = favorites.includes(to);
  const full = !pressed && favorites.length >= maxFavorites;
  const name = t("shell.favorite");
  // The name stays fixed while ☆ / ★ shows the state; narrow appbars hide the text span (UI-16).
  return (
    <button
      type="button"
      className="appbar-ai"
      aria-label={name}
      aria-pressed={pressed}
      disabled={full}
      title={full ? t("shell.favoritesFull") : undefined}
      onClick={() =>
        onNav({
          ...nav,
          favorites: pressed ? favorites.filter((other) => other !== to) : [...favorites, to],
        })
      }
    >
      {pressed ? "★" : "☆"} <span>{name}</span>
    </button>
  );
}
