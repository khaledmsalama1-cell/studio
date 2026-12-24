// Getting around: a sidebar beside the page (icons only when the window is narrow), or a bar under it on a phone.
import { Link, NavLink, useMatch, useNavigate } from "react-router";
import { AudioLines, Blocks, CalendarDays, Check, ChevronsUpDown, Clapperboard, Home, LayoutTemplate, Layers, Menu, Palette, Plus, Search, Settings, Telescope, type LucideIcon } from "lucide-react";
import { AGENT_SHORT, Disc, agentState, useAgents } from "@/features/agents";
import { BrandMark, useStudioBrand } from "@/features/brands";
import { useProjects } from "@/features/projects/api";
import { FormatMark } from "@/shared/ui/FormatMark";
import { Popover, popItem } from "@/shared/ui/Popover";
import { IconButton, buttonClass, cx } from "@/shared/ui/ui";
import { useShell } from "./Layout";
import { Logo } from "./Logo";

type Page = { to: string; label: string; icon: LucideIcon };
const MAKE: Page[] = [
  { to: "/", label: "Home", icon: Home },
  { to: "/projects", label: "Projects", icon: Clapperboard },
  { to: "/templates", label: "Templates", icon: LayoutTemplate },
  { to: "/plan", label: "Plan", icon: CalendarDays },
];
const KNOW: Page[] = [
  { to: "/brands", label: "Brands", icon: Palette },
  { to: "/library", label: "Library", icon: AudioLines },
  { to: "/research", label: "Research", icon: Telescope },
];
const SETUP: Page[] = [
  { to: "/apps", label: "Apps", icon: Blocks },
  { to: "/settings", label: "Settings", icon: Settings },
];
/** Every page with a name, for the window title */
export const PAGES: { to: string; label: string }[] = [...MAKE, ...KNOW, ...SETUP, { to: "/agent", label: "Agent" }, { to: "/jobs", label: "Activity" }];

const row = (on: boolean) =>
  cx(
    "flex h-10 w-full flex-none items-center gap-3 rounded-lg px-3 text-left text-body whitespace-nowrap transition-[color,background-color] duration-150 max-lg:justify-center max-lg:px-0 [&>svg]:size-5 [&>svg]:flex-none [&>svg]:stroke-[1.75]",
    on ? "bg-surface font-semibold text-ink shadow-[0_1px_2px_rgb(18_20_31/0.08)] dark:bg-raised [&>svg]:text-cobalt" : "font-medium text-ink-2 hover:bg-hover hover:text-ink"
  );
/** Hidden while the sidebar is only icons, but still what a screen reader says */
const wide = "min-w-0 flex-1 truncate max-lg:sr-only";

const PageLink = ({ to, label, icon: Icon }: Page) => (
  <NavLink to={to} end={to === "/"} title={label} className={({ isActive }) => row(isActive)}>
    <Icon />
    <span className={wide}>{label}</span>
  </NavLink>
);

/** The brand everything is about: what the lists show, and what new work is styled from */
function BrandSwitcher() {
  const studio = useStudioBrand();
  const { brands, chosen } = studio;
  const nav = useNavigate();
  const onBrand = useMatch("/brands/:slug");
  // On a brand's own page, another brand means its page
  const setBrand = (slug: string) => (onBrand && slug ? nav(`/brands/${slug}`) : (studio.setBrand(slug), onBrand && nav("/brands")));
  if (!brands) return <div className="h-12 flex-none" />; // keeps what's below it still while they load
  if (!brands.length) return null;
  const all = (
    <span aria-hidden className="flex size-8 flex-none items-center justify-center rounded-lg bg-press text-ink-2">
      <Layers className="size-[18px]" strokeWidth={1.75} />
    </span>
  );
  return (
    <Popover
      label="Choose a brand"
      className="w-[272px]"
      triggerClass="flex h-12 w-full flex-none items-center gap-2.5 rounded-lg px-2 text-left transition-colors duration-150 hover:bg-hover max-lg:justify-center max-lg:px-0"
      trigger={
        <>
          {chosen ? <BrandMark brand={chosen} /> : all}
          <span className={cx(wide, "text-body font-semibold")}>{chosen?.name || "All brands"}</span>
          <ChevronsUpDown className="size-4 flex-none text-ink-3 max-lg:hidden" />
        </>
      }
    >
      {brands.length > 1 && (
        <button className={popItem} onClick={() => setBrand("")}>
          {all}
          <span className="flex-1">All brands</span>
          {!chosen && <Check className="size-4 text-cobalt" strokeWidth={2.25} />}
        </button>
      )}
      {brands.map((b) => (
        <button key={b.slug} className={popItem} onClick={() => setBrand(b.slug)}>
          <BrandMark brand={b} />
          <span className="min-w-0 flex-1 truncate">{b.name}</span>
          {chosen?.slug === b.slug && <Check className="size-4 text-cobalt" strokeWidth={2.25} />}
        </button>
      ))}
      <div className="mt-1.5 border-t border-line-soft pt-1.5">
        {chosen && <Link to={`/brands/${chosen.slug}`} className={popItem}><Palette className="mx-1.5 size-5 text-ink-3" strokeWidth={1.75} />Edit {chosen.name}</Link>}
        <Link to="/brands?new=website" className={popItem}><Plus className="mx-1.5 size-5 text-ink-3" strokeWidth={1.75} />Add a brand</Link>
      </div>
    </Popover>
  );
}

