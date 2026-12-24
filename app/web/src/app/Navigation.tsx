// Getting around: an ink rail beside the page, or a bar under it on a phone.
import { Link, NavLink } from "react-router";
import { Blocks, CalendarDays, Clapperboard, Headphones, LayoutGrid, Menu, Palette, Plus, Radar, Search, Settings, type LucideIcon } from "lucide-react";
import { AGENT_SHORT, Disc, agentState, useAgents } from "@/features/agents";
import { Popover, popItem } from "@/shared/ui/Popover";
import { cx } from "@/shared/ui/ui";
import { useShell } from "./Layout";
import { Logo } from "./Logo";

type Page = { to: string; label: string; icon: LucideIcon };
const MAIN: Page[] = [
  { to: "/", label: "Today", icon: LayoutGrid },
  { to: "/projects", label: "Projects", icon: Clapperboard },
  { to: "/plan", label: "Plan", icon: CalendarDays },
  { to: "/brands", label: "Brands", icon: Palette },
  { to: "/research", label: "Research", icon: Radar },
  { to: "/library", label: "Library", icon: Headphones },
  { to: "/apps", label: "Apps", icon: Blocks },
];
const SETTINGS: Page = { to: "/settings", label: "Settings", icon: Settings };
/** Every page with a name, for the window title */
export const PAGES: { to: string; label: string }[] = [...MAIN, SETTINGS, { to: "/agent", label: "Agent" }, { to: "/jobs", label: "Activity" }];

const item = (on: boolean) =>
  cx(
    "flex w-full flex-none flex-col items-center gap-1 rounded-lg py-2 text-[11px] leading-[14px] transition-[color,background-color] duration-150 [&_svg]:size-5 [&_svg]:stroke-[1.5]",
    on ? "bg-white/10 font-medium text-ink" : "text-ink-2 hover:bg-white/[0.06] hover:text-ink"
  );

const PageLink = ({ to, label, icon: Icon }: Page) => (
  <NavLink to={to} end={to === "/"} className={({ isActive }) => item(isActive)}>
    <Icon />
    {label}
  </NavLink>
);

function AgentButton() {
  const { jobs, panel, openPanel } = useShell();
  const { activeId } = useAgents();
  const state = agentState(jobs);
  const who = AGENT_SHORT[activeId];
  const says = state.waiting ? `, needs ${state.waiting === 1 ? "an answer" : `${state.waiting} answers`}` : state.working ? ", working" : "";
  return (
    <button onClick={() => openPanel(panel === "chat" ? null : "chat")} aria-expanded={panel === "chat"} aria-label={`${who}${says}`} title={`${who}${says} (Ctrl J)`} className={item(panel === "chat")}>
      <Disc {...state} />
      {who}
    </button>
  );
}

export function Rail() {
  const { openCreate, openSearch } = useShell();
  return (
    // The rail is ink in both themes, so what's inside always uses the dark palette
    <nav aria-label="Main" className="dark flex w-[84px] flex-none flex-col gap-0.5 overflow-y-auto bg-rail px-2 pt-4 pb-3 text-ink [scrollbar-width:none] max-md:hidden">
      <Link to="/" aria-label="Studio, today" className="mx-auto mb-4 rounded-lg p-1">
        <Logo className="size-8 text-ink" />
      </Link>
      <button onClick={() => openCreate()} className="mb-2 flex w-full flex-none flex-col items-center gap-1 rounded-lg bg-cobalt-fill py-2 text-[11px] leading-[14px] font-medium text-white transition-[background-color,transform] duration-150 hover:bg-cobalt-fill-hover active:scale-[0.97]">
        <Plus className="size-5" strokeWidth={1.75} />
        Create
      </button>
      {MAIN.map((p) => <PageLink key={p.to} {...p} />)}
      <div className="mt-auto flex flex-col gap-0.5 pt-4">
        <button onClick={openSearch} title="Search (Ctrl K)" className={item(false)}>
          <Search />
          Search
        </button>
        <AgentButton />
        <PageLink {...SETTINGS} />
      </div>
    </nav>
  );
}

/** On a phone: the two pages used most, Create, the agent, and the rest behind More */
export function BottomBar() {
  const { openCreate, openSearch } = useShell();
  const [today, projects, ...rest] = MAIN;
  return (
    <nav aria-label="Main" className="dark grid flex-none grid-cols-5 gap-1 bg-rail px-2 py-1 text-ink md:hidden">
      <PageLink {...today} />
      <PageLink {...projects} />
      <button onClick={() => openCreate()} className={item(false)}>
        <span className="flex size-5 items-center justify-center rounded-md bg-cobalt-fill text-white [&_svg]:!size-4 [&_svg]:!stroke-2">
          <Plus />
        </span>
        Create
      </button>
      <AgentButton />
      <Popover area="top span-left" label="More pages" triggerClass={item(false)} className="w-[220px]" trigger={<><Menu />More</>}>
        {[...rest, SETTINGS].map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className={popItem}>
            <Icon className="size-[18px] text-ink-3" strokeWidth={1.5} />
            {label}
          </Link>
        ))}
        <button onClick={openSearch} className={popItem}>
          <Search className="size-[18px] text-ink-3" strokeWidth={1.5} />
          Search
        </button>
      </Popover>
    </nav>
  );
}
