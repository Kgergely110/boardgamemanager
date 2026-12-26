import { ChevronDown, LogOut } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { DevelopmentUserMenu } from "./DevelopmentUserMenu";
import { useDashboardAvailability } from "./DashboardAvailability";
import { LibraryIcon, LibraryMark } from "./LibraryIcon";
import { ThemePicker } from "./ThemePicker";
import { Button } from "./ui";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Player } from "../types";

export type LibraryNavPage = "dashboard" | "library" | "lets-play" | "logs" | "wishlist" | "loans" | "wiki" | "ambience" | "tag-network";

let libraryRailOpen: boolean | undefined;
const mobileRailQuery = "(max-width: 800px)";

function playerInitials(fullName: string): string {
  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => Array.from(part)[0] ?? "")
    .join("")
    .toLocaleUpperCase();
  return initials || "?";
}

interface LibraryRailProps {
  player: Player;
  onLogout: () => void;
  children: ReactNode;
}

export function LibraryRail({ player, onLogout, children }: LibraryRailProps) {
  const dashboardAvailable = useDashboardAvailability();
  const [railOpen, setRailOpen] = useState(() =>
    libraryRailOpen ?? !window.matchMedia(mobileRailQuery).matches,
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const railRef = useRef<HTMLElement>(null);
  const railTriggerRef = useRef<HTMLButtonElement>(null);
  const railCloseRef = useRef<HTMLButtonElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const previousRailOpenRef = useRef(railOpen);

  function updateRailOpen(open: boolean) {
    libraryRailOpen = open;
    setRailOpen(open);
    setProfileOpen(false);
  }

  useEffect(() => {
    if (previousRailOpenRef.current !== railOpen) {
      (railOpen ? railCloseRef : railTriggerRef).current?.focus();
      previousRailOpenRef.current = railOpen;
    }
  }, [railOpen]);

  useEffect(() => {
    if (!railOpen || !window.matchMedia(mobileRailQuery).matches) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (profileOpen) return;
        updateRailOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusableItems = Array.from(
        railRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((item) => item.getClientRects().length > 0);
      const firstItem = focusableItems[0];
      const lastItem = focusableItems[focusableItems.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem?.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem?.focus();
      }
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [railOpen, profileOpen]);

  useEffect(() => {
    if (!profileOpen) return;
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
        profileTriggerRef.current?.focus();
      } else if (event.key === "Tab") {
        setProfileOpen(false);
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    profileMenuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileOpen]);

  function handleProfileMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    if (!items.length) return;
    event.preventDefault();
    const activeIndex = items.findIndex((item) => item === document.activeElement);
    const nextIndex = event.key === "Home"
      ? 0
      : event.key === "End"
        ? items.length - 1
        : (activeIndex + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[nextIndex]?.focus();
  }

  return (
    <>
      {railOpen && window.matchMedia(mobileRailQuery).matches && (
        <button
          aria-label="Close navigation"
          className="library-rail__overlay"
          onClick={() => updateRailOpen(false)}
          type="button"
        />
      )}
      <aside
        id="library-rail-navigation"
        aria-hidden={!railOpen}
        className={`library-rail${railOpen ? "" : " library-rail--closed"}`}
        ref={railRef}
      >
        {railOpen && (
          <>
            <header className="library-rail__header">
              <Link className="brand-mark" to={dashboardAvailable ? "/dashboard" : "/"} aria-label="Board Game Library home">
                <LibraryMark className="brand-mark__symbol" />
                <span className="brand-mark__name">The Game<br />Library</span>
              </Link>
              <Button
                aria-controls="library-rail-navigation"
                aria-expanded="true"
                aria-label="Close navigation"
                className="library-rail__close"
                onClick={() => updateRailOpen(false)}
                ref={railCloseRef}
                type="button"
              >
                ←
              </Button>
            </header>
            <div className="rail-divider" />
            <div
              className="library-rail__navigation"
              onClick={(event) => {
                if (
                  window.matchMedia(mobileRailQuery).matches &&
                  event.target instanceof Element &&
                  event.target.closest("a")
                ) {
                  updateRailOpen(false);
                }
              }}
            >
              {children}
              {import.meta.env.DEV && player.isAdmin && <DevelopmentUserMenu player={player} />}
            </div>
            <div className="rail-bottom">
              <div className="rail-profile" ref={profileRef}>
                <Button
                  aria-controls={profileOpen ? "rail-profile-menu" : undefined}
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  aria-label={`User profile for ${player.fullName}`}
                  className="rail-profile__trigger"
                  onClick={() => setProfileOpen((open) => !open)}
                  ref={profileTriggerRef}
                  type="button"
                >
                  <Avatar aria-hidden="true" className="rail-bottom__avatar">
                    <AvatarImage alt="" loading="lazy" referrerPolicy="no-referrer" src={player.avatar || undefined} />
                    <AvatarFallback>{playerInitials(player.fullName)}</AvatarFallback>
                  </Avatar>
                  <span className="rail-profile__identity">
                    <strong>{player.fullName}</strong>
                    <small>Keeper of the collection</small>
                  </span>
                  <ChevronDown aria-hidden="true" className="rail-profile__chevron" />
                </Button>
                {profileOpen && (
                  <div
                    className="rail-profile__menu"
                    id="rail-profile-menu"
                    onKeyDown={handleProfileMenuKeyDown}
                    ref={profileMenuRef}
                    role="menu"
                  >
                    <div className="rail-profile__menu-heading" role="none">
                      <strong>{player.fullName}</strong>
                      <span>Keeper of the collection</span>
                    </div>
                    <div aria-orientation="horizontal" className="rail-profile__separator" role="separator" />
                    <button
                      className="rail-profile__signout"
                      onClick={() => {
                        setProfileOpen(false);
                        onLogout();
                      }}
                      role="menuitem"
                      type="button"
                    >
                      <LogOut aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </aside>
      {!railOpen && (
        <Button
          aria-controls="library-rail-navigation"
          aria-expanded="false"
          aria-label="Open navigation"
          className="library-rail__reopen"
          onClick={() => updateRailOpen(true)}
          ref={railTriggerRef}
          type="button"
        >
          →
        </Button>
      )}
    </>
  );
}

interface LibraryNavigationProps {
  activePage?: LibraryNavPage | undefined;
  backTo?: string;
  collectionNavigation?: ReactNode;
  collectionNavClassName?: string;
}

interface NavigationItem {
  key: Exclude<LibraryNavPage, "library">;
  label: string;
  icon: "dashboard" | "play" | "chronicle" | "wishlist" | "loans" | "wiki" | "ambience" | "network";
  to: string;
}

const playItems: NavigationItem[] = [
  { key: "lets-play", label: "Let’s play", icon: "play", to: "/lets-play" },
  { key: "logs", label: "Game logs", icon: "chronicle", to: "/logs" },
];

const dashboardItem: NavigationItem = {
  key: "dashboard",
  label: "Dashboard",
  icon: "dashboard",
  to: "/dashboard",
};

const manageItems: NavigationItem[] = [
  { key: "wishlist", label: "Wishlist", icon: "wishlist", to: "/wishlist" },
  { key: "loans", label: "Loans", icon: "loans", to: "/loans" },
];

const discoverItems: NavigationItem[] = [
  { key: "wiki", label: "Game wiki", icon: "wiki", to: "/wiki" },
  { key: "tag-network", label: "Tag network", icon: "network", to: "/tag-network" },
  { key: "ambience", label: "Ambience", icon: "ambience", to: "/ambience" },
];

function NavigationGroup({
  title,
  items,
  activePage,
  dossier,
}: {
  title: string;
  items: NavigationItem[];
  activePage?: LibraryNavPage | undefined;
  dossier: boolean;
}) {
  return (
    <section className="rail-group">
      <div className="rail-group__heading">
        <span className="rail-label">{title}</span>
      </div>
      {items.map((item) => (
        <NavigationLink key={item.key} activePage={activePage} dossier={dossier} item={item} />
      ))}
    </section>
  );
}

function NavigationLink({
  item,
  activePage,
  dossier = false,
}: {
  item: NavigationItem;
  activePage?: LibraryNavPage | undefined;
  dossier?: boolean;
}) {
  const active = activePage === item.key;
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`shelf-nav__item${active ? " is-selected" : ""}${dossier ? " dossier-rail-link" : ""}`}
      to={item.to}
    >
      <span className="shelf-nav__glyph"><LibraryIcon name={item.icon} /></span>
      <span>{item.label}</span>
    </Link>
  );
}

export function LibraryNavigation({
  activePage,
  backTo,
  collectionNavigation,
  collectionNavClassName = "shelf-nav",
}: LibraryNavigationProps) {
  const dossier = backTo !== undefined;
  const dashboardAvailable = useDashboardAvailability();
  return (
    <>
      {dashboardAvailable && (
        <section className="rail-group rail-group--home">
          <nav className="shelf-nav" aria-label="Home navigation">
            <NavigationLink activePage={activePage} dossier={dossier} item={dashboardItem} />
          </nav>
        </section>
      )}
      <section className="rail-group rail-group--collection">
        {collectionNavigation ?? (
          <>
            <div className="rail-group__heading">
              <span className="rail-label">My collection</span>
            </div>
          <nav className={collectionNavClassName} aria-label="Library navigation">
            <Link
              aria-current={activePage === "library" ? "page" : undefined}
              className={`shelf-nav__item${activePage === "library" ? " is-selected" : ""}${dossier ? " dossier-rail-link" : ""}`}
              to={backTo ?? "/"}
            >
              <span className="shelf-nav__glyph"><LibraryIcon name="collection" /></span>
              <span>{backTo ? "Back to the stacks" : "All games"}</span>
            </Link>
          </nav>
          </>
        )}
      </section>
      <NavigationGroup activePage={activePage} dossier={dossier} items={playItems} title="Play" />
      <NavigationGroup activePage={activePage} dossier={dossier} items={manageItems} title="Manage" />
      <NavigationGroup activePage={activePage} dossier={dossier} items={discoverItems} title="Discover" />
    </>
  );
}

export function LibraryTopbar({ section, page }: { section: string; page: string }) {
  return (
    <header className="library-topbar">
      <div className="breadcrumbs"><span>{section}</span><b>/</b><strong>{page}</strong></div>
      <ThemePicker />
    </header>
  );
}