/** What the agent is doing, in words: it can need you while its panel is closed */
function useAgentSays() {
  const { jobs, panel, openPanel } = useShell();
  const { activeId } = useAgents();
  const state = agentState(jobs);
  const who = AGENT_SHORT[activeId];
  const says = state.waiting ? (state.waiting === 1 ? "needs an answer" : `needs ${state.waiting} answers`) : state.working ? "working" : "";
  return { state, who, says, on: panel === "chat", toggle: () => openPanel(panel === "chat" ? null : "chat") };
}

export function Sidebar() {
  const { openCreate, openSearch } = useShell();
  const agent = useAgentSays();
  return (
    <nav aria-label="Main" className="flex w-[72px] flex-none flex-col gap-0.5 overflow-x-hidden overflow-y-auto bg-ground px-3 pt-4 pb-3 [scrollbar-width:none] max-md:hidden lg:w-[240px]">
      <div className="mb-3 flex items-center justify-between pl-2 max-lg:flex-col max-lg:gap-2 max-lg:pl-0">
        <Link to="/" className="flex items-center gap-2.5 rounded-lg">
          <Logo className="size-7 text-ink" />
          <span className="font-display text-[19px] max-lg:sr-only">Studio</span>
        </Link>
        <IconButton label="Search (Ctrl K)" onClick={openSearch}>
          <Search />
        </IconButton>
      </div>
      <BrandSwitcher />
      <button onClick={() => openCreate()} title="Create" className={buttonClass({ variant: "primary", className: "mt-2 mb-4 h-11 w-full !text-[15px] max-lg:px-0" })}>
        <Plus className="size-5" strokeWidth={2.25} />
        <span className="max-lg:sr-only">Create</span>
      </button>
      {MAKE.map((p) => <PageLink key={p.to} {...p} />)}
      <span className="h-4 flex-none" />
      {KNOW.map((p) => <PageLink key={p.to} {...p} />)}
      <Recent />
      <div className="mt-auto flex flex-none flex-col gap-0.5 pt-4">
        <button onClick={agent.toggle} aria-expanded={agent.on} title={`${agent.who}${agent.says && `, ${agent.says}`} (Ctrl J)`} className={row(agent.on)}>
          <Disc {...agent.state} />
          <span className={wide}>
            {agent.who}
            {agent.says && <span className="font-normal text-ink-3">, {agent.says}</span>}
          </span>
        </button>
        {SETUP.map((p) => <PageLink key={p.to} {...p} />)}
      </div>
    </nav>
  );
}

/** The designs open last, one click away. Takes the height that's left: a line that doesn't fit wraps out of sight */
function Recent() {
  const { brand } = useShell();
  const { data } = useProjects(brand || undefined);
  if (!data?.length) return null;
  return (
    <div className="mt-4 flex min-h-0 max-h-[212px] flex-1 flex-col flex-wrap overflow-hidden max-lg:hidden">
      {data.slice(0, 5).map((p, i) => (
        <div key={p.brand + p.id} className="w-full">
          {!i && <p className="px-3 pt-1 pb-1.5 text-meta font-medium text-ink-3">Recent</p>}
          <Link to={`/projects/${p.brand}/${p.id}`} className="flex h-9 items-center gap-3 rounded-lg px-3 text-body text-ink-2 -outline-offset-2 transition-colors duration-150 hover:bg-hover hover:text-ink">
            <FormatMark format={p.format} className="mx-0.5 size-4" />
            <span className="min-w-0 truncate">{p.name}</span>
          </Link>
        </div>
      ))}
    </div>
  );
}

const tab = (on: boolean) => cx("flex h-14 w-full flex-col items-center justify-center gap-1 rounded-lg text-[11px] leading-none font-medium transition-colors duration-150 [&_svg]:size-[22px] [&_svg]:stroke-[1.75]", on ? "text-cobalt" : "text-ink-2");

/** On a phone: the two pages used most, Create, the agent, and the rest behind More */
export function BottomBar() {
  const { openCreate, openSearch } = useShell();
  const agent = useAgentSays();
  const [home, projects, ...rest] = MAKE;
  const TabLink = ({ to, label, icon: Icon }: Page) => (
    <NavLink to={to} end={to === "/"} className={({ isActive }) => tab(isActive)}>
      <Icon />
      {label}
    </NavLink>
  );
  return (
    <nav aria-label="Main" className="grid flex-none grid-cols-5 border-t border-line-soft bg-surface px-1 pb-[env(safe-area-inset-bottom)] md:hidden">
      <TabLink {...home} />
      <TabLink {...projects} />
      <button onClick={() => openCreate()} aria-label="Create" className="flex h-14 items-center justify-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-cobalt-fill text-white transition-transform duration-150 active:scale-[0.94]">
          <Plus className="size-6" strokeWidth={2.25} />
        </span>
      </button>
      <button onClick={agent.toggle} aria-expanded={agent.on} className={tab(agent.on)}>
        <Disc {...agent.state} className="size-[22px]" />
        {agent.who}
      </button>
      <Popover area="top span-left" label="More pages" triggerClass={tab(false)} className="w-[232px]" trigger={<><Menu />More</>}>
        {[...rest, ...KNOW, ...SETUP].map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className={popItem}>
            <Icon className="size-5 text-ink-3" strokeWidth={1.75} />
            {label}
          </Link>
        ))}
        <button onClick={openSearch} className={popItem}>
          <Search className="size-5 text-ink-3" strokeWidth={1.75} />
          Search
        </button>
      </Popover>
    </nav>
  );
}
